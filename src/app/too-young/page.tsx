import { redirect } from "next/navigation";
import { SignOut } from "@/components/ui";
import { currentUser, stepOf } from "@/lib/auth";

export default async function Page() {
  const u = await currentUser();
  if (!u) redirect("/");
  if (stepOf(u) !== "/too-young") redirect(stepOf(u));
  return <main className="page"><header className="top"><span className="brand">Know Me First</span></header><h1>You need to be 18</h1><p className="lead">This app is only for adults. You can come back with this account when you turn 18.</p><SignOut /></main>;
}
