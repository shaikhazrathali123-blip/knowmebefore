"use client";
import Link from "next/link";
import { useState } from "react";
import { useSend } from "./send";

export function ErrorNote({ children }: { children?: string }) {
  return <div role="alert">{children && <p className="error"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor" /><path d="M10 5v6M10 14v.5" stroke="#fff" strokeWidth="2.200" strokeLinecap="round" /></svg>{children}</p>}</div>;
}

export function SignOut() {
  const { send, busy } = useSend();
  return <button type="button" className="quiet" disabled={busy} onClick={() => send("/api/auth/signout")}>Sign out</button>;
}

export function Top({ step, edit }: { step?: number; edit?: boolean }) {
  return (
    <header className="top">
      <span className="brand">Know Me First</span>
      {edit ? <Link className="quiet" href="/card">Cancel</Link> : <SignOut />}
      {step && !edit && <div className="steps" role="img" aria-label={`Step ${step} of 5`}>{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= step ? "on" : ""} />)}</div>}
    </header>
  );
}

export function Unblock({ who, name }: { who: string; name: string }) {
  const { send, busy, error } = useSend();
  return <><button type="button" className="second" disabled={busy} aria-label={`Unblock ${name}`} onClick={() => send("/api/block/undo", { who })}>Unblock</button><ErrorNote>{error}</ErrorNote></>;
}

export function DeleteAccount() {
  const { send, busy, error } = useSend();
  const [sure, setSure] = useState(false);
  if (!sure) return <button type="button" className="quiet" onClick={() => setSure(true)}>Delete my account</button>;
  return (
    <div className="panel">
      <p><b>Delete your account?</b> Your profile, answers, matches, chats and photos are removed for good. This cannot be undone. Safety reports are kept.</p>
      <ErrorNote>{error}</ErrorNote>
      <div className="row"><button type="button" className="second" onClick={() => setSure(false)}>Keep my account</button><button type="button" className="main" disabled={busy} onClick={() => send("/api/me", { confirm: true }, "DELETE")}>Delete account</button></div>
    </div>
  );
}

export function TestLogin() {
  const { send, busy, error } = useSend();
  const [name, setName] = useState("");
  return (
    <form className="panel test" onSubmit={(e) => { e.preventDefault(); send("/api/auth/test", { name }); }}>
      <label htmlFor="test">Test account <small>Only on this computer. The same name opens the same account.</small></label>
      <div className="row"><input id="test" value={name} onChange={(e) => setName(e.target.value)} placeholder="For example: test one" autoComplete="off" maxLength={30} required /><button className="second" disabled={busy}>Open</button></div>
      <ErrorNote>{error}</ErrorNote>
    </form>
  );
}
