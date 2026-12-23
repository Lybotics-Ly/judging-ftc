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
            .map(({ team_number }) => `${award.name} (#${team_number})`),
    );
    const unmatched = awards.filter((award) => award.ftc_live_places === 0);
    const extraPlaces = matched.flatMap((award) =>
        award.winners
            .filter(({ level }) => level > award.ftc_live_places)
            .map(
                ({ level, team_number }) =>
                    `${award.name} place ${level} (#${team_number})`,
            ),
    );

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button>
                    <Trophy />
                    Export for FTC Live
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Export awards for FTC Live</DialogTitle>
                    <DialogDescription>
                        Downloads a file with the winners. In FTC Live, open
                        Awards Manager and choose Import/Export.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 text-sm">
                    <NameList title="In the file" names={names(included)} />
                    <NameList
                        title="In the file, but not finalized yet"
                        names={names(notFinal)}
                    />
                    <NameList
                        title="In the file, without a Judges' Comment"
                        names={withoutComment}
                    />
                    <NameList
                        title="Left out: no winner yet"
                        names={names(withoutWinner)}
                    />
                    <NameList
                        title="Left out: FTC Live has no such place for this event size"
                        names={extraPlaces}
                    />
                    <NameList
                        title="Left out: no matching FTC Live award"
                        names={names(unmatched)}
                    />
                    <p className="text-muted-foreground">
                        Every winning team must already be in the FTC Live
                        event. FTC Live asks before it replaces a different
                        winner. Judges&apos; Comments in this file replace the
                        ones in FTC Live, and a missing comment clears the one
                        there.
                    </p>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    {included.length > 0 && (
                        <DialogClose asChild>
                            <a
                                href={exportFtcLive.url(eventId)}
                                className={buttonVariants()}
                            >
                                Download file
                            </a>
                        </DialogClose>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function names(awards: AwardSummary[]): string[] {
    return awards.map((award) => award.name);
}

function NameList({ title, names }: { title: string; names: string[] }) {
    return (
        names.length > 0 && (
            <div>
                <h3 className="font-medium">
                    {title} ({names.length})
                </h3>
                <p className="text-muted-foreground" dir="auto">
                    {names.join(', ')}
                </p>
            </div>
        )
    );
}
