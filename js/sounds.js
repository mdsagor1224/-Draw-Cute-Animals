/* ==========================================================================
   sounds.js
   Handles animal sounds + UI sound effects.
   Real audio files are not bundled, so animal "sounds" are spoken aloud
   using the browser's built-in Web Speech API (speechSynthesis). If that
   API is unavailable the game still works fully; the sound button just
   shows the sound word visually (handled by the caller).
   Short UI blips (correct/incorrect/star) are synthesized with the
   WebAudio API so no external files are ever required.
   ========================================================================== */

const SoundEngine = (() => {
  let enabled = true;
  let audioCtx = null;

  function ensureCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    return audioCtx;
  }

  function setEnabled(v) {
    enabled = v;
  }

  function speak(text) {
    if (!enabled) return;
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.pitch = 1.35;
      utter.rate = 0.95;
      utter.volume = 1;
      window.speechSynthesis.speak(utter);
    } catch (e) { /* fail silently, visuals still communicate the sound */ }
  }

  function beep({ freq = 440, duration = 0.15, type = "sine", volume = 0.2, delay = 0 } = {}) {
    if (!enabled) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = volume;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const startAt = ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
    osc.start(startAt);
    osc.stop(startAt + duration);
  }

  function playCorrect() {
    beep({ freq: 523.25, duration: 0.12, delay: 0 });
    beep({ freq: 659.25, duration: 0.12, delay: 0.1 });
    beep({ freq: 783.99, duration: 0.18, delay: 0.2 });
  }

  function playIncorrect() {
    beep({ freq: 220, duration: 0.2, type: "triangle" });
  }

  function playStar() {
    beep({ freq: 880, duration: 0.1 });
    beep({ freq: 1046.5, duration: 0.14, delay: 0.09 });
  }

  function playClick() {
    beep({ freq: 350, duration: 0.06, volume: 0.12 });
  }

  function playSuccess() {
    beep({ freq: 392, duration: 0.1, delay: 0 });
    beep({ freq: 523.25, duration: 0.1, delay: 0.1 });
    beep({ freq: 659.25, duration: 0.1, delay: 0.2 });
    beep({ freq: 880, duration: 0.22, delay: 0.3 });
  }

  return { setEnabled, speak, playCorrect, playIncorrect, playStar, playClick, playSuccess };
})();
