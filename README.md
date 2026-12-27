# FTC Judging

Judging for FIRST Tech Challenge events. Judges score teams against weighted criteria, and admins compare the rankings, choose winners and finalize awards.

Built with Laravel, Inertia, React, TypeScript and Tailwind CSS.

## Setup

```bash
composer setup
php artisan db:seed
composer dev
```

The seeder prints the demo accounts. It creates known passwords, so never run it in production. There, use `php artisan demo:add`, which adds the same demo events with a random password and prints it.

Super admins can delete all events, teams, scores and other accounts under **Settings > Reset data**.

## Roles

| Role              | Can do                                                                                                                                               |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Judge             | Score the awards they are assigned to                                                                                                                |
| Judging assistant | Run the judging queue of the events they are added to: rooms, teams and notes                                                                        |
| Admin             | Manage the events they are added to, and judge and assistant accounts. Rankings, winners and changing scores also need "Can deliberate" on the event |
| Super admin       | Everything                                                                                                                                           |

## Running an event

1. A super admin creates the event and adds its people.
2. Add awards from templates, then assign judges to them.
3. Set the event status to **Judging**. Judges can only score in this status.
4. Run the teams through the rooms on **Judging queue**.
5. Compare rankings, choose winners, then lock and finalize each award.

## Judging queue

Set the number of rooms, then send teams in. A team is waiting, in a room, done or not here. A team that comes back after being marked "Not here" joins the end of the queue. The page refreshes every 10 seconds, so several people can run it together. It needs a connection.

Notes on teams are visible to the assistants and admins of the event, not to judges.

## Changing submitted scores

Judges can edit submitted scores until the award is locked. On **Rankings > Details**, people who can deliberate can edit a judge's scores or send the sheet back with a note. A sheet that was sent back is not in the ranking until the judge submits again. The same dialog shows who changed what and when.

## Inspire Award

Judges do not score Inspire. The competition manual asks for a strong contender in a robot award (Control, Design, Innovate), a team award (Connect, Reach, Sustain) and Think, so **Rankings** orders teams by their best rank in each of the three. The panel still chooses the winners. Add it to an event with **Add awards from templates**. If the template gets criteria, it is scored like any other award.

## Exporting to FTC Live

On **All awards**, choose **Export for FTC Live** and import the file in FTC Live under Awards Manager > Import/Export. Awards are matched by code or name (`inspire`, `think`, `connect`, `innovate`, `control`, `design`, `reach`, `sustain`, `judges-choice`), using the award numbers and place limits in `app/Enums/FtcAwardType.php`. Check those against FTC Live each season, because it rejects the whole file if an award has too many places. The same limits decide which places can be awarded on **Rankings**.

Judges' Comments are written on **Rankings**, below the teams, and are part of the file.

## Offline scoring

Judges can keep scoring without internet:

- Open **Score teams** once while online. It shows "This page also works offline" when it is ready.
- Drafts and submissions are saved on the device, even if the page is closed, and sync when the internet is back.
- Each score sheet syncs on its own. If the server refuses one, for example because the award was locked, the judge sees the reason and can try again or discard it.
- Wait until judges have synced before you lock an award.

Offline scoring needs HTTPS and a production build (`npm run build`). It does not run under `npm run dev`. Rankings and admin pages need a connection.

## Languages

The app is in English and Arabic. It follows the browser language until someone picks one on the sign-in page, in the user menu or under Settings > Appearance. The choice is kept per device.

- The English text is the translation key: `t('Save team')` in React, `__('Team saved.')` in PHP. Both read `lang/ar.json`.
- For counts use `tChoice` or `trans_choice`. Arabic needs six forms: zero, one, two, 3–10, 11–99 and the rest.
- Validation messages and field names are in `lang/ar/validation.php`.
- A test fails when a text has no Arabic translation.
- The standard award templates are translated on screen. Names you type yourself are shown as typed.

## Checks

```bash
php artisan test
vendor/bin/pint --test
vendor/bin/phpstan analyse
npm run check
npm run types:check
```

## Deployment

Set `FORCE_HTTPS=true` when a proxy handles HTTPS. On the server, `deploy/deploy.sh` pulls the current branch, installs dependencies, builds, migrates and restores the previous build if a step fails.
