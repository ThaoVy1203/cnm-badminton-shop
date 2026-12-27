<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('username', 50)->nullable()->after('name');
            $table->string('phone', 20)->nullable()->after('email_verified_at');
            $table->date('dob')->nullable()->after('phone');
            $table->string('gender', 10)->nullable()->after('dob');
            $table->string('password')->nullable()->change();
            $table->string('role', 20)->default('customer')->after('password');
            $table->string('status', 20)->default('active')->after('role');
            $table->string('provider', 20)->nullable()->after('status');
            $table->string('provider_id')->nullable()->after('provider');
            $table->timestamp('last_login_at')->nullable()->after('provider_id');
        });

        DB::table('users')
            ->whereNull('username')
            ->orderBy('id')
            ->each(function (object $user): void {
                DB::table('users')
                    ->where('id', $user->id)
                    ->update(['username' => 'user_'.$user->id]);
            });

        Schema::table('users', function (Blueprint $table) {
            $table->string('username', 50)->nullable(false)->unique()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['username']);
            $table->dropColumn([
                'username',
                'phone',
                'dob',
                'gender',
                'role',
                'status',
                'provider',
                'provider_id',
                'last_login_at',
            ]);
            $table->string('password')->nullable(false)->change();
        });
    }
};
