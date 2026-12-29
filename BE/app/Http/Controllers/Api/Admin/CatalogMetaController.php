<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Color;
use App\Models\Size;
use Illuminate\Http\JsonResponse;

class CatalogMetaController extends Controller
{
    /**
     * List all brands for admin product forms.
     */
    public function brands(): JsonResponse
    {
        $brands = Brand::query()->orderBy('id')->get();

        return response()->json([
            'data' => $brands->map(fn (Brand $brand): array => [
                'id' => $brand->id,
                'name' => $brand->name,
                'slug' => $brand->slug,
                'is_active' => (bool) $brand->is_active,
            ])->values()->all(),
        ]);
    }

    /**
     * List all colors for admin product variant forms.
     */
    public function colors(): JsonResponse
    {
        $colors = Color::query()->orderBy('id')->get();

        return response()->json([
            'data' => $colors->map(fn (Color $color): array => [
                'id' => $color->id,
                'name' => $color->name,
                'hex_code' => $color->hex_code,
                'is_active' => (bool) $color->is_active,
            ])->values()->all(),
        ]);
    }

    /**
     * List all sizes/weights/speeds for admin product variant forms.
     */
    public function sizes(): JsonResponse
    {
        $sizes = Size::query()->orderBy('group')->orderBy('id')->get();

        return response()->json([
            'data' => $sizes->map(fn (Size $size): array => [
                'id' => $size->id,
                'group' => $size->group,
                'value' => $size->value,
                'is_active' => (bool) $size->is_active,
            ])->values()->all(),
        ]);
    }
}
