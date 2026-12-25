import { QuestionsForm } from "@/components/forms";
import { Top } from "@/components/ui";
import { pageUser } from "@/lib/auth";
import { answersOf } from "@/lib/profile";

export default async function Page() {
  const u = await pageUser("/start/questions");
  const edit = Boolean(u.doneAt);
  const list = await answersOf(u._id);
  return <main className="page"><Top step={5} edit={edit} /><h1>Answer any three</h1><p className="lead">Your first answer is the big one on your card, so make it sound like you.</p><QuestionsForm start={list} edit={edit} /></main>;
}
