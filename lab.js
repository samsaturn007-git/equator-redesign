/* Studio experiments: salt, type, water, light and balance. Each one also draws its own selector tile.
   Stack is the only one in 3D. Its table and cartons are drawn by scenes/stack.js, and this file passes the hand on to it. */
(() => {
  'use strict';

  const lab = document.querySelector('[data-lab]');
  if (!lab) return;
  const $ = (selector) => lab.querySelector(selector);
  const $$ = (selector) => [...lab.querySelectorAll(selector)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const TAU = Math.PI * 2;
  const EQ = window.EQ ?? {};

  const frame = $('[data-stage-frame]');
  const stage = $('[data-stage]');
  const screen = $('[data-canvas]');
  const wordBox = $('[data-word]');
  const wordInput = $('[data-word-input]');
  const sunInput = $('[data-sun]');
  const live = $('[data-fact="live"]');

  /* Colours come from the page tokens, so the experiments follow them. */
  const token = (name) => getComputedStyle(stage).getPropertyValue(name).trim();
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const COLOR = { ink: token('--color-canvas'), raised: token('--color-control-border'), white: token('--color-text'), accent: token('--color-accent'), black: token('--color-on-accent') };
  const RGB = Object.fromEntries(Object.entries(COLOR).map(([name, hex]) => [name, rgb(hex)]));
  const syne = (weight, size) => `${weight} ${size}px Syne, sans-serif`;

  /* Drawings live in ordinary memory, not on the graphics card, so a hidden window or a page capture cannot lose them. */
  const PLAIN = { willReadFrequently: true };

  /* A small repeatable random source, so every still looks the same on each visit. */
  const seeded = (seed) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ---------- Salt ---------- */
  function Salt(width, height, { small = false } = {}) {
    const cell = small || width < 520 ? 1.5 : 2;
    const W = Math.max(40, Math.round(width / cell));
    const H = Math.max(30, Math.round(height / cell));
    const LIMIT = Math.round(W * H * 0.42);
    const SHAPES = ['Salt', 'orbs', 'Touch', 'steps', 'Pour'];
    const random = seeded(7);
    const solid = new Uint8Array(W * H);      // 1 marks the hidden shape
    const grains = new Uint8Array(W * H);     // brightness of each settled grain, 0 for none
    const picture = new ImageData(W, H);
    const layer = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const paper = layer.getContext('2d', PLAIN);
    let falling = [];
    let count = 0;
    let shape = 0;
    let spout = { x: W * 0.5, y: 0 };
    let pouring = false;
    let dirty = true;

    const free = (x, y) => x >= 0 && x < W && y < H && !solid[y * W + x] && !grains[y * W + x];
    const makeShape = () => {
      const c = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', PLAIN);
      const name = SHAPES[shape];
      if (name === 'orbs') {
        [[0.24, 0.62, 0.1], [0.5, 0.46, 0.14], [0.77, 0.66, 0.085]].forEach(([x, y, r]) => { c.beginPath(); c.arc(W * x, H * y, W * r, 0, TAU); c.fill(); });
      } else if (name === 'steps') {
        for (let i = 0; i < 5; i++) c.fillRect(W * (0.12 + i * 0.16), H * (0.42 + i * 0.09), W * 0.12, H * 0.035);
      } else {
        let size = W * 0.3;
        c.font = syne(700, size);
        size *= (W * 0.76) / c.measureText(name).width;
        c.font = syne(700, size);
        c.textAlign = 'center';
        c.textBaseline = 'alphabetic';
        c.fillText(name, W / 2, H * 0.76);
      }
      const { data } = c.getImageData(0, 0, W, H);
      for (let i = 0; i < W * H; i++) solid[i] = data[i * 4 + 3] > 110 ? 1 : 0;
    };
    // A resting grain moves on if there is room below it, beside and below it, or sometimes two steps to the side.
    const slide = (g) => {
      if (free(g.x, g.y + 1)) { g.y++; return true; }
      const side = random() < 0.5 ? 1 : -1;
      for (const s of [side, -side]) if (free(g.x + s, g.y) && free(g.x + s, g.y + 1)) { g.x += s; g.y++; return true; }
      if (random() < 0.62) for (const s of [side, -side]) if (free(g.x + s, g.y) && free(g.x + 2 * s, g.y) && free(g.x + 2 * s, g.y + 1)) { g.x += 2 * s; g.y++; return true; }
      return false;
    };
    // Two grains can land on one spot. The second one climbs until it finds room.
    const climb = (g) => { while (g.y > 0 && !free(g.x, g.y)) g.y--; return free(g.x, g.y); };
    const put = (g) => {
      grains[g.y * W + g.x] = g.shade;
      count++;
      dirty = true;
    };
    const shadeOf = () => 188 + Math.floor(random() * 67);
    const settleNow = (x, y) => {
      const g = { x: clamp(Math.round(x), 0, W - 1), y: Math.max(0, Math.round(y)), shade: shadeOf() };
      if (!free(g.x, g.y)) return;
      let guard = 0;
      while (slide(g) && guard++ < H * 4);
      put(g);
    };
    const prefill = () => {
      const total = Math.round(W * H * 0.085);
      for (let i = 0; i < total; i++) settleNow(W * (0.5 + (random() + random() - 1) * 0.5), 0);
    };
    const reset = () => { grains.fill(0); falling = []; count = 0; pouring = false; makeShape(); prefill(); dirty = true; };
    reset();

    return {
      reset() { shape = 0; reset(); },
      // The shape under the salt changes and every grain falls again.
      shuffle() {
        shape = (shape + 1) % SHAPES.length;
        const loose = [];
        for (let i = 0; i < W * H; i++) if (grains[i]) loose.push({ x: i % W, y: (i / W) | 0, v: random() * 1.2, shade: grains[i], f: random() });
        grains.fill(0);
        count = 0;
        makeShape();
        falling = [];
        if (reduced.matches) { loose.reverse().filter(climb).forEach((g) => settleNow(g.x, g.y)); } else falling = loose.filter(climb);
        dirty = true;
      },
      down(x, y) {
        spout = { x: x / cell, y: y / cell };
        if (reduced.matches) { for (let i = 0; i < 700; i++) settleNow(spout.x + (random() - 0.5) * 10, spout.y); return; }
        pouring = true;
      },
      move(x, y) { spout = { x: x / cell, y: y / cell }; dirty = true; },
      up() { pouring = false; },
      key(event, isDown) {
        if (event.key === ' ') { if (isDown) this.down(spout.x * cell, spout.y * cell); else pouring = false; return true; }
        const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        if (!step) return false;
        if (isDown) { spout = { x: clamp(spout.x + step[0] * W * 0.025, 0, W - 1), y: clamp(spout.y + step[1] * H * 0.04, 0, H * 0.9) }; dirty = true; }
        return true;
      },
      step() {
        if (pouring && count + falling.length < LIMIT) {
          for (let i = 0; i < 16; i++) {
            const x = Math.round(spout.x + (random() + random() - 1) * 5);
            const y = Math.round(spout.y - random() * 3);
            if (free(clamp(x, 0, W - 1), Math.max(0, y))) falling.push({ x: clamp(x, 0, W - 1), y: Math.max(0, y), v: 0.6 + random() * 0.8, shade: shadeOf(), f: random() });
          }
        }
        const rest = [];
        for (const g of falling) {
          g.v = Math.min(9, g.v + 0.28);
          let travel = g.v + g.f;
          g.f = travel % 1;
          travel |= 0;
          let alive = true;
          while (travel-- > 0) {
            if (free(g.x, g.y + 1)) { g.y++; continue; }
            if (slide(g)) { g.v = Math.min(g.v, 2.6); continue; }
            if (free(g.x, g.y)) { put(g); alive = false; } else alive = climb(g);
            break;
          }
          if (alive) rest.push(g);
        }
        if (falling.length || pouring) dirty = true;
        falling = rest;
        return pouring || falling.length > 0;
      },
      draw(c, w, h, focus) {
        if (dirty) {
          const { data } = picture;
          const [r, g, b] = RGB.white;
          const [br, bg, bb] = RGB.ink;
          const [sr, sg, sb] = RGB.raised;
          for (let i = 0, p = 0; i < W * H; i++, p += 4) {
            const shade = grains[i];
            if (shade) { const k = shade / 255; data[p] = r * k; data[p + 1] = g * k; data[p + 2] = b * k; } else if (solid[i]) { data[p] = sr; data[p + 1] = sg; data[p + 2] = sb; } else { data[p] = br; data[p + 1] = bg; data[p + 2] = bb; }
            data[p + 3] = 255;
          }
          for (const f of falling) {
            const p = (f.y * W + f.x) * 4;
            data[p] = r; data[p + 1] = g; data[p + 2] = b;
          }
          paper.putImageData(picture, 0, 0);
          dirty = false;
        }
        c.imageSmoothingEnabled = false;
        c.drawImage(layer, 0, 0, w, h);
        if (!small && (focus || pouring)) {
          c.fillStyle = COLOR.accent;
          c.beginPath();
          c.arc(spout.x * cell, Math.max(7, spout.y * cell), 6, 0, TAU);
          c.fill();
        }
      },
      live: () => { const n = count + falling.length; return `${n.toLocaleString('en-GB')} grains`; },
    };
  }

  /* ---------- Weight ---------- */
  const WORDS = ['Weight', 'Slowly', 'Gravity', 'Lantern', 'Harbour'];
  function Weight(width, height, { small = false } = {}) {
    let word = small ? WORDS[0] : wordInput.value;
    let pointer = 0.3;       // where the emphasis sits, from 0 to 1 across the word
    let force = 1;           // 0 leaves every letter light
    let weights = [];
    let spans = [];
    let size = 0;
    const heavy = (i, n, at, k) => 400 + 400 * k * Math.exp(-(((i - at * (n - 1)) / (n > 7 ? 1.3 : 1)) ** 2) / 1.5);
    const measure = document.createElement('canvas').getContext('2d');
    // The widest state decides the size, so the word never leaves the stage.
    const fit = () => {
      const letters = [...word];
      let most = 1;
      for (let at = 0; at <= 1.001; at += 0.1) {
        let total = 0;
        letters.forEach((letter, i) => { measure.font = syne(Math.round(heavy(i, letters.length, at, 1)), 100); total += measure.measureText(letter).width; });
        most = Math.max(most, total / 100);
      }
      size = Math.min(height * 0.62, width * 0.88 / most);
    };
    const build = () => {
      weights = [...word].map((_, i) => heavy(i, word.length, pointer, force));
      fit();
      if (small) return;
      wordBox.style.fontSize = `${size.toFixed(1)}px`;
      wordBox.replaceChildren(...[...word].map((letter) => Object.assign(document.createElement('span'), { textContent: letter })));
      spans = [...wordBox.children];
      paint();
    };
    const paint = () => spans.forEach((span, i) => { span.style.fontWeight = String(Math.round(weights[i])); });
    const setWord = (text) => { word = text; build(); };
    build();
    return {
      reset() { pointer = 0.3; force = 0; setWord(WORDS[0]); wordInput.value = word; weights = weights.map(() => 400); paint(); },
      shuffle() {
        const i = WORDS.indexOf(word);
        pointer = [0.3, 0.75, 0.5, 0.1, 0.9][(i + 1) % 5];
        force = 1;
        setWord(WORDS[(i + 1) % WORDS.length]);
        wordInput.value = word;
      },
      type(text) { setWord(text); },
      hover: true,
      down(x, y) { this.move(x, y); if (reduced.matches) { this.step(400); } },
      move(x, y) {
        pointer = clamp((x / width - 0.06) / 0.88, 0, 1);
        force = clamp(1.25 - Math.abs(y / height - 0.5) * 1.6, 0, 1);
      },
      up() {},
      key(event, isDown) {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!step) return false;
        if (isDown) { force = 1; pointer = clamp(pointer + step / Math.max(1, word.length - 1), 0, 1); if (reduced.matches) this.step(400); }
        return true;
      },
      step(dt) {
        const k = 1 - Math.exp(-dt / 70);
        let busy = false;
        weights = weights.map((w, i) => {
          const to = heavy(i, word.length, pointer, force);
          if (Math.abs(to - w) < 0.6) return to;
          busy = true;
          return w + (to - w) * k;
        });
        paint();
        return busy;
      },
      draw(c, w, h) {
        c.fillStyle = COLOR.ink;
        c.fillRect(0, 0, w, h);
        if (!small) return;
        c.fillStyle = COLOR.white;
        c.textBaseline = 'middle';
        const parts = [...word].map((letter, i) => { c.font = syne(Math.round(weights[i]), size); return [letter, c.font, c.measureText(letter).width]; });
        let x = (w - parts.reduce((sum, part) => sum + part[2], 0)) / 2;
        for (const [letter, font, wide] of parts) { c.font = font; c.fillText(letter, x, h * 0.52); x += wide; }
      },
      live: () => (weights.length ? `Heaviest letter ${Math.round(Math.max(...weights))}` : 'No letters yet'),
    };
  }

  /* ---------- Wake ---------- */
  function Wake(width, height, { small = false } = {}) {
    const cell = small ? 1.6 : Math.max(2.4, Math.sqrt(width * height / 46000));
    const W = Math.max(40, Math.round(width / cell));
    const H = Math.max(30, Math.round(height / cell));
    let now = new Float32Array(W * H);
    let before = new Float32Array(W * H);
    const picture = new ImageData(W, H);
    const layer = Object.assign(document.createElement('canvas'), { width: W, height: H });
    const paper = layer.getContext('2d', PLAIN);
    const random = seeded(11);
    let drops = 0;
    let last = null;
    let pattern = 0;
    let calm = 0;
    const size = Math.max(2, W * 0.014);

    // The lamp above the water: a warm streak that every ripple bends.
    const LAMP = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) LAMP[i] = Math.exp(-((i / 1023 * 4) ** 2));
    const bell = (v) => { const i = (Math.abs(v) * 255.75) | 0; return i > 1023 ? 0 : LAMP[i]; };

    const drop = (x, y, power = 1, counted = true) => {
      const r = Math.ceil(size * 2.2);
      const cx = Math.round(x / cell);
      const cy = Math.round(y / cell);
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        const px = cx + i;
        const py = cy + j;
        if (px < 1 || py < 1 || px >= W - 1 || py >= H - 1) continue;
        now[py * W + px] -= power * Math.exp(-(i * i + j * j) / (size * size));
      }
      if (counted) drops++;
      calm = 0;
    };
    const advance = () => {
      let energy = 0;
      for (let y = 1; y < H - 1; y++) {
        for (let i = y * W + 1, end = y * W + W - 1; i < end; i++) {
          const value = ((now[i - 1] + now[i + 1] + now[i - W] + now[i + W]) * 0.5 - before[i]) * 0.989;
          before[i] = value;
          energy += value < 0 ? -value : value;
        }
      }
      [now, before] = [before, now];
      return energy / (W * H);
    };
    const PATTERNS = [
      [[0.36, 0.42], [0.66, 0.62]], [[0.25, 0.3], [0.5, 0.55], [0.75, 0.3]], [[0.5, 0.5]],
      [[0.2, 0.7], [0.4, 0.5], [0.6, 0.35], [0.8, 0.25]],
    ];
    const lay = (n) => { PATTERNS[n].forEach(([x, y]) => drop(x * width, y * height, 2.2)); };
    const still = () => { now.fill(0); before.fill(0); drops = 0; lay(pattern); for (let i = 0; i < (small ? 26 : 46); i++) advance(); };
    still();

    return {
      reset() { pattern = 0; now.fill(0); before.fill(0); drops = 0; calm = 0; if (reduced.matches) still(); },
      shuffle() { pattern = (pattern + 1) % PATTERNS.length; if (reduced.matches) still(); else lay(pattern); },
      down(x, y) { drop(x, y, 1.9); last = [x, y]; if (reduced.matches) for (let i = 0; i < 34; i++) advance(); },
      move(x, y, pressed) {
        if (!pressed || reduced.matches) return;
        const far = last ? Math.hypot(x - last[0], y - last[1]) : 99;
        if (far < size * cell * 1.3) return;
        drop(x, y, 0.75);
        last = [x, y];
      },
      up() { last = null; },
      key(event, isDown) {
        if (event.key !== 'Enter') return false;
        if (isDown) this.down(width * (0.2 + random() * 0.6), height * (0.25 + random() * 0.5));
        return true;
      },
      step() {
        const energy = Math.max(advance(), advance());
        calm = energy < 0.0011 ? calm + 1 : 0;
        if (calm > 30) { now.fill(0); before.fill(0); return false; }
        return true;
      },
      draw(c, w, h) {
        const { data } = picture;
        const [r, g, b] = RGB.white;
        const [br, bg, bb] = RGB.ink;
        for (let y = 0, p = 0; y < H; y++) {
          const v = y / H;
          for (let x = 0; x < W; x++, p += 4) {
            const i = y * W + x;
            const gx = x > 0 && x < W - 1 ? now[i + 1] - now[i - 1] : 0;
            const gy = y > 0 && y < H - 1 ? now[i + W] - now[i - W] : 0;
            const u = x / W + gx * 0.34 - 0.63;
            const t = v + gy * 0.34;
            const streak = bell(u / (0.045 + v * 0.05)) * bell((t - 0.52) / 0.42);
            const glow = bell(u / 0.34) * bell((t - 0.46) / 0.62);
            const glint = Math.max(0, gx * 0.9 - gy * 1.3);
            const light = Math.min(1, streak * 0.92 + glow * 0.17 + glint * (0.16 + glow * 1.1) + 0.012);
            data[p] = br + (r - br) * light;
            data[p + 1] = bg + (g - bg) * light * 0.965;
            data[p + 2] = bb + (b - bb) * light * 0.88;
            data[p + 3] = 255;
          }
        }
        paper.putImageData(picture, 0, 0);
        c.imageSmoothingEnabled = true;
        c.imageSmoothingQuality = 'high';
        c.drawImage(layer, 0, 0, w, h);
      },
      live: () => (drops === 1 ? '1 ripple' : `${drops} ripples`),
    };
  }

  /* ---------- Shadow ---------- */
  function Shadow(width, height, { small = false, poster = false } = {}) {
    const START = { height: 14, turn: -24 };
    const MOST = 50;
    let sun = { ...START };
    let goal = { ...START };
    const SCENES = [START, { height: 5, turn: 30 }, { height: 32, turn: -48 }, { height: 2, turn: -8 }, { height: 9, turn: 46 }];
    let scene = 0;
    let held = false;
    // The chair is eleven solid boxes: x, y and z from and to, in chair heights.
    const BOXES = [
      [-0.24, 0.43, -0.23, 0.24, 0.48, 0.23],
      [-0.24, 0, 0.18, -0.19, 0.43, 0.23], [0.19, 0, 0.18, 0.24, 0.43, 0.23],
      [-0.24, 0, -0.23, -0.19, 1, -0.18], [0.19, 0, -0.23, 0.24, 1, -0.18],
      [-0.19, 0.84, -0.225, 0.19, 0.97, -0.185], [-0.19, 0.64, -0.225, 0.19, 0.74, -0.185],
      [-0.19, 0.16, 0.19, 0.19, 0.2, 0.22], [-0.19, 0.16, -0.22, 0.19, 0.2, -0.19],
      [-0.23, 0.2, -0.18, -0.2, 0.24, 0.18], [0.2, 0.2, -0.18, 0.23, 0.24, 0.18],
    ];
    const FACES = [[0, 1, 3, 2, [0, 0, -1]], [4, 5, 7, 6, [0, 0, 1]], [0, 1, 5, 4, [0, -1, 0]], [2, 3, 7, 6, [0, 1, 0]], [0, 2, 6, 4, [-1, 0, 0]], [1, 3, 7, 5, [1, 0, 0]]];
    const YAW = 0.62;
    const turned = ([x, y, z]) => [x * Math.cos(YAW) + z * Math.sin(YAW), y, -x * Math.sin(YAW) + z * Math.cos(YAW)];
    const corners = BOXES.map(([x0, y0, z0, x1, y1, z1]) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => turned([i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0])));
    // Camera: in front of the chair, above it, looking down.
    const EYE = [0, 1.75, 3.7];
    const PITCH = -0.34;
    const project = ([x, y, z]) => {
      const dy = y - EYE[1];
      const dz = EYE[2] - z;
      const up = dy * Math.cos(PITCH) - dz * Math.sin(PITCH) * 1;
      const deep = Math.max(0.12, dz * Math.cos(PITCH) + dy * Math.sin(PITCH));
      // On the social card the chair stands lower and further to the left, clear of the words.
      const f = poster ? width * 1.5 : height * 1.62;
      return [width * (poster ? 0.42 : 0.5) + x * f / deep, height * (poster ? 0.68 : 0.47) - up * f / deep, deep];
    };
    const hull = (points) => {
      const p = points.toSorted((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const half = (list) => list.reduce((out, q) => { while (out.length > 1 && cross(out.at(-2), out.at(-1), q) <= 0) out.pop(); out.push(q); return out; }, []);
      return [...half(p).slice(0, -1), ...half(p.toReversed()).slice(0, -1)];
    };
    const polygon = (c, points) => { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
    const sunSpot = () => [width * (0.5 + sun.turn / 62 * 0.44), height * (0.36 - sun.height / MOST * 0.27)];
    const fromPoint = (x, y) => ({ turn: clamp((x / width - 0.5) / 0.44 * 62, -62, 62), height: clamp((0.36 - y / height) / 0.27 * MOST, 0, MOST) });
    const say = () => { if (!small) { sunInput.value = String(Math.round(goal.height)); sunInput.setAttribute('aria-valuetext', `${Math.round(goal.height)} degrees`); } };
    const aim = (to) => { goal = { ...goal, ...to }; if (reduced.matches) sun = { ...goal }; say(); };

    return {
      reset() { scene = 0; aim(START); },
      shuffle() { scene = (scene + 1) % SCENES.length; aim(SCENES[scene]); },
      slider(value) { aim({ height: value }); },
      down(x, y) { held = true; aim(fromPoint(x, y)); },
      move(x, y, pressed) { if (pressed && held) aim(fromPoint(x, y)); },
      up() { held = false; },
      key(event, isDown) {
        const step = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] }[event.key];
        if (!step) return false;
        if (isDown) aim({ turn: clamp(goal.turn + step[0], -62, 62), height: clamp(goal.height + step[1], 0, MOST) });
        return true;
      },
      step(dt) {
        const k = 1 - Math.exp(-dt / 90);
        const far = Math.abs(goal.height - sun.height) + Math.abs(goal.turn - sun.turn);
        if (far < 0.05) { sun = { ...goal }; return false; }
        sun = { height: sun.height + (goal.height - sun.height) * k, turn: sun.turn + (goal.turn - sun.turn) * k };
        return true;
      },
      sync: say,
      set(value) { sun = goal = { height: value, turn: START.turn }; },
      draw(c, w, h) {
        const angle = Math.max(0.9, sun.height) * Math.PI / 180;
        const turn = sun.turn * Math.PI / 180;
        // The sun stands behind the chair, so the shadow falls towards the visitor.
        const reach = 1 / Math.tan(angle);
        const dx = -Math.sin(turn) * reach;
        const dz = Math.cos(turn) * reach;
        c.fillStyle = COLOR.accent;
        c.fillRect(0, 0, w, h);
        c.fillStyle = COLOR.ink;
        for (const box of corners) {
          // Shadow points are kept in front of the camera, so very long shadows leave the picture cleanly.
          const points = [];
          for (const [x, y, z] of box) {
            const far = z + dz * y;
            const keep = far > 3.2 ? (3.2 - z) / (dz * y) : 1;
            points.push(project([x + dx * y * keep, 0, z + dz * y * keep]));
          }
          polygon(c, hull(points));
          c.fill();
        }
        const faces = [];
        for (const box of corners) for (const [a, b, d, e, n] of FACES) {
          const points = [a, b, d, e].map((i) => box[i]);
          const normal = turned(n);
          const middle = points.reduce((m, p) => m.map((v, i) => v + p[i] / 4), [0, 0, 0]);
          const toEye = EYE.map((v, i) => v - middle[i]);
          if (normal[0] * toEye[0] + normal[1] * toEye[1] + normal[2] * toEye[2] <= 0) continue;
          faces.push({ points: points.map(project), far: Math.hypot(...toEye), up: normal[1], side: normal[0] });
        }
        faces.sort((p, q) => q.far - p.far);
        for (const { points, up, side } of faces) {
          const light = up > 0.5 ? 0.34 : Math.max(0, -side * Math.sign(sun.turn || 1) * -0.12) + 0.05;
          c.fillStyle = `rgb(${RGB.ink.map((v, i) => Math.round(v + (RGB.white[i] - v) * light)).join(' ')})`;
          polygon(c, points);
          c.fill();
        }
        if (poster) return;
        const [sx, sy] = sunSpot();
        const r = Math.min(w, h) * 0.055;
        // Near the horizon the whole picture goes dark, and the sun with it.
        const dark = 1 - clamp(sun.height / 7, 0, 1);
        if (dark > 0) { c.globalAlpha = dark ** 1.6 * 0.94; c.fillStyle = COLOR.ink; c.fillRect(0, 0, w, h); }
        c.globalAlpha = 1 - dark * 0.55;
        c.fillStyle = COLOR.white;
        c.beginPath();
        c.arc(sx, sy, r, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
      },
      live: () => `Sun at ${Math.round(sun.height)}\u00b0`,
    };
  }

  /* ---------- Stack ---------- */
  function Stack(width, height, { small = false } = {}) {
    const hand = () => EQ.stack;
    const picture = small ? Object.assign(new Image(), { src: 'assets/images/saltpan-carton-state-sealed.webp' }) : null;
    return {
      reset() { hand()?.reset(); },
      shuffle() { hand()?.shuffle(); },
      down(x, y) { hand()?.down(x, y); },
      move(x, y) { hand()?.move(x, y); },
      up() { hand()?.up(); },
      leave() { hand()?.drop(); },
      key: (event, isDown) => hand()?.key(event, isDown) ?? false,
      step: () => false,
      picture,
      draw(c, w, h) {
        c.fillStyle = COLOR.ink;
        c.fillRect(0, 0, w, h);
        if (!picture?.naturalWidth) return;
        const size = h * 1.02;
        c.drawImage(picture, (w - size) / 2, (h - size) / 2, size, size);
      },
      live: () => !off.hidden ? 'Still image' : hand()?.live() ?? 'Setting the table',
    };
  }

  /* ---------- The stage ---------- */
  const KINDS = {
    salt: { make: Salt, name: 'Salt experiment', try: 'Press and hold anywhere on the stage', keys: 'Hold Space to pour, arrows move the spout', studying: 'How loose grains find their slope' },
    weight: { make: Weight, name: 'Weight experiment', try: 'Type a word of up to ten letters, then move across it', keys: 'Left and right arrows move the emphasis', studying: 'How emphasis moves through a word' },
    wake: { make: Wake, name: 'Wake experiment', try: 'Draw across the water', keys: 'Enter drops a ripple', studying: 'How ripples cross and bend light' },
    shadow: { make: Shadow, name: 'Shadow experiment', try: 'Drag the sun or use the slider', keys: 'Arrows move the sun', studying: 'How the height of the sun sets the length of a shadow' },
    stack: { make: Stack, name: 'Stack experiment', try: 'Pick up a carton and let it go on top of another', keys: 'Space picks up or lets go, arrows and Page Up or Down move it', studying: 'How weight and friction hold a pile together' },
  };
  const tiles = $$('[data-exp]');
  const pauseButton = $('[data-lab-pause]');
  let kind = 'salt';
  EQ.lab = { kind, paused: false };
  let engine = null;
  let box = { w: 0, h: 0 };
  let paused = false;
  let visible = false;
  let running = 0;
  let last = 0;
  const context = screen.getContext('2d', PLAIN);

  const sizeCanvas = (canvas, w, h) => {
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const c = canvas.getContext('2d', PLAIN);
    c.setTransform(scale, 0, 0, scale, 0, 0);
    return c;
  };
  const say = () => { const text = engine.live(); if (live.textContent !== text) live.textContent = text; };
  const draw = () => { engine.draw(context, box.w, box.h, stage.matches(':focus-visible')); say(); };
  /* The first frame of each experiment is also kept as the canvas's own background, until something moves. */
  let still = '';
  let fresh = false;
  const dropStill = () => {
    fresh = false;
    if (!still) return;
    screen.style.backgroundImage = '';
    URL.revokeObjectURL(still);
    still = '';
  };
  const keepStill = () => {
    dropStill();
    fresh = true;
    const shown = engine;
    screen.toBlob((blob) => {
      if (!blob || !fresh || engine !== shown) return;
      still = URL.createObjectURL(blob);
      screen.style.backgroundImage = `url("${still}")`;
    });
  };
  const allowed = () => engine && visible && !paused && !document.hidden && !reduced.matches;
  const loop = (time) => {
    running = 0;
    if (!allowed()) return;
    const busy = engine.step(Math.min(48, time - last || 16));
    last = time;
    if (busy) dropStill();
    draw();
    if (busy) running = requestAnimationFrame(loop);
  };
  // Frames are only asked for while something is moving, on screen and not paused.
  const wake = () => {
    if (!engine) return;
    if (reduced.matches) { draw(); return; }
    if (allowed() && !running) { last = performance.now(); running = requestAnimationFrame(loop); }
  };
  // Every action by the visitor goes through here.
  const stir = () => { dropStill(); wake(); };
  const setPaused = (value) => {
    paused = EQ.lab.paused = value;
    pauseButton.querySelector('.ph').className = `ph ph-${value ? 'play' : 'pause'}`;
    pauseButton.lastElementChild.textContent = value ? 'Resume' : 'Pause';
    if (!value) { wake(); EQ.stack?.mark(); }
  };
  const off = $('[data-stack-off]');
  const showOff = () => {
    const still = kind === 'stack' && (reduced.matches || EQ.scenes === 'off' || EQ.stackUnavailable);
    off.hidden = !still;
    $('[data-stack-reason]').textContent = reduced.matches
      ? 'Stack stays still while reduced motion is on.'
      : 'Stack needs 3D graphics, which are unavailable here.';
    $('.lab__desk').hidden = $('.lab__says').hidden = !!still;
    pauseButton.hidden = reduced.matches;
  };
  const build = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    box = { w, h };
    sizeCanvas(screen, w, h);
    wordBox.hidden = kind !== 'weight';
    engine = KINDS[kind].make(w, h);
    if (kind === 'shadow') {
      engine.set(Number(sunInput.value));
      engine.sync();
    }
    draw();
    keepStill();
    wake();
  };
  const panel = $('#lab_stage');
  const compact = matchMedia('(max-width:767px)');
  let startAt = 0;
  const positionStage = () => {
    if (compact.matches) tiles.find(b => b.dataset.exp === kind).after(panel);
    else lab.append(panel);
  };
  const page = step => {
    const count = compact.matches ? 5 : innerWidth < 1200 ? 2 : 3;
    const max = tiles.length - count;
    startAt = step ? (startAt + step + max + 1) % (max + 1) : Math.min(max,startAt);
    tiles.forEach((b,i) => {
      b.parentElement.hidden = i < startAt || i >= startAt + count;
    });
    if (step) paintTiles();
  };
  $('[data-lab-prev]').onclick = () => page(-1);
  $('[data-lab-next]').onclick = () => page(1);
  compact.addEventListener('change', () => { positionStage(); page(0); });
  page(0);
  $('[data-lab-close]').onclick = () => {
    setPaused(true);
    engine?.leave?.();
    panel.hidden = true;
    EQ.lab.kind = '';
    EQ.say('lab');
    startAt = tiles.findIndex(b => b.dataset.exp === kind);
    page(0);
    tiles.forEach(b => { b.setAttribute('aria-expanded','false'); b.setAttribute('aria-pressed','false'); });
    tiles.find(b => b.dataset.exp === kind).focus();
    paintTiles();
  };
  let opening;
  const choose = (name) => {
    engine?.leave?.();
    kind = name;
    if (name === 'weight') wordInput.value = WORDS[0];
    if (name === 'shadow') sunInput.value = sunInput.defaultValue;
    EQ.lab.kind = stage.dataset.kind = name;
    EQ.say?.('lab');
    showOff();
    positionStage();
    panel.hidden = false;
    tiles.forEach(b => {
      b.setAttribute('aria-expanded', String(b.dataset.exp === name));
      b.setAttribute('aria-pressed', String(b.dataset.exp === name));
    });
    $$('[data-says]').forEach((p) => p.classList.toggle('is-on', p.dataset.says === name));
    $$('[data-tool]').forEach((tool) => { tool.hidden = tool.dataset.tool !== name; });
    const facts = KINDS[name];
    stage.setAttribute('aria-label', facts.name);
    for (const fact of ['try', 'keys', 'studying']) $(`[data-fact="${fact}"]`).textContent = facts[fact];
    setPaused(false);
    build();
    opening?.cancel();
    if (!reduced.matches) opening = frame.animate({opacity:[.45,1],transform:['translateY(8px)','none']},{duration:200,easing:'ease-out'});
    stage.focus({preventScroll:true});
    panel.scrollIntoView({block:'start', behavior:reduced.matches ? 'instant' : 'smooth'});
  };
  tiles.forEach((b) => b.addEventListener('click', () => choose(b.dataset.exp)));
  EQ.hear?.('stack', () => { if (kind === 'stack' && engine) say(); });
  EQ.hear?.('scenes', () => { showOff(); if (kind === 'stack' && engine) say(); });

  /* Pointer: a mouse acts at once. A finger acts after a short press, or a sideways drag, so the page can still scroll. */
  const point = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let press = null;
  const begin = (e) => {
    if (paused) setPaused(false);
    press.on = true;
    clearTimeout(press.timer);
    engine.down(...point(e));
    stir();
  };
  stage.addEventListener('pointerdown', (e) => {
    if (e.button || !engine) return;
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, timer: 0 };
    if (e.pointerType === 'mouse') { stage.setPointerCapture(e.pointerId); begin(e); } else press.timer = setTimeout(() => { if (press) begin(e); }, 180);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!engine) return;
    if (press && !press.on && Math.abs(e.clientX - press.x) > 8) begin(e);
    if (reduced.matches && !press?.on) return;
    if (press?.on || (e.pointerType === 'mouse' && EQ.hover.matches && engine.hover)) { engine.move(...point(e), Boolean(press?.on)); stir(); }
  });
  const end = (e) => {
    if (!press) return;
    clearTimeout(press.timer);
    // A quick tap still counts as one press.
    if (!press.on && e.type === 'pointerup') begin(e);
    press = null;
    engine.up();
    stir();
  };
  ['pointerup', 'pointercancel'].forEach((type) => stage.addEventListener(type, end));
  stage.addEventListener('touchmove', (e) => { if (press?.on && e.cancelable) e.preventDefault(); }, { passive: false });
  stage.addEventListener('contextmenu', (e) => { if (press) e.preventDefault(); });
  const key = (e, isDown) => {
    if (e.target !== stage || !engine || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!engine.key(e, isDown)) return;
    e.preventDefault();
    if (isDown && paused) setPaused(false);
    stir();
  };
  stage.addEventListener('keydown', (e) => key(e, true));
  stage.addEventListener('keyup', (e) => key(e, false));
  stage.addEventListener('blur', () => { engine?.up(); engine?.leave?.(); if (engine) draw(); EQ.stack?.mark(); });
  stage.addEventListener('focus', () => { if (engine) draw(); EQ.stack?.mark(); });

  wordInput.addEventListener('input', () => { if (kind === 'weight') { engine.type(wordInput.value); draw(); stir(); } });
  sunInput.addEventListener('input', () => { if (kind === 'shadow') { engine.slider(Number(sunInput.value)); stir(); } });

  $('[data-lab-reset]').addEventListener('click', () => { setPaused(false); engine.reset(); draw(); stir(); });
  $('[data-lab-shuffle]').addEventListener('click', () => { setPaused(false); engine.shuffle(); draw(); stir(); });
  pauseButton.addEventListener('click', () => setPaused(!paused));

  const full = $('[data-lab-full]');
  if (document.fullscreenEnabled) {
    full.addEventListener('click', () => frame.requestFullscreen());
    $('[data-lab-exit]').addEventListener('click', () => document.exitFullscreen());
    document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement === frame) stage.focus(); });
  } else full.hidden = true;

  /* With reduced motion nothing runs, so there is nothing to pause. */
  const preference = () => {
    showOff();
    if (reduced.matches) opening?.cancel();
    if (engine) { cancelAnimationFrame(running); running = 0; build(); }
  };
  reduced.addEventListener('change', preference);

  new IntersectionObserver((entries) => { visible = entries.at(-1).isIntersecting; if (visible) wake(); }).observe(stage);

  let tileStills = [];
  const paintTiles = () => {
    tileStills = tiles.flatMap((b) => {
      const canvas = b.querySelector('canvas');
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return [];
      const experiment = KINDS[b.dataset.exp].make(w, h, { small: true });
      const show = () => experiment.draw(sizeCanvas(canvas, w, h), w, h);
      const keep = () => { show(); canvas.style.backgroundImage = `url("${canvas.toDataURL()}")`; };
      keep();
      experiment.picture?.decode().then(keep, () => {});
      return [show];
    });
  };

  /* Draw again when the page comes back, or when the browser has thrown a drawing away. */
  const redraw = () => {
    if (!engine) return;
    sizeCanvas(screen, box.w, box.h);
    draw();
    tileStills.forEach((show) => show());
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) redraw(); wake(); });
  addEventListener('pageshow', redraw);
  [screen, ...tiles.map((b) => b.querySelector('canvas'))].forEach((canvas) => canvas.addEventListener('contextrestored', redraw));

  /* The chair of the Shadow experiment also stands on the Long Dusk social card, lit by the sun of the chosen evening. */
  EQ.chair = (canvas, height) => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const chair = Shadow(w, h, { small: true, poster: true });
    chair.set(height);
    chair.draw(sizeCanvas(canvas, w, h), w, h);
  };
  EQ.say?.('chair');

  /* The drawings use the page typeface and are made shortly before the section arrives. */
  $('[data-says="salt"]').classList.add('is-on');
  let started = false;
  const start = async () => {
    if (started) return;
    started = true;
    try { await Promise.all([document.fonts.load('400 100px Syne'), document.fonts.load('700 100px Syne')]); } catch { /* the fallback typeface still works */ }
    preference();
    let timer = 0;
    let tileWidth;
    new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === tileWidth) return;
      tileWidth = entry.contentRect.width;
      page(0);
      paintTiles();
    }).observe($('.tiles'));
    new ResizeObserver(() => {
      clearTimeout(timer);
      if (stage.clientWidth === box.w && stage.clientHeight === box.h) return;
      timer = setTimeout(build, 120);
    }).observe(stage);
  };
  const near = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) { near.disconnect(); start(); } }, { rootMargin: '1200px 0px' });
  near.observe(lab);
  // Visitors who never scroll this far still get finished drawings, made once the page has nothing else to do.
  const quiet = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 3000 }) : setTimeout(start, 1200));
  if (document.readyState === 'complete') quiet(); else addEventListener('load', quiet, { once: true });
})();
