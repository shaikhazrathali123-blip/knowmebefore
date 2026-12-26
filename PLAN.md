# Know Me First: app plan

Status: all 6 steps are built and run on this computer. It is not online yet: part 10 lists what must happen first. Written 25 December 2026, updated 27 December 2026.
"Know Me First" is a working name.

## 1. The idea

A dating app where nobody has to post a photo.

**Everyone is checked as a real person, but nobody sees a face until both people want to.**

**The app is open only on Thursday and Friday. People match and talk for two days, then go on a real date.**

People match on interests and answers. Many people, especially women, do not want their photos public. This app is for them.

The main risk is that an app without photos can feel empty. The answers on each card, the swiping and the Reveal are there to keep people curious.

## 2. How it works for a user

1. **Sign in** with Google and confirm they are 18 or older.
2. **Face scan.** Look at the camera, blink, turn the head. They get a "Real person" badge.
3. **Make a profile.** First name or nickname, age, city, who they want to meet, 5 interests and 3 fun questions.
4. **Get a card.** Their newest answer to the daily question is large, in the red speech bubble that points to their name. Until they answer one, their first profile answer is there. Their city, their profile answers and five interests are under it. There is no photo and no drawing.
5. **Swipe.** Right to like, left to pass. Interests they share are in cherry red. The last swipe can be taken back.
6. **Match.** If both like each other, both see the match. A like alone stays secret.
7. **Chat.** The chat opens with the other person's answers in view, so the first message is never just "hi".
8. **Unlock more by talking** (see below).
9. **Plan a date.** In the chat, one person suggests a day, a time and a public place. The other says yes or no.

### Open on Thursday and Friday

- Open from Thursday 12 am to Friday midnight, India time. The days are set in `src/lib/week.ts`.
- On the other days people see a countdown, their matches and their date plans. Swiping and chat are closed.
- Some things never close: the daily question, signing up, editing the card, answering or cancelling a date, block, report, taking a photo back and deleting the account.
- A date can be from today up to Sunday. Both people can cancel it at any time.

### What unlocks in a chat

| When | What opens |
|---|---|
| They match | Text chat |
| Both have sent 20 messages | Voice notes |
| Both have written on 2 different days, such as Thursday and Friday | Reveal button |

### How Reveal works

- The button appears for both people at the same time.
- Each person's choice is private. Pressing it does not alert the other person.
- Pressing it means adding one photo, which stays hidden. Photos open only when **both** have done this.
- If only one presses it, nothing is shown and the chat carries on as normal.
- Users can take back their choice until the photos open. After that they can still remove their photo, which closes both.
- Photos are not checked against the face scan yet. The app says so next to the open photo.
- The app must warn users that the other person could screenshot a photo.

### The daily question

One question for everyone, every day of the week, for example "What would you do with a free Monday?". It changes at 9 pm. The answer goes on the red part of the person's card. On the open days, users who answered also see answers from people they may like.

- Every answered card is kept in the person's profile (Me). Only they can see the older ones. Others see the newest.

- The question stays until 9 pm the next day. The times are for India.
- There are 28 questions, asked in order and then again from the start. Add more before launch.
- An answer can be changed. Phone numbers, emails and links are refused.
- Each answer has a Like button. A like stays secret until both people like each other.

### Notifications

- Off until the person turns them on, with one switch for matches, messages and date plans, and one for the 9 pm question.
- They never show a name or any words from a chat, because others may see the phone.
- A like alone, or one person being ready for Reveal, never sends one. That would give the secret away.
- Nothing is sent while the app is open. Signing out stops them on that phone.
- On an iPhone, the app must first be added to the Home Screen.

## 3. Screens

1. Welcome and sign in
2. Age check and rules
3. Face scan
4. Interests and questions
5. Swipe
6. It's a match
7. Me: my card, edit profile, delete account
8. Matches and chats
9. Chat, with unlock progress and Reveal
10. Daily question, and all my answered cards
11. Blocked people
12. Admin: reports and bans
13. Closed days: countdown, matches and dates

### Look and colours

The app is light everywhere: **light cream with cherry red**, with a premium, shiny finish.

| Use | Colour | Code |
|---|---|---|
| Page background | Light cream | `#FFF8EC` |
| Cards and chat bubbles from the other person | Warm white | `#FFFDF8` |
| Lines and borders | Deep cream | `#F0E2CC` |
| Main buttons, likes, my chat bubbles, active tab | Cherry red | `#D2042D` |
| Button when pressed | Dark cherry | `#A30323` |
| Soft highlights and interest tags | Light cherry | `#FBE1E2` |
| Main text | Dark cherry brown | `#2B1416` |
| Smaller, quieter text | Soft brown | `#7A5C58` |
| "Real person" badge and success | Green | `#2F7D4F` |

- Cream covers most of the screen. Cherry red is kept for the things people should press.
- Text on cherry red is white.
- Because red is the main colour, errors always have an icon and clear words, not just red text.
- **Card:** one clean white card with text and icons only. The cherry red speech bubble is the only strong colour on it. No drawings, photos, orbs or borders.
- **Buttons:** a smooth cherry red gradient with a soft glow.
- **Background:** cream with a soft, warm glow in the corners.
- **Lettering:** Urbanist, clean and modern, with Mukta for Hindi. No old-style letters, drawings or borders.

## 4. Face scan

