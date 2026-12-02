# Onward

Version 1 of a mobile web app for adults who are newly disabled wheelchair users. Answer four questions and get a personal checklist of what to do next.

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


## Look (the "#13" format)
Full-width color blocks for main choices in five color pairs (deep blue + sand, sky + navy, sand + deep blue, navy + sky, pale blue + navy). Long lists show the top 5 as blocks plus a See all block; full lists are white rows. Condensed capitals (Anton) only for titles of three words or fewer. The screens are in `pages13.js`.
