import arabic from '../../../lang/ar.json';

type Replacements = Record<string, string | number>;

export const locale =
    typeof document !== 'undefined' && document.documentElement.lang === 'ar'
        ? 'ar'
        : 'en';

export const direction = locale === 'ar' ? 'rtl' : 'ltr';

const messages: Record<string, string> = locale === 'ar' ? arabic : {};
const pluralRules = new Intl.PluralRules(locale);
const pluralForms: Record<string, Intl.LDMLPluralRule[]> = {
    en: ['one', 'other'],
    ar: ['zero', 'one', 'two', 'few', 'many', 'other'],
};

function fill(message: string, replacements: Replacements): string {
    return message.replace(/:([a-z_]+)/g, (placeholder, name: string) =>
        String(replacements[name] ?? placeholder),
    );
}

/** The English text is the key, so a missing translation falls back to English. */
export function t(key: string, replacements: Replacements = {}): string {
    return fill(messages[key] ?? key, replacements);
}

/** Forms are separated by "|": one and other in English, all six plural forms in Arabic. */
export function tChoice(
    key: string,
    count: number,
    replacements: Replacements = {},
): string {
    const message = messages[key];
    const language = message === undefined ? 'en' : locale;
    const rule =
        language === locale
            ? pluralRules.select(count)
            : new Intl.PluralRules('en').select(count);
    const forms = (message ?? key).split('|');
    const form = forms[pluralForms[language].indexOf(rule)] ?? forms.at(-1);

    return fill(form ?? key, { count, ...replacements });
}

export function formatList(items: string[]): string {
    return new Intl.ListFormat(locale).format(items);
}

const dateTimeFormat = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-LY' : 'en-GB',
    { dateStyle: 'medium', timeStyle: 'short', numberingSystem: 'latn' },
);

export function formatDateTime(value: string): string {
    return dateTimeFormat.format(new Date(value));
}
