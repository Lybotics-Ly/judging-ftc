import { InvalidDomainError } from '@laravel/passkeys';
import { usePasskeyRegister } from '@laravel/passkeys/react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { t } from '@/lib/i18n';
import { technicalPasskeyError } from '@/lib/passkey-errors';

type Props = {
    onSuccess: () => void;
};

export default function PasskeyRegistration({ onSuccess }: Props) {
    const [name, setName] = useState(() => {
        const ua = navigator.userAgent;

        const browser = [
            { pattern: /Edg|Edge/, name: 'Edge' },
            { pattern: /OPR|Opera|OPiOS/, name: 'Opera' },
            { pattern: /Firefox|FxiOS/, name: 'Firefox' },
            { pattern: /Chrome|CriOS/, name: 'Chrome' },
            { pattern: /Safari/, name: 'Safari' },
        ].find(({ pattern }) => pattern.test(ua))?.name;

        const os = [
            { pattern: /iPhone/, name: 'iPhone' },
            { pattern: /iPad|Macintosh(?=.*Mobile)/, name: 'iPad' },
            { pattern: /Android/, name: 'Android' },
            { pattern: /Mac/, name: 'Mac' },
            { pattern: /Windows/, name: 'Windows' },
        ].find(({ pattern }) => pattern.test(ua))?.name;

        return browser && os
            ? t(':browser on :device', { browser, device: os })
            : (browser ?? os ?? '');
    });

    const [showForm, setShowForm] = useState(false);
    const [hasOpenedForm, setHasOpenedForm] = useState(false);
    const { register, isLoading, error, errorInstance, isSupported } =
        usePasskeyRegister({
            onSuccess: () => {
                setName('');
                setShowForm(false);
                onSuccess();
            },
        });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!name.trim()) {
            return;
        }

        await register(name);
    };

    const errorMessage =
        error &&
        (errorInstance instanceof InvalidDomainError ||
        technicalPasskeyError.test(error)
            ? t('Unable to add passkey. Please try again.')
            : t(error));

    const handleOpen = () => {
        setShowForm(true);
        setHasOpenedForm(true);
    };

    const handleCancel = () => {
        setShowForm(false);
        setName('');
    };

    if (!isSupported) {
        return (
            <div className="text-sm text-muted-foreground">
                {t('Passkeys are not supported in this browser.')}
            </div>
        );
    }

    if (!showForm) {
        return (
            <Button
                variant="outline"
                onClick={handleOpen}
                autoFocus={hasOpenedForm}
            >
                {t('Add passkey')}
            </Button>
        );
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-lg border border-border bg-muted/50 p-4"
        >
            <div className="grid gap-2">
                <Label htmlFor="passkey-name">{t('Passkey name')}</Label>
                <Input
                    id="passkey-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('e.g., MacBook Pro, iPhone')}
                    dir={name ? 'auto' : undefined}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={
                        error
                            ? 'passkey-name-hint passkey-name-error'
                            : 'passkey-name-hint'
                    }
                    autoFocus
                />
                <p
                    id="passkey-name-hint"
                    className="text-xs text-muted-foreground"
                >
                    {t('A name helps you identify this passkey later.')}
                </p>
                <InputError
                    id="passkey-name-error"
                    role="alert"
                    message={errorMessage ?? undefined}
                />
            </div>

            <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={isLoading || !name.trim()}>
                    {isLoading ? t('Registering...') : t('Register passkey')}
                </Button>
                <Button type="button" variant="ghost" onClick={handleCancel}>
                    {t('Cancel')}
                </Button>
            </div>
        </form>
    );
}
