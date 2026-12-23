# DropShift: odd jobs app

Steps 1 to 5 of 6 are built: sign-up, hiring, the live map, UPI payment, ratings and reports. Step 6, a small real trial, is next.

Without server keys the app runs as the sample app, with no accounts and no internet services.

## Try it now

**https://bablx.github.io/DropShift/** is the sample version, with made-up people and no real money. It works in any phone or computer browser. Type any mobile number that starts with 6 to 9. Login code `123456`, start code `4172`.

## Open the app

1. In this folder, run `npx expo start`. Keep that window open.
2. On your phone, install **Expo Go** from the Play Store or App Store.
3. Put the phone on the same Wi-Fi as the computer.
4. Scan the square code: in Expo Go on Android, or with the Camera app on iPhone.

To see it on the computer, press `w` in the same window.

## Share it with friends

Friends need Expo Go for SDK 58. This link works on any phone, even when the computer is off:

`exp://u.expo.dev/b78d7930-bde0-4b81-b378-ca187c63aec6?channel-name=preview&runtime-version=exposdk:58.0.0`

To send them your latest changes, run `npx eas-cli@latest update --channel preview --environment preview --message "What changed"`. The link stays the same.

## Real accounts

Real accounts need a free Supabase project. Until the keys are filled in, you get the sample app.

1. In the project's SQL Editor, run each file in `supabase/migrations` once, oldest first: `20261223000000_accounts.sql`, `20261224000000_hiring.sql`, `20261225000000_live_walk.sql`, `20261226000000_pay_and_trust.sql`, `20261227000000_everyone_hires.sql`, then `20261228000000_wider_range.sql`. Do this before publishing an app that needs them.
2. Switch on phone sign-in, with test numbers so no text messages are paid for. Use made-up numbers, never a real person's.
3. Put the project URL and the **publishable** key in `.env` (see `.env.example`). Never use the secret key.
4. Restart `npx expo start`.

`.env` is also read when you publish or export the app, so check it before updating a public link.

## Sample details

- Login code: `123456`. Any 10-digit mobile number that starts with 6 to 9 works.
- Start code: `4172`. The worker shows it, the owner types it in. Only the owner can start a shift.
- The work clock and the walk on the map run fast so you can try everything quickly.

## Where things are

- `src/app`: the screens
- `src/data/sample.ts`: made-up people, shops and jobs
- `src/lib/rules.ts`: the rules (closest first, 18 or over, pay), with tests beside it
- `src/state/account.tsx`: signing in and saving a profile
- `src/state/live.tsx`: real hiring. It asks the server for news every 2.5 seconds while the app is open
- `supabase/migrations`: the database and its safety rules, tested by the files in `supabase/*.test.ts`
- The service fee (0 now): `service_fee_percent` in Supabase, Table Editor, `settings`. Don't raise it before there is a way to collect it
- How far apart people are matched (10 km now): `max_km` in the same table
- Reports from users: Supabase, Table Editor, `reports`
- `src/theme.ts`: colours, fonts and the app name

Checks: `npm test`, `npm run typecheck`, `npx eslint src`
