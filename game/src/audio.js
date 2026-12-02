// Sunpatch Garden — audio.js
// One job: tiny synthesized sounds (WebAudio, no audio files).
// Everything is generated, so the game needs no network and no assets.

export function makeSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(frequency, duration, type, volume, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(ctx.currentTime + when);
    oscillator.stop(ctx.currentTime + when + duration);
  }

  function play(name) {
    if (muted) return;
    switch (name) {
      case 'plant': tone(420, 0.12, 'sine', 0.12); tone(640, 0.14, 'sine', 0.1, 0.07); break;
      case 'water': tone(900, 0.1, 'sine', 0.07); tone(620, 0.16, 'sine', 0.07, 0.08); tone(480, 0.2, 'sine', 0.06, 0.16); break;
      case 'harvest': tone(523, 0.1, 'triangle', 0.12); tone(659, 0.1, 'triangle', 0.12, 0.08); tone(784, 0.18, 'triangle', 0.12, 0.16); break;
      case 'coin': tone(988, 0.1, 'sine', 0.1); tone(1319, 0.16, 'sine', 0.1, 0.07); break;
      case 'till': tone(180, 0.1, 'square', 0.05); break;
      case 'net': tone(700, 0.08, 'square', 0.05); tone(500, 0.1, 'square', 0.05, 0.06); break;
      case 'click': tone(800, 0.05, 'sine', 0.06); break;
      case 'day': tone(392, 0.12, 'triangle', 0.1); tone(523, 0.16, 'triangle', 0.1, 0.1); break;
      default: break;
    }
  }

  return {
    play,
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
  };
}
