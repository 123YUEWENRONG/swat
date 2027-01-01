// Original procedural insect and room sounds. Audio is created only on a user gesture.
(() => {
  'use strict';
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const random = (min, max) => min + Math.random() * (max - min);
  const tau = Math.PI * 2;
  const spatialEffects = new Set([
    'ding',
    'bite',
    'rub',
    'reveal',
    'fooled',
    'graze',
    'slap',
    'electric',
    'cup',
    'point',
    'rage',
    'scared',
    'dizzy',
    'laugh',
    'bow',
    'dance',
    'yawn',
    'slate',
    'shutter',
    'print',
    'clang',
    'bonk',
    'boing',
    'whistle',
  ]);

  // Render a small audience once. Stagger the hands across the stereo field
  // and let a couple of short room reflections fill the gaps between claps.
  function makeApplause(ctx, noise) {
    const rate = 22050;
    const buffer = ctx.createBuffer(2, Math.ceil(rate * 0.72), rate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);
    const clap = new Float32Array(Math.floor(rate * 0.061));
    const decay = Math.exp(-78 / rate);
    for (let person = 0; person < 10; person++) {
      const pan = person / 9;
      const resonance = (tau * random(660, 1340)) / rate;
      let fast = 0,
        slow = 0,
        envelope = 1;
      for (let n = 0; n < clap.length; n++) {
        fast += 0.63 * (noise[(person * clap.length + n) % noise.length] - fast);
        slow += 0.2 * (fast - slow);
        const palm = 0.24 * Math.sin(resonance * n) * envelope ** 2;
        clap[n] = (fast - slow + palm) * envelope;
        envelope *= decay;
      }
      for (let t = random(0, 0.09); t < 0.55; t += random(0.15, 0.23)) {
        const start = Math.floor(t * rate);
        const level = random(0.23, 0.39) * Math.min(1, (0.6 - t) * 6);
        for (let n = 0; n < clap.length; n++) {
          const tap = clap[n] * level;
          left[start + n] += tap * (1 - 0.78 * pan);
          right[start + n] += tap * (0.22 + 0.78 * pan);
        }
      }
    }
    for (let n = buffer.length - 1; n >= 1291; n--) {
      left[n] += 0.32 * right[n - 703] + 0.17 * left[n - 1291];
      right[n] += 0.32 * left[n - 851] + 0.17 * right[n - 1187];
    }
    return buffer;
  }

  class BugAudio {
    constructor() {
      this.settings = { muted: false, buzz: 0.72, fx: 0.85 };
      this.pan = 0;
      this.depth = 0.5;
    }

    unlock() {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      if (!this.ctx || this.ctx.state === 'closed') {
        try {
          this.ctx = new Context({ latencyHint: 'interactive' });
          this.build();
        } catch {
          this.ctx?.close?.().catch(() => {});
          this.ctx = null;
          return;
        }
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    }

    set(options) {
      const s = this.settings;
      if (options.muted !== undefined) s.muted = Boolean(options.muted);
      for (const key of ['buzz', 'fx']) {
        if (Number.isFinite(options[key])) s[key] = clamp(options[key]);
      }
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(s.muted ? 0 : 0.77, now, 0.008);
      this.buzz.gain.setTargetAtTime(s.buzz, now, 0.012);
      this.fx.gain.setTargetAtTime(s.fx, now, 0.012);
    }

    gain(dest, amount) {
      const node = this.ctx.createGain();
      node.gain.value = amount;
      node.connect(dest);
      return node;
    }

    getApplause() {
      if (!this.applause) this.applause = makeApplause(this.ctx, this.noise.getChannelData(0));
      return this.applause;
    }

    build() {
      const c = this.ctx;
      const compressor = c.createDynamicsCompressor();
      compressor.threshold.value = -13;
      compressor.knee.value = 6;
      compressor.ratio.value = 8;
      compressor.attack.value = 0.001;
      compressor.release.value = 0.12;
      compressor.connect(c.destination);
      this.master = this.gain(compressor, 0);
      this.buzz = this.gain(this.master, 0);
      this.fx = this.gain(this.master, 0);
      this.set(this.settings);

      // One listener at the origin. Move the source in front of it in metres.
      try {
        const p = c.createPanner();
        p.panningModel = 'HRTF';
        p.distanceModel = 'inverse';
        p.refDistance = 0.45;
        p.rolloffFactor = 0.58;
        this.space = p;
      } catch {
        this.space = c.createStereoPanner?.() || c.createGain();
      }
      this.space.connect(this.buzz);
      const envelope = this.gain(this.space, 0);
      this.amplitude = envelope.gain;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = -0.6;
      filter.connect(envelope);
      this.cutoff = filter.frequency;

      // Independent wings drift apart by a few hertz. The lower fly buzz has
      // more upper harmonics, while mosquitoes have a thinner, steadier whine.
      const wave = (partials) =>
        c.createPeriodicWave(new Float32Array(partials.length + 1), Float32Array.from([0, ...partials]));
      this.waves = {
        mosquito: wave([1, 0.42, 0.22, 0.105, -0.07, 0.037]),
        fly: wave([0.7, 0.76, 0.53, 0.43, -0.31, 0.26, 0.17, -0.14, 0.076, 0.051, 0.032]),
      };
      this.squeak = wave([1, 0.4, -0.26, 0.31, 0.13, -0.045]);
      this.species = null;
      this.wings = [1, 0.32].map((volume, i) => {
        const osc = c.createOscillator();
        osc.connect(this.gain(filter, volume));
        const flutter = c.createOscillator();
        flutter.frequency.value = i ? 23.7 : 16.5;
        flutter.connect(this.gain(osc.detune, i ? 16 : 11));
        flutter.start();
        osc.start();
        return osc;
      });

      this.noise = c.createBuffer(1, 2 * c.sampleRate, c.sampleRate);
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; ++i) samples[i] = random(-1, 1);
      // Prepare the reusable applause between frames, ahead of its first cue.
      window.requestIdleCallback?.(() => this.getApplause());
      const air = c.createBufferSource();
      air.buffer = this.noise;
      air.loop = true;
      const band = c.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = 1.2;
      this.band = band.frequency;
      air.connect(band);
      band.connect(this.gain(filter, 0.14));
      air.start();
      this.prev = null;
    }

    update({ species, state, pose, x = 0.5, y = 0.5, depth = 0.5, t = 0, duration = 1 }) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const action = state === 'skit' || state === 'bait' || state === 'theatre' ? pose : state;
      const quiet = action === 'silent' || action === 'hit' || (action === 'fake' && t < duration - 0.15);
      if (quiet) {
        if (this.prev != null) {
          this.amplitude.setTargetAtTime(0, now, 0.003);
          this.prev = null;
        }
        return;
      }
      const fly = species === 'fly';
      const kind = fly ? 'fly' : 'mosquito';
      if (this.species !== kind) {
        for (const wing of this.wings) wing.setPeriodicWave(this.waves[kind]);
        this.species = kind;
      }
      const phase = clamp(t / Math.max(0.001, duration));
      let pitch = 1,
        volume = 1;
      switch (action) {
        case 'dance': {
          const hop = Math.sin(tau * 3.3 * t);
          volume = 0.48 + 0.32 * hop ** 2;
          pitch = 1 + 0.17 * hop;
          break;
        }
        case 'laugh': {
          const chuckle = (t / 0.14) % 1;
          volume = 0.12 + 0.72 * Math.sin(Math.PI * chuckle) ** 2;
          pitch = 1.24 - 0.35 * chuckle - 0.11 * phase;
          break;
        }
        case 'bow':
          volume = 0.54 - 0.45 * Math.sin(Math.PI * phase);
          pitch = 0.98 - 0.34 * Math.sin(Math.PI * phase);
          break;
        case 'yawn':
          volume = 0.2 + 0.19 * phase;
          pitch = 0.66 + 0.26 * Math.sin(Math.PI * phase);
          break;
        case 'point':
          volume = 0.36 + 0.52 * Math.exp(-10 * t);
          pitch = 0.93 + 0.31 * Math.exp(-7 * t);
          break;
        case 'rage':
          volume = 0.77 + 0.23 * Math.sin(t * 57);
          pitch = 0.72 + 0.33 * phase + 0.11 * Math.sin(t * 32);
          break;
        case 'scared':
          volume = 0.55 + 0.29 * Math.cos(t * 70);
          pitch = 1.26 - 0.14 * phase + 0.11 * Math.sin(t * 61);
          break;
        case 'dizzy': {
          // A slow, uneven wobble remains recognizable with effects muted.
          const wobble = Math.sin(tau * (5.6 - 1.45 * phase) * t);
          volume = 0.46 + 0.18 * wobble;
          pitch = 0.79 + 0.23 * wobble;
          break;
        }
        case 'wake':
          volume = 0.17 + 0.38 * phase;
          pitch = 0.76 + 0.35 * phase;
          break;
        case 'ear':
          depth = Math.max(depth, Math.sin(Math.PI * phase) ** 0.45);
          volume = 1.13;
          pitch += 0.06 * Math.sin(t * 30);
          break;
        case 'stop':
          volume = t < 0.09 ? 0.025 : 0.44;
          pitch = 0.89;
          break;
        case 'feint':
          volume = t < 0.12 ? 0.05 : 0.85;
          pitch += 0.13 * Math.sin(t * 21);
          break;
        case 'groom':
          volume = 0.2;
          pitch = 0.74;
          break;
        case 'fake':
          volume = 0.14 + 0.08 * Math.sin(t * 110);
          pitch = 0.8;
          break;
        case 'circle':
          volume += 0.2 * Math.sin(phase * tau * 2);
          break;
        case 'launch':
          volume += 0.48 * Math.exp(-5 * phase);
          pitch += 0.28 * Math.exp(-4 * phase);
          break;
        case 'bite':
          depth = Math.max(depth, 0.91);
          pitch = 1.24 + 0.08 * phase;
          volume = 0.71;
          break;
        case 'graze':
          pitch += 0.26 * (1 - phase);
          volume = 0.53;
          break;
        case 'face':
        case 'taunt': {
          // Three short, falling bursts with a breath between them.
          const beat = (t * 5.5) % 1;
          volume = 0.14 + Math.sin(Math.PI * beat) ** 2;
          pitch = 1.2 - 0.23 * beat + 0.06 * Math.sin(t * 13);
          if (action === 'face') depth = Math.max(depth, 0.93);
          break;
        }
        case 'result':
          volume = 0.62 * Math.max(0, 1 - t / 3) * (0.62 + 0.38 * Math.sin(t * 22));
          break;
      }

      const dt = this.prev == null ? 0 : now - this.prev;
      const speed = dt > 0.001 && dt < 0.15 ? (depth - this.depth) / dt : 0;
      this.depth = clamp(depth);
      this.pan = clamp(2 * x - 1, -1, 1);
      this.prev = now;
      const p = this.space;
      const azimuth = this.pan * 1.37;
      const r = 0.36 + (1 - this.depth) * 2.3;
      const pos = [Math.sin(azimuth) * r, (0.5 - y) * r, -Math.cos(azimuth) * r];
      if (p.positionX) {
        [p.positionX, p.positionY, p.positionZ].forEach((param, i) =>
          param.setTargetAtTime(pos[i], now, 0.017),
        );
      } else if (p.setPosition) {
        p.setPosition(...pos);
      } else {
        p.pan?.setTargetAtTime(this.pan, now, 0.018);
        volume /= 1 + 0.58 * (Math.max(0.45, r) / 0.45 - 1);
      }

      const drift = 0.03 * Math.sin(now * 5.1) + 0.022 * Math.sin(now * 11.7);
      const hz = (fly ? 198 : 474) * pitch * (1 + drift + clamp(0.018 * speed, -0.07, 0.07));
      this.wings[0].frequency.setTargetAtTime(hz, now, 0.021);
      this.wings[1].frequency.setTargetAtTime(hz * 1.009 + 1.7, now, 0.019);
      this.cutoff.setTargetAtTime(1250 + 2850 * this.depth, now, 0.026);
      this.band.setTargetAtTime(hz * (fly ? 5 : 3.2), now, 0.022);
      const beat = 1 + 0.09 * Math.sin(37 * now);
      this.amplitude.setTargetAtTime(volume * beat * (fly ? 0.142 : 0.106), now, 0.013);
    }

    play(name) {
      if (!this.ctx || this.settings.muted || this.settings.fx === 0) return;
      const c = this.ctx;
      const now = c.currentTime;
      let out = this.fx;
      if (c.createStereoPanner && spatialEffects.has(name)) {
        out = c.createStereoPanner();
        out.pan.value = this.pan * 0.65;
        out.connect(this.fx);
      }

      // A short decaying resonator or a sweep through filtered room noise.
      const burst = (type, delay, length, a, b, amplitude, attack = 0.002, q = 0.8) => {
        const start = now + delay;
        const end = start + length;
        const envelope = this.gain(out, 0);
        const env = envelope.gain;
        env.setValueAtTime(0, start);
        env.linearRampToValueAtTime(amplitude, start + attack);
        env.exponentialRampToValueAtTime(0.0001, end);
        const noise = type.endsWith('pass');
        const source = noise ? c.createBufferSource() : c.createOscillator();
        const filter = noise ? c.createBiquadFilter() : source;
        if (noise) {
          source.buffer = this.noise;
          filter.Q.value = q;
          source.connect(filter);
        }
        filter.type = type;
        filter.frequency.setValueAtTime(a, start);
        filter.frequency.exponentialRampToValueAtTime(b, end);
        filter.connect(envelope);
        if (noise) source.start(start, random(0, 1));
        else source.start(start);
        source.stop(end + 0.003);
      };
      const tone = (...args) => burst('sine', ...args);
      const grit = (...args) => burst('bandpass', ...args);
      const pop = (...args) => burst('triangle', ...args);
      const glide = (delay, length, frequencies, volume, wave, shape) => {
        const start = now + delay;
        const source = c.createOscillator();
        if (typeof wave === 'string') source.type = wave;
        else source.setPeriodicWave(wave);
        source.frequency.setValueCurveAtTime(Float32Array.from(frequencies), start, length);
        const envelope = this.gain(out, 0);
        const curve = Float32Array.from(shape, (v) => v * volume);
        envelope.gain.setValueCurveAtTime(curve, start, length);
        source.connect(envelope);
        source.start(start);
        source.stop(start + length);
      };
      // Short, nonverbal squeaks. The fly has a huskier, lower register.
      const squeal = (delay, length, frequencies, volume) => {
        const scale = this.species === 'fly' ? 0.79 : 1;
        glide(
          delay,
          length,
          frequencies.map((f) => f * scale),
          volume,
          this.squeak,
          [0, 0.87, 1, 0.74, 0.47, 0.13, 0],
        );
      };
      const slap = (v) => {
        const k = random(0.94, 1.07);
        grit(0, 0.07, 4200 * k, 900, 0.85 * v, 0.001, 0.5);
        grit(0.003, 0.12, 1200, 320, 1.05 * v, 0.002, 0.43);
        pop(0.002, 0.097, 256 * k, 61, 0.57 * v);
        tone(0.012, 0.123, 138 * k, 102, 0.17 * v);
        grit(0.028, 0.082, 3300, 1310, 0.25 * v);
      };

      switch (name) {
        case 'slate':
          // A hard wooden snap with a small hinge rebound.
          grit(0, 0.052, 3400, 1500, 0.67, 0.001, 0.47);
          tone(0.001, 0.108, 781, 727, 0.27, 0.001);
          tone(0.002, 0.094, 415, 392, 0.21);
          grit(0.023, 0.063, 1810, 920, 0.31);
          pop(0.026, 0.057, 575, 439, 0.12);
          break;
        case 'shutter':
          // Mirror up, flash discharge, curtain return and capacitor whine.
          for (const delay of [0, 0.082]) {
            grit(delay, 0.051, 4110, 1530, 0.45, 0.001);
            pop(delay + 0.005, 0.073, delay ? 435 : 725, 182, 0.23);
            grit(delay + 0.018, 0.062, 2150, 710, 0.26);
          }
          grit(0.019, 0.19, 5820, 2460, 0.23, 0.003, 0.59);
          tone(0.061, 0.29, 1540, 3710, 0.034, 0.078);
          break;
        case 'print':
          // The roller spins up, chatters under load and releases the print.
          glide(
            0,
            0.36,
            [119, 266, 273, 259, 278, 283, 325, 112],
            0.09,
            'triangle',
            [0, 1, 0.83, 0.9, 0.75, 0],
          );
          for (let i = 0; i < 12; i++) {
            const delay = 0.012 + i * 0.026;
            grit(delay, 0.074, random(1130, 1720), 630, 0.19, 0.005);
            tone(delay, 0.049, 838, 721, 0.038);
          }
          grit(0.293, 0.13, 1470, 3910, 0.29, 0.031);
          pop(0.334, 0.076, 516, 212, 0.135);
          break;
        case 'cheer': {
          const audience = c.createBufferSource();
          audience.buffer = this.getApplause();
          audience.connect(out);
          audience.start();
          break;
        }
        case 'clang':
          // The trophy handle and bowl ring at different, inharmonic frequencies.
          grit(0, 0.093, 4100, 1020, 0.46, 0.001);
          pop(0, 0.112, 221, 83, 0.29);
          tone(0.002, 0.65, 553, 546, 0.174);
          tone(0.002, 0.74, 913, 906, 0.127);
          tone(0.003, 0.6, 937, 934, 0.071);
          tone(0.004, 0.37, 1846, 1823, 0.082);
          tone(0.005, 0.26, 2873, 2870, 0.049);
          break;
        case 'bonk':
          grit(0, 0.064, 1130, 613, 0.48, 0.001, 0.47);
          pop(0.002, 0.14, 318, 88, 0.35);
          glide(0.01, 0.19, [339, 807, 545, 363, 249], 0.17, 'triangle', [0, 1, 0.84, 0.49, 0.16, 0]);
          break;
        case 'boing': {
          // Successive reversals have less travel as the spring settles.
          grit(0, 0.12, 3080, 520, 0.22, 0.006);
          pop(0, 0.085, 241, 105, 0.23);
          const pitch = [156, 632, 221, 526, 253, 451, 292, 402, 322, 377, 334, 352];
          const decay = [0, 1, 0.87, 0.76, 0.51, 0.34, 0.19, 0.08, 0];
          glide(0.003, 0.41, pitch, 0.19, 'triangle', decay);
          glide(
            0.009,
            0.41,
            pitch.map((f) => f * 2.26),
            0.053,
            'sine',
            decay,
          );
          break;
        }
        case 'whistle':
          grit(0, 0.31, 3070, 580, 0.093, 0.073, 1.9);
          glide(
            0,
            0.36,
            [1130, 1320, 1260, 1150, 946, 761, 495, 244],
            0.116,
            'sine',
            [0, 0.62, 0.84, 1, 0.91, 0.82, 0.73, 0],
          );
          break;
        case 'point':
          grit(0, 0.085, 930, 3800, 0.21, 0.025);
          pop(0.038, 0.065, 1260, 435, 0.14);
          squeal(0.056, 0.14, [440, 805, 730, 410], 0.086);
          break;
        case 'rage':
          // Two puffs of steam over a sputtering growl.
          squeal(0, 0.32, [245, 170, 225, 183, 267, 211, 358, 154], 0.17);
          grit(0.036, 0.19, 1720, 3810, 0.24, 0.035, 0.56);
          grit(0.17, 0.21, 3070, 940, 0.19, 0.024, 0.59);
          break;
        case 'scared':
          grit(0, 0.13, 1550, 4390, 0.2, 0.044);
          squeal(0.01, 0.22, [316, 618, 1060, 897, 965, 712], 0.106);
          break;
        case 'dizzy':
          // A rubbery thunk, then two close resonances beat against each
          // other like a bent spring. Distinct from the steady bite bell.
          pop(0, 0.092, 455, 111, 0.16);
          tone(0.026, 0.41, 1180, 870, 0.061, 0.013);
          tone(0.026, 0.41, 1194, 880, 0.057, 0.013);
          break;
        case 'laugh':
          for (let i = 0; i < 3; i++) {
            const start = i * 0.14;
            const peak = random(650, 710) - i * 64;
            grit(start, 0.088, 1980, 1210, 0.13, 0.012);
            squeal(start + 0.012, 0.113, [peak * 0.74, peak, peak * 0.69, 265], 0.122 - i * 0.014);
          }
          break;
        case 'bow':
          grit(0, 0.27, 2900, 440, 0.23, 0.068);
          squeal(0.019, 0.22, [586, 492, 247, 172], 0.079);
          pop(0.18, 0.066, 235, 96, 0.14);
          break;
        case 'dance':
          // Tiny shoes scuff and tap the surface.
          for (const start of [0, 0.156, 0.305]) {
            grit(start, 0.109, 920, 3650, 0.16, 0.035, 1.3);
            grit(start + 0.055, 0.053, 4020, 930, 0.21);
            pop(start + 0.055, 0.068, random(310, 490), 103, 0.14);
          }
          break;
        case 'yawn':
          grit(0, 0.29, 770, 2490, 0.13, 0.107);
          squeal(0.044, 0.48, [189, 272, 357, 395, 327, 230, 147], 0.114);
          grit(0.27, 0.25, 1860, 590, 0.18, 0.06);
          break;
        case 'click':
          pop(0, 0.062, 690, 368, 0.21);
          grit(0, 0.025, 3100, 1300, 0.18);
          break;
        case 'start':
        case 'level':
          grit(0, 0.25, 650, 2900, 0.22, 0.073);
          pop(0.04, 0.21, 216, name === 'start' ? 810 : 1260, 0.28, 0.025);
          tone(0.143, 0.22, 1600, 1710, 0.065);
          break;
        case 'end':
          pop(0, 0.46, 569, 102, 0.24, 0.014);
          tone(0.2, 0.32, 271, 119, 0.18, 0.011);
          break;
        case 'ding':
          tone(0, 0.34, 1490, 1479, 0.12, 0.003);
          tone(0, 0.17, 2995, 3001, 0.032);
          break;
        case 'reveal':
          pop(0, 0.13, 580, 1280, 0.13);
          grit(0, 0.09, 2300, 4300, 0.16);
          break;
        case 'swing':
          grit(0, 0.195, 430, 2150, 0.51, 0.078, 0.55);
          grit(0.028, 0.124, 560, 148, 0.56, 0.062, 0.45);
          break;
        case 'miss':
          slap(0.49);
          pop(0.004, 0.17, 137, 84, 0.33);
          grit(0.071, 0.13, 1450, 310, 0.26);
          break;
        case 'slap':
          slap(1);
          pop(0.01, 0.072, 514, 67, 0.22);
          break;
        case 'electric':
          slap(0.79);
          burst('sawtooth', 0.006, 0.25, 106, 59, 0.13, 0.004);
          for (let i = 0; i < 13; ++i) {
            const start = 0.008 + i * random(0.012, 0.021);
            grit(start, random(0.014, 0.045), random(2700, 4800), 1100, random(0.16, 0.42), 0.001, 0.6);
            burst('square', start, 0.018, random(450, 890), 103, 0.05, 0.001);
          }
          break;
        case 'graze':
          grit(0, 0.087, 1580, 3500, 0.39, 0.013);
          pop(0.022, 0.12, 370, 847, 0.11);
          break;
        case 'fooled':
          slap(0.42);
          pop(0.04, 0.124, 285, 872, 0.2);
          pop(0.14, 0.21, 872, 238, 0.14);
          break;
        case 'bite':
          tone(0, 0.122, 795, 114, 0.19);
          grit(0.016, 0.082, 1670, 489, 0.29);
          break;
        case 'rub':
          for (let i = 0; i < 7; ++i) {
            grit(i * 0.061, 0.08, i % 2 ? 2100 : 4300, i % 2 ? 3640 : 1900, random(0.082, 0.14), 0.019, 1.4);
          }
          break;
        case 'cup':
          for (const t of [0, 0.087]) {
            const v = t ? 0.48 : 1;
            grit(t, 0.056, 2200, 1150, 0.35 * v);
            tone(t, 0.32, 1135, 1124, 0.095 * v);
            tone(t, 0.22, 2038, 2045, 0.049 * v);
            tone(t, 0.13, 3185, 3192, 0.022 * v);
          }
          break;
      }
    }
  }

  window.BugAudio = BugAudio;
})();
