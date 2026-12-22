# ekdin (placeholder name): odd jobs app

Step 1 of 6: a clickable app with sample data. No accounts, no internet services, no real money.

## Open the app

1. In this folder, run `npx expo start`. Keep that window open.
2. On your phone, install **Expo Go** from the Play Store or App Store.
3. Put the phone on the same Wi-Fi as the computer.
4. Scan the square code: in Expo Go on Android, or with the Camera app on iPhone.

To see it on the computer, press `w` in the same window.

## Sample details

- Login code: `123456`. Any 10-digit mobile number that starts with 6 to 9 works.
- Start code: `4172`. The worker shows it, the owner types it in. Only the owner can start a shift.
- The work clock and the walk on the map run fast so you can try everything quickly.

## Where things are

- `src/app`: the screens
- `src/data/sample.ts`: made-up people, shops and jobs
- `src/lib/rules.ts`: the rules (closest first, 18 or over, pay), with tests beside it
- `src/theme.ts`: colours, fonts and the app name

Checks: `npm test`, `npm run typecheck`, `npx eslint src`
