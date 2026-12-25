import { AboutForm } from "@/components/forms";
import { Top } from "@/components/ui";
import { pageUser } from "@/lib/auth";

export default async function Page() {
  const u = await pageUser("/start/about");
  const edit = Boolean(u.doneAt);
  const { name, city, gender, meet, ageFrom, ageTo } = u;
  return <main className="page"><Top step={3} edit={edit} /><h1>About you</h1><AboutForm start={{ name, city, gender, meet, ageFrom, ageTo }} edit={edit} /></main>;
}