| | Demo | Launch |
|---|---|---|
| Tool | MediaPipe, in the browser | Paid liveness service, such as AWS Face Liveness |
| Cost | Free | Paid |
| Strength | Can be fooled | Much harder to fool |

- The scan shows that a live person is there. It does **not** prove their age or name.
- Ask for clear consent before the camera opens.
- Save only that they agreed and passed, the dates, and which kind of scan it was. Do not keep the video or face data.
- Because face data is not kept, a banned person could return with a different Google account. Phone number checks can reduce this later.

- **Before launch, the paid service must replace the free scan.** The free one runs on the person's own phone, so someone with technical skill can cheat it. Everyone who passed the free scan is marked, so they can be asked to scan again.

## 5. Matching

First remove anyone already swiped, or who does not fit on age or who each person wants to meet or is blocked by either side. Then score the rest:

| Reason | Points |
|---|---|
| Shared interests | 10 each, up to 50 |
| Same city | 25 |
| Already likes you | 15 |
| Close in age | up to 10 |

The best fits come first in the swipe pile. These points are a starting guess, to be changed once real people use the app.

## 6. Technology

| Part | Choice |
|---|---|
| App and backend | Next.js with API routes, installable as a PWA |
| Database | MongoDB Atlas |
| Sign in | Google |
| Live chat | A live line from our own server (Server-Sent Events), so no extra chat library is needed. It works for one server; more than one would need a shared service such as Redis |
| Notifications | Web Push, through the browser makers' own services. The text is encrypted on the way |
| Hosting | One normal Node server, which suits live chat better than Vercel |
| Photos and voice notes | Kept in our own database. Every time one is opened, the server checks again that the person may see it, so an old link stops working after a block or a take back. With many users, move them to private file storage |

### Database collections

| Collection | What it holds |
|---|---|
| `users` | Profile, age, city, preferences, interests, scan passed and date |
| `answers` | Replies to the profile questions |
| `nightAnswers` | Answered cards: the daily question and the reply, one a day for each person. The list of questions is in the code |
| `pushes` | Phones and browsers that want notifications |
| `limits` | How many likes and messages were sent today, under a scrambled name. Removed after two days |
| `settings` | The app's notification keys, and the last night the question was sent |
| `swipes` | Who liked or passed whom, and when |
| `matches` | The two people, start date, the days they talked, and their date plan |
| `messages` | Text for each match, and the answer it replies to. Voice notes point to `files` |
| `reveals` | Who is ready in which chat. Two of these open both photos |
| `files` | Voice notes and photos. Those in a safety report are kept as proof |
| `blocks` | Who blocked whom |
| `reports` | Reason, note, the profile at that time, the last 50 messages, status and what the admin did. Kept even if an account is deleted |

The server must check every unlock and every chat permission. Hiding a button on the screen is not enough.

## 7. Safety, from day one

- Block and report in every chat and on every profile.
- A blocked person disappears for both people at once.
- Never show exact location, only the city.
- Never show full name or email.
- Daily limits against spam. In the first 7 days: 20 likes and 200 messages a day. After that: 50 likes and 1,000 messages. Passing is free. The count belongs to the sign-in, so deleting the account does not reset it.
- Next to every date plan: meet in a busy public place, tell a friend, and travel on your own.
- Warn users who are asked for money, codes or bank details.
- Someone must read reports every day after launch. The admin page shows the open ones, with possible under-18 reports first.
- A ban closes the account and hides the person from everyone. The account is kept, so the same Google account cannot start again. An admin can undo a ban.
- Admins see only chats that were reported, never others.
- Users can delete their account and data themselves.
- Before launch, get legal advice on privacy law, face scan consent and the age check.

## 8. Build order

| Step | What gets built | Done when |
|---|---|---|
| 1 (built) | Sign in, 18+ check, interests, questions, card | A new user can make a profile and see their card |
| 2 (built, free version) | Face scan and badge | Only scanned users can enter the app |
| 3 (built) | Swiping, likes and matches | Two test users can match |
| 4 (built) | Live chat, block and report | Messages arrive instantly and blocking works |
| 5 (built) | Voice notes and Reveal | Photos open only after both people agree |
| 6 (built) | Nightly question, notifications, admin page | The question goes out at 9 pm and reports can be handled |

Steps 1 to 6 can be tried on one computer with made-up test users. Use the paid face scan and a real server only when going online.

## 9. Launch and money

- **Start small.** One city or a few colleges. 500 people in one place is better than 5,000 spread across India.
- **Watch these numbers:** how many matches lead to a chat, how many chats reach Reveal, how many people return after 7 days, and how many reports come in.
- **Earn later.** Charge for extras such as more take-backs or special card colours. Never charge for safety features.

## 10. Before going online

1. Get an https address and a server that is always on. Google sign in and MongoDB Atlas already work on this computer.
2. Put the admins' Google emails in `ADMIN_EMAILS`.
3. Test on real phones: camera, microphone, photos and notifications. So far these were only tested with stand-ins.
4. Replace the free face scan with the paid one (part 4).
5. Get legal advice (part 7).

## 11. Still to decide

1. **Name.** Ideas: Know Me First, Pehle Baat, Unseen, Dil First. None have been checked for availability.
2. **First city or college.**
3. **Languages.** English only, or Hindi too?
4. **Age check.** Is a stated date of birth enough for the demo, and which service should be used at launch?
