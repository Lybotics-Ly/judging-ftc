<?php

namespace App\Http\Controllers\Concerns;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

trait ListsRecords
{
    private const int PER_PAGE = 25;

    /**
     * Apply the requested sort when it is allowed, otherwise the default one.
     *
     * @template TModel of Model
     *
     * @param  Builder<TModel>  $query
     * @param  list<string>  $sortable
     * @return array{sort: string, direction: 'asc'|'desc'}
     */
    protected function sort(Builder $query, Request $request, array $sortable, string $default, string $defaultDirection = 'asc'): array
    {
        $requested = $request->string('sort')->toString();
        $isAllowed = in_array($requested, $sortable, true);
        $sort = $isAllowed ? $requested : $default;
        $direction = ($isAllowed ? $request->string('direction')->toString() : $defaultDirection) === 'desc' ? 'desc' : 'asc';

        $query->orderBy($sort, $direction)->orderBy($query->qualifyColumn('id'));

        return ['sort' => $sort, 'direction' => $direction];
    }
}
