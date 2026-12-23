/** Zero-dependency synthesized UI sounds (Web Audio API) + haptic feedback. */
const MUTE_KEY = "me_sfx_muted";

export function isMuted(): boolean {
  try { return localStorage.getItem(MUTE_KEY) === "1"; } catch { return false; }
}

export function setMuted(m: boolean) {
  try { localStorage.setItem(MUTE_KEY, m ? "1" : "0"); } catch {}
}

function tone(freq: number, dur = 0.08, gainVal = 0.04, type: OscillatorType = "sine", delay = 0) {
  if (typeof window === "undefined" || isMuted()) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = gainVal;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const t = ctx.currentTime + delay;
    osc.start(t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.stop(t + dur + 0.02);
    setTimeout(() => ctx.close().catch(() => {}), (delay + dur + 0.1) * 1000);
  } catch {}
}

export function sfxTap() {
  tone(520, 0.04, 0.02, "triangle");
  try { navigator.vibrate?.(8); } catch {}
}

export function sfxSuccess() {
  // Clean UPI-style double chime
  tone(880, 0.09, 0.04, "sine", 0);
  tone(1320, 0.14, 0.045, "sine", 0.07);
  try { navigator.vibrate?.([15, 25, 15]); } catch {}
}

export function sfxError() {
  tone(220, 0.12, 0.04, "sawtooth");
  try { navigator.vibrate?.(35); } catch {}
}
