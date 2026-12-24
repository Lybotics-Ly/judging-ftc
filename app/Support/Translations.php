<?php

namespace App\Support;

class Translations
{
    /**
     * English texts whose translation in the current language contains the search term.
     *
     * @return list<string>
     */
    public static function matching(string $search): array
    {
        $messages = app('translator')->getLoader()->load(app()->getLocale(), '*', '*');

        return array_keys(array_filter(
            $messages,
            fn (string $translation): bool => mb_stripos($translation, $search) !== false,
        ));
    }
}
