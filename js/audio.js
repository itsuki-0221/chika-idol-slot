(function () {
  "use strict";

  var w = window, doc = document;
  var engineAc = typeof w.ac === "function" ? w.ac : null;
  var engineMute = engineAc !== null;
  var live = null, fans = 0, bgmTimer = null, bgmStep = 0, bgmNext = 0;
  var muted = !!w.muted, boundButton = null;
  var caches = new WeakMap();
  var NOTES = [523, 659, 784, 1046, 784, 659, 880, 1174];
  var NAMES = ["lever", "stop", "ring", "upgrade", "evolve", "jackpot", "rushIn",
    "fanfare", "warn", "reach", "safe", "ippatsu", "death", "giji"];
  var LEVEL = { lever: 1, stop: 1, ring: 1, upgrade: 2, evolve: 3, jackpot: 5,
    rushIn: 4, fanfare: 3, warn: 2, reach: 2, safe: 1, ippatsu: 6, death: 6, giji: 2 };
  try {
    var storedMute = w.localStorage.getItem("chika_mute_v1");
    if (storedMute === "1" || storedMute === "0") muted = storedMute === "1";
  } catch (ignore) {}
  w.muted = muted;

  function limit(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function number(n, fallback) { return typeof n === "number" && isFinite(n) ? n : fallback; }
  function population(n) { return Math.max(0, number(Number(n), 0)); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function disconnect(n) { try { n.disconnect(); } catch (ignore) {} }
  function hold(param, t) {
    // 今の値を起点として打ち直す（打たないと、前の予定の時刻から斜めに飛ぶ）。
    var v = param.value;
    if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t); else param.cancelScheduledValues(t);
    param.setValueAtTime(v, t);
  }
  function ramp(param, value, t, sec) {
    hold(param, t);
    param.linearRampToValueAtTime(value, t + sec);
  }

  // 白・ピンクノイズはコンテキストごとに一度だけ用意。
  function buffers(ctx) {
    if (caches.has(ctx)) return caches.get(ctx);
    var len = Math.ceil(ctx.sampleRate * 8), white = ctx.createBuffer(1, len, ctx.sampleRate);
    var pink = ctx.createBuffer(1, len, ctx.sampleRate);
    var a = white.getChannelData(0), b = pink.getChannelData(0), p = 0, q = 0, r = 0;
    for (var i = 0; i < len; i++) {
      var x = Math.random() * 2 - 1;
      a[i] = x;
      p = 0.99765 * p + x * 0.099046;
      q = 0.963 * q + x * 0.2965164;
      r = 0.57 * r + x * 1.0526913;
      b[i] = (p + q + r + x * 0.1848) * 0.16;
    }
    // 終端を冒頭の直前の波形へ溶かし、ループの段差を消す。
    var fade = Math.floor(ctx.sampleRate * 0.12);
    [a, b].forEach(function (data) {
      for (var j = 0; j < fade; j++) {
        var mix = j / (fade - 1);
        data[len - fade + j] = data[len - fade + j] * (1 - mix) + data[j] * mix;
      }
    });
    var result = { white: white, pink: pink, offset: fade / ctx.sampleRate };
    caches.set(ctx, result);
    return result;
  }

  function impulse(ctx) {
    var len = Math.ceil(ctx.sampleRate * 0.7), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var data = ir.getChannelData(ch), low = 0;
      for (var i = 0; i < len; i++) {
        var t = i / ctx.sampleRate, x = Math.random() * 2 - 1;
        low += (x - low) * (0.52 * Math.exp(-t * 7) + 0.025);
        data[i] = low * Math.exp(-t * 9) * 0.28;
      }
      [0.013, 0.027, 0.043, 0.071, 0.103, 0.149].forEach(function (sec, k) {
        var index = Math.floor((sec + ch * 0.0017) * ctx.sampleRate);
        data[index] += (k % 2 ? -1 : 1) * 0.65 * Math.exp(-k * 0.35);
      });
    }
    return ir;
  }

  function makeGraph(ctx, offline) {
    var g = { ctx: ctx, offline: offline, voices: [], fans: 0, crowd: null, last: {},
      stops: 0, lastStop: -Infinity, stopAt: -Infinity, majorAt: -Infinity,
      majorLevel: 0, duckUntil: 0, end: Infinity };
    g.sfx = ctx.createGain(); g.crowdBus = ctx.createGain(); g.music = ctx.createGain();
    g.crowdDuck = ctx.createGain(); g.musicDuck = ctx.createGain();
    g.cheerBus = ctx.createGain(); g.cheerBus.gain.value = 0; g.cheerBus.connect(g.crowdBus);
    g.sum = ctx.createGain(); g.master = ctx.createGain();
    g.room = ctx.createConvolver(); g.room.buffer = impulse(ctx);
    var wet = ctx.createGain(); wet.gain.value = 0.32;
    g.room.connect(wet); wet.connect(g.sum);
    g.sfx.connect(g.sum);
    g.crowdBus.connect(g.crowdDuck); g.crowdDuck.connect(g.sum);
    g.music.connect(g.musicDuck); g.musicDuck.connect(g.sum);
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5;
    comp.attack.value = 0.003; comp.release.value = 0.18;
    var shaper = ctx.createWaveShaper(), curve = new Float32Array(8193);
    for (var i = 0; i < curve.length; i++) curve[i] = 0.9 * Math.tanh(1.12 * (i * 2 / (curve.length - 1) - 1));
    shaper.curve = curve; shaper.oversample = "2x";
    g.sum.connect(comp); comp.connect(shaper); shaper.connect(g.master); g.master.connect(ctx.destination);
    g.master.gain.value = offline ? 1 : (muted ? 0 : 1);
    buffers(ctx);
    return g;
  }

  // 上限は同時発音する音源64本。未来の予約も時間区間で数える。
  function reserve(g, start, end) {
    g.voices = g.voices.filter(function (v) { return v.end > g.ctx.currentTime; });
    var events = [{ t: start, d: 1 }];
    g.voices.forEach(function (v) {
      if (v.start < end && v.end > start) {
        events.push({ t: Math.max(start, v.start), d: 1 });
        events.push({ t: Math.min(end, v.end), d: -1 });
      }
    });
    events.sort(function (a, b) { return a.t - b.t || a.d - b.d; });
    var count = 0;
    for (var i = 0; i < events.length; i++) { count += events[i].d; if (count > 64) return null; }
    var ticket = { start: start, end: end };
    g.voices.push(ticket);
    return ticket;
  }

  // 合成関数の共通出口。終了時に音源・フィルタ・送りを解放。
  function voice(ctx, out, t0, p) {
    var dur = p.dur || 0.1, end = t0 + dur + 0.012;
    var ticket = reserve(out.g, t0, end);
    if (!ticket) return null;
    var nodes = [], source = p.noise ? ctx.createBufferSource() : ctx.createOscillator();
    nodes.push(source);
    if (p.noise) {
      var bank = buffers(ctx);
      source.buffer = p.noise === "pink" ? bank.pink : bank.white;
      source.loop = true; source.loopStart = bank.offset; source.loopEnd = 8;
    } else {
      source.type = p.type || "sine";
      source.frequency.setValueAtTime(p.freq || 100, t0);
      if (p.to) source.frequency.exponentialRampToValueAtTime(Math.max(20, p.to), t0 + dur);
      source.detune.value = p.detune || 0;
      if (p.vibrato) {
        var pitch = new Float32Array(96);
        for (var v = 0; v < pitch.length; v++) {
          var u = v / (pitch.length - 1);
          pitch[v] = (p.detune || 0) - 200 + 220 * Math.min(1, u / 0.18) - 60 * u + 16 * Math.sin(u * dur * 37);
        }
        source.detune.setValueCurveAtTime(pitch, t0, dur);
      }
    }
    var tail = source;
    if (p.filter) {
      var f = ctx.createBiquadFilter(); nodes.push(f); f.type = p.filter;
      f.Q.value = p.q || 0.7; f.frequency.setValueAtTime(p.cut || 2000, t0);
      if (p.cutTo) f.frequency.exponentialRampToValueAtTime(p.cutTo, t0 + (p.open || dur));
      tail.connect(f); tail = f;
    }
    if (p.vowel) {
      var mix = ctx.createGain(); nodes.push(mix);
      [450, 900].forEach(function (freq, i) {
        var form = ctx.createBiquadFilter(); nodes.push(form);
        form.type = "bandpass"; form.Q.value = 2.5;
        form.frequency.setValueAtTime(freq, t0);
        form.frequency.linearRampToValueAtTime(i ? 1300 : 800, t0 + dur * 0.55);
        tail.connect(form); form.connect(mix);
      });
      tail = mix;
    }
    var amp = ctx.createGain(); nodes.push(amp);
    var volume = (p.vol === undefined ? 0.1 : p.vol) * (out.scale === undefined ? 1 : out.scale);
    amp.gain.setValueAtTime(0, t0);
    if (p.grains) {
      p.grains.forEach(function (grain) {
        amp.gain.setValueAtTime(0, t0 + grain.at);
        amp.gain.linearRampToValueAtTime(volume * grain.amp, t0 + grain.at + 0.001);
        amp.gain.linearRampToValueAtTime(0, t0 + grain.at + grain.dur);
      });
    } else if (p.swell) {
      amp.gain.linearRampToValueAtTime(volume, t0 + dur * 0.94);
      amp.gain.linearRampToValueAtTime(0, t0 + dur);
    } else {
      var attack = Math.min(p.attack || 0.002, dur * 0.4);
      amp.gain.linearRampToValueAtTime(volume, t0 + attack);
      if (p.sustain) amp.gain.linearRampToValueAtTime(volume * 0.8, t0 + dur * 0.65);
      amp.gain.exponentialRampToValueAtTime(0.00001, t0 + dur);
      amp.gain.linearRampToValueAtTime(0, end);
    }
    tail.connect(amp); amp.connect(out.bus || out.g.sfx);
    var send = p.room === undefined ? (out.room || 0) : p.room;
    if (send > 0) {
      var roomGain = ctx.createGain(); nodes.push(roomGain); roomGain.gain.value = send;
      amp.connect(roomGain); roomGain.connect(out.g.room);
    }
    source.onended = function () {
      nodes.forEach(disconnect);
      var ix = out.g.voices.indexOf(ticket); if (ix >= 0) out.g.voices.splice(ix, 1);
    };
    if (p.noise) source.start(t0, rand(0.15, 5)); else source.start(t0);
    source.stop(end);
    ticket.source = source;
    return ticket;
  }

  function hit(ctx, out, t0, p) {
    voice(ctx, out, t0, { freq: p.freq || 150, to: p.to || 40, dur: p.dur || 0.25, vol: p.vol || 0.45 });
  }
  function cymbal(ctx, out, t0, p) {
    voice(ctx, out, t0, { noise: "white", filter: "highpass", cut: p.cut || 6500,
      dur: p.dur || 0.7, vol: p.vol || 0.1, room: 0.12 });
  }
  function chord(ctx, out, t0, p) {
    p.notes.forEach(function (freq) {
      voice(ctx, out, t0, { freq: freq, type: "sawtooth", detune: -6, dur: p.dur,
        filter: "lowpass", cut: p.brass ? 600 : (p.cut || 3500), cutTo: p.brass ? 3200 : 0,
        open: 0.045, attack: 0.012, vol: p.vol, room: p.room || 0.18 });
      voice(ctx, out, t0, { freq: freq, type: p.brass || p.doubleSaw ? "sawtooth" : "triangle",
        detune: 6, dur: p.dur, filter: "lowpass", cut: p.brass ? 600 : (p.cut || 3500),
        cutTo: p.brass ? 3200 : 0, open: 0.045, attack: 0.012, vol: p.vol * 0.7, room: 0.08 });
    });
  }
  function bell(ctx, out, t0, p) {
    voice(ctx, out, t0, { freq: p.freq, type: p.type || "triangle", dur: p.dur,
      attack: p.attack || 0.004, vol: p.vol, room: p.room || 0.12 });
    voice(ctx, out, t0, { freq: p.freq * 2, dur: p.dur * 0.8,
      attack: p.attack || 0.004, vol: p.vol * 0.22, room: p.room || 0.12 });
    if (p.noisy) voice(ctx, out, t0, { noise: "white", filter: "bandpass", cut: 2600, dur: 0.008, vol: 0.065 });
  }

  function crowdAmount(n) {
    if (n <= 0) return 0;
    if (n <= 5) return n * 0.015;
    if (n <= 60) return 0.075 + (n - 5) / 55 * 0.425;
    if (n <= 300) return 0.5 + (n - 60) / 240 * 0.3;
    return 0.8 + Math.min(1, (n - 300) / 1700) * 0.2;
  }
  function cheer(ctx, out, t0, p) {
    var n = p.fans, amount = crowdAmount(n) * p.strength;
    if (!amount) return;
    // 歓声はcrowd側へ。deathのduckが声にも効く。
    var crowdOut = { g: out.g, bus: out.g.cheerBus, scale: out.scale, room: 0 };
    var grains = [], at = 0.01, dur = p.dur;
    if (n <= 5) {
      for (var k = 0; k < Math.ceil(n); k++) grains.push({ at: rand(0.02, dur * 0.75), dur: rand(0.005, 0.009), amp: rand(0.5, 1) });
      grains.sort(function (a, b) { return a.at - b.at; });
    } else {
      while (at < dur - 0.012) {
        grains.push({ at: at, dur: rand(0.005, 0.009), amp: rand(0.3, 1) });
        at += rand(1 / 60, 1 / 30);
      }
      voice(ctx, crowdOut, t0, { noise: "pink", vowel: true, dur: dur, vol: 0.36 * amount, attack: 0.12, sustain: true });
      for (var i = 0; i < 8; i++) voice(ctx, crowdOut, t0 + rand(0, 0.06), {
        freq: 170 + i * 34 + rand(-10, 10), type: "sawtooth", detune: rand(-15, 15),
        vibrato: true, vowel: true, dur: dur * rand(0.72, 0.94), vol: 0.024 * amount, attack: 0.12, sustain: true
      });
      for (var j = 0; j < 2; j++) voice(ctx, crowdOut, t0 + 0.12 + j * 0.13, {
        freq: rand(900, 1500), to: rand(850, 1100), type: j ? "sawtooth" : "sine",
        filter: "lowpass", cut: 1800, dur: dur * 0.55, vol: 0.013 * amount, attack: 0.08
      });
    }
    voice(ctx, crowdOut, t0, { noise: "white", filter: "highpass", cut: 1400,
      dur: dur, grains: grains, vol: n <= 5 ? 0.055 * p.strength : 0.15 * amount });
  }

  function effect(ctx, out, t0, p) {
    var i, jitter, index = p.index || 0;
    switch (p.name) {
      case "lever":
        jitter = rand(0.97, 1.03);
        hit(ctx, out, t0, { freq: 118 * jitter, to: 44 * jitter, dur: 0.16, vol: 0.36 });
        [0, 0.026, 0.047].forEach(function (dt, j) {
          [2200, 3700].forEach(function (f) { voice(ctx, out, t0 + dt, {
            noise: "white", filter: "bandpass", cut: f * jitter, q: 3, dur: 0.008, vol: 0.23 * Math.pow(0.7, j), room: 0.08
          }); });
        });
        voice(ctx, out, t0 + 0.07, { freq: 240 * jitter, to: 150 * jitter, type: "triangle", dur: 0.1, vol: 0.07 });
        cymbal(ctx, out, t0, { dur: 0.003, vol: 0.12 });
        break;
      case "stop":
        hit(ctx, out, t0, { freq: 190, to: 90, dur: 0.06, vol: index === 2 ? 0.33 : 0.22 });
        voice(ctx, out, t0, { noise: "white", filter: "bandpass", cut: 1900, dur: 0.006, vol: 0.14 });
        bell(ctx, out, t0, { freq: [523, 659, 784][index], dur: 0.09 * (index === 2 ? 2.2 : 1), vol: 0.12 });
        break;
      case "ring":
        [1568, 2093, 3136].forEach(function (f, j) { voice(ctx, out, t0, {
          freq: f, dur: 0.35 + j * 0.075, vol: 0.062 - j * 0.012, room: 0.65
        }); }); break;
      case "upgrade":
        [659, 880, 1318].forEach(function (f, j) { bell(ctx, out, t0 + j * 0.09, {
          freq: f, dur: j === 2 ? 0.24 : 0.13, vol: 0.15, noisy: true, room: j === 2 ? 0.5 : 0.08
        }); }); break;
      case "evolve":
        voice(ctx, out, t0, { freq: 110, to: 440, type: "sawtooth", filter: "lowpass",
          cut: 300, cutTo: 4000, dur: 0.35, vol: 0.2, swell: true });
        chord(ctx, out, t0 + 0.35, { notes: [440, 659, 880], dur: 0.35, vol: 0.12, doubleSaw: true });
        cymbal(ctx, out, t0 + 0.35, { dur: 0.5, vol: 0.16 }); break;
      case "jackpot":
        hit(ctx, out, t0, { vol: 0.6 });
        chord(ctx, out, t0, { notes: [262, 392, 523, 659, 784, 1174], dur: 0.9, vol: 0.12 });
        [523, 659, 784, 1046, 1318].forEach(function (f, j) { bell(ctx, out, t0 + j * 0.07, { freq: f, dur: 0.22, vol: 0.13 }); });
        cymbal(ctx, out, t0, { dur: 1.2, vol: 0.2 });
        cheer(ctx, out, t0 + 0.03, { fans: p.fans, strength: 1, dur: 1.8 }); break;
      case "rushIn":
        voice(ctx, out, t0, { noise: "white", filter: "bandpass", cut: 400, cutTo: 6000,
          q: 2, dur: 0.55, vol: 0.22, swell: true, room: 0 });
        voice(ctx, out, t0, { freq: 98, to: 784, type: "sawtooth", filter: "lowpass",
          cut: 1700, dur: 0.55, vol: 0.17, swell: true, room: 0 });
        hit(ctx, out, t0 + 0.61, { vol: 0.48 });
        chord(ctx, out, t0 + 0.61, { notes: [440, 554, 659, 880], dur: 0.75, vol: 0.11 });
        cymbal(ctx, out, t0 + 0.61, { dur: 1, vol: 0.16 });
        cheer(ctx, out, t0 + 0.61, { fans: p.fans, strength: 1, dur: 1.8 }); break;
      case "fanfare":
        [523, 659, 784].forEach(function (f, j) { chord(ctx, out, t0 + j * 0.09, {
          notes: [f], dur: 0.17, vol: 0.19, brass: true
        }); });
        chord(ctx, out, t0 + 0.27, { notes: [1046, 784], dur: 0.6, vol: 0.18, brass: true });
        cheer(ctx, out, t0 + 0.27, { fans: p.fans, strength: 0.6, dur: 1.25 }); break;
      case "warn":
        [0, 0.24].forEach(function (dt) { [138, 146].forEach(function (f) {
          voice(ctx, out, t0 + dt, { freq: f, type: "sawtooth", filter: "lowpass", cut: 900, dur: 0.18, vol: 0.22, room: 0.08 });
        }); }); break;
      case "reach":
        [0, 0.18, 0.36].forEach(function (dt) { hit(ctx, out, t0 + dt, { freq: 70, to: 38, dur: 0.14, vol: 0.3 }); });
        voice(ctx, out, t0 + 0.36, { freq: 82.41, type: "sawtooth", filter: "lowpass", cut: 180,
          cutTo: 1800, dur: 0.4, vol: 0.18 });
        for (i = 0; i < 5; i++) cymbal(ctx, out, t0 + i * 0.09, { dur: 0.025, vol: 0.035 + i * 0.016 });
        break;
      case "safe":
        [880, 1174].forEach(function (f, j) {
          bell(ctx, out, t0 + j * 0.14, { freq: f, dur: 0.27, vol: 0.13, type: "sine", attack: 0.01, room: 0.6 });
          voice(ctx, out, t0 + j * 0.14, { freq: f, type: "triangle", dur: 0.22, vol: 0.045, attack: 0.01, room: 0.4 });
        }); break;
      case "ippatsu":
        voice(ctx, out, t0, { noise: "white", filter: "bandpass", cut: 250, cutTo: 5500,
          dur: 0.28, vol: 0.25, swell: true });
        hit(ctx, out, t0 + 0.28, { freq: 90, to: 30, dur: 0.6, vol: 0.72 });
        chord(ctx, out, t0 + 0.28, { notes: [131, 262, 392, 659, 1046], dur: 1.2, vol: 0.16, room: 0.3 });
        cymbal(ctx, out, t0 + 0.28, { dur: 1.6, vol: 0.25 });
        cheer(ctx, out, t0 + 0.28, { fans: p.fans, strength: 1.2, dur: 2 }); break;
      case "death":
        voice(ctx, out, t0, { noise: "white", filter: "bandpass", cut: 1200, q: 1.2, dur: 0.012, vol: 0.65, room: 0.55 });
        hit(ctx, out, t0, { freq: 60, to: 60, dur: 0.08, vol: 0.7 });
        voice(ctx, out, t0 + 0.015, { freq: 220, to: 28, dur: 1.5, vol: 0.48, room: 0.65 });
        voice(ctx, out, t0 + 0.015, { freq: 110, to: 20, type: "sawtooth", filter: "lowpass",
          cut: 400, cutTo: 80, dur: 1.5, vol: 0.28, room: 0.65 }); break;
      case "giji":
        [0, 0.12].forEach(function (dt) {
          voice(ctx, out, t0 + dt, { noise: "white", filter: "highpass", cut: 1100, dur: 0.1, vol: 0.16 });
          hit(ctx, out, t0 + dt, { freq: 200, to: 160, dur: 0.075, vol: 0.12 });
        });
        [440, 440, 587].forEach(function (f, j) { voice(ctx, out, t0 + j * 0.12, {
          freq: f, type: "square", filter: "lowpass", cut: 2000, dur: 0.09, vol: 0.13
        }); }); break;
    }
  }

  function duckGraph(g, t, ms) {
    g.duckUntil = Math.max(g.duckUntil, t + Math.max(0, number(ms, 0)) / 1000);
    [g.crowdDuck.gain, g.musicDuck.gain].forEach(function (gain) {
      hold(gain, t);
      gain.linearRampToValueAtTime(0.2, t + 0.02);
      gain.setValueAtTime(0.2, Math.max(t + 0.02, g.duckUntil));
      gain.linearRampToValueAtTime(1, Math.max(t + 0.02, g.duckUntil) + 0.35);
    });
  }

  function play(g, name, t) {
    if (NAMES.indexOf(name) < 0) return;
    if (name !== "stop" && g.last[name] !== undefined && t - g.last[name] < 0.06 - 0.000001) return;
    g.last[name] = t;
    var at = t, index = 0;
    if (name === "stop") {
      if (t - g.lastStop > 1.6 || g.stops >= 3) g.stops = 0;
      index = g.stops++;
      if (t - g.lastStop <= 0.015) at = Math.max(t, g.stopAt + 0.045);
      g.lastStop = t; g.stopAt = at;
    }
    if (name === "ring") at = Math.max(t, g.stopAt + 0.012);
    if (name === "lever" || name === "giji" || name === "ring") g.stops = 0;
    var scale = t - g.majorAt < 0.25 && LEVEL[name] < g.majorLevel ? 0.6 : 1;
    if (LEVEL[name] >= 3 && (t - g.majorAt >= 0.25 || LEVEL[name] >= g.majorLevel)) {
      g.majorAt = t; g.majorLevel = LEVEL[name];
    }
    if (name === "death") duckGraph(g, t, 2600);
    effect(g.ctx, { g: g, bus: g.sfx, scale: scale, room: 0.1 }, at,
      { name: name, index: index, fans: g.fans });
  }

  // ざわめきの小さな声。予約も実時間とオフラインで共通。
  function murmur(ctx, out, t0, p) {
    voice(ctx, out, t0, { noise: "pink", vowel: true, dur: rand(0.55, 1.1),
      vol: 0.05 * p.amount, attack: 0.15, sustain: true, room: 0 });
  }
  function crowdLoop(ctx, out, t0, p) {
    var layer = { sources: [], nodes: [], tickets: [], gain: ctx.createGain(), timer: null, stopped: false };
    layer.gain.gain.setValueAtTime(0, t0);
    layer.gain.gain.linearRampToValueAtTime(p.amount, t0 + 1.2);
    layer.gain.connect(out.g.crowdBus); layer.nodes.push(layer.gain);
    [280, 520, 1100].forEach(function (freq, i) {
      var ticket = reserve(out.g, t0, out.g.end), lfoTicket = reserve(out.g, t0, out.g.end);
      if (!ticket || !lfoTicket) {
        [ticket, lfoTicket].forEach(function (v) { if (v) v.end = t0; });
        return;
      }
      var src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), amp = ctx.createGain();
      var lfo = ctx.createOscillator(), depth = ctx.createGain(), bank = buffers(ctx);
      src.buffer = bank.pink; src.loop = true; src.loopStart = bank.offset; src.loopEnd = 8;
      filter.type = "bandpass"; filter.frequency.value = freq; filter.Q.value = 1.5;
      amp.gain.value = 0.03; depth.gain.value = 0.011;
      lfo.frequency.value = [0.13, 0.23, 0.4][i];
      src.connect(filter); filter.connect(amp); amp.connect(layer.gain);
      lfo.connect(depth); depth.connect(amp.gain);
      src.start(t0, 0.2 + i * 1.7); lfo.start(t0);
      layer.sources.push(src, lfo); layer.nodes.push(src, filter, amp, lfo, depth);
      layer.tickets.push(ticket, lfoTicket);
      var remaining = 2;
      function ended() {
        remaining--;
        if (!remaining) [src, filter, amp, lfo, depth].forEach(disconnect);
      }
      src.onended = ended; lfo.onended = ended;
      if (out.g.offline) { src.stop(out.g.end); lfo.stop(out.g.end); }
    });
    return layer;
  }
  function setCrowdGraph(g, n, t) {
    n = population(n); g.fans = n;
    // 客席が空になったら、既に鳴っている歓声も閉じる。
    ramp(g.cheerBus.gain, n > 0 ? 1 : 0, t, 0.01);
    var amount = crowdAmount(n);
    if (!n) {
      if (g.crowd) {
        var old = g.crowd;
        if (old.timer) clearTimeout(old.timer);
        ramp(old.gain.gain, 0, t, 1.2);
        old.stopped = true;
        old.sources.forEach(function (s) { try { s.stop(t + 1.2); } catch (ignore) {} });
        old.tickets.forEach(function (v) { v.end = t + 1.2; });
        // 最後の音源終了で共通の出力も外す。
        if (old.sources.length) {
          var last = old.sources[old.sources.length - 1], prev = last.onended;
          last.onended = function () { if (prev) prev(); disconnect(old.gain); };
        } else disconnect(old.gain);
        g.crowd = null;
      }
      return;
    }
    if (g.crowd) { ramp(g.crowd.gain.gain, amount, t, 1.2); return; }
    g.crowd = crowdLoop(g.ctx, { g: g }, t, { amount: amount });
    if (!g.offline) {
      var layer = g.crowd;
      function puff() {
        if (layer.stopped) return;
        if (!doc.hidden && !isMuted() && g.ctx.state === "running") {
          murmur(g.ctx, { g: g, bus: layer.gain }, g.ctx.currentTime, { amount: 1 });
        }
        layer.timer = setTimeout(puff, rand(4000, 9000));
      }
      layer.timer = setTimeout(puff, rand(4000, 9000));
    }
  }

  function getLive() {
    if (live) return live;
    var ctx = null;
    try {
      if (engineAc) ctx = engineAc();
      else {
        ctx = w.AC || null;
        if (!ctx) { var Ctor = w.AudioContext || w.webkitAudioContext; if (Ctor) ctx = new Ctor(); }
      }
      if (!ctx) return null;
      w.AC = ctx;
      live = makeGraph(ctx, false);
      if (fans > 0) setCrowdGraph(live, fans, ctx.currentTime);
    } catch (ignore) { return null; }
    return live;
  }
  function resume(ctx) {
    if (!doc.hidden && (ctx.state === "suspended" || ctx.state === "interrupted")) {
      try { return Promise.resolve(ctx.resume()).catch(function () {}); } catch (ignore) {}
    }
    return Promise.resolve();
  }
  function unlock() {
    var g = getLive();
    if (!g || doc.hidden) return Promise.resolve();
    if (g.unlocked && g.ctx.state === "running") return Promise.resolve();
    var result = resume(g.ctx).then(function () { if (g.ctx.state === "running") g.unlocked = true; });
    // iOSは無音バッファをユーザー操作内で再生する。
    try {
      var source = g.ctx.createBufferSource();
      if (!g.silent) g.silent = g.ctx.createBuffer(1, 1, g.ctx.sampleRate);
      source.buffer = g.silent; source.connect(g.master);
      source.onended = function () { disconnect(source); };
      source.start(0);
    } catch (ignore) {}
    return result;
  }
  function isMuted() { return !!w.muted; }
  function setMuted(value) {
    muted = !!value; w.muted = muted;
    var button = doc.getElementById("btn-mute");
    if (button) button.textContent = muted ? "音 OFF" : "音 ON";
    try { w.localStorage.setItem("chika_mute_v1", muted ? "1" : "0"); } catch (ignore) {}
    if (live) ramp(live.master.gain, muted ? 0 : 1, live.ctx.currentTime, 0.06);
  }
  function bindButton() {
    var button = doc.getElementById("btn-mute");
    if (!button || button === boundButton) return;
    boundButton = button; button.textContent = isMuted() ? "音 OFF" : "音 ON";
    button.addEventListener("click", function () {
      // エンジンが先に反転済み。単独ページだけ自分で反転する。
      setMuted(engineMute ? w.muted : !w.muted);
      if (!isMuted()) unlock();
    });
  }

  function musicBeat(ctx, out, t0, p) {
    var step = p.step, beat = Math.floor(step / 2);
    if (step % 2 === 0) {
      hit(ctx, out, t0, { freq: 120, to: 42, dur: 0.16, vol: 0.085 });
      voice(ctx, out, t0, { freq: beat % 8 < 4 ? 65.4 : 55, type: "triangle",
        filter: "lowpass", cut: 260, dur: 0.26, vol: 0.06, room: 0 });
      if (beat % 4 === 1 || beat % 4 === 3) voice(ctx, out, t0, {
        noise: "white", filter: "bandpass", cut: 1800, dur: 0.07, vol: 0.07, room: 0,
        grains: [{ at: 0, dur: 0.009, amp: 1 }, { at: 0.012, dur: 0.009, amp: 0.7 }, { at: 0.025, dur: 0.035, amp: 0.5 }]
      });
    } else voice(ctx, out, t0, { noise: "white", filter: "highpass", cut: 7500, dur: 0.035, vol: 0.04, room: 0 });
    voice(ctx, out, t0, { freq: NOTES[step % NOTES.length], type: "triangle", filter: "lowpass",
      cut: 1800, dur: 0.14, vol: 0.05, attack: 0.006, room: 0 });
  }
  function stopRushBgm() {
    if (bgmTimer !== null) clearInterval(bgmTimer);
    bgmTimer = null; w.rushBgmTimer = null;
    if (live) ramp(live.music.gain, 0, live.ctx.currentTime, 0.06);
  }
  function startRushBgm() {
    if (bgmTimer !== null || w.RM) return;
    bgmStep = 0; bgmNext = 0;
    function tick() {
      if (!doc.body || !doc.body.classList.contains("st-on") || w.RM) { stopRushBgm(); return; }
      if (doc.hidden || isMuted()) { bgmNext = 0; return; }
      var g = getLive(); if (!g) return;
      if (g.ctx.state !== "running") { resume(g.ctx); bgmNext = 0; return; }
      if (!bgmNext || bgmNext < g.ctx.currentTime) bgmNext = g.ctx.currentTime + 0.01;
      if (g.music.gain.value < 1) ramp(g.music.gain, 1, g.ctx.currentTime, 0.06);
      while (bgmNext < g.ctx.currentTime + 0.12) {
        musicBeat(g.ctx, { g: g, bus: g.music, scale: 1 }, bgmNext, { step: bgmStep++ });
        bgmNext += 60 / 140 / 2;
      }
    }
    bgmTimer = setInterval(tick, 25); w.rushBgmTimer = bgmTimer; tick();
  }

  function renderOffline(list, seconds) {
    return Promise.resolve().then(function () {
      var Ctor = w.OfflineAudioContext || w.webkitOfflineAudioContext;
      if (!Ctor) throw new Error("OfflineAudioContext is unavailable");
      var duration = number(seconds, 3);
      if (duration <= 0) throw new RangeError("seconds must be positive");
      var ctx = new Ctor(2, Math.ceil(duration * 44100), 44100), g = makeGraph(ctx, true);
      g.end = duration;
      var events = (Array.isArray(list) ? list : []).map(function (item, i) {
        return { name: item.name, at: Math.max(0, number(item.at, 0)), crowd: item.crowd, order: i };
      }).filter(function (item) { return item.at < duration; });
      events.sort(function (a, b) { return a.at - b.at || a.order - b.order; });
      // 小さな声も時系列で予約し、人数の変更を正しく反映する。
      for (var t = rand(4, 9); t < duration; t += rand(4, 9)) events.push({ name: "murmur", at: t, order: events.length });
      events.sort(function (a, b) { return a.at - b.at || a.order - b.order; });
      events.forEach(function (item) {
        if (item.crowd !== undefined) setCrowdGraph(g, item.crowd, item.at);
        if (item.name === "murmur") {
          if (g.crowd && g.fans > 0) murmur(ctx, { g: g, bus: g.crowd.gain }, item.at, { amount: 1 });
        } else play(g, item.name, item.at);
      });
      return ctx.startRendering();
    });
  }

  w.GameAudio = {
    unlock: unlock,
    setMuted: setMuted,
    isMuted: isMuted,
    setCrowd: function (n) { fans = population(n); if (live) setCrowdGraph(live, fans, live.ctx.currentTime); },
    duck: function (ms) { if (live) duckGraph(live, live.ctx.currentTime, ms); },
    renderOffline: renderOffline
  };
  w.sfx = function (name) {
    if (isMuted() || doc.hidden || NAMES.indexOf(name) < 0) return;
    var g = getLive(); if (!g) return;
    resume(g.ctx);
    play(g, name, g.ctx.currentTime);
  };
  w.tone = function (freq, dur, type, vol, delay, slideTo) {
    if (isMuted() || doc.hidden) return;
    var g = getLive(); if (!g) return;
    resume(g.ctx);
    voice(g.ctx, { g: g, bus: g.sfx, room: 0.1 }, g.ctx.currentTime + Math.max(0, number(delay, 0)), {
      freq: Math.max(20, number(freq, 440)), dur: Math.max(0.005, number(dur, 0.1)),
      type: ["sine", "square", "sawtooth", "triangle"].indexOf(type) >= 0 ? type : "square",
      vol: limit(number(vol, 0.12), 0, 1), to: number(slideTo, 0)
    });
  };
  // 旧タイマーが動いていた場合も二重化を防ぐ。
  if (w.rushBgmTimer) clearInterval(w.rushBgmTimer);
  w.rushBgmTimer = null;
  w.startRushBgm = startRushBgm; w.stopRushBgm = stopRushBgm;
  ["pointerdown", "touchend", "click", "keydown"].forEach(function (event) {
    doc.addEventListener(event, unlock, { passive: true });
  });
  // 画面を離れたら止め、戻ったら再開する。iOS で再開が断られた時は、次のタップの unlock が拾う。
  function sleep() {
    if (!live) return;
    bgmNext = 0; live.unlocked = false;
    try { Promise.resolve(live.ctx.suspend()).catch(function () {}); } catch (ignore) {}
  }
  function wakeUp() { if (live && !doc.hidden) { bgmNext = 0; resume(live.ctx); } }
  doc.addEventListener("visibilitychange", function () { if (doc.hidden) sleep(); else wakeUp(); });
  w.addEventListener("pagehide", sleep);
  w.addEventListener("pageshow", wakeUp);
  w.addEventListener("focus", wakeUp);
  bindButton();
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", bindButton, { once: true });
}());
