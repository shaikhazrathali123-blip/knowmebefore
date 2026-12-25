import { Deck } from "@/components/deck";
import { Nav } from "@/components/nav";
import { openPage, testLoginOn } from "@/lib/auth";
import { deckFor } from "@/lib/people";

export default async function Page() {
  const u = await openPage();
  return <main className="swipe"><h1 className="brand">Know Me First</h1><Deck start={await deckFor(u)} testing={testLoginOn()} /><Nav user={u} /></main>;
}
