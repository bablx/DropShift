# What to build

## Two kinds of users

| | Signs up with | Main goal |
|---|---|---|
| Business owner | Shop name, address, hourly rate | Get someone quickly |
| Worker | Name, age, skills | Find paid work nearby |

Both sign in with a phone number and a one-time code. The design has no phone screen yet, so add one in the same style.

## Screens

| Picture | What it does |
|---|---|
| 1-start | Choose "I need someone" or "I want work" |
| 2-owner-signup | The shop board fills in live as the owner types. Can use current location |
| 3-owner-post-job | Pick or type any skill, choose start time and hours, see total pay. Then "Send the nearest person" or "Swipe and choose myself" |
| 4-owner-swipe | Swipe right to hire, left to skip, with undo. Closest people first. Filters: skill, distance, age, gender |
| 5-owner-track-pay | Live map, start code, shared work clock, pay, rate |
| 6-worker-signup | Name, age and skills fill in a live card. Workers can add their own skill |
| 7-worker-home | Live on/off switch. Jobs are bubbles on a map, and higher pay means a bigger bubble |
| 8-worker-offer | Incoming job with pay first and a countdown. Slide to accept |
| 9-worker-paid | Money received, shareable skill card, day streak |

`5-owner-track-pay` has five states and `4-owner-swipe` has filter, waiting and matched states. All of them are in the matching file in `design/screens/`.

## How hiring works

**Nearest person (urgent jobs)**
1. The owner posts a job.
2. Find workers who are live, have the skill, are free at that time, and are within range.
3. Offer it to the closest one for 30 seconds. If they decline or time out, offer it to the next.
4. If nobody nearby accepts, widen the range, then tell the owner honestly and suggest swiping.

**Swipe**
1. The owner sees matching live workers, closest first.
2. Swiping right sends that worker an offer with a 30 second countdown.
3. If they accept, it is a match. If not, the owner goes back to the cards.

**Worker picks a job from the map**
"I'm in" claims an open job. The first valid claim wins.

## Job stages

`open` > `offered` > `accepted` > `arrived` > `working` > `finished` > `paid` > `rated`

Either side can cancel before `working`. Record who cancelled and when.

- **Start code:** the worker sees a 4-digit code on arrival and shows it to the owner. The owner types it in and starts the shift. Only the owner can start the clock; the server must refuse a start from the worker. (Changed by the project owner; the pictures still show it the other way round.)
- **Clock:** both people see the same time, kept on the server.

## Suggested data

- No `profiles` table: the phone number stays in Supabase's private login table so it cannot leak, and having a shop or worker profile decides the role. One person can have both.
- `businesses`: profile_id, shop_name, address, location, hourly_rate
- `workers`: profile_id, name, date_of_birth, gender (optional), bio, photo, is_live, location, location_updated_at
- `skills`: id, name, is_custom
- `worker_skills`: worker_id, skill_id
- `jobs`: business_id, skill_id, title, start_at, hours, hourly_rate, total, location, status, start_code
- `offers`: job_id, worker_id, status, expires_at
- `shifts`: job_id, worker_id, started_at, finished_at
- `payments`: job_id, amount, status, method
- `ratings`: job_id, from_id, to_id, score

Store date of birth rather than age, so ages stay correct. Merge near-duplicate custom skills ("Tailor", "tailoring").

## Payments

For the first version, open the owner's UPI app with the amount filled in, then have the worker confirm the money arrived. The owner has no "I have paid" button: only the worker's "I've received the money" counts. The app must not say "paid" until that confirmation, because a UPI link alone does not prove payment. The app never holds money. Move to a payment provider later if commission is added.

## Sample content

Names, shops, prices, shift counts and streaks in the designs are made up. Use them only as demo data.

## Open decisions (ask the project owner)

1. **Business model (decided):** free for everyone at launch. Later the owner pays a small service fee per completed hire, on top of the worker's pay. Workers always keep 100%. A monthly plan for shops may follow. Ask before choosing a payment provider.
2. **Who can hire (decided):** anyone, for any part-time job, homes included.
3. **Gender filter:** requested by the owner and shown in the design. India's Code on Wages, 2019 bars gender discrimination in recruitment, so this needs legal advice before launch. An alternative is letting workers choose who they work for. Keep it to demo mode until decided. Get the age filter checked too.
4. **ID checks:** the design says "ID checked". Don't show that until a real check exists.
5. **Name:** the project owner chose "DropShift". Check that it is available before launch.
6. **Launch area (decided):** all of India.
7. **Languages:** English only, or Hindi and others at launch?
