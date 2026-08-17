// High-End Interactive Audio FX Synthesizer using Web Audio API

let audioCtx: AudioContext | null = null;
let isAudioUnlocked = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }

  if (audioCtx && audioCtx.state === "suspended" && isAudioUnlocked) {
    audioCtx.resume().catch(() => {});
  }

  return audioCtx;
}

// Unlock audio on first user gesture (click, scroll, keydown, touch)
if (typeof window !== "undefined") {
  const unlockAudio = () => {
    isAudioUnlocked = true;
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    window.removeEventListener("click", unlockAudio);
    window.removeEventListener("touchstart", unlockAudio);
    window.removeEventListener("keydown", unlockAudio);
  };

  window.addEventListener("click", unlockAudio, { passive: true, once: true });
  window.addEventListener("touchstart", unlockAudio, { passive: true, once: true });
  window.addEventListener("keydown", unlockAudio, { passive: true, once: true });
}

let lastSoundTime = 0;

/**
 * Plays a warm, subtle, luxury acoustic chime when snapping between page sections.
 * Frequency gently glides from fundamental to harmonic with exponential low-volume decay.
 */
export function playSectionSnapSound(volumeMultiplier: number = 1.0) {
  if (typeof window === "undefined") return;

  // Check user preference
  const isMuted = localStorage.getItem("lns_sound_fx_muted") === "true";
  if (isMuted) return;

  const now = Date.now();
  // Cooldown to prevent sound spam on fast scrolling (300ms)
  if (now - lastSoundTime < 300) {
    return;
  }
  lastSoundTime = now;

  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "suspended") {
    ctx.resume().then(() => {
      // Retry playing after successful resume
      playSectionSnapSound(volumeMultiplier);
    }).catch(() => {});
    return;
  }

  if (ctx.state !== "running") return;

  try {
    const currentTime = ctx.currentTime;

    // Master subtle gain node
    const gainNode = ctx.createGain();
    const peakGain = 0.028 * volumeMultiplier; // Extremely subtle, unobtrusive level

    gainNode.gain.setValueAtTime(0.0001, currentTime);
    gainNode.gain.exponentialRampToValueAtTime(peakGain, currentTime + 0.015);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, currentTime + 0.14);

    // Warm Sine Oscillator (Primary harmonic note ~587.33 Hz - D5 / luxury tone)
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, currentTime);
    osc.frequency.exponentialRampToValueAtTime(523.25, currentTime + 0.12); // Soft resolving glide to C5

    // Soft Harmonic Sub-Oscillator (~293.66 Hz - D4) for warmth
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(293.66, currentTime);
    subGain.gain.setValueAtTime(0.012 * volumeMultiplier, currentTime);
    subGain.gain.exponentialRampToValueAtTime(0.0001, currentTime + 0.11);

    // Lowpass filter to ensure smooth, organic softness
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1600, currentTime);
    filter.Q.setValueAtTime(1.2, currentTime);

    // Connect nodes
    osc.connect(gainNode);
    subOsc.connect(subGain);
    subGain.connect(gainNode);

    gainNode.connect(filter);
    filter.connect(ctx.destination);

    osc.start(currentTime);
    subOsc.start(currentTime);

    osc.stop(currentTime + 0.15);
    subOsc.stop(currentTime + 0.15);
  } catch {
    // Graceful fallback if Web Audio API fails in specific sandboxed environments
  }
}
