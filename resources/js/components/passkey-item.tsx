import { KeyRound, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ToneBadge } from '@/components/tone-badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import type { Passkey } from '@/types/auth';
import { t } from '@/lib/i18n';

type Props = {
    passkey: Passkey;
    onDelete: (id: number, onFinish: () => void) => void;
};

export default function PasskeyItem({ passkey, onDelete }: Props) {
    const [isDeleting, setIsDeleting] = useState(false);
    const nameId = `passkey-${passkey.id}-name`;

    const handleDelete = () => {
        setIsDeleting(true);
        onDelete(passkey.id, () => setIsDeleting(false));
    };

    return (
        <li className="flex items-center justify-between gap-2 border-b p-4 last:border-b-0">
            <div className="flex min-w-0 items-center gap-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted">
                    <KeyRound className="size-5 text-muted-foreground" />
                </div>
                <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <bdi
                            id={nameId}
                            className="font-medium tracking-tight wrap-anywhere"
                        >
                            {passkey.name}
                        </bdi>
                        {passkey.authenticator && (
                            <ToneBadge tone="neutral">
                                <bdi>{passkey.authenticator}</bdi>
                            </ToneBadge>
                        )}
                    </div>
                    <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                        <span>
                            {t('Added :time', {
                                time: passkey.created_at_diff,
                            })}
                        </span>
                        {passkey.last_used_at_diff && (
                            <span>
                                {t('Last used :time', {
                                    time: passkey.last_used_at_diff,
                                })}
                            </span>
                        )}
                    </p>
                </div>
            </div>

            <ConfirmDialog
                trigger={
                    <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive-foreground hover:bg-destructive/10 hover:text-destructive-foreground"
                        disabled={isDeleting}
                        aria-label={
                            isDeleting ? t('Removing...') : t('Remove passkey')
                        }
                        aria-describedby={nameId}
                    >
                        {isDeleting ? <Spinner /> : <Trash2 />}
                    </Button>
                }
                title={t('Remove passkey')}
                description={t(
                    'Are you sure you want to remove the ":name" passkey? You will no longer be able to use it to sign in.',
                    { name: `\u2068${passkey.name}\u2069` },
                )}
                confirmLabel={t('Remove passkey')}
                destructive
                onConfirm={handleDelete}
            />
        </li>
    );
}
