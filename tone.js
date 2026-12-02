// The sync tone: three rising chirps the camera's microphone records, so
// the desktop app can find the moment it played in the video's sound and
// line the game log up with the video. Keep in step with
// crates/reco-calibrate/src/sync_tone.rs (same chirps, same timing).

/** Chirps rise from F0 to F1 (Hz) - a band every phone speaker plays. */
export const F0 = 1500;
export const F1 = 4500;
/** Length of each chirp, seconds. */
export const CHIRP_SECS = 0.3;
/** When each chirp starts, seconds (uneven, so no echo of the pattern lines up). */
export const STARTS = [0.0, 0.4, 1.1];
/** Fade in/out of each chirp, seconds (no clicks). */
export const FADE_SECS = 0.01;

/** The tone's samples at `rate` (Hz), peak 1. */
export function toneSamples(rate) {
  const total = Math.round((STARTS[STARTS.length - 1] + CHIRP_SECS) * rate);
  const out = new Float32Array(total);
  const n = Math.round(CHIRP_SECS * rate);
  const fade = FADE_SECS * rate;
  const sweep = (F1 - F0) / (2 * CHIRP_SECS);
  for (const s of STARTS) {
    const at = Math.round(s * rate);
    for (let i = 0; i < n; i++) {
      const t = i / rate;
      const edge = Math.min(i, n - 1 - i);
      const env = edge < fade ? 0.5 - 0.5 * Math.cos((Math.PI * edge) / fade) : 1;
      out[at + i] = env * Math.sin(2 * Math.PI * (F0 * t + sweep * t * t));
    }
  }
  return out;
}

let ctx = null;

/**
 * Play the tone now. Resolves to the phone-clock time (Unix ms) at which
 * the first chirp leaves the speaker, as close as the browser can tell.
 */
export async function playTone() {
  // iPhone: play even with the ring/silent switch on.
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state !== 'running') await ctx.resume();
  const samples = toneSamples(ctx.sampleRate);
  const buf = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buf.copyToChannel(samples, 0);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const gain = ctx.createGain();
  gain.gain.value = 0.95;
  src.connect(gain).connect(ctx.destination);
  const startAt = ctx.currentTime + 0.25;
  src.start(startAt);
  // Map the audio clock to the wall clock. The output timestamp says when
  // the samples being played now reach the speaker, so it includes the
  // output latency; without it, add the latency the browser reports.
  let perfAtStart;
  const ts = ctx.getOutputTimestamp?.();
  if (ts && ts.performanceTime > 0) {
    perfAtStart = ts.performanceTime + (startAt - ts.contextTime) * 1000;
  } else {
    const latency = (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
    perfAtStart = performance.now() + (startAt - ctx.currentTime + latency) * 1000;
  }
  const ms = Date.now() + (perfAtStart - performance.now());
  await new Promise((r) => { src.onended = r; });
  return Math.round(ms);
}
