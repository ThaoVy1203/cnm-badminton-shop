<?php

namespace Tests\Feature;

use App\Models\ProductVariant;
use App\Models\User;
use App\Services\CartService;
use Database\Seeders\CatalogSeeder;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class LastItemConcurrencyTest extends TestCase
{
    use DatabaseMigrations;

    public function test_two_customers_competing_for_the_last_unit_can_create_only_one_order(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            $this->markTestSkipped('Requires PostgreSQL row locks.');
        }

        $this->seed(CatalogSeeder::class);
        $variant = ProductVariant::where('is_active', true)->firstOrFail();
        $variant->update(['stock_quantity' => 1]);
        $carts = app(CartService::class);
        $workers = [];
        foreach (User::factory()->count(2)->create() as $user) {
            $carts->add($user, [['product_variant_id' => $variant->id, 'quantity' => 1]]);
            $workers[] = $this->checkoutWorker($user, $carts->summary($user)['version']);
        }

        // Hold both workers on the same row until PostgreSQL confirms both are waiting.
        DB::beginTransaction();
        try {
            ProductVariant::lockForUpdate()->findOrFail($variant->id);
            foreach ($workers as $worker) {
                $worker->start();
            }
            $deadline = microtime(true) + 20;
            do {
                usleep(50000);
                DB::select('select pg_stat_clear_snapshot()');
                $waiting = DB::selectOne("select count(*) as n from pg_stat_activity
                    where datname = current_database() and wait_event_type = 'Lock'
                    and query ilike '%product_variants%' and query ilike '%for update%'")->n;
            } while ($waiting < 2 && microtime(true) < $deadline);
        } finally {
            DB::rollBack();
        }

        $statuses = [];
        foreach ($workers as $worker) {
            $worker->wait();
            $this->assertTrue($worker->isSuccessful(), $worker->getErrorOutput().$worker->getOutput());
            $statuses[] = trim($worker->getOutput());
        }
        $this->assertSame(2, (int) $waiting, implode(', ', $statuses));
        sort($statuses);
        $this->assertSame(['201', '422'], $statuses);
        $this->assertSame(0, $variant->refresh()->stock_quantity);
        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseCount('order_items', 1);
        $this->assertDatabaseCount('payments', 1);
        $this->assertDatabaseCount('cart_items', 1);
        $this->assertNotEquals(DB::table('orders')->value('user_id'), DB::table('cart_items')
            ->join('carts', 'carts.id', '=', 'cart_items.cart_id')->value('carts.user_id'));
    }

    private function checkoutWorker(User $user, string $version): Process
    {
        $script = <<<'PHP'
            require 'vendor/autoload.php';
            $app = require 'bootstrap/app.php';
            $kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);
            [$token, $payload] = json_decode(stream_get_contents(STDIN), true);
            $request = Illuminate\Http\Request::create('/api/orders', 'POST', [], [], [], [
                'HTTP_AUTHORIZATION' => 'Bearer '.$token,
                'HTTP_ACCEPT' => 'application/json',
                'CONTENT_TYPE' => 'application/json',
            ], json_encode($payload));
            $response = $kernel->handle($request);
            echo $response->getStatusCode();
            $kernel->terminate($request, $response);
            PHP;

        $config = DB::connection()->getConfig();
        $worker = new Process([PHP_BINARY, '-r', $script], base_path(), [
            'APP_ENV' => 'testing', 'DB_CONNECTION' => 'pgsql', 'DB_URL' => '',
            'DB_HOST' => $config['host'], 'DB_PORT' => (string) $config['port'],
            'DB_DATABASE' => $config['database'], 'DB_USERNAME' => $config['username'],
            'DB_PASSWORD' => $config['password'],
        ]);
        $worker->setInput(json_encode([$user->createToken('checkout-test')->plainTextToken, [
            'recipient_name' => $user->name, 'recipient_email' => $user->email,
            'recipient_phone' => '0905123456', 'shipping_address' => 'Đà Nẵng',
            'payment_method' => 'cod', 'cart_version' => $version,
        ]], JSON_THROW_ON_ERROR));

        return $worker;
    }
}
