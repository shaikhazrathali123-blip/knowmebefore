import { IconBan, IconCalendarHeart, IconClock, IconEyeHeart, IconMapPin, IconMicrophone, IconMoodSmile, IconUserShield } from "@tabler/icons-react";
import { redirect } from "next/navigation";
import type { CardPerson } from "@/components/person-card";
import { TryDeck } from "@/components/try-deck";
import { ErrorNote, TestLogin } from "@/components/ui";
import { AtChange, Countdown, DaySwitch } from "@/components/week";
import { currentUser, googleReady, siteOpen, stepOf, testLoginOn } from "@/lib/auth";
import { closesAt, nextOpening, weekDay } from "@/lib/week";

const EXAMPLES: CardPerson[] = [
  { name: "Chai first", interests: ["chai", "festivals", "books"], quotes: [{ question: "A silly opinion you will always defend?", text: "Kachori is a full meal" }, { question: "A small thing that makes your day?", text: "The first sip, before anyone talks" }] },
  { name: "Window seat", interests: ["trains", "books", "songs"], quotes: [{ question: "A place you want to go back to?", text: "Any train at sunset" }, { question: "What does a perfect rainy evening look like?", text: "Window open, phone off" }] },
  { name: "Up at 1 am", interests: ["guitar", "drives", "songs"], quotes: [{ question: "What are you oddly good at?", text: "Guessing a song in two seconds" }, { question: "What do you talk about too much?", text: "The one concert I missed" }] },
  { name: "Cat person", interests: ["cats", "books", "chai"], quotes: [{ question: "What are you oddly good at?", text: "Making any cat trust me in five minutes" }, { question: "A small thing that makes your day?", text: "The last seat on the bus" }] },
];

const WEEK = [
  { days: ["Thu", "Fri"], from: 0, title: "Match and talk", text: "The app is open. Swipe, match and chat until Friday midnight.", kind: "on" },
  { days: ["Sat", "Sun"], from: 2, title: "Go on the date", text: "You planned it in the chat: a day, a time and a public place.", kind: "date" },
  { days: ["Mon", "Tue", "Wed"], from: 4, title: "Closed", text: "Nothing to scroll and nobody to answer. See you on Thursday.", kind: "off" },
];

const ERRORS: Record<string, string> = {
  google: "Google sign in did not work. Please try again.",
  database: "We cannot reach our database right now. Please try again in a few minutes.",
  "google-off": "Google sign in is not set up yet.",
};

const Join = () => (googleReady() ? <a className="main" href="/api/auth/google">Continue with Google</a> : testLoginOn() ? null : <p className="hint">Sign in is not open yet.</p>);

export default async function Welcome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await currentUser();
  if (user) redirect(stepOf(user));
  const { error } = await searchParams;
  const open = await siteOpen();
  const today = weekDay();
  const left = <Countdown to={nextOpening()} now={Date.now()} />;
  return (
    <main className="landing">
      <header><span className="brand">Know Me First</span>{googleReady() && <a className="quiet" href="/api/auth/google">Sign in</a>}</header>

      <section className="hero">
        <div className="words">
          <h1><span>Meet on Thursday. </span><span>Date by Sunday.</span></h1>
          <p className="lead">A dating app with no photos on the cards. You swipe on what people say, talk for two days, then meet for real.</p>
          <ErrorNote>{error && (ERRORS[error] ?? ERRORS.google)}</ErrorNote>
          <div className="join"><Join /><p className="open-now"><IconClock size={20} aria-hidden="true" />{open ? "Open now, until Friday midnight" : <span>Opens in {left}. Make your card now.</span>}</p></div>
          <p className="hint">Free. Only for people who are 18 or older.</p>
          {testLoginOn() && <><TestLogin /><DaySwitch open={open} /></>}
        </div>
        <TryDeck people={EXAMPLES}><Join /></TryDeck>
      </section>

      <section className="week" aria-labelledby="week">
        <h2 id="week">Two days online. The rest is your life.</h2>
        <ol>{WEEK.map((w) => (
          <li key={w.title} className={w.kind}>
            <p className="days">{w.days.map((d, i) => <span key={d} className={w.from + i === today ? "today" : ""}>{d}{w.from + i === today && <span className="sr-only"> (today)</span>}</span>)}</p>
            <h3>{w.title}</h3>
            <p>{w.text}</p>
          </li>
        ))}</ol>
      </section>

      <section className="story" aria-labelledby="story">
        <div>
          <h2 id="story">Faces come last</h2>
          <p className="lead">First you read each other. Then you hear each other. A photo opens only when you both say yes, at the same moment.</p>
          <p className="lead">If one of you is not ready, nothing opens, and the other person is never told.</p>
        </div>
        <ol className="talk-show" aria-label="An example chat">
          <li className="day">Thursday</li>
          <li className="them"><p className="say-bubble"><q>The last seat on the bus</q>Why the last seat? Explain.</p></li>
          <li className="me"><p className="say-bubble">Window, wind, and nobody behind you. Your turn.</p></li>
          <li className="step"><IconMicrophone size={22} aria-hidden="true" /><span><b>Voice notes open</b> after 20 messages each</span></li>
          <li className="day">Friday</li>
          <li className="step"><IconEyeHeart size={22} aria-hidden="true" /><span><b>Reveal opens</b> after two days of talking</span></li>
          <li className="them"><p className="say-bubble">Okay, now I have to meet you.</p></li>
          <li className="step date"><IconCalendarHeart size={22} aria-hidden="true" /><span><b>It&apos;s a date</b> Saturday, 5:00 pm, a busy cafe</span></li>
        </ol>
      </section>

      <section className="safe" aria-labelledby="safe">
        <h2 id="safe">Careful with people</h2>
        <ul>
          <li><IconMoodSmile size={28} aria-hidden="true" /><h3>A face scan to join</h3><p>Everyone blinks and turns their head for the camera. The video stays on their phone.</p></li>
          <li><IconUserShield size={28} aria-hidden="true" /><h3>Your details stay hidden</h3><p>People see the name you choose, your age and your city. Never your email.</p></li>
          <li><IconBan size={28} aria-hidden="true" /><h3>Block and report, any day</h3><p>They disappear from your app at once. This works even when the app is closed.</p></li>
          <li><IconMapPin size={28} aria-hidden="true" /><h3>Dates in public places</h3><p>Suggest a busy place, and cancel at any time if it does not feel right.</p></li>
        </ul>
      </section>

      <section className="last">
        <h2>{open ? "We are open right now" : <>Doors open in {left}</>}</h2>
        <p>{open ? "Swipe, match and talk until Friday midnight." : "Making your card takes a few minutes. Have it ready for Thursday."}</p>
        <Join />
      </section>
      <footer><span className="brand">Know Me First</span><p className="hint">Open every Thursday and Friday, India time.</p></footer>
      <AtChange at={testLoginOn() ? undefined : open ? closesAt() : nextOpening()} />
    </main>
  );
}
