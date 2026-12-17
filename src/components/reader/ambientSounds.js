// Tiny Web Audio ambience engine — synthesizes soft loops locally (no downloads).

function makeNoiseBuffer(ctx, type) {
  const len = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    if (type === "brown") {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    } else {
      data[i] = white;
    }
  }
  return buffer;
}

export const SOUNDS = [
  { id: "rain", label: "Soft Rain" },
  { id: "fire", label: "Fireplace" },
  { id: "breeze", label: "Night Breeze" },
  { id: "bond", label: "James Bond" },
  { id: "britlofi", label: "British Action Lofi" },
];

export function createAmbience() {
  let ctx = null;
  let master = null;
  let nodes = [];
  let crackleTimer = null;

  const stop = () => {
    if (crackleTimer) clearInterval(crackleTimer);
    crackleTimer = null;
    nodes.forEach((n) => {
      try { n.stop ? n.stop() : n.disconnect(); } catch { /* already stopped */ }
    });
    nodes = [];
  };

  const play = (soundId, volume) => {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.connect(ctx.destination);
    }
    ctx.resume();
    stop();
    master.gain.value = volume;

    const src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer(ctx, soundId === "rain" || soundId === "bond" ? "white" : "brown");
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    const gain = ctx.createGain();

    if (soundId === "rain") {
      filter.frequency.value = 1400;
      gain.gain.value = 0.35;
    } else if (soundId === "fire") {
      filter.frequency.value = 900;
      gain.gain.value = 0.7;
      // random crackles
      crackleTimer = setInterval(() => {
        if (Math.random() > 0.55) return;
        const pop = ctx.createBufferSource();
        pop.buffer = makeNoiseBuffer(ctx, "white");
        const popGain = ctx.createGain();
        const popFilter = ctx.createBiquadFilter();
        popFilter.type = "bandpass";
        popFilter.frequency.value = 1500 + Math.random() * 2500;
        popGain.gain.setValueAtTime(0.25 + Math.random() * 0.25, ctx.currentTime);
        popGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
        pop.connect(popFilter).connect(popGain).connect(master);
        pop.start();
        pop.stop(ctx.currentTime + 0.08);
      }, 220);
    } else if (soundId === "bond") {
      // Tense spy-thriller pulse: low E pedal with tremolo + minor pad + airy shimmer
      filter.type = "highpass";
      filter.frequency.value = 5000;
      gain.gain.value = 0.03;

      const padGain = ctx.createGain();
      padGain.gain.value = 0.1;
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = "lowpass";
      padFilter.frequency.value = 1100;
      padGain.connect(padFilter).connect(master);
      [164.81, 196.0, 246.94].forEach((f) => { // E minor pad
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = f;
        osc.detune.value = (Math.random() - 0.5) * 8;
        osc.connect(padGain);
        osc.start();
        nodes.push(osc);
      });

      const bass = ctx.createOscillator();
      bass.type = "square";
      bass.frequency.value = 82.41; // E2 pedal
      const bassGain = ctx.createGain();
      bassGain.gain.value = 0.16;
      const tremolo = ctx.createOscillator();
      const tremoloGain = ctx.createGain();
      tremolo.frequency.value = 4.5; // tense heartbeat pulse
      tremoloGain.gain.value = 0.1;
      tremolo.connect(tremoloGain).connect(bassGain.gain);
      bass.connect(bassGain).connect(master);
      bass.start();
      tremolo.start();
      nodes.push(bass, bassGain, tremolo, tremoloGain);
    } else if (soundId === "britlofi") {
      // British action lofi: dusty vinyl bed + soft kick/snare groove + minor7 wobble pad
      filter.frequency.value = 2000;
      gain.gain.value = 0.1;

      const padGain = ctx.createGain();
      padGain.gain.value = 0.09;
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = "lowpass";
      padFilter.frequency.value = 700;
      const wobble = ctx.createOscillator();
      const wobbleGain = ctx.createGain();
      wobble.frequency.value = 0.1;
      wobbleGain.gain.value = 220;
      wobble.connect(wobbleGain).connect(padFilter.frequency);
      wobble.start();
      padGain.connect(padFilter).connect(master);
      [110.0, 130.81, 164.81, 196.0].forEach((f) => { // Am7 pad
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = f;
        osc.detune.value = (Math.random() - 0.5) * 14;
        osc.connect(padGain);
        osc.start();
        nodes.push(osc);
      });
      nodes.push(padGain, padFilter, wobble, wobbleGain);

      let beat = 0;
      crackleTimer = setInterval(() => {
        const now = ctx.currentTime;
        if (beat % 2 === 0) {
          // soft kick
          const kick = ctx.createOscillator();
          const kickGain = ctx.createGain();
          kick.frequency.setValueAtTime(130, now);
          kick.frequency.exponentialRampToValueAtTime(45, now + 0.13);
          kickGain.gain.setValueAtTime(0.45, now);
          kickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          kick.connect(kickGain).connect(master);
          kick.start(now);
          kick.stop(now + 0.22);
        } else {
          // rim/snare on the backbeat
          const pop = ctx.createBufferSource();
          pop.buffer = makeNoiseBuffer(ctx, "white");
          const popFilter = ctx.createBiquadFilter();
          popFilter.type = "bandpass";
          popFilter.frequency.value = 1800;
          const popGain = ctx.createGain();
          popGain.gain.setValueAtTime(0.25, now);
          popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
          pop.connect(popFilter).connect(popGain).connect(master);
          pop.start(now);
          pop.stop(now + 0.14);
        }
        // vinyl crackle tick
        if (Math.random() > 0.6) {
          const tick = ctx.createBufferSource();
          tick.buffer = makeNoiseBuffer(ctx, "white");
          const tickFilter = ctx.createBiquadFilter();
          tickFilter.type = "highpass";
          tickFilter.frequency.value = 3000;
          const tickGain = ctx.createGain();
          tickGain.gain.setValueAtTime(0.04 + Math.random() * 0.04, now);
          tickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
          tick.connect(tickFilter).connect(tickGain).connect(master);
          tick.start(now);
          tick.stop(now + 0.06);
        }
        beat = (beat + 1) % 4;
      }, 750);
    } else {
      // breeze: slow LFO sweeping the filter
      filter.frequency.value = 500;
      gain.gain.value = 0.55;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.08;
      lfoGain.gain.value = 300;
      lfo.connect(lfoGain).connect(filter.frequency);
      lfo.start();
      nodes.push(lfo);
    }

    src.connect(filter).connect(gain).connect(master);
    src.start();
    nodes.push(src, filter, gain);
  };

  const setVolume = (v) => {
    if (master) master.gain.value = v;
  };

  return { play, stop, setVolume };
}