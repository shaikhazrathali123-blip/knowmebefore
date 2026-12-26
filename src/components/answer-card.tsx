import { dateOf } from "@/lib/time";
import { sizeOf } from "./person-card";

/** One answered question as a red card. */
export function AnswerCard({ question, text, at }: { question: string; text: string; at?: string }) {
  return <article className={`bubble answer ${sizeOf(text)}`}><p>{question}</p><blockquote>{text}</blockquote>{at && <time dateTime={at}>{dateOf(at)}</time>}</article>;
}
