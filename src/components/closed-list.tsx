"use client";
import { useRouter } from "next/navigation";
import type { ChatRow } from "@/lib/chat";
import { momentOf } from "@/lib/week";
import { PlanAnswer, PlanFacts } from "./plan";
import { Safety } from "./safety";

/** Matches on the closed days: no chat, but dates and safety still work. */
export function ClosedList({ list, now }: { list: ChatRow[]; now: number }) {
  const router = useRouter();
  return (
    <ul className="night-list">{list.map(({ id, person: p, plan }) => {
      const over = plan && momentOf(plan.day, plan.time) < now;
      return (
        <li key={id}>
          <div><p><b>{p.name}, {p.age}</b><span>{!plan ? p.city : over ? "This time has passed" : plan.agreed ? "It's a date" : plan.mine ? "You suggested a date" : "Suggests a date"}</span></p><Safety who={p.id} name={p.name} onGone={() => router.refresh()} /></div>
          {plan && <PlanFacts plan={plan} />}
          {plan && !over && <PlanAnswer chat={id} name={p.name} plan={plan} onState={() => router.refresh()} />}
        </li>
      );
    })}</ul>
  );
}
