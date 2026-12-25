"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** Sends JSON, or a file as it is, to our server. A failure throws an error with a message people can read. */
export async function post<T = unknown>(path: string, body: object, method = "POST"): Promise<T> {
  const file = body instanceof Blob;
  const res = await fetch(path, { method, headers: { "content-type": file ? body.type : "application/json" }, body: file ? body : JSON.stringify(body) }).catch(() => { throw new Error("No connection. Check your internet and try again."); });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Something went wrong. Please try again."), { status: res.status });
  return data;
}

/** Sends a form to the server, then opens the page the server says comes next. */
export function useSend() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send(path: string, body: object = {}, method = "POST") {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const data = await post<{ next: string }>(path, body, method);
      router.push(data.next);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return { send, busy, error, setError };
}
