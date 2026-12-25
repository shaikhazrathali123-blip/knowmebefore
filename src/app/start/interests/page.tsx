import { InterestsForm } from "@/components/forms";
import { Top } from "@/components/ui";
import { pageUser } from "@/lib/auth";
import { toPeople } from "@/lib/people";

export default async function Page() {
  const u = await pageUser("/start/interests");
  const edit = Boolean(u.doneAt);
  const [me] = await toPeople([u]);
  return (
    <main className="page wide"><Top step={4} edit={edit} /><h1>Pick five things you love</h1>
      <p className="lead">Choose what you could talk about for an hour.</p>
      <InterestsForm start={me.interests} edit={edit} me={me} />
    </main>
  );
}
