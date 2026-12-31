/* Small integer-pixel stage. Paint the landscape once, then animate the water and the angler. */
'use strict';
const Lake = (() => {
  const canvas = document.querySelector('#lake');
  const background = document.createElement('canvas');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let ctx, w, h, horizon, sun, dock, cat, scale, seed;
  let specks = [],
    ripples = [],
    drops = [],
    clock = 0;
  const round = Math.round;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  let unit = 1;
  function box(x, y, width, height, color) {
    ctx.fillStyle = color;
    if (unit === 1) ctx.fillRect(round(x), round(y), round(width), round(height));
    else {
      const left = round(x * unit),
        top = round(y * unit);
      ctx.fillRect(left, top, round((x + width) * unit) - left, round((y + height) * unit) - top);
    }
  }
  function line(x, y, endX, endY, color, thick = 1) {
    const steps = Math.ceil(Math.max(Math.abs(endX - x), Math.abs(endY - y), 1));
    for (let i = 0; i <= steps; i++) {
      box(x + ((endX - x) * i) / steps, y + ((endY - y) * i) / steps, thick, thick, color);
    }
  }
  function oval(x, y, rx, ry, color) {
    const r = Math.max(1, round(ry));
    for (let j = -r; j <= r; j++) {
      const dx = round(rx * Math.sqrt(1 - (j * j) / (r * r)));
      box(x - dx, y + j, 2 * dx + 1, 1, color);
    }
  }
  function glow(x, y, radius, color) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + '00');
    box(x - radius, y - radius, radius * 2, radius * 2, light);
  }
  function sky() {
    const grad = ctx.createLinearGradient(0, 0, 0, horizon);
    for (const [at, color] of [
      [0, '#504576'],
      [0.24, '#9968ac'],
      [0.51, '#ec8d9e'],
      [0.79, '#ffbb82'],
      [1, '#ffe29a'],
    ])
      grad.addColorStop(at, color);
    box(0, 0, w, horizon, grad);
    for (let i = 0; i < w / 6; i++) {
      const x = round(rand() * w),
        y = round(rand() * horizon * 0.47);
      box(x, y, 1, 1, '#fff0dca8');
      if (i % 9 === 0) {
        box(x - 1, y, 3, 1, '#ffedd690');
        box(x, y - 2, 1, 5, '#ffedd690');
      }
    }
    const r = round(Math.min(w * 0.109, horizon * 0.22)),
      sy = horizon - r * 1.42;
    glow(sun, sy, r * 2.8, '#ffde78e8');
    oval(sun, sy, r + 2, r + 2, '#fff2ac60');
    oval(sun, sy, r, r, '#fff8c4');
    for (let j = 0; j < 4; j++) box(sun - r, sy + r * (0.33 + 0.2 * j), r * 2 + 1, 1, '#ffb27182');
    // Layered cloud banks: violet in shadow, peach on the undersides.
    for (let i = 0; i < w / 13; i++) {
      const x = rand() * w,
        y = horizon * (0.13 + rand() * 0.72);
      const len = 7 + rand() * 0.46 * horizon;
      if (Math.abs(x - sun) < r * 1.8 && y > sy - r * 1.3) continue;
      const tone = y < horizon * 0.54 ? '#c27ba6' : '#fa9f91';
      for (let j = 0; j < 6; j++) {
        const cx = x + len * (0.16 * j + rand() * 0.11);
        const height = round((1 + rand() * len * 0.14) * (j < 4 ? 1 : 0.55));
        box(cx, y - height, len * 0.35, height + 1, tone);
        box(cx + 2, y - height - 1, len * 0.26, 2, tone);
      }
      box(x + 3, y + 1, len * 1.05, 1, '#ffc09d');
      box(x - 5, y + 3, len * 0.55, 1, '#ffd2aa9c');
      box(x + len, y + 2, len * 0.55, 1, '#ffd2aa9c');
    }
  }
  function pine(x, y, size, color, rim) {
    const top = round(y - size);
    box(x, top, 1 + size / 45, size, color);
    for (let i = 0; i < 6; i++) {
      const radius = Math.max(1, size * (0.038 + 0.026 * i));
      const level = top + size * (0.07 + i * 0.118);
      for (let k = 0; k < 5; k++) {
        const dx = radius * (0.15 + k * 0.2);
        box(x - dx, level + k * size * 0.046, dx * 2 + 1, 1 + size * 0.054, color);
        if (k > 2 && rand() < 0.72)
          box(x + dx * (rand() > 0.5 ? -1 : 1), level + k * size * 0.047, 2, 2, color);
      }
      if (rim) box(x - radius, level + size * 0.18, radius * 0.55 + 1, 1, rim);
    }
  }
  function mountains() {
    const layers = [
      ['#c37896', [0.42, 0.3, 0.34, 0.21, 0.38, 0.23, 0.26, 0.13, 0.09, 0.23, 0.15, 0.32, 0.41]],
      ['#935d92', [0.34, 0.43, 0.3, 0.28, 0.17, 0.24, 0.12, 0.065, 0.02, 0.15, 0.25, 0.21, 0.33]],
      ['#644880', [0.21, 0.32, 0.2, 0.17, 0.085, 0.117, 0.054, 0.024, 0, 0.046, 0.13, 0.21, 0.25]],
      ['#403666', [0.16, 0.18, 0.13, 0.068, 0.1, 0.035, 0, 0, 0, 0, 0.065, 0.1, 0.13]],
    ];
    for (const [i, [tone, heights]] of layers.entries()) {
      for (let x = 0; x < w; x++) {
        const v = (x / w) * (heights.length - 1),
          j = Math.floor(v);
        const amt = heights[j] + (heights[j + 1] - heights[j]) * (v - j);
        const y = horizon - round(amt * horizon + (amt ? Math.sin(x * 0.28 + i) + rand() * 1.4 : 0));
        box(x, y, 1, horizon - y, tone);
        if (i < 2 && heights[j] > heights[j + 1] && rand() > 0.3) box(x, y, 1, rand() * 3, '#ffbd9e50');
        if (i > 1 && amt > 0.02 && x % 3 === 0) pine(x, y + 3, 4 + rand() * (i === 2 ? 4 : 12), tone);
      }
    }
    // A cabin in the pines across the water.
    const cx = round(w * 0.855),
      ground = horizon - 1;
    for (let i = 0; i < 15; i++) pine(cx - 10 + rand() * w * 0.2, ground, 9 + rand() * 22, '#33294e');
    box(cx - 9, ground - 9, 20, 9, '#382341');
    box(cx + 5, ground - 16, 3, 6, '#45273b');
    for (let j = 0; j < 7; j++) {
      box(cx - 5 - j, ground - 15 + j, 12 + j * 2, 1, '#502b4b');
      box(cx - 5 - j, ground - 15 + j, 3, 1, '#f18c70');
    }
    box(cx - 8, ground - 8, 16, 1, '#ac535d');
    for (const x of [-6, -3, 5]) {
      box(cx + x, ground - 6, 2, 3, '#ffcf73');
      box(cx + x, ground - 6, 2, 1, '#ffedaa');
    }
    glow(cx - 4, ground - 4, 8, '#ffb54352');
    box(cx - 14, ground, w - cx + 14, 1, '#2b274a');
  }
  function water() {
    const depth = h - horizon;
    const grad = ctx.createLinearGradient(0, horizon, 0, h);
    for (const [at, color] of [
      [0, '#ffb48c'],
      [0.14, '#e3839a'],
      [0.37, '#a465a0'],
      [0.66, '#61518d'],
      [1, '#302f62'],
    ])
      grad.addColorStop(at, color);
    box(0, horizon, w, depth, grad);
    for (let y = 0; y < depth * 0.62; y++) {
      const width = w * (1 - (y / depth) * 1.2);
      ctx.globalAlpha = 0.72 * Math.pow(1 - (y / depth) * 1.6, 1.6);
      ctx.drawImage(
        background,
        0,
        horizon - 1 - y,
        w,
        1,
        round((rand() - 0.5) * (3 + y / 3)),
        horizon + y,
        w,
        1,
      );
      box(sun - width / 2, horizon + y, width, 1, '#ffaf933d');
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < w * 1.45; i++) {
      const x = rand() * w,
        y = rand() * depth;
      box(x, horizon + y, 1 + rand() * (4 + y * 0.14), 1, rand() < 0.5 ? '#3a325a40' : '#ffd1c747');
    }
    for (let y = 0; y < depth * 0.86; y++) {
      const fade = 1 - y / depth,
        cx = sun + (rand() - 0.5) * (y * 0.32 + 6);
      const width = Math.min(22, w * 0.08) * fade * (0.3 + rand());
      box(cx - width, horizon + y, width * 2, 1, '#ffc6777d');
      if (rand() < fade + 0.08)
        box(cx - width * 0.6, horizon + y, width * 1.2, 1, y < depth * 0.35 ? '#fff4ac' : '#ffbc8a');
    }
    for (let i = 0; i < 17; i++) box(w * 0.85 + rand() * 6 - 6, horizon + 2 + rand() * 20, 3, 1, '#ffd88fbc');
    ripples = Array.from({ length: round(w * 0.4) }, () => {
      const y = rand() * depth;
      return {
        x: rand() < 0.36 ? sun + (rand() - 0.5) * (14 + y * 0.7) : rand() * w,
        y: horizon + y,
        width: rand() * 8 + 1,
        phase: rand() * 8,
      };
    });
  }
  function foreground() {
    // Overhanging boughs frame the horizon without obscuring the cast.
    for (let i = 0; i < 2; i++) {
      const left = i === 0,
        edge = left ? 0 : w - 1,
        side = left ? 1 : -1;
      const reach = Math.min(w * (left ? 0.22 : 0.15), h * 0.46);
      for (let x = 0; x < reach; x++) {
        const length = (1 - x / reach) * (left ? 0.47 : 0.28) * horizon + 5 * Math.sin(x * 0.22);
        for (const [j, shade] of ['#593663', '#382851', '#271f42'].entries()) {
          const end = length - j * 6 + rand() * 5;
          if (end < 1) continue;
          box(edge + side * x, 0, side, end, shade);
          if (rand() < 0.24) box(edge + side * x, end + 2, side * 2, 1 + rand() * 3, shade);
        }
      }
      for (let j = 0; j < 6; j++)
        pine(
          edge + side * rand() * w * 0.078,
          horizon + 4,
          12 + rand() * horizon * 0.6,
          '#292243',
          '#69436b',
        );
      for (let x = 0; x < w * 0.26; x++) {
        const v = 1 - x / (w * 0.26);
        const level = h - v * v * h * 0.21 - rand() * 4;
        box(edge + side * x, level, side, h - level, '#211d3c');
        if (rand() < 0.6)
          line(edge + side * x, level + 1, edge + side * (x + rand() * 8), level - rand() * 10, '#342751');
        if (rand() < 0.14) box(edge + side * x, level - 3, 2, 2, '#d47392');
      }
    }
    for (let i = 0; i < 9; i++) {
      const x = round(w - rand() * w * 0.13),
        y = h - 7 - rand() * h * 0.14;
      const top = y - 8 - rand() * 16;
      line(x, y, x - 3, top, '#241c3d');
      box(x - 4, top - 5, 3, 7, '#442347');
      box(x - 4, top - 5, 1, 5, '#ce746e');
    }
    for (let i = 0; i < 10; i++) {
      const x = w * (0.7 + 0.24 * rand()),
        y = h - (rand() * 0.14 + 0.01) * h;
      oval(x, y, 4 + rand() * 7, 1, '#392958');
      box(x - 3, y - 2, 7, 1, '#99649c');
      if (i % 4 === 0) {
        box(x - 1, y - 4, 4, 2, '#ff99ac');
        box(x, y - 5, 1, 3, '#ffe3ad');
      }
    }
    specks = Array.from({ length: 15 }, () => ({
      x: rand() * w,
      y: h * (0.55 + rand() * 0.45),
      phase: rand() * 6,
    }));
  }
  function pier() {
    const end = cat + 16 * scale,
      y = dock,
      s = scale;
    box(0, y + 4 * s, end, s * 8, '#261b39');
    for (let x = end - 7 * s; x > 0; x -= 37 * s) {
      box(x, y + 9 * s, 6 * s, h - y, '#281e3c');
      box(x + s, y + 12 * s, 2 * s, 14 * s, '#513053');
      line(x, y + 22 * s, x - 14 * s, y + 11 * s, '#291b35', 3 * s);
      box(x + 2 * s, y + 18 * s, 4 * s, 1, '#8c4759');
    }
    for (let x = end; x > 0; x -= 13 * s) {
      const tone = rand() > 0.4 ? '#c76b66' : '#b25a63';
      box(x - 13 * s, y, s * 12, 6 * s, tone);
      box(x - 13 * s, y, s * 12, s, '#ffb06f');
      box(x - 13 * s, y + 6 * s, s * 12, 4 * s, '#753a55');
      box(x - 13 * s, y + 6 * s, 12 * s, 1, '#e87b62');
      box(x - 13 * s, y + s * 2, 5 * s, 1, '#ff936f');
      box(x - 10 * s, y + s * 4, 8 * s, 1, '#984962');
      box(x - 12 * s, y + s * 7, s, s, '#372542');
    }
    // Small paper lantern on a mooring post.
    const x = round(cat - Math.min(cat * 0.75, 38 * s));
    box(x - 5 * s, y - 9 * s, 10 * s, 19 * s, '#432640');
    box(x + 2 * s, y - 8 * s, 2 * s, 16 * s, '#a75056');
    for (const j of [-5, -3, 0]) box(x - 6 * s, y + j * s, 12 * s, s, '#bb7667');
    box(x - 5 * s, y - 10 * s, 10 * s, 2 * s, '#ef9365');
    box(x - 4 * s, y - 21 * s, 8 * s, 11 * s, '#2b203b');
    box(x - 2 * s, y - 24 * s, 4 * s, 3 * s, '#32223f');
    box(x - 5 * s, y - 21 * s, 10 * s, 2 * s, '#64405b');
    box(x - 3 * s, y - 19 * s, 6 * s, 7 * s, '#ff922f');
    box(x - 2 * s, y - 18 * s, 4 * s, 5 * s, '#fff2a5');
    glow(x, y - 15 * s, 22 * s, '#ffa12e6b');
  }
  function resize() {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    h = Math.max(136, round(Math.min(252, 500 / aspect)));
    w = Math.max(150, round(aspect * h));
    canvas.width = background.width = w;
    canvas.height = background.height = h;
    ctx = background.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    horizon = round(h * (aspect < 1.3 ? 0.49 : 0.535));
    sun = round(w * 0.668);
    dock = round(h * 0.776);
    cat = round(w * (aspect < 1.3 ? 0.238 : 0.29));
    scale = Math.min(1.5, Math.max(0.83, Math.min(h / 172, w / 202)));
    seed = 1203;
    sky();
    mountains();
    water();
    foreground();
    pier();
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drops = [];
  }
  function angler(t, state, u, power, pull) {
    const dark = '#201a31',
      violet = '#42355c',
      edge = '#926585';
    const breathing = Math.sin(t * 2.4) > 0.35 ? 1 : 0;
    const hand = state === 'charge' ? -power * 9 : state === 'reel' && pull ? -4 : 0;
    ctx.save();
    ctx.translate(cat, dock);
    unit = scale;
    // Tail and seated body.
    oval(-1, 2, 14, 1, '#763c56');
    for (let j = 0; j <= 16; j++) {
      const x = -8 - j,
        y = -2 + Math.sin(j * 0.23) * 1.5 - Math.pow(j / 16, 3) * (5 + Math.sin(t * 2) * 3);
      box(x, y, 4, 4, dark);
      box(x, y, 2, 1, violet);
    }
    oval(-2, -7, 10, 9, dark);
    box(-9, -2, 19, 4, dark);
    box(-10, -7, 2, 5, violet);
    box(3, -11, 5, 11, '#ece3ff');
    box(6, -1, 5, 2, '#fff5d8');
    box(-5, -1, 5, 2, '#ebdae5');
    ctx.translate(0, -breathing);
    // Loose orange neckerchief.
    for (let j = 0; j < 14; j++) {
      box(-8 - j, -14 + j * 0.25 + Math.sin(t * 3 - j * 0.5), 2, 3, j === 10 ? '#ffd478' : '#f26654');
    }
    box(-10, -15, 19, 4, '#eb5950');
    box(1, -14, 9, 2, '#ffa250');
    box(5, -12, 4, 3, '#ff784b');
    // Black cat: stepped ears, pale eyes and violet highlights from the site mark.
    box(-12, -28, 24, 12, dark);
    box(-10, -30, 20, 16, dark);
    box(-8, -15, 16, 2, dark);
    for (let j = 0; j < 8; j++) {
      box(-12, -36 + j, 1 + j, 1, dark);
      box(11 - j, -36 + j, 1 + j, 1, dark);
      if (j > 2) {
        box(-11, -36 + j, j - 2, 1, '#945f97');
        box(12 - j, -36 + j, j - 1, 1, '#bd829f');
      }
    }
    box(-12, -28, 2, 8, violet);
    box(-10, -20, 2, 3, violet);
    box(-8, -30, 16, 1, violet);
    box(-3, -30, 9, 1, edge);
    box(11, -35, 1, 6, '#ffad7b');
    box(11, -27, 1, 6, '#ffc17e');
    if ((t % 4.5 < 0.14 && t > 0) || (pull && state === 'reel')) {
      line(-4, -23, 0, -21, '#fff2dc');
      line(0, -21, -4, -20, '#fff2dc');
      line(9, -23, 6, -21, '#fff2dc');
      line(6, -21, 9, -20, '#fff2dc');
    } else {
      for (const x of [-4, 6]) {
        box(x, -24, 4, 6, '#fff9da');
        box(x + 2, -23, 2, 4, dark);
        box(x + 1, -19, 3, 1, '#ffc480');
      }
    }
    box(2, -20, 2, 1, '#ffb7a0');
    box(1, -18, 2, 1, '#ffebda');
    box(4, -18, 2, 1, '#ffebda');
    box(-7, -19, 3, 1, '#ffa7b3');
    box(9, -19, 2, 1, '#ffa7b3');
    box(-15, -21, 6, 1, '#d1b5ca');
    box(-14, -18, 5, 1, '#d1b5ca');
    unit = 1;
    ctx.restore();
    const sx = cat + scale * 9,
      sy = dock - scale * 9;
    const back = state === 'charge' ? power : state === 'cast' ? power * (1 - u) : 0;
    const rx = sx + scale * (Math.min(40, w * 0.155) - back * 46),
      ry = sy - scale * (24 + back * 23 - hand) + Math.sin(t * 1.75);
    let lastX = sx,
      lastY = sy;
    for (let j = 1; j <= 26; j++) {
      const a = j / 26,
        x = sx + (rx - sx) * a,
        y = sy + (ry - sy) * a - Math.sin(a * Math.PI) * (state === 'reel' ? 10 : 5) * scale;
      line(lastX, lastY, x, y, '#322034', j < 16 ? 2 : 1);
      if (j < 14) line(lastX, lastY, x, y, j % 5 === 0 ? '#ffe38a' : '#b95e46');
      lastX = x;
      lastY = y;
    }
    oval(sx, sy, 3 * scale, 2 * scale, dark);
    box(sx, sy - scale, 3 * scale, 2 * scale, '#fff1d5');
    return [rx, ry];
  }
  function splash(x, y, color, count) {
    if (reduce.matches) return;
    for (let j = 0; j < count; j++)
      drops.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 57,
        vy: -Math.random() * 42 - 9,
        life: 0.36 + Math.random() * 0.6,
        color,
      });
  }
  function render(state, dt) {
    const still = reduce.matches;
    if (!still) clock += dt;
    const t = clock;
    ctx.drawImage(background, 0, 0);
    for (const p of ripples) {
      const a = Math.sin(t * 1.7 + p.phase + p.y);
      if (a < -0.24) continue;
      const hot = Math.abs(p.x - sun) < 0.095 * w;
      box(p.x + a * 3, p.y, p.width * (0.7 + a * 0.4), 1, hot ? '#fff4adaa' : '#fec9da52');
      if (hot && a > 0.95) box(p.x + 4, p.y - 1, 1, 3, '#fff8ce');
    }
    for (const p of specks)
      if (Math.sin(t * 2 + p.phase) > 0.24) {
        const x = p.x + Math.sin(t * 0.8 + p.phase) * 6,
          y = p.y + Math.cos(t + p.phase) * 3;
        glow(x, y, 4, '#ffdb6375');
        box(x, y, 1, 1, '#fff298');
      }
    for (let j = 0; j < 4; j++) {
      const x = ((w * 0.405 + j * 10 + t * 3) % (w + 48)) - 10,
        y = horizon * 0.52 + [4, 0, 3, 7][j] + Math.sin(t + j) * 2;
      const flap = Math.sin(t * 4 + j) > 0 ? -2 : -1;
      line(x - 3, y + flap, x, y, '#764462');
      line(x, y, x + 2, y + flap, '#764462');
    }
    // A fish occasionally breaks the surface while the player rests.
    const leap = ((t % 9) - 6) / 0.85;
    if (!still && leap >= 0 && leap < 1 && ['ready', 'result'].includes(state.phase)) {
      const x = w * 0.81 - 22 * leap,
        y = h * 0.79 - Math.sin(leap * Math.PI) * 12;
      oval(x, y, 4, 2, '#ffc387');
      box(x + 4, y - 1, 2, 4, '#f98c77');
      box(x - 2, y - 1, 1, 1, '#362549');
      if (leap < 0.04 || leap > 0.96) splash(x, y, '#ffebbf', 6);
    }
    const { phase, elapsed, power, progress, held } = state;
    const cast = Math.min(1, elapsed / 0.48);
    const [rx, ry] = angler(t, phase, cast, power, held);
    const reeling = phase === 'reel';
    const target = w * (0.47 + 0.36 * power),
      near = cat + 23 * scale;
    const x = target + (near - target) * progress + (reeling && !still ? Math.sin(t * 12) * 2 : 0);
    const y = h * (0.78 - power * 0.15 + progress * 0.1);
    const flying = phase === 'cast';
    const hanging = phase === 'ready' || phase === 'charge' || phase === 'result';
    const fx = hanging ? rx + Math.sin(t * 1.8) * 3 : flying ? rx + (target - rx) * cast : x;
    const fy = hanging
      ? ry + 16 * scale
      : flying
        ? ry + (y - ry) * cast - Math.sin(Math.PI * cast) * 23
        : y + (phase === 'bite' ? 2 : 0) + (still ? 0 : Math.sin(t * 3) * 0.9);
    line(rx, ry, fx, fy, '#fff4d5d1');
    if (!hanging && !flying) {
      for (let j = 0; j < 2; j++) {
        const a = (t * 1.2 + j * 0.5) % 1;
        ctx.globalAlpha = 1 - a * 0.8;
        const width = 3 + a * 11;
        box(fx - width, fy + 1, width * 0.55, 1, '#fff1cf');
        box(fx + width * 0.55, fy + 1, width * 0.5, 1, '#fff1cf');
        box(fx - width * 0.6, fy + 1 + a * 3, width * 1.2, 1, '#fff1cf');
      }
      ctx.globalAlpha = 1;
      if (reeling) {
        oval(fx + 3, fy + 3, 6, 2, '#50345d9c');
        if (Math.random() < 0.16) splash(fx, fy, '#ffe2b5', 2);
      }
    }
    box(fx - 1, fy - 4, 3, 6, '#692b53');
    box(fx - 1, fy - 5, 3, 3, '#ff4e4d');
    box(fx - 1, fy - 2, 3, 2, '#fffad9');
    if (state.event) {
      if (phase === 'result' && state.won) splash(cat, dock - 34 * scale, '#ffdc76', 26);
      else splash(fx, fy, '#ffedcf', 14);
      state.event = false;
    }
    for (const d of drops) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 116 * dt;
      d.life -= dt;
      box(d.x, d.y, 2, 2, d.color);
    }
    drops = drops.filter((d) => d.life > 0);
    return { left: (fx / w) * 100, bottom: (1 - fy / h) * 100 };
  }
  resize();
  return { resize, render, reduce };
})();
