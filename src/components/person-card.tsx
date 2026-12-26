import { IconMapPin, IconRosetteDiscountCheckFilled } from "@tabler/icons-react";
import { interestById, type InterestId } from "@/lib/content";
import { InterestIcon } from "./interest-icon";

export type CardPerson = { name: string; age?: number; city?: string; interests: InterestId[]; shared?: InterestId[]; quotes: { question: string; text: string }[]; daily?: { question: string; text: string }; real?: boolean };

export const sizeOf = (text: string) => (text.length <= 44 ? "big" : text.length <= 85 ? "mid" : "small");

/** One person on one card: their newest answer to the daily question (or else their best line) in a speech bubble that points to their name, then the rest. */
export function PersonCard({ person: p }: { person: CardPerson }) {
  const [first, ...more] = p.daily ? [p.daily, ...p.quotes] : p.quotes;
  const both = (i: InterestId) => Boolean(p.shared?.includes(i));
  return (
    <article className="person" aria-label={p.age ? `${p.name}, ${p.age}` : p.name}>
      {first && <div className={`bubble ${sizeOf(first.text)}`}><p>{first.question}</p><blockquote>{first.text}</blockquote></div>}
      <header>
        <h2>{p.age ? `${p.name}, ${p.age}` : p.name}</h2>
        {(p.city || p.real) && <p className="facts">{p.city && <span><IconMapPin size={18} aria-hidden="true" />{p.city}</span>}{p.real && <span className="real"><IconRosetteDiscountCheckFilled size={18} aria-hidden="true" />Real person</span>}</p>}
      </header>
      {more.length > 0 && <dl>{more.map((q) => <div key={q.question}><dt>{q.question}</dt><dd>{q.text}</dd></div>)}</dl>}
      <ul>{[...p.interests].sort((a, b) => Number(both(b)) - Number(both(a))).map((i) => <li key={i} className={both(i) ? "both" : ""}><InterestIcon id={i} plain />{interestById.get(i)!.label}{both(i) && <span className="sr-only">, you both love this</span>}</li>)}</ul>
    </article>
  );
}
