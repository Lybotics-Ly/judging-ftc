import { Form, Head } from '@inertiajs/react';
import { useState } from 'react';
import Heading from '@/components/heading';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { destroy, edit } from '@/routes/data';
import { t } from '@/lib/i18n';

type Counts = { events: number; teams: number; accounts: number };

export default function Data({ counts }: { counts: Counts }) {
    return (
        <>
            <Head title={t('Reset data')} />

            <h1 className="sr-only">{t('Reset data')}</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title={t('Reset data')}
                    description={t('Start again with an empty app')}
                />
                <dl className="grid grid-cols-3 gap-4">
                    <Count label={t('Events')} value={counts.events} />
                    <Count label={t('Teams')} value={counts.teams} />
                    <Count
                        label={t('Judges, assistants and admins')}
                        value={counts.accounts}
                    />
                </dl>
                <div className="space-y-2 text-sm">
                    <p>
                        <strong className="font-medium">{t('Deleted:')}</strong>{' '}
                        {t(
                            'all events, teams, awards, scores, winners and comments, and every judge and admin account.',
                        )}
                    </p>
                    <p>
                        <strong className="font-medium">{t('Kept:')}</strong>{' '}
                        {t('super admin accounts and award templates.')}
                    </p>
                </div>
                <ResetDialog />
            </div>
        </>
    );
}

function Count({ label, value }: { label: string; value: number }) {
    return (
        <div className="flex flex-col justify-between rounded-lg border p-3">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-xl font-semibold tabular-nums">{value}</dd>
        </div>
    );
}

function ResetDialog() {
    const [confirmation, setConfirmation] = useState('');

    return (
        <Dialog onOpenChange={() => setConfirmation('')}>
            <DialogTrigger asChild>
                <Button variant="destructive">{t('Reset everything')}</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('Reset everything?')}</DialogTitle>
                    <DialogDescription>
                        {t(
                            'This cannot be undone. Scores that judges have not synced yet are lost too.',
                        )}
                    </DialogDescription>
                </DialogHeader>
                <Form
                    {...destroy.form()}
                    resetOnError={['password']}
                    className="space-y-4"
                >
                    {({ processing, errors }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="confirmation">
                                    {t('Type RESET to confirm')}
                                </Label>
                                <Input
                                    id="confirmation"
                                    name="confirmation"
                                    autoComplete="off"
                                    value={confirmation}
                                    onChange={(event) =>
                                        setConfirmation(event.target.value)
                                    }
                                />
                                <InputError message={errors.confirmation} />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="password">
                                    {t('Your password')}
                                </Label>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    autoComplete="current-password"
                                    required
                                />
                                <InputError message={errors.password} />
                            </div>
                            <DialogFooter>
                                <DialogClose asChild>
                                    <Button type="button" variant="outline">
                                        {t('Cancel')}
                                    </Button>
                                </DialogClose>
                                <Button
                                    variant="destructive"
                                    disabled={
                                        confirmation !== 'RESET' || processing
                                    }
                                >
                                    {t('Reset everything')}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}

Data.layout = {
    breadcrumbs: [{ title: t('Reset data'), href: edit() }],
};
