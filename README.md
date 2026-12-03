# Onward

Version 1 of a mobile web app for adults who are newly disabled wheelchair users. Answer five short questions (the last, your name for the greeting, is optional) and get a personal plan of what to do next.

## What's in version 1
- **My plan:** steps for your situation, sorted into five big blocks: Now, Soon, Later, Waiting and Done. Tap a block to see its steps as rows; tap a step for its page with status, dates, who's helping, contacts, phone, reference numbers and notes. Also: Appointments, My questions, and a Timeline of the same steps.
- **Care team:** everyone helping with your care, one page per person with contact details and every appointment with them.
- **Find care:** rehab hospitals, wheelchair clinics, specialists and more near a zip code, from the national NPI registry (National Library of Medicine Clinical Tables API, no key needed).
- **Resources:** trusted organizations filtered to your condition and situation; the core topics first, the rest under "More topics."
- **Answers:** 125 common questions with plain answers, searchable (in `faq.js`).
- **Family & helpers:** sign in with an email code and invite family to see and update the same plan from their own phones.
- **More tools (under Me):** timeline, equipment tracker, medicine lookup, "How it all connects" map, urgent warning signs.

## Files
All files sit flat in the repo root. `data.js` holds every step, resource and equipment suggestion. `faq.js` holds the questions and answers. `zips0-9.json` and `zip3index.json` are offline zip-code locations for distances.

## Publish
Upload everything to the GitHub repo `onward`, then Settings > Pages > deploy from the main branch: https://mightywaters.github.io/onward/
When you change files, bump `VERSION` in `sw.js` so installed copies update.
If `board.js` is still in your repo from an earlier version, delete it; it is no longer used.

## Turn on family sharing (Supabase, free to start)
Until this is done, the app works fully on one phone and Family & helpers says "not set up yet."

1. Create a free account at https://supabase.com and click **New project** (name it `onward`). Save the database password somewhere safe.
2. Open **SQL Editor > New query**, paste everything from `supabase-setup.sql`, and click **Run**.
3. Open **Authentication > Sign In / Providers > Email** and make sure Email is enabled.
4. Open **Authentication > Emails > Magic Link** and replace the message with a code, for example:
   `<h2>Your Onward code</h2><p>Enter this code in Onward: <b>{{ .Token }}</b></p><p>It expires in 1 hour.</p>`
   (Do the same for **Confirm signup**.) This makes Supabase send a 6-digit code instead of a link.
5. Open **Authentication > URL Configuration** and set Site URL to `https://mightywaters.github.io/onward/`.
6. Open **Project Settings > API**. Copy the **Project URL** and the **anon public** key into `config.js`, then upload `config.js` to GitHub.

Supabase's built-in email service only sends a few emails per hour. Before launch, connect your own email sender under **Authentication > Emails > SMTP Settings** (for example Resend or Postmark).

### How sharing works
- The wheelchair user signs in first; their plan becomes the shared plan (they are the owner).
- They tap **Invite someone**; each invite link works once and expires in 7 days.
- Every phone keeps a copy and works offline. Each step, person and appointment carries its own change time, so different people can edit different things at once; if two people change the same thing, the later change wins.
- The owner can remove helpers. A removed helper's phone clears the plan on its next sync.
- **Delete my account** removes the account and the owner's shared plan from the database.

### Privacy before launch
Storing health details on a server brings Onward under the FTC Health Breach Notification Rule. The Privacy screen in the app is a draft; have a lawyer who knows health apps review it before public launch, and don't add analytics or ad tools that receive health details.


## Look: Charcoal and Curb Gold (Dec 2026)
White cards on a Charcoal page (#232326). ONE Curb Gold card (#FFE674) per screen marks the next step or the selected answer; every other card is white. Gold is never used as text or a thin line on white. Other colors have one job each: Done Green #23784C (checkmarks), Link Blue #2C6FA8 (links), Alert Red #B8323B (warnings). Text is Ink #17171A on cards; Slate #5B5E66 for quiet text.
Type: Atkinson Hyperlegible Next (Braille Institute), bundled as ahn-400.woff2 and ahn-700.woff2 so it works offline. Sentence case; capitals only for NOW, SOON, LATER, WAITING, DONE. Controls are at least 56 points.
The Disability Pride Flag band appears only on the icon, the welcome screen and the Done page. Me > Page color switches between Charcoal and Light (Mist #F3F1EC page). The screens are in pages13.js; the colors are in the last CSS block of index.html.

App icon: the 55.3 geometric rider at full size on sand (#F2EBDD): ink-black rider and wheel, gold (#E8B400) seat back and footrest, link-blue (#2C6FA8) seat and hub.
