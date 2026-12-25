import Link from "next/link";
import { PersonCard } from "@/components/person-card";
import { Nav } from "@/components/nav";
import { Notify } from "@/components/notify";
import { DeleteAccount, SignOut } from "@/components/ui";
import { DaySwitch } from "@/components/week";
import { pageUser, siteOpen, testLoginOn } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { toPeople } from "@/lib/people";
import { publicKey } from "@/lib/push";

export default async function Page() {
  const u = await pageUser("/discover");
  const [me] = await toPeople([u]);
  return (
    <main className="page wide tabbed">
      <div className="with-card mine">
        <div className="show"><PersonCard person={me} /></div>
        <div>
          <h1>This is how people see you</h1>
          <nav className="links" aria-label="Edit"><Link href="/start/about">Name, city and who I want to meet</Link><Link href="/start/interests">My five interests</Link><Link href="/start/questions">My three answers</Link><Link href="/blocked">Blocked people</Link>{isAdmin(u) && <Link href="/admin">Reports (admin)</Link>}</nav>
          <Notify publicKey={await publicKey()} testing={testLoginOn()} />
          <div className="end">{testLoginOn() && <DaySwitch open={await siteOpen()} />}<SignOut /><DeleteAccount /></div>
        </div>
      </div>
      <Nav user={u} />
    </main>
  );
}
