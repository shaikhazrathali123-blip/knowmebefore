// The rules of the face scan. Plain numbers in, what to do next out: no camera code here, so it can be checked on its own.
export type Move = "blink" | "left" | "right" | "smile";
export const MOVES = 3;

/** What one camera picture showed. `turn` is 0.5 facing the camera, and grows as people turn to their own left. */
export type Look = { faces: number; turn: number; closed: number; smile: number; height: number; x: number; y: number };
export type Status = { done: number; move: Move | null; hint: string; restarted: boolean };

const START_AGAIN_MS = 700;

/** Follows one person through the moves. They must face the camera before each move, and stay in view the whole time. */
export function createScan(moves: readonly Move[]) {
  let done = 0;
  let ready = false; // facing the camera, so the next move may begin
  let since = 0; // when the pose we are waiting for began
  let lostAt = 0;
  let open = 1; // how closed this person's eyes read when they are open
  let shut = false;

  const wait = () => { ready = false; since = 0; shut = false; open = 1; };

  return function look(f: Look, now: number): Status {
    const say = (hint: string, restarted = false): Status => ({ done, move: ready ? moves[done] : null, hint, restarted });
    if (done === moves.length) return say("");

    if (f.faces !== 1) {
      lostAt ||= now;
      // Someone else could have stepped in, so the moves start again.
      const again = done + Number(ready) > 0 && now - lostAt > START_AGAIN_MS;
      if (again) { done = 0; wait(); }
      return say(f.faces ? "Only one person in the circle, please" : "Put your face in the circle", again);
    }
    lostAt = 0;
    if (f.height < 0.3) return say("Come closer");
    if (f.height > 0.95) return say("Move back a little");
    if (Math.abs(f.x - 0.5) > 0.2 || Math.abs(f.y - 0.5) > 0.25) return say("Move to the middle");

    const held = (ok: boolean, ms: number) => { if (!ok) { since = 0; return false; } since ||= now; return now - since >= ms; };
    const facing = Math.abs(f.turn - 0.5) < 0.1;

    if (!ready) {
      open = Math.min(open, f.closed);
      if (!held(facing && f.smile < 0.45, 350)) return say(facing ? "Rest your face, no smile yet" : "Look straight at the camera");
      ready = true;
      since = 0;
      return say("");
    }

    let made = false;
    switch (moves[done]) {
      case "blink":
        if (Math.abs(f.turn - 0.5) > 0.15) shut = false; // eyes read as closed when the head turns away
        else if (f.closed > Math.max(0.45, open + 0.2)) shut = true;
        else if (shut && f.closed < open + 0.15) made = true;
        break;
      case "left": made = held(f.turn > 0.67, 120); break;
      case "right": made = held(f.turn < 0.33, 120); break;
      case "smile": made = held(Math.abs(f.turn - 0.5) < 0.15 && f.smile > 0.6, 200); break;
    }
    if (made) { done++; wait(); }
    return say("");
  };
}
