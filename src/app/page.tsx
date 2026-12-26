import { IconBan, IconCalendarHeart, IconClock, IconEyeHeart, IconMapPin, IconMicrophone, IconMoodSmile, IconUserShield } from "@tabler/icons-react";
import { redirect } from "next/navigation";
import { Film } from "@/components/film";
import { FirstAnswer } from "@/components/first-answer";
import type { CardPerson } from "@/components/person-card";
import { TryDeck } from "@/components/try-deck";
import { ErrorNote, TestLogin } from "@/components/ui";
import { currentUser, googleReady, stepOf, testLoginOn } from "@/lib/auth";
import { NIGHT_MAX, questionNow } from "@/lib/night";
import { nightOf } from "@/lib/night-time";

const EXAMPLES: CardPerson[] = [
  { name: "Chai first", interests: ["chai", "festivals", "books"], quotes: [{ question: "A silly opinion you will always defend?", text: "Kachori is a full meal" }, { question: "A small thing that makes your day?", text: "The first sip, before anyone talks" }] },
  { name: "Window seat", interests: ["trains", "books", "songs"], quotes: [{ question: "A place you want to go back to?", text: "Any train at sunset" }, { question: "What does a perfect rainy evening look like?", text: "Window open, phone off" }] },
  { name: "Up at 1 am", interests: ["guitar", "drives", "songs"], quotes: [{ question: "What are you oddly good at?", text: "Guessing a song in two seconds" }, { question: "What do you talk about too much?", text: "The one concert I missed" }] },
  { name: "Cat person", interests: ["cats", "books", "chai"], quotes: [{ question: "What are you oddly good at?", text: "Making any cat trust me in five minutes" }, { question: "A small thing that makes your day?", text: "The last seat on the bus" }] },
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
  return (
    <main className="landing">
      <header><span className="brand">Know Me First</span>{googleReady() && <a className="quiet" href="/api/auth/google">Sign in</a>}</header>

      <section className="hero">
        <div className="words">
          <h1><span>Know me first. </span><span>See me later.</span></h1>
          <p className="lead">A dating app where your words come before your face.</p>
          <ErrorNote>{error && (ERRORS[error] ?? ERRORS.google)}</ErrorNote>
          <div className="join"><Join /><p className="open-now"><IconClock size={20} aria-hidden="true" />Open all day, every day</p></div>
          <p className="hint">Free. Only for people who are 18 or older.</p>
          {testLoginOn() && <TestLogin />}
        </div>
        <FirstAnswer key={nightOf()} question={questionNow()} night={nightOf()} max={NIGHT_MAX}><Join /></FirstAnswer>
      </section>

      <section className="watch" aria-label="The film"><Film /></section>

      <section className="liked" aria-labelledby="liked">
        <div>
          <h2 id="liked">Be liked for what you say</h2>
          <p className="lead">A new question every day. Your answer is your first impression, not your photo.</p>
          <p className="lead">Did a line make you smile? Swipe right and say why. If they like you too, your words open the chat.</p>
        </div>
        <TryDeck people={EXAMPLES}><Join /></TryDeck>
      </section>

      <section className="story" aria-labelledby="story">
        <div>
          <h2 id="story">Faces come last</h2>
          <p className="lead">First you read each other. Then you hear each other. A photo opens only when you both say yes, at the same moment.</p>
          <p className="lead">If one of you is not ready, nothing opens, and the other person is never told.</p>
        </div>
        <ol className="talk-show" aria-label="An example chat">
          <li className="day">First day</li>
          <li className="them"><p className="say-bubble"><q>The last seat on the bus</q>Why the last seat? Explain.</p></li>
          <li className="me"><p className="say-bubble">Window, wind, and nobody behind you. Your turn.</p></li>
          <li className="step"><IconMicrophone size={22} aria-hidden="true" /><span><b>Voice notes open</b> after 20 messages each</span></li>
          <li className="day">Second day</li>
          <li className="step"><IconEyeHeart size={22} aria-hidden="true" /><span><b>Reveal opens</b> after talking on two different days</span></li>
          <li className="them"><p className="say-bubble">Okay, now I have to meet you.</p></li>
          <li className="step date"><IconCalendarHeart size={22} aria-hidden="true" /><span><b>It&apos;s a date</b> Tomorrow, 5:00 pm, a busy cafe</span></li>
        </ol>
      </section>

      <section className="safe" aria-labelledby="safe">
        <h2 id="safe">Careful with people</h2>
        <ul>
          <li><IconMoodSmile size={28} aria-hidden="true" /><h3>A face scan to join</h3><p>Everyone blinks and turns their head for the camera. The video stays on their phone.</p></li>
          <li><IconUserShield size={28} aria-hidden="true" /><h3>Your details stay hidden</h3><p>People see the name you choose, your age and your city. Never your email.</p></li>
          <li><IconBan size={28} aria-hidden="true" /><h3>Block and report</h3><p>They disappear from your app at once. You can do it at any time.</p></li>
          <li><IconMapPin size={28} aria-hidden="true" /><h3>Dates in public places</h3><p>Suggest a busy place, and cancel at any time if it does not feel right.</p></li>
        </ul>
      </section>

      <section className="last">
        <h2>Your card is waiting</h2>
        <p>Making it takes a few minutes. Then swipe, match and talk whenever you like.</p>
        <Join />
      </section>
      <footer><span className="brand">Know Me First</span><p className="hint">Open all day, every day.</p></footer>
    </main>
  );
}
