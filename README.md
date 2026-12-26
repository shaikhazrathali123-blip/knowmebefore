# Know Me First

A dating app where people meet your interests before your face. The full plan is in [PLAN.md](PLAN.md).

## Run it on this computer

```powershell
npm run dev
```

Then open http://localhost:3200. It starts its own MongoDB (port 27018, data in `.data/db`), so nothing else is needed.
Use **Test account** on the first page: type any name to make a person. The same name opens the same person again.
24 made-up people are there to swipe. About half of them like you back, so you can see a match. They also answer in chat by themselves.
In a chat, tap the row under the name and choose **Open both now** to try voice notes and Reveal without waiting for the second day.
To chat between two people, open one test account here and another in a private window.
They are only in the database on this computer, never in Atlas, and a real build hides them.
Open **Question** for the daily question. Your answer goes on the red part of your card, and every answered card is kept in **Me**. A few made-up people have already answered it.
Name a test account `admin` to open the reports page at http://localhost:3200/admin.
To try notifications, turn on **The 9 pm question** in **Me** and press **Send me one now**.
Test accounts have no password and exist only with `npm run dev`, never in a real build.

## Turn on Google sign in and MongoDB Atlas

Copy `.env.example` to `.env.local`, fill it in as its notes say, and start the app again.

For the admin page, put your Google email in `ADMIN_EMAILS` in the same file.

## Check it still works

With the app running:

```powershell
npm run check
```

It stops by itself when `.env.local` points at a real database.
It checks date plans, daily limits, sign-up, swiping, matching, chat, voice, Reveal, block, report, 9 pm question, notification and admin rules with its own test accounts and removes them after. It is for the database on this computer, not Atlas.

## Put it online

Read part 10 of the plan first. The app needs **one** normal Node 24 server that is always on. Vercel and other serverless hosts do not fit, because live chat and the 9 pm timer need a server that keeps running.

1. On the server, set `MONGODB_URI`, `APP_URL` (your https address), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `ADMIN_EMAILS`. Never upload `.env.local`.
2. In Google, add the redirect address `https://your-site.com/api/auth/google/callback`.
3. In Atlas, allow the server's IP address under Network Access.
4. Run `npm ci`, then `npm run build`, then `npm start`. It uses the port in `PORT`, or 3000.
5. Start only one copy of the app.

## The face scan

The camera needs `localhost` or an https address, so it does not open on a phone at `http://192.168...`.
`npm run dev` puts the scan's files in `public/mediapipe`; the first time it gets a 3.6 MB face model from Google.
The scan runs on the person's device. The free version keeps out simple fakes, not skilled ones: see part 4 of the plan.

## Where things are

| Folder | What is there |
|---|---|
| `src/lib/content.ts` | Interests (with their icon colours) and questions: change the lists here |
| `src/components/interest-icon.tsx` | The icon for each interest |
| `src/components/person-card.tsx` | The card people swipe |
| `src/components/reply-sheet.tsx` | Liking with a reply: one line about what someone said |
| `src/components/first-answer.tsx` | The card visitors write on before they join |
| `video/film.html` | The launch film. `node scripts/make-video.mjs` makes the videos in `public` from it (needs Chrome and ffmpeg) |
| `video/music.mjs` | The music of the film |
| `scripts/make-voice.py` | Records the film's voice with Kokoro. Then `node scripts/make-video.mjs sound` puts it on both films |
| `src/components/deck.tsx` | Swiping, take back and the match box |
| `src/lib/chat.ts` | Chat, block and the rules for who may read what |
| `src/lib/unlock.ts` | When voice notes and Reveal open: change the numbers here and in `src/components/reveal.tsx` |
| `src/lib/reveal.ts` | How both photos open together |
| `src/lib/live.ts` | Sends new messages to open screens at once |
| `src/components/chat.tsx` | The chat screen |
| `src/lib/dates.ts` | The days and times people can choose for a date |
| `src/lib/limits.ts` | Daily limits on likes and messages: change the numbers here |
| `src/lib/plan.ts` | Date plans |
| `src/lib/night.ts` | The daily questions: change the list here. Also the answered cards |
| `src/components/answer-card.tsx` | One answered question as a red card |
| `src/lib/push.ts` | Notifications, and the timer that sends the question |
| `src/lib/admin.ts` | Who is an admin, reports and bans |
| `src/lib/people.ts` | Who sees whom, and how matches are made |
| `scripts/demo-people.mjs` | The 24 made-up people: change them here |
| `src/lib/liveness.ts` | The rules of the face scan |
| `src/app/globals.css` | The cream and cherry red theme |
| `src/app/api` | The backend |
