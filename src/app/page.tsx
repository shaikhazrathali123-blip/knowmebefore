import { redirect } from "next/navigation";
import { PersonCard, type CardPerson } from "@/components/person-card";
import { ErrorNote, TestLogin } from "@/components/ui";
import { Countdown, DaySwitch } from "@/components/week";
import { currentUser, googleReady, siteOpen, stepOf, testLoginOn } from "@/lib/auth";
import { nextOpening } from "@/lib/week";

const EXAMPLES: CardPerson[] = [
  { name: "Up at 1 am", interests: ["guitar", "drives"], quotes: [{ question: "What are you oddly good at?", text: "Guessing a song in two seconds" }] },
  { name: "Chai first", interests: ["festivals", "chai"], quotes: [{ question: "A silly opinion you will always defend?", text: "Kachori is a full meal" }] },
  { name: "Window seat", interests: ["trains", "books"], quotes: [{ question: "A place you want to go back to?", text: "Any train at sunset" }] },
];

export default async function Welcome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await currentUser();
  if (user) redirect(stepOf(user));
  const { error } = await searchParams;
  const open = await siteOpen();
  return (
    <main className="welcome">
      <div className="words">
        <p className="brand">Know Me First</p>
        <h1>Swipe the person, not the photo</h1>
        <p className="lead">No photos to post. Open only on Thursday and Friday: match, talk, and go on a real date.</p>
        <p className="open-now">{open ? "Open now" : <>Opens in <Countdown to={nextOpening()} now={Date.now()} />. Make your card now.</>}</p>
        <ErrorNote>{error === "google" ? "Google sign in did not work. Please try again." : error ? "Google sign in is not set up yet." : undefined}</ErrorNote>
        {googleReady() ? <a className="main google" href="/api/auth/google">Continue with Google</a> : !testLoginOn() && <p className="hint">Sign in is not open yet.</p>}
        {testLoginOn() && <><TestLogin /><DaySwitch open={open} /></>}
        <p className="hint">Only for people who are 18 or older.</p>
      </div>
      <div className="fan" role="group" aria-label="Three example people">{EXAMPLES.map((p, i) => <div key={p.name}><PersonCard person={p} />{i === 1 && <b className="stamp like" aria-hidden="true">Like</b>}</div>)}</div>
    </main>
  );
}
