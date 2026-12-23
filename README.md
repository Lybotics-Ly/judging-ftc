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

| Role        | Can do                                                                                                                |
| ----------- | --------------------------------------------------------------------------------------------------------------------- |
| Judge       | Score the awards they are assigned to                                                                                 |
| Admin       | Manage the events they are added to, and judge accounts. Rankings and winners also need "Can deliberate" on the event |
| Super admin | Everything                                                                                                            |

## Running an event

1. A super admin creates the event and adds its people.
2. Add awards from templates, then assign judges to them.
3. Set the event status to **Judging**. Judges can only score in this status.
4. Compare rankings, choose winners, then lock and finalize each award.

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
