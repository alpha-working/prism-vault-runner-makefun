// Short synthesized blips: no audio files, the streak pitch climbs with
// the multiplier so risk you can hear pays off.
export function createAudio() {
  let context = null;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(frequency, seconds, type, gainValue, slideTo) {
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // Sound is garnish; a silent game still plays.
    }
  }

  return {
    unlock() {
      ensure();
    },
    collect(multiplier) {
      tone(440 + multiplier * 70, 0.12, 'square', 0.05, 660 + multiplier * 90);
    },
    golden() {
      tone(880, 0.2, 'triangle', 0.08, 1320);
    },
    warn() {
      tone(196, 0.16, 'sawtooth', 0.06, 147);
    },
    dash() {
      tone(320, 0.14, 'sawtooth', 0.04, 90);
    },
    hurt() {
      tone(160, 0.3, 'sawtooth', 0.09, 55);
    },
    wave() {
      tone(523, 0.14, 'triangle', 0.07);
      tone(784, 0.18, 'triangle', 0.07);
    },
    over() {
      tone(392, 0.25, 'triangle', 0.08, 196);
    },
  };
}
