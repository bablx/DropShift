# Build plan

Finish and show each milestone before starting the next.

## 1. Clickable app with sample data
No accounts or keys needed.
- Set up the project, fonts, colours and shared components.
- Build all nine screens and every state in them, using demo data.
- Working swipe, filters, slide to accept, live switch and custom skills.
- Use the drawn map from the design for now.
- **Done when:** both the owner and worker journeys work from start to finish, on a phone and in the browser.

## 2. Real accounts
- Supabase project, tables, row level security.
- Phone sign-in. Use test numbers during development so no SMS is paid for.
- Save owner and worker profiles. Enforce 18 or over.
- **Done when:** both types of user can sign up, close the app, and come back signed in.

## 3. Real hiring
- Post jobs, find live workers by distance, send offers with a countdown.
- Both hiring modes, plus claiming from the map.
- Updates on both phones while the app is open. (Push notifications come later: Expo Go on Android cannot receive them.)
- Test that two workers accepting together gives exactly one winner.
- **Done when:** one phone hires another.

## 4. The shift
- Real map and live location between acceptance and arrival.
- Start code, shared clock, finish, cancel.
- **Done when:** a full shift runs across two phones.

## 5. Pay and trust
- UPI link and worker confirmation.
- Ratings, shift history, shareable skill card, streak.
- Report and block, and a help contact.
- **Done when:** a finished job is paid, confirmed and rated.

## 6. Small real-world trial
- Settle the open decisions in the spec.
- Privacy policy, terms, account deletion, crash reporting.
- Test on low-cost Android phones and slow internet.
- Try it with a few shops and workers in one neighbourhood before a store launch.
