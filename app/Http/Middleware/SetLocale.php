<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetLocale
{
    public const array LOCALES = ['en', 'ar'];

    /**
     * Use the language chosen on this device, or the browser language on the first visit.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $chosen = $request->cookie('locale');

        app()->setLocale(in_array($chosen, self::LOCALES, true)
            ? $chosen
            : $request->getPreferredLanguage(self::LOCALES) ?? 'en');

        return $next($request);
    }
}
