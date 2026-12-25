import { Binary, ObjectId } from "mongodb";
import { files, type StoredFile } from "./db";

export const VOICE_MAX = 1_000_000;
export const PHOTO_MAX = 1_500_000;

/** Looks at the first bytes, because the name and type a phone sends can be wrong or false. */
export function typeOf(b: Uint8Array) {
  const at = (n: number, ...v: number[]) => v.every((x, i) => b[n + i] === x);
  if (at(0, 0x1a, 0x45, 0xdf, 0xa3)) return "audio/webm";
  if (at(4, 0x66, 0x74, 0x79, 0x70)) return "audio/mp4";
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  return null;
}

export async function saveFile(f: Pick<StoredFile, "chat" | "owner" | "kind" | "type">, data: Uint8Array) {
  const { insertedId } = await (await files()).insertOne({ ...f, data: new Binary(data), at: new Date() });
  return insertedId;
}
/** Files kept with a safety report stay. */
export const dropFiles = async (which: { _id: ObjectId } | { chat: { $in: ObjectId[] } }) => (await files()).deleteMany({ ...which, kept: { $exists: false } });
