import type { ObjectId, WithId } from "mongodb";
import { Problem } from "./api";
import { testLoginOn } from "./auth";
import { chatOf } from "./chat";
import { reveals, users, type Match } from "./db";
import { dropFiles, saveFile } from "./files";
import { tell } from "./live";
import { notify } from "./push";
import { revealReady } from "./unlock";

export const photosOf = async (chat: ObjectId) => (await reveals()).find({ chat }).toArray();
const tellBoth = (m: WithId<Match>) => m.people.forEach((p) => tell(p, { type: "reveal", chat: String(m._id) }));

/** Someone is ready and gives their photo. Only when both have done this do the photos open. */
export async function ready(me: ObjectId, match: WithId<Match>, photo: Uint8Array, type = "image/jpeg") {
  if (!revealReady(match)) throw new Problem("Reveal is not open yet in this chat.", 403);
  const file = await saveFile({ chat: match._id, owner: me, kind: "photo", type }, photo);
  try {
    await (await reveals()).insertOne({ chat: match._id, user: me, file, at: new Date() });
  } catch (e) {
    await dropFiles({ _id: file });
    if ((e as { code?: number }).code === 11000) throw new Problem("You already added a photo. Take it back first to change it.", 409);
    throw e;
  }
  // Saved before this look, so when both press at once at least one of them sees two photos.
  if ((await photosOf(match._id)).length === 2) { tellBoth(match); match.people.filter((p) => !p.equals(me)).forEach((p) => notify(p, "reveal", String(match._id))); }
}

/** Takes the photo back. If the photos were open, both close. */
export async function takeBack(me: ObjectId, match: WithId<Match>) {
  const open = (await photosOf(match._id)).length === 2;
  const mine = await (await reveals()).findOneAndDelete({ chat: match._id, user: me });
  if (!mine) return;
  await dropFiles({ _id: mine.file });
  if (open) tellBoth(match); // when they were closed, the other person must not learn anything
}

/** Made-up people are ready a little later, with a plain picture instead of a face. */
export async function madeUpReady(me: ObjectId, chat: ObjectId) {
  if (!testLoginOn()) return;
  const open = await chatOf(me, chat);
  const other = open && (await (await users()).findOne({ _id: open.other, demo: { $exists: true } }));
  if (!open || !other) return;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#ff7a6b"/><stop offset=".5" stop-color="#d2042d"/><stop offset="1" stop-color="#7d0325"/></linearGradient></defs><rect width="900" height="1200" fill="url(#g)"/><g fill="#fff" font-family="sans-serif" text-anchor="middle"><text x="450" y="590" font-size="110" font-weight="700">${other.name}</text><text x="450" y="670" font-size="44">Test photo, not a real person</text></g></svg>`;
  setTimeout(() => { ready(open.other, open.match, Buffer.from(svg), "image/svg+xml").catch(() => {}); }, 4000);
}
