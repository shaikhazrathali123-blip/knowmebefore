"use client";
import { useState } from "react";
import { useSend } from "./send";
import { ErrorNote } from "./ui";

export function Decide({ id, name, state }: { id: string; name: string; state: "here" | "banned" | "gone" }) {
  const { send, busy, error } = useSend();
  const [sure, setSure] = useState(false);
  const close = (action: "none" | "ban") => send("/api/admin/report", { id, action });
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      {sure ? (
        <div className="panel"><p><b>Ban {name}?</b> They can no longer use the app, and their chats close for the other people too. You can undo this below.</p>
          <div className="row"><button type="button" className="second" onClick={() => setSure(false)}>Cancel</button><button type="button" className="main" disabled={busy} onClick={() => close("ban")}>Ban {name}</button></div></div>
      ) : (
        <div className="row"><button type="button" className="second" disabled={busy} onClick={() => close("none")}>{state === "here" ? "Close, no ban" : "Close"}</button>{state === "here" && <button type="button" className="main" onClick={() => setSure(true)}>Ban</button>}</div>
      )}
    </>
  );
}

export function Unban({ who, name }: { who: string; name: string }) {
  const { send, busy, error } = useSend();
  return <><button type="button" className="second" disabled={busy} aria-label={`Undo the ban of ${name}`} onClick={() => send("/api/admin/unban", { who })}>Undo ban</button><ErrorNote>{error}</ErrorNote></>;
}
