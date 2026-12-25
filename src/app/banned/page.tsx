import { redirect } from "next/navigation";
import { SignOut } from "@/components/ui";
import { currentUser, stepOf } from "@/lib/auth";

export default async function Page() {
  const u = await currentUser();
  if (!u) redirect("/");
  if (!u.banned) redirect(stepOf(u));
  return <main className="page"><header className="top"><span className="brand">Know Me First</span></header><h1>Your account is closed</h1><p className="lead">Someone reported this account and we found that it broke the rules. It cannot be used any more.</p><SignOut /></main>;
}
