<?php

use App\Models\User;
use Database\Seeders\FtcAwardTemplatesSeeder;
use Illuminate\Support\Facades\File;

function arabicMessages(): array
{
    return json_decode(File::get(lang_path('ar.json')), true, flags: JSON_THROW_ON_ERROR);
}

function translationKeys(string $directory, string $functions): array
{
    return collect(File::allFiles($directory))
        ->filter(fn (SplFileInfo $file): bool => in_array($file->getExtension(), ['php', 'ts', 'tsx'], true))
        ->flatMap(function (SplFileInfo $file) use ($functions): array {
            preg_match_all('/(?<![\w$>])(?:'.$functions.')\(\s*(?:\'((?:[^\'\\\\]|\\\\.)*)\'|"((?:[^"\\\\]|\\\\.)*)")/', File::get($file->getPathname()), $matches, PREG_SET_ORDER);

            return array_map(fn (array $match): string => stripslashes($match[2] ?? $match[1]), $matches);
        })
        ->unique()
        ->values()
        ->all();
}

test('every text in the app has an arabic translation', function () {
    $keys = [
        ...translationKeys(resource_path('js'), 't|tChoice'),
        ...translationKeys(app_path(), '__|trans_choice'),
    ];

    expect(count($keys))->toBeGreaterThan(400)
        ->and(array_values(array_diff($keys, array_keys(arabicMessages()))))->toBe([]);
});

test('arabic texts keep their placeholders and have six plural forms', function () {
    $broken = collect(arabicMessages())->reject(function (string $arabic, string $english): bool {
        preg_match_all('/:[a-z_]+/', $english, $expected);
        preg_match_all('/:[a-z_]+/', $arabic, $actual);

        return array_diff($expected[0], $actual[0]) === []
            && array_diff($actual[0], $expected[0]) === []
            && (! str_contains($english, '|') || substr_count($arabic, '|') === 5);
    });

    expect($broken->keys()->all())->toBe([]);
});

test('the standard award templates are translated', function () {
    $this->seed(FtcAwardTemplatesSeeder::class);
    $messages = arabicMessages();

    foreach (['award_templates', 'criterion_templates'] as $table) {
        foreach (['name', 'description'] as $column) {
            $texts = DB::table($table)->whereNotNull($column)->distinct()->pluck($column)->all();

            expect(array_values(array_diff($texts, array_keys($messages))))->toBe([]);
        }
    }
});

test('the browser language is used until a language is chosen', function () {
    $this->withHeader('Accept-Language', 'ar-LY,ar;q=0.9,en;q=0.5')
        ->get(route('login'))
        ->assertSee('lang="ar" dir="rtl"', false);

    $this->withHeader('Accept-Language', 'ar')
        ->withUnencryptedCookie('locale', 'en')
        ->get(route('login'))
        ->assertSee('lang="en" dir="ltr"', false);

    $this->withHeader('Accept-Language', 'fr')
        ->withUnencryptedCookie('locale', 'xx')
        ->get(route('login'))
        ->assertSee('lang="en" dir="ltr"', false);
});

test('server messages follow the chosen language', function () {
    User::factory()->create(['email' => 'judge@example.com']);

    $this->withUnencryptedCookie('locale', 'ar')
        ->post(route('login.store'), ['email' => 'judge@example.com', 'password' => 'wrong'])
        ->assertSessionHasErrors(['email' => 'البريد الإلكتروني أو كلمة المرور غير صحيحة.']);

    $this->withUnencryptedCookie('locale', 'ar')
        ->post(route('login.store'), [])
        ->assertSessionHasErrors(['email' => 'إدخال البريد الإلكتروني مطلوب.']);
});

test('arabic plurals follow the count', function (int $count, string $expected) {
    app()->setLocale('ar');

    expect(trans_choice('Added :count award to this event.|Added :count awards to this event.', $count))->toBe($expected);
})->with([
    [1, 'أُضيفت جائزة واحدة إلى هذه الفعالية.'],
    [2, 'أُضيفت جائزتان إلى هذه الفعالية.'],
    [5, 'أُضيفت 5 جوائز إلى هذه الفعالية.'],
    [11, 'أُضيفت 11 جائزة إلى هذه الفعالية.'],
]);

test('templates can be found by their arabic name', function () {
    $this->seed(FtcAwardTemplatesSeeder::class);

    $this->actingAs(User::factory()->superAdmin()->create())
        ->withUnencryptedCookie('locale', 'ar')
        ->get(route('award-templates.index', ['search' => 'جائزة التفكير']))
        ->assertInertia(fn ($page) => $page->where('templates.data', fn ($templates) => collect($templates)->pluck('name')->all() === ['Think Award']));
});
