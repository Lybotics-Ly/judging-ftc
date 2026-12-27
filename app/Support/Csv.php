<?php

namespace App\Support;

use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class Csv
{
    /**
     * @param  list<string>  $headings
     * @param  list<list<scalar|null>>  $rows
     */
    public static function download(string $name, array $headings, array $rows): StreamedResponse
    {
        return response()->streamDownload(function () use ($headings, $rows): void {
            $output = fopen('php://output', 'w') ?: throw new RuntimeException('Cannot open the output stream.');
            fwrite($output, "\u{FEFF}");

            foreach ([$headings, ...$rows] as $row) {
                fputcsv($output, array_map(self::neutralize(...), $row), escape: '');
            }

            fclose($output);
        }, Str::slug($name).'-'.now()->format('Y-m-d').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * Stop spreadsheet apps from running a team or award name as a formula.
     */
    private static function neutralize(mixed $value): mixed
    {
        return is_string($value) && preg_match('/^[=+\-@\t\r]/', $value) === 1 ? "'{$value}" : $value;
    }
}
