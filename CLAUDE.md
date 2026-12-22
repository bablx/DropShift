# Odd jobs app (working name: ekdin)

A mobile app for India where anyone with a small skill gets hired nearby for a few hours or a day. Think Uber or Rapido matching, dating-app swiping, and Blinkit speed. It covers every small skill, not one trade. No degrees needed.

Read `docs/SPEC.md` for what to build and `docs/BUILD_PLAN.md` for the order. The screens are in `design/`.

## Working with the project owner

- Assume they are new to coding. Explain in plain words and give one step at a time.
- Do the setup yourself. When they must do something (make an account, paste a key), say exactly where to click.
- Work through one milestone at a time. At the end of each, run the app, check it, and tell them how to see it.
- Ask before: spending money, adding a paid service, deleting data, or deciding anything under "Open decisions" in the spec.
- Commit to git after each working step.

## Stack

These are suggested defaults. If you see a strong reason to change one, explain it and ask first.

- Expo (React Native) with TypeScript and Expo Router. One codebase for Android, iPhone and browser preview.
- Supabase for the database (Postgres with PostGIS), phone sign-in, realtime updates and photo storage.
- Check current docs for versions and setup commands. Don't rely on memory.

## Design rules

- Match `design/pictures/` closely. Exact sizes, colours, text and drawings are in `design/screens/*.dc.html`.
- Those files come from a design canvas and do not run by themselves. Treat them as reference and rebuild them as native components. Don't copy their script code as app architecture.
- Fonts: Baloo 2 for headings, numbers and buttons. Mukta for everything else.
- Colours: pink `#d40f66`, yellow `#ffd02b`, blue `#2447d8`, ink `#21061a`, worker background `#2c0a24`, worker chip `#4b2540`, pale pink `#f4e6ee`, soft pink `#ff9cc4`.
- Owner screens are white and pink. Worker screens are dark plum and yellow.
- Touch targets are at least 44 px. Every swipe or slide also has a button that does the same thing.
- Screens are drawn at 390 x 844. They must also fit small Android phones and scroll when the keyboard is open.

## Safety and data rules

- Users must be 18 or over. Enforce it on the server, not only in the form.
- Turn on row level security for every table. Never ship a service key in the app.
- Keep keys in `.env`, and keep `.env` out of git.
- Show a worker's exact location only to the owner who hired them, and only from acceptance until arrival.
- Show phone numbers only after a match.
- Calculate pay on the server.
- Accepting a job must be atomic, so two workers can never win the same one.
