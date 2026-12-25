// Checks the rules of the face scan with made-up camera readings. Needs no camera and no running app.
import { createScan } from "../src/lib/liveness.ts";

let failed = 0;
const ok = (what, pass, got) => { if (!pass) failed++; console.log(`${pass ? "ok  " : "FAIL"} ${what}${pass ? "" : `  got: ${JSON.stringify(got)}`}`); };
const still = { faces: 1, turn: 0.5, closed: 0.1, smile: 0.05, height: 0.6, x: 0.5, y: 0.5 };
const pose = { left: { turn: 0.75 }, right: { turn: 0.25 }, smile: { smile: 0.8 }, blink: { closed: 0.7 } };

/** Plays poses to a scan, 50 ms a picture. Each entry is [what is different from sitting still, how long]. */
function play(moves, poses) {
  const look = createScan(moves);
  let t = 1000, s, restarts = 0;
  const hints = new Set();
  for (const [p, ms] of poses) for (const end = t + ms; t < end; t += 50) { s = look({ ...still, ...p }, t); restarts += s.restarted; hints.add(s.hint); }
  return { done: s.done, restarts, hints: [...hints] };
}
const rest = [{}, 600];
const doing = (moves) => [rest, ...moves.flatMap((m) => [[pose[m], m === "blink" ? 150 : 400], rest])];
let r;

for (const moves of [["blink", "left", "smile"], ["right", "blink", "left"], ["smile", "right", "blink"]]) { r = play(moves, doing(moves)); ok(`real person passes: ${moves.join(", ")}`, r.done === 3 && !r.restarts, r); }
r = play(["blink", "left", "smile"], [[{}, 60_000]]); ok("a still photo never passes", r.done === 0, r);
r = play(["left", "blink", "smile"], doing(["right", "blink", "smile"])); ok("turning the wrong way does not count", r.done === 0, r);
r = play(["left", "blink", "smile"], doing(["smile", "blink", "left"])); ok("a recording with another order does not pass", r.done < 3, r);
r = play(["blink", "left", "smile"], [rest, [pose.blink, 150], rest, [{ faces: 0 }, 1000], rest, [pose.left, 400], rest, [pose.smile, 400]]); ok("leaving the picture starts again", r.done === 0 && r.restarts === 1, r);
r = play(["blink", "left", "smile"], [rest, [pose.blink, 150], rest, [{ faces: 2 }, 1000], rest]); ok("a second person starts it again", r.done === 0 && r.restarts === 1, r);
r = play(["blink", "left", "smile"], [rest, [pose.blink, 150], rest, [{ faces: 0 }, 300], rest, [pose.left, 400], rest, [pose.smile, 400]]); ok("a short flicker does not start again", r.done === 3, r);
r = play(["blink", "left", "smile"], [rest, [{ closed: 0.7 }, 5000]]); ok("eyes that stay closed are not a blink", r.done === 0, r);
r = play(["blink", "left", "right"], [[{ closed: 0.4 }, 600], [{ closed: 0.75 }, 150], [{ closed: 0.42 }, 600]]); ok("narrow eyes can blink too", r.done === 1, r);
r = play(["blink", "left", "right"], [[{ height: 0.2 }, 500]]); ok("too far away says come closer", r.hints.includes("Come closer"), r);

console.log(failed ? `\n${failed} failed` : "\nFace scan rules are fine");
process.exitCode = failed ? 1 : 0;
