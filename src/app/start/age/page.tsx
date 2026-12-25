import { AgeForm } from "@/components/forms";
import { Top } from "@/components/ui";
import { pageUser } from "@/lib/auth";

export default async function Page() {
  await pageUser("/start/age");
  return <main className="page"><Top step={1} /><h1>How old are you?</h1><AgeForm /></main>;
}
