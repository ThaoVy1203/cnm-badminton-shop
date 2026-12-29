<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Collection;

trait PaginatesCollection
{
    /**
     * Slice an Eloquent/support collection according to page and per_page query parameters.
     *
     * @template TKey of array-key
     * @template TValue
     *
     * @param  Collection<TKey, TValue>  $items
     * @return array{items: Collection<int, TValue>, meta: array{current_page: int, last_page: int, per_page: int, total: int}}
     */
    protected function paginateCollection(Collection $items, Request $request, int $defaultPerPage = 12): array
    {
        $rawPerPage = $request->query('per_page');
        $perPage = is_numeric($rawPerPage) ? (int) $rawPerPage : $defaultPerPage;
        $perPage = max(1, min(100, $perPage > 0 ? $perPage : $defaultPerPage));

        $total = $items->count();
        $lastPage = max(1, (int) ceil($total / $perPage));

        $rawPage = $request->query('page');
        $currentPage = is_numeric($rawPage) ? (int) $rawPage : 1;
        $currentPage = max(1, min($lastPage, $currentPage > 0 ? $currentPage : 1));

        $sliced = $items->values()->slice(($currentPage - 1) * $perPage, $perPage)->values();

        return [
            'items' => $sliced,
            'meta' => [
                'current_page' => $currentPage,
                'last_page' => $lastPage,
                'per_page' => $perPage,
                'total' => $total,
            ],
        ];
    }
}
