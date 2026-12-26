// The music of the film, made from nothing but sums, so it belongs to us. 100 beats a minute: a bar is 2.4 seconds, like the scenes.
const RATE = 48_000, BEAT = 0.6, BAR = 2.4;
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export function music(length) {
  const n = Math.ceil(length * RATE), dry = [new Float32Array(n), new Float32Array(n)], wet = [new Float32Array(n), new Float32Array(n)];
  const add = (at, secs, fn, { gain = 1, pan = 0, room = 0.3 } = {}) => {
    const from = Math.round(at * RATE), many = Math.min(Math.round(secs * RATE), n - from), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4);
    for (let i = Math.max(0, -from); i < many; i++) { const v = fn(i / RATE, i) * gain; dry[0][from + i] += v * l; dry[1][from + i] += v * r; wet[0][from + i] += v * l * room; wet[1][from + i] += v * r * room; }
  };
  const sin = (f, t) => Math.sin(2 * Math.PI * f * t);
  /** A soft electric piano. */
  const keys = (at, note, gain, pan = 0, secs = 2.6) => { const f = hz(note); add(at, secs, (t) => Math.min(1, t * 250) * Math.exp(-t * 1.9) * Math.sin(2 * Math.PI * f * t + 1.5 * Math.exp(-t * 5) * sin(f, t) + 0.25 * Math.exp(-t * 14) * sin(f * 7, t)), { gain, pan, room: 0.45 }); };
  const pad = (at, note, gain, secs = BAR) => { const f = hz(note); for (const d of [-0.12, 0.12]) add(at, secs + 0.8, (t) => Math.min(1, t / 0.7) * Math.min(1, (secs + 0.8 - t) / 0.8) * (sin(f * (1 + d / 100), t) + 0.3 * sin(2 * f * (1 - d / 100), t)), { gain, pan: d * 5, room: 0.5 }); };
  const bass = (at, note, secs, gain) => { const f = hz(note); add(at, secs, (t) => Math.min(1, t * 80) * Math.min(1, (secs - t) * 20) * (sin(f, t) + 0.35 * sin(2 * f, t) * Math.exp(-t * 4)), { gain, room: 0.03 }); };
  const kick = (at, gain) => add(at, 0.35, (t) => Math.exp(-t * 11) * Math.sin(2 * Math.PI * (48 * t + 5.5 * (1 - Math.exp(-t * 28)))), { gain, room: 0.04 });
  let seed = 7; const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
  const hiss = (at, secs, shape, gain, pan = 0) => { let last = 0; add(at, secs, (t) => { const v = noise(), h = v - last; last = v; return h * shape(t); }, { gain, pan, room: 0.25 }); };
  const snap = (at, gain) => { hiss(at, 0.22, (t) => Math.exp(-t * 26) + 0.6 * Math.exp(-Math.abs(t - 0.012) * 260), gain); };
  const whoosh = (at, secs, gain) => { let low = 0; add(at, secs, (t) => { const k = t / secs; low += (noise() - low) * (0.02 + 0.25 * k * k); return low * Math.sin(Math.PI * k) ** 2 * k; }, { gain, room: 0.4 }); };
  const pop = (at, note, gain, pan = 0) => add(at, 0.18, (t) => Math.exp(-t * 28) * Math.sin(2 * Math.PI * hz(note) * (t + 0.004 * (1 - Math.exp(-t * 60)))), { gain, pan, room: 0.5 });

  // F, C/E, Dm, Bb, with soft sevenths and ninths.
  const CHORDS = [[53, 57, 60, 64, 67], [52, 55, 60, 64, 67], [50, 57, 60, 64, 65], [46, 53, 57, 60, 65]];
  const TUNE = [[72, 0], [76, 1], [79, 1.5], [77, 2.5]], TUNE2 = [[79, 0], [76, 0.5], [72, 1.5], [74, 2.5], [76, 3]];
  const bars = Math.floor(length / BAR);
  for (let b = 0; b < bars; b++) {
    const at = b * BAR, [root, ...up] = b === bars - 1 ? CHORDS[0] : CHORDS[b % 4], full = b >= 7 && b < 13, calm = b >= 10 && b < 12;
    up.forEach((note, i) => { keys(at + i * 0.018, note, b < 2 ? 0.1 : 0.085, (i - 1.5) / 4); pad(at, note, full ? 0.022 : 0.014); });
    if (b === bars - 1) { [77, 81, 84].forEach((x, i) => keys(at + 0.6 + i * 0.3, x, 0.07, i / 4 - 0.2, 3)); bass(at, 41, 2.3, 0.2); continue; }
    if (b >= 2) { bass(at, root - 12, 1.7, 0.2); bass(at + 3 * BEAT, root - 12, 0.5, 0.16); }
    if (b >= 2 && b < 13) up.forEach((_, i) => keys(at + (i + 0.5) * BEAT, up[(i * 2 + 1) % 4] + 12, 0.035, i % 2 ? 0.5 : -0.5, 1.2));
    if (b >= 4 && !calm && b < 13) for (const x of full ? [0, 1, 2, 3] : [0, 2]) kick(at + x * BEAT, full ? 0.42 : 0.32);
    if (b >= 5 && !calm && b < 13) { snap(at + BEAT, 0.07); snap(at + 3 * BEAT, 0.07); }
    if (b >= 4 && b < 13) for (let x = 0; x < 8; x++) hiss(at + x * BEAT / 2 + (x % 2 ? 0.03 : 0), 0.06, (t) => Math.exp(-t * 80), x % 2 ? 0.028 : 0.014, 0.35);
    if (b >= 7) for (const [note, x] of b % 2 ? TUNE : TUNE2) keys(at + x * BEAT, note, calm ? 0.05 : 0.075, 0.1, 1.8);
  }
  // Small sounds that follow the picture.
  pop(4.8, 72, 0.14); whoosh(8.9, 1, 0.5); pop(12.6, 76, 0.12); pop(14.9, 79, 0.12); pop(15.72, 84, 0.16); whoosh(15.7, 1.1, 1.1); kick(16.8, 0.5);
  for (let i = 0; i < 17; i++) pop(6.2 + i * 0.124, 88 + (i * 5) % 4, 0.014, 0.2);
  for (let i = 0; i < 14; i++) pop(13 + i * 0.121, 88 + (i * 5) % 4, 0.012, 0.3);
  [19.8, 20.4, 21, 21.9, 23.1].forEach((t, i) => pop(t, i % 2 ? 74 : 79, 0.1, i % 2 ? 0 : 0.4)); pop(26.5, 77, 0.13, -0.4); pop(26.95, 81, 0.13, 0.4); [84, 88, 91, 96].forEach((x, i) => keys(27.4 + i * 0.09, x, 0.05, i / 4 - 0.4, 2)); pop(29.1, 72, 0.13);

  // A small, warm room.
  for (let c = 0; c < 2; c++) {
    const input = wet[c], sum = new Float32Array(n);
    for (const [ms, back] of [[29.7, 0.8], [37.1, 0.78], [41.1, 0.77], [43.7, 0.75]]) { const d = Math.round((ms + c * 0.7) * RATE / 1000), line = new Float32Array(d); let low = 0; for (let i = 0, j = 0; i < n; i++, j = (j + 1) % d) { const v = line[j]; low += (v - low) * 0.35; line[j] = input[i] + low * back; sum[i] += v * 0.25; } }
    for (const ms of [5, 1.7]) { const d = Math.round(ms * RATE / 1000), line = new Float32Array(d); for (let i = 0, j = 0; i < n; i++, j = (j + 1) % d) { const v = line[j], y = v - 0.7 * sum[i]; line[j] = sum[i] + 0.7 * y; sum[i] = y; } }
    for (let i = 0; i < n; i++) dry[c][i] += sum[i];
  }
  let top = 0; for (const c of dry) for (let i = 0; i < n; i++) { c[i] = Math.tanh(c[i] * 1.5); top = Math.max(top, Math.abs(c[i])); }
  const wav = Buffer.alloc(44 + n * 4);
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + n * 4, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { const fade = Math.min(1, (length - i / RATE) / 1.2); for (let c = 0; c < 2; c++) wav.writeInt16LE(Math.round((dry[c][i] / top) * 0.85 * fade * 32767), 44 + i * 4 + c * 2); }
  return wav;
}
