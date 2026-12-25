"use client";
import { useEffect, useState } from "react";
import { post } from "./send";
import { ErrorNote } from "./ui";

type Wants = { chat: boolean; night: boolean };
const LABELS = { chat: "New matches and messages", night: "The 9 pm question" };

/** Two switches for this phone or computer. */
export function Notify({ publicKey, testing }: { publicKey: string; testing: boolean }) {
  const [can, setCan] = useState<"asking" | "yes" | "iphone" | "no">("asking");
  const [wants, setWants] = useState<Wants>({ chat: false, night: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setCan(/iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? "iphone" : "no");
      const sub = Notification.permission === "granted" ? await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() : null;
      if (sub) setWants(await post<Wants>("/api/push/state", { endpoint: sub.endpoint }));
      setCan("yes");
    })().catch(() => setCan("yes"));
  }, []);

  async function flip(kind: keyof Wants) {
    const next = { ...wants, [kind]: !wants[kind] };
    setBusy(true);
    setError("");
    try {
      if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications are blocked for this site. Allow them in your browser settings, then try again.");
      await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
      const { pushManager } = await navigator.serviceWorker.ready;
      const join = () => pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
      const sub = await join().catch(async (e) => {
        const old = await pushManager.getSubscription(); // made with an older key
        if (!old) { console.error(e); throw new Error("Your browser could not start notifications. Check your internet and try again."); }
        await old.unsubscribe();
        return join();
      });
      await post("/api/push", { ...sub.toJSON(), ...next });
      if (!next.chat && !next.night) await sub.unsubscribe();
      setWants(next);
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  return (
    <section className="notify">
      <h2>Notifications</h2>
      {can === "iphone" ? <p className="hint">On an iPhone or iPad, first add this app to your Home Screen: tap Share, then Add to Home Screen. Open it from there and come back here.</p>
        : can === "no" ? <p className="hint">This browser cannot show notifications.</p>
        : <>
          {(["chat", "night"] as const).map((k) => <label key={k}>{LABELS[k]}<input type="checkbox" role="switch" checked={wants[k]} disabled={busy || can === "asking"} onChange={() => flip(k)} /></label>)}
          <p className="hint">They never show names or messages, because others may see your screen.</p>
        </>}
      <ErrorNote>{error}</ErrorNote>
      {testing && wants.night && <button type="button" className="second" onClick={() => post("/api/push/try", {}).catch((e) => setError(e.message))}>Send me one now (testing only)</button>}
    </section>
  );
}
