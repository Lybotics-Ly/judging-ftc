import { Trophy } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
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
import { exportFtcLive } from '@/routes/deliberation';
import type { AwardSummary } from '@/types';
import { formatList, t } from '@/lib/i18n';

export function FtcLiveExport({
    eventId,
    awards,
}: {
    eventId: number;
    awards: AwardSummary[];
}) {
    const matched = awards.filter((award) => award.ftc_live_places > 0);
    const included = matched.filter((award) =>
        award.winners.some(({ level }) => level <= award.ftc_live_places),
    );
    const notFinal = included.filter((award) => !award.is_finalized);
    const withoutWinner = matched.filter((award) => !included.includes(award));
    const withoutComment = included.flatMap((award) =>
        award.winners
            .filter(
                ({ level, comment }) =>
                    level <= award.ftc_live_places && !comment,
            )
            .map(({ team_number }) =>
                t(':award (#:number)', {
                    award: t(award.name),
                    number: team_number,
                }),
            ),
    );
    const unmatched = awards.filter((award) => award.ftc_live_places === 0);
    const extraPlaces = matched.flatMap((award) =>
        award.winners
            .filter(({ level }) => level > award.ftc_live_places)
            .map(({ level, team_number }) =>
                t(':award place :level (#:number)', {
                    award: t(award.name),
                    level,
                    number: team_number,
                }),
            ),
    );

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button>
                    <Trophy />
                    {t('Export for FTC Live')}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{t('Export awards for FTC Live')}</DialogTitle>
                    <DialogDescription>
                        {t(
                            'Downloads a file with the winners. In FTC Live, open Awards Manager and choose Import/Export.',
                        )}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 text-sm">
                    {included.length === 0 && (
                        <p className="font-medium">
                            {t('No award can be exported yet.')}
                        </p>
                    )}
                    <NameList
                        title={t('In the file')}
                        names={names(included)}
                    />
                    <NameList
                        title={t('In the file, but not finalized yet')}
                        names={names(notFinal)}
                    />
                    <NameList
                        title={t("In the file, without a Judges' Comment")}
                        names={withoutComment}
                    />
                    <NameList
                        title={t('Left out: no winner yet')}
                        names={names(withoutWinner)}
                    />
                    <NameList
                        title={t(
                            'Left out: FTC Live has no such place for this event size',
                        )}
                        names={extraPlaces}
                    />
                    <NameList
                        title={t('Left out: no matching FTC Live award')}
                        names={names(unmatched)}
                    />
                    <p className="text-muted-foreground">
                        {t(
                            "Every winning team must already be in the FTC Live event. FTC Live asks before it replaces a different winner. Judges' Comments in this file replace the ones in FTC Live, and a missing comment clears the one there.",
                        )}
                    </p>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">{t('Cancel')}</Button>
                    </DialogClose>
                    {included.length > 0 && (
                        <DialogClose asChild>
                            <a
                                href={exportFtcLive.url(eventId)}
                                className={buttonVariants()}
                            >
                                {t('Download file')}
                            </a>
                        </DialogClose>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function names(awards: AwardSummary[]): string[] {
    return awards.map((award) => t(award.name));
}

function NameList({ title, names }: { title: string; names: string[] }) {
    return (
        names.length > 0 && (
            <div>
                <h3 className="font-medium">
                    {title} <bdi>({names.length})</bdi>
                </h3>
                <p className="wrap-anywhere text-muted-foreground">
                    {formatList(names.map((name) => `\u2068${name}\u2069`))}
                </p>
            </div>
        )
    );
}
