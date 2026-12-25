import { isAdmin } from "@/lib/admin";
import { currentUser } from "@/lib/auth";
import { chatOf } from "@/lib/chat";
import { files } from "@/lib/db";
import { toId } from "@/lib/people";
import { photosOf } from "@/lib/reveal";

/** Voice notes and photos. Every request is checked again, so a saved link stops working after a block or a take back. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const no = () => new Response(null, { status: 404 });
  const [u, id] = [await currentUser(), toId((await params).id)];
  if (!u || !id) return no();
  const f = await (await files()).findOne({ _id: id }, { projection: { data: 0 } });
  if (!f || u.banned) return no();
  const proof = Boolean(f.kept) && isAdmin(u); // an admin sees only what belongs to a report
  if (!proof && !(await chatOf(u._id, f.chat))) return no();
  if (!proof && f.kind === "photo") {
    const photos = await photosOf(f.chat);
    if (!photos.some((p) => p.file.equals(id)) || (!f.owner.equals(u._id) && photos.length < 2)) return no();
  }
  const full = await (await files()).findOne({ _id: id }, { projection: { data: 1 } });
  if (!full) return no();
  const data = new Uint8Array(full.data.buffer);
  const headers: Record<string, string> = { "Content-Type": f.type, "Cache-Control": "private, no-store", "Accept-Ranges": "bytes", "Cross-Origin-Resource-Policy": "same-origin" };
  // iPhones ask for sound in pieces and do not play it otherwise.
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (!r || (!r[1] && !r[2])) return new Response(data, { headers });
  const from = r[1] ? Number(r[1]) : Math.max(0, data.length - Number(r[2]));
  const to = r[1] && r[2] ? Math.min(Number(r[2]), data.length - 1) : data.length - 1;
  if (from > to) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${data.length}` } });
  return new Response(data.slice(from, to + 1), { status: 206, headers: { ...headers, "Content-Range": `bytes ${from}-${to}/${data.length}` } });
}
