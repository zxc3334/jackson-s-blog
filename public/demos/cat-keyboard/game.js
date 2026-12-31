/**
 * G05《猫主子别踩回车！》(Cat vs Enter)
 * 100% original mechanic:
 * Your cursor/finger is a laser pointer over a 3D-shaded backlit mechanical keyboard.
 * Lure Jackson's mischievous V1 Pixel Cat's paws onto green task keycaps to ship code,
 * while preventing the cat from slamming the giant red ENTER key after stepping on
 * dangerous production commands (sudo rm -rf /, DROP TABLE, git push --force...).
 */
(function () {
  const APP = 'cat-keyboard.v1';
  const SHIFT_DURATION = 75;
  const MAX_HP = 3;

  const canvas = document.getElementById('desk');
  const ctx = canvas.getContext('2d');

  // DOM refs
  const elScore = document.getElementById('score');
  const elCombo = document.getElementById('combo');
  const elHp = document.getElementById('hp');
  const elTimer = document.getElementById('timer');
  const elToasts = document.getElementById('toasts');
  const elIntro = document.getElementById('intro-card');
  const elBestBar = document.getElementById('best-bar');
  const elPlaybar = document.getElementById('playbar');
  const elPhase = document.getElementById('phase-text');
  const elPulseCd = document.getElementById('pulse-cd');
  const elTreatCd = document.getElementById('treat-cd');
  const btnSound = document.getElementById('btn-sound');
  const btnGuide = document.getElementById('btn-guide');
  const btnRestart = document.getElementById('btn-restart');
  const btnStart = document.getElementById('btn-start');
  const btnPulse = document.getElementById('btn-pulse');
  const btnTreat = document.getElementById('btn-treat');
  const dlgGuide = document.getElementById('dlg-guide');
  const dlgResult = document.getElementById('dlg-result');
  const dlgPoster = document.getElementById('dlg-poster');

  // Mechanical Keyboard 6x4 Artisan Layout (cols 0..5, rows 0..3)
  // Row 0 cols 4-5 = 2u UNDO key; Row 3 cols 4-5 = 2u ENTER key
  const KEY_DEFS = [
    { id: 'git',    r: 0, c: 0, w: 1, label: 'GIT',   cmd: 'git commit -m "cat ok"' },
    { id: 'test',   r: 0, c: 1, w: 1, label: 'TEST',  cmd: 'pnpm test --pass' },
    { id: 'build',  r: 0, c: 2, w: 1, label: 'BUILD', cmd: 'pnpm build ✓' },
    { id: 'lint',   r: 0, c: 3, w: 1, label: 'LINT',  cmd: 'eslint --fix ✓' },
    { id: 'undo',   r: 0, c: 4, w: 2, label: '⌫ Ctrl+Z', role: 'undo', cmd: '撤销高危指令' },

    { id: 'fix',    r: 1, c: 0, w: 1, label: 'FIX',   cmd: 'hotfix: patch race' },
    { id: 'cache',  r: 1, c: 1, w: 1, label: 'REDIS', cmd: 'redis.warmup() ✓' },
    { id: 'logs',   r: 1, c: 2, w: 1, label: 'LOGS',  cmd: 'trace p99=12ms ✓' },
    { id: 'sync',   r: 1, c: 3, w: 1, label: 'SYNC',  cmd: 'config.reload() ✓' },
    { id: 'ping',   r: 1, c: 4, w: 1, label: 'PING',  cmd: 'health 200 OK' },
    { id: 'fmt',    r: 1, c: 5, w: 1, label: 'FMT',   cmd: 'prettier --write ✓' },

    { id: 'save',   r: 2, c: 0, w: 1, label: 'SAVE',  cmd: 'snapshot saved ✓' },
    { id: 'pod',    r: 2, c: 1, w: 1, label: 'K8S',   cmd: 'scale replicas=4 ✓' },
    { id: 'sql',    r: 2, c: 2, w: 1, label: 'SQL',   cmd: 'SELECT 1; -- safe' },
    { id: 'auth',   r: 2, c: 3, w: 1, label: 'AUTH',  cmd: 'jwt.verify() ✓' },
    { id: 'diff',   r: 2, c: 4, w: 1, label: 'DIFF',  cmd: 'review LGTM ✓' },
    { id: 'doc',    r: 2, c: 5, w: 1, label: 'DOC',   cmd: 'README updated ✓' },

    { id: 'env',    r: 3, c: 0, w: 1, label: 'ENV',   cmd: 'env=staging ✓' },
    { id: 'tag',    r: 3, c: 1, w: 1, label: 'TAG',   cmd: 'git tag v2.4.0' },
    { id: 'ssh',    r: 3, c: 2, w: 1, label: 'SSH',   cmd: 'tunnel secured ✓' },
    { id: 'ship',   r: 3, c: 3, w: 1, label: 'SHIP',  cmd: 'canary 100% ✓' },
    { id: 'enter',  r: 3, c: 4, w: 2, label: '↵ ENTER', role: 'enter', cmd: '执行当前终端命令！' },
  ];

  const DANGER_CMDS = [
    { short: 'rm -rf',  full: 'sudo rm -rf /var/prod/*',      accident: '生产目录瞬间蒸发！' },
    { short: 'DROP DB', full: 'DROP TABLE users CASCADE;',    accident: '用户表被一爪删库！' },
    { short: 'push -f', full: 'git push --force origin main', accident: '强推覆盖了全组代码！' },
    { short: 'kill -9', full: 'kubectl delete ns production', accident: '线上集群全员下线！' },
    { short: 'CHMOD 0', full: 'chmod -R 000 /etc/nginx',      accident: '网关彻底锁死 502！' },
  ];

  const PHASES = [
    [0,  '17:30 · 写完单测，引猫爪踩绿色键帽提交代码'],
    [15, '17:42 · 猫猫开始好奇红色高危键！踩中请速拍 ⌫ Ctrl+Z'],
    [32, '17:50 · 键盘 CPU 发烫（琥珀光）！别让猫趴上去乱踩'],
    [50, '17:55 · 双爪同时出击！死守右下角 ↵ ENTER'],
    [62, '17:58 · 最后冲刺！猫主子进入狂暴蹦迪模式'],
  ];

  // --- Synthesized Mechanical Keyboard "Thock" & Cat Audio ---
  let audioCtx = null;
  let soundOn = false;

  function initAudio() {
    if (audioCtx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }

  function playThock(pitch = 1) {
    if (!soundOn || !audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    // Deep tactile switch bottom-out thock
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(58 * pitch, now + 0.055);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
    // Crisp high click transient
    const click = audioCtx.createOscillator();
    const cg = audioCtx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(1450 * pitch, now);
    click.frequency.exponentialRampToValueAtTime(420 * pitch, now + 0.015);
    cg.gain.setValueAtTime(0.04, now);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    click.connect(cg).connect(audioCtx.destination);
    click.start(now);
    click.stop(now + 0.025);
  }

  function playChime(freqs, vol = 0.08) {
    if (!soundOn || !audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    freqs.forEach((f, i) => {
      const now = audioCtx.currentTime + i * 0.06;
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      o.connect(g).connect(audioCtx.destination);
      o.start(now);
      o.stop(now + 0.26);
    });
  }

  function playMeow(high = true) {
    if (!soundOn || !audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(high ? 580 : 390, now);
    o.frequency.exponentialRampToValueAtTime(high ? 820 : 510, now + 0.09);
    o.frequency.exponentialRampToValueAtTime(high ? 480 : 280, now + 0.26);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    o.connect(g).connect(audioCtx.destination);
    o.start(now);
    o.stop(now + 0.3);
  }

  function playAlarm() {
    if (!soundOn || !audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(210, now);
    o.frequency.linearRampToValueAtTime(115, now + 0.32);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    o.connect(g).connect(audioCtx.destination);
    o.start(now);
    o.stop(now + 0.38);
  }

  btnSound.addEventListener('click', () => {
    soundOn = !soundOn;
    if (soundOn) initAudio();
    btnSound.textContent = soundOn ? '🔊' : '🔇';
    btnSound.setAttribute('aria-pressed', String(soundOn));
  });

  // --- Layout & Responsive Board Geometry ---
  let W = 960, H = 580, dpr = 1;
  let board = { x: 0, y: 0, w: 0, h: 0, pad: 14, gap: 8, kw: 0, kh: 0 };
  let termBox = { x: 0, y: 0, w: 0, h: 0 };
  const keys = KEY_DEFS.map(def => ({
    ...def,
    x: 0, y: 0, width: 0, height: 0, cx: 0, cy: 0,
    press: 0,         // 0..1 depression animation
    state: 'idle',    // 'idle' | 'good' | 'danger' | 'hot'
    stateTimer: 0,
    dangerSpec: null,
    ripple: 0,
  }));

  const keyById = Object.fromEntries(keys.map(k => [k.id, k]));
  const normalKeys = keys.filter(k => !k.role);

  function computeLayout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth || 960;
    H = canvas.clientHeight || 560;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }

    const topSafe = Math.max(60, H * 0.11);
    const botSafe = Math.max(64, H * 0.12);
    const availH = Math.max(240, H - topSafe - botSafe);

    // Terminal monitor at top-center
    const termW = Math.min(W - 24, 680);
    const termH = Math.min(86, Math.max(66, availH * 0.19));
    termBox = { x: (W - termW) / 2, y: topSafe + 2, w: termW, h: termH };

    // Mechanical keyboard chassis below terminal (room for Pixel Cat peeking cleanly!)
    const catGap = Math.max(46, Math.min(64, availH * 0.135));
    const kbTop = termBox.y + termBox.h + catGap;
    const kbMaxH = Math.max(170, H - botSafe - kbTop - 6);
    const kbW = Math.min(W - 22, 700, kbMaxH * 1.94);
    const kbH = Math.min(kbMaxH, kbW / 1.66);
    const pad = Math.max(8, Math.round(kbW * 0.022));
    const gap = Math.max(5, Math.round(kbW * 0.013));
    const kw = (kbW - pad * 2 - gap * 5) / 6;
    const kh = (kbH - pad * 2 - gap * 3) / 4;

    board = { x: (W - kbW) / 2, y: kbTop + (kbMaxH - kbH) * 0.35, w: kbW, h: kbH, pad, gap, kw, kh };

    for (const k of keys) {
      k.x = board.x + pad + k.c * (kw + gap);
      k.y = board.y + pad + k.r * (kh + gap);
      k.width = kw * k.w + gap * (k.w - 1);
      k.height = kh;
      k.cx = k.x + k.width / 2;
      k.cy = k.y + k.height / 2;
    }
  }

  // --- Game State ---
  let mode = 'ready'; // 'ready' | 'playing' | 'ended'
  let simTime = 0;
  let elapsed = 0;
  let score = 0;
  let combo = 0;
  let maxCombo = 0;
  let hp = MAX_HP;
  let shipped = 0;
  let rescues = 0;
  let accidents = 0;
  let shake = 0;
  let catMood = 'curious'; // 'curious' | 'happy' | 'smug' | 'alert'
  let catBubble = '';
  let catBubbleTimer = 0;
  let lastResult = null;
  let best = { score: 0, rank: '', shipped: 0, plays: 0 };

  // Terminal live command buffer
  const terminal = {
    lines: ['jackson@prod-k8s:~$ echo "18:00 准点发版准备中..."'],
    danger: null, // { short, full, accident } when dangerous cmd is buffered!
    flash: 0,
  };

  // Laser pointer & abilities
  const laser = {
    x: 480, y: 320,
    active: false,
    pulseTimer: 0,
    pulseCd: 0,
    pulseX: 0, pulseY: 0,
  };
  const treat = {
    active: false,
    x: 0, y: 0,
    timer: 0,
    cd: 0,
  };

  // Particles & RGB ripples
  const sparks = [];
  const ripples = []; // { x, y, r, maxR, col, alpha }

  // Articulated Pixel Cat Paws!
  // Paw 0 = main curious paw (follows laser / fish treat / heat)
  // Paw 1 = mischievous paw (unlocks early, tries to sneak toward ENTER when danger is buffered!)
  function createPaw(side) {
    return {
      side, // -1 left, +1 right
      x: 0, y: 0,
      tx: 0, ty: 0,
      targetKey: null,
      state: 'aim',   // 'aim' | 'windup' | 'slap' | 'retreat'
      timer: 0,
      slapDepth: 0,
      active: side === -1,
      rogue: false,   // true when sneaking toward ENTER or warm keys!
    };
  }
  const paws = [createPaw(-1), createPaw(1)];

  function toast(msg, kind = '') {
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    elToasts.appendChild(el);
    setTimeout(() => el.remove(), 1700);
  }

  function sayCat(text, mood = 'curious', dur = 1.6) {
    catBubble = text;
    catMood = mood;
    catBubbleTimer = dur;
  }

  function spawnRipple(x, y, col) {
    ripples.push({ x, y, r: 10, maxR: Math.max(board.w * 0.42, 180), col, alpha: 0.85 });
  }

  function spawnSparks(x, y, col, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 55 + Math.random() * 145;
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.45 + Math.random() * 0.3, col });
    }
  }

  function pushTerm(line) {
    terminal.lines.push(line);
    if (terminal.lines.length > 3) terminal.lines.shift();
  }

  // --- Persistence via localStorage + sandbox host bridge ---
  function updateBestBar() {
    if (!best.plays) { elBestBar.hidden = true; return; }
    elBestBar.hidden = false;
    elBestBar.textContent = `最高评级 ${best.rank || '-'}  ·  最高分 ${best.score}  ·  单局最多提交 ${best.shipped}`;
  }

  function mergeBest(data) {
    if (!data || typeof data !== 'object') return;
    const ranks = { '': 0, C: 1, B: 2, A: 3, S: 4 };
    if (typeof data.score === 'number' && data.score > best.score) best.score = Math.round(data.score);
    if (typeof data.shipped === 'number' && data.shipped > best.shipped) best.shipped = data.shipped;
    if (typeof data.plays === 'number' && data.plays > best.plays) best.plays = data.plays;
    if (typeof data.rank === 'string' && (ranks[data.rank] || 0) > (ranks[best.rank] || 0)) best.rank = data.rank;
    updateBestBar();
  }

  function saveBest() {
    try { localStorage.setItem(APP, JSON.stringify(best)); } catch {}
    try { window.parent?.postMessage({ app: APP, type: 'save', data: best }, '*'); } catch {}
  }

  function loadBest() {
    try { mergeBest(JSON.parse(localStorage.getItem(APP) || 'null')); } catch {}
    updateBestBar();
  }

  // --- Spawning Green Tasks, Red Hazards & CPU Hotspots ---
  function pickFreeKey(avoidNearEnter = false) {
    const pool = normalKeys.filter(k => k.state === 'idle' && (!avoidNearEnter || k.c < 4 || k.r < 2));
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function ensureGoodKeys() {
    const count = normalKeys.filter(k => k.state === 'good').length;
    const want = elapsed > 40 ? 3 : 2;
    for (let i = count; i < want; i++) {
      const k = pickFreeKey(false);
      if (k) { k.state = 'good'; k.stateTimer = 11; }
    }
  }

  function spawnDangerKey() {
    const existing = normalKeys.filter(k => k.state === 'danger').length;
    const cap = elapsed < 14 ? 1 : elapsed < 36 ? 2 : elapsed < 58 ? 3 : 4;
    if (existing >= cap) return;
    const k = pickFreeKey(false);
    if (!k) return;
    k.state = 'danger';
    k.stateTimer = 10 + Math.random() * 4;
    k.dangerSpec = DANGER_CMDS[Math.floor(Math.random() * DANGER_CMDS.length)];
  }

  function spawnHotKey() {
    if (elapsed < 28) return;
    const existing = normalKeys.filter(k => k.state === 'hot').length;
    if (existing >= (elapsed > 55 ? 2 : 1)) return;
    const k = pickFreeKey(true);
    if (!k) return;
    k.state = 'hot';
    k.stateTimer = 9;
  }

  // --- Keycap Press Resolution ---
  function pressKey(k, byPaw) {
    k.press = 1;
    // Keycap RGB ripple wave on neighbors
    for (const other of keys) {
      const dist = Math.hypot(other.cx - k.cx, other.cy - k.cy);
      if (dist < board.kw * 2.2) other.ripple = Math.max(other.ripple, 1 - dist / (board.kw * 2.2));
    }

    if (k.role === 'undo') {
      playThock(1.25);
      if (terminal.danger) {
        const cleared = terminal.danger.short;
        terminal.danger = null;
        rescues += 1;
        combo += 1;
        maxCombo = Math.max(maxCombo, combo);
        const pts = 250 + Math.min(combo, 8) * 25;
        score += pts;
        pushTerm(`✓ Ctrl+Z 已拦截 ${cleared}！极限救火 +${pts}`);
        spawnRipple(k.cx, k.cy, '#64d8ff');
        spawnSparks(k.cx, k.cy, '#8ae8ff', 18);
        playChime([587.33, 880, 1174.66], 0.08);
        toast(`🛡️ 极限撤回 ${cleared}！+${pts}`, 'rescue');
        sayCat('差一点喵！', 'alert', 1.4);
      } else {
        score += 20;
        pushTerm('~ Ctrl+Z (当前终端干净，无事发生)');
        spawnRipple(k.cx, k.cy, '#9a84ff');
      }
      return;
    }

    if (k.role === 'enter') {
      if (terminal.danger) {
        // FATAL PRODUCTION ACCIDENT!
        const spec = terminal.danger;
        terminal.danger = null;
        terminal.flash = 1;
        hp = Math.max(0, hp - 1);
        accidents += 1;
        combo = 0;
        shake = 1;
        pushTerm(`💥 FATAL: ${spec.full} → ${spec.accident}`);
        spawnRipple(k.cx, k.cy, '#ff4d6d');
        spawnSparks(k.cx, k.cy, '#ff6482', 26);
        playAlarm();
        playMeow(false);
        toast(`💥 猫主子踩了回车！${spec.accident}`, 'warn');
        sayCat('喵？（不是我）', 'smug', 2.2);
        if (hp <= 0) {
          finishGame(false);
        }
      } else {
        // Safe enter! Small bonus
        playThock(0.85);
        score += 45;
        pushTerm('✓ $ ↵ 空回车，线上稳如泰山 (+45)');
        spawnRipple(k.cx, k.cy, '#b59eff');
      }
      return;
    }

    if (k.state === 'good') {
      playThock(1.15);
      k.state = 'idle';
      shipped += 1;
      combo += 1;
      maxCombo = Math.max(maxCombo, combo);
      const pts = 150 + Math.min(combo, 10) * 20;
      score += pts;
      pushTerm(`✓ $ ${k.cmd}  (+${pts})`);
      spawnRipple(k.cx, k.cy, '#58ebb0');
      spawnSparks(k.cx, k.cy, '#85ffd0', 14);
      playChime([523.25 * Math.pow(1.05, Math.min(combo, 8)), 659.25 * Math.pow(1.05, Math.min(combo, 8))], 0.06);
      if (combo > 0 && combo % 5 === 0) {
        toast(`🔥 人猫默契 ${combo} 连击！`, 'good');
        sayCat('好耶喵！', 'happy', 1.3);
      }
      ensureGoodKeys();
      return;
    }

    if (k.state === 'danger') {
      playThock(0.7);
      const spec = k.dangerSpec || DANGER_CMDS[0];
      k.state = 'idle';
      k.dangerSpec = null;
      terminal.danger = spec;
      terminal.flash = 0.7;
      combo = 0;
      shake = 0.45;
      pushTerm(`⚠️ $ ${spec.full}   [快拍 ⌫ Ctrl+Z！]`);
      spawnRipple(k.cx, k.cy, '#ff5c7c');
      spawnSparks(k.cx, k.cy, '#ff809a', 14);
      playMeow(true);
      toast(`⚠️ 误输入「${spec.short}」！快引猫拍 ⌫ Ctrl+Z！`, 'warn');
      sayCat('这键亮红灯好酷', 'curious', 1.8);
      return;
    }

    if (k.state === 'hot') {
      playThock(0.95);
      k.state = 'idle';
      score += 60;
      pushTerm(`🐱 猫猫趴在 ${k.label} 暖爪子，顺手敲了串乱码 asdf;; (+60)`);
      spawnRipple(k.cx, k.cy, '#ffbe61');
      spawnSparks(k.cx, k.cy, '#ffd985', 10);
      sayCat('暖呼呼喵~', 'happy', 1.5);
      return;
    }

    // Idle key press: tactile thock + small chaotic charm
    playThock(0.95 + Math.random() * 0.15);
    score += 15;
    pushTerm(`~ $ ${k.label.toLowerCase()} (猫爪试探性轻拍 +15)`);
    spawnRipple(k.cx, k.cy, '#9a80ff');
  }

  // --- Abilities: Laser Pulse & Fish Treat ---
  function triggerPulse(px, py) {
    if (mode !== 'playing' || laser.pulseCd > 0) return;
    laser.pulseCd = 2.6;
    laser.pulseTimer = 0.55;
    laser.pulseX = px;
    laser.pulseY = py;
    spawnRipple(px, py, '#e08aff');
    playChime([880, 1318.5], 0.06);
    // Instantly snap rogue paws away from ENTER back toward the laser!
    for (const paw of paws) {
      if (!paw.active) continue;
      paw.rogue = false;
      if (paw.state === 'windup' && paw.targetKey?.role === 'enter') {
        paw.state = 'aim';
        paw.targetKey = null;
        paw.timer = 0.25;
        toast('⚡ 强光脉冲拉回猫爪！', 'rescue');
      }
    }
    sayCat('哇光点闪了！', 'alert', 1.1);
  }

  function triggerTreat() {
    if (mode !== 'playing' || treat.cd > 0) return;
    treat.cd = 6.5;
    // Toss a golden fish treat onto a safe green key or undo key!
    const safeTarget = terminal.danger
      ? keyById.undo
      : (normalKeys.find(k => k.state === 'good') || keyById.git);
    treat.active = true;
    treat.x = safeTarget.cx;
    treat.y = safeTarget.cy;
    treat.timer = 3.2;
    spawnSparks(treat.x, treat.y, '#ffe07d', 16);
    playChime([659.25, 783.99, 1046.5], 0.07);
    toast(terminal.danger ? '🐟 小鱼干落到 ⌫ Ctrl+Z 上！猫猫冲过去了' : '🐟 抛出小鱼干！成功引开猫猫', 'good');
    sayCat('小鱼干！！', 'happy', 1.8);
    for (const paw of paws) {
      paw.rogue = false;
      if (paw.state === 'windup' && paw.targetKey?.role === 'enter') {
        paw.state = 'aim';
        paw.targetKey = null;
      }
    }
  }

  // --- Start / End / Poster ---
  function startGame() {
    computeLayout();
    mode = 'playing';
    elapsed = 0;
    score = 0;
    combo = 0;
    maxCombo = 0;
    hp = MAX_HP;
    shipped = 0;
    rescues = 0;
    accidents = 0;
    shake = 0;
    terminal.danger = null;
    terminal.flash = 0;
    terminal.lines = ['jackson@prod-k8s:~$ echo "17:30 人猫结对上线开始！"'];
    laser.pulseCd = 0;
    laser.pulseTimer = 0;
    treat.active = false;
    treat.cd = 0;
    sparks.length = 0;
    ripples.length = 0;
    keys.forEach(k => { k.state = 'idle'; k.stateTimer = 0; k.dangerSpec = null; k.press = 0; k.ripple = 0; });
    ensureGoodKeys();

    paws[0].active = true;
    paws[0].x = board.x + board.w * 0.3;
    paws[0].y = board.y - 24;
    paws[0].state = 'aim';
    paws[0].timer = 0.4;
    paws[0].rogue = false;

    paws[1].active = false;
    paws[1].x = board.x + board.w * 0.72;
    paws[1].y = board.y - 28;
    paws[1].state = 'aim';
    paws[1].timer = 0.8;
    paws[1].rogue = false;

    if (!laser.active) {
      laser.x = board.x + board.w * 0.35;
      laser.y = board.y + board.h * 0.5;
      laser.active = true;
    }

    dlgResult.close();
    dlgPoster.close();
    elIntro.hidden = true;
    elPlaybar.hidden = false;
    elToasts.replaceChildren();
    if (soundOn) initAudio();
    playChime([523.25, 659.25, 783.99], 0.07);
    sayCat('光点在哪里喵？', 'curious', 1.8);
  }

  function finishGame(survived) {
    mode = 'ended';
    elPlaybar.hidden = true;
    const rank = !survived
      ? '×'
      : score >= 3600 && accidents === 0
        ? 'S'
        : score >= 2400
          ? 'A'
          : score >= 1400
            ? 'B'
            : 'C';

    const copy = {
      S: ['人猫结对架构师', '零事故 18:00 准点上线，猫主子已获评优秀实习生！'],
      A: ['金牌回车守护神', '多次从猫爪下极限 Ctrl+Z，生产环境稳如老狗。'],
      B: ['惊险踩点发版', '虽然出了点小插曲，但好歹在天黑前合上了代码。'],
      C: ['勉强保住集群', '键盘快被猫踩冒烟了，但至少没删库。'],
      '×': ['线上事故甩锅单', '猫主子一脚踩实了 ENTER，今晚全员陪猫加班恢复备份。'],
    };

    lastResult = {
      survived,
      rank,
      title: copy[rank][0],
      sub: copy[rank][1],
      score,
      shipped,
      rescues,
      maxCombo,
      accidents,
      time: Math.min(SHIFT_DURATION, elapsed),
    };

    best.plays += 1;
    mergeBest({ score, rank: survived ? rank : '', shipped, plays: best.plays });
    saveBest();

    if (survived) playChime([523.25, 659.25, 783.99, 1046.5], 0.09);

    document.getElementById('res-kicker').textContent = survived ? '18:00 DEPLOY SUCCESS · 准点上线' : 'POSTMORTEM · 猫主子酿成 P0 事故';
    const rEl = document.getElementById('res-rank');
    rEl.textContent = rank;
    rEl.classList.toggle('fail', !survived);
    document.getElementById('res-title').textContent = lastResult.title;
    document.getElementById('res-sub').textContent = lastResult.sub;
    document.getElementById('res-stats').innerHTML = [
      ['本局得分', `${score}`],
      ['安全提交', `${shipped} 次`],
      ['极限 Ctrl+Z', `${rescues} 次`],
      ['最高连击', `×${maxCombo}`],
      ['误踩回车事故', `${accidents} 次`],
      ['历史最高分', `${best.score}`],
    ].map(([k, v]) => `<div class="stat-box"><small>${k}</small><strong>${v}</strong></div>`).join('');

    if (!dlgResult.open) dlgResult.showModal();
  }

  function generatePoster() {
    if (!lastResult) return;
    const c = document.createElement('canvas');
    c.width = 900; c.height = 540;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 900, 540);
    bg.addColorStop(0, '#191430');
    bg.addColorStop(1, '#2b1e4d');
    g.fillStyle = bg;
    g.fillRect(0, 0, 900, 540);

    // Embed live keyboard desk snapshot subtly in lower right
    g.globalAlpha = 0.22;
    g.drawImage(canvas, 0, 0, 900, 540);
    g.globalAlpha = 1;

    g.strokeStyle = 'rgba(195, 176, 255, 0.45)';
    g.lineWidth = 3;
    g.strokeRect(24, 24, 852, 492);

    g.fillStyle = '#d4c4ff';
    g.font = '700 18px ui-monospace, Menlo, monospace';
    g.fillText('G05 · ORIGINAL · EVALMYVIBE.CN', 56, 76);

    g.fillStyle = '#ffffff';
    g.font = '800 50px -apple-system, PingFang SC, sans-serif';
    g.fillText('猫主子别踩回车！', 56, 146);
    g.fillStyle = '#d9d1f4';
    g.font = '500 21px -apple-system, PingFang SC, sans-serif';
    g.fillText(`${lastResult.title} · ${lastResult.sub}`, 56, 190);

    g.fillStyle = lastResult.survived ? '#ffda7a' : '#ff6986';
    g.beginPath();
    g.roundRect(700, 58, 140, 140, 26);
    g.fill();
    g.fillStyle = lastResult.survived ? '#1c1434' : '#ffffff';
    g.font = '900 84px ui-monospace, Menlo, monospace';
    g.textAlign = 'center';
    g.fillText(lastResult.rank, 770, 156);
    g.textAlign = 'left';

    const boxes = [
      ['上线得分', `${lastResult.score}`],
      ['人猫提交', `${lastResult.shipped} 次`],
      ['极限救火', `${lastResult.rescues} 次`],
      ['最高连击', `×${lastResult.maxCombo}`],
    ];
    boxes.forEach(([k, v], i) => {
      const x = 56 + i * 204;
      g.fillStyle = 'rgba(255,255,255,0.09)';
      g.beginPath();
      g.roundRect(x, 268, 186, 118, 16);
      g.fill();
      g.fillStyle = '#c5badf';
      g.font = '500 17px -apple-system, PingFang SC, sans-serif';
      g.fillText(k, x + 20, 308);
      g.fillStyle = '#fff6e0';
      g.font = '800 34px ui-monospace, Menlo, monospace';
      g.fillText(v, x + 20, 358);
    });

    g.fillStyle = '#bfb4df';
    g.font = '500 18px ui-monospace, Menlo, monospace';
    g.fillText(`ACCIDENTS: ${lastResult.accidents}   ·   CAT PAIR-PROGRAMMING CERTIFIED 🐾`, 56, 468);

    document.getElementById('poster-img').src = c.toDataURL('image/png');
    dlgResult.close();
    dlgPoster.showModal();
  }

  // --- Input Handling ---
  function updatePointer(e) {
    const rect = canvas.getBoundingClientRect();
    laser.x = Math.max(12, Math.min(W - 12, e.clientX - rect.left));
    laser.y = Math.max(12, Math.min(H - 12, e.clientY - rect.top));
    laser.active = true;
  }

  canvas.addEventListener('pointermove', updatePointer);
  canvas.addEventListener('pointerdown', (e) => {
    updatePointer(e);
    if (mode === 'playing') triggerPulse(laser.x, laser.y);
  });

  btnStart.addEventListener('click', startGame);
  btnRestart.addEventListener('click', startGame);
  document.getElementById('btn-again').addEventListener('click', startGame);
  document.getElementById('btn-poster').addEventListener('click', generatePoster);
  btnGuide.addEventListener('click', () => dlgGuide.showModal());
  btnPulse.addEventListener('click', () => triggerPulse(laser.x, laser.y));
  btnTreat.addEventListener('click', triggerTreat);
  document.querySelectorAll('[data-close]').forEach(b =>
    b.addEventListener('click', () => b.closest('dialog')?.close())
  );

  window.addEventListener('keydown', (e) => {
    if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === 'Space') {
      if (mode === 'ready' && !dlgGuide.open) { e.preventDefault(); startGame(); }
      else if (mode === 'playing') { e.preventDefault(); triggerTreat(); }
    }
    if (e.code === 'KeyR' && !e.repeat) startGame();
  });

  window.addEventListener('message', (e) => {
    if (!e.data || e.data.app !== APP) return;
    if (e.data.type === 'restore') mergeBest(e.data.data);
    if (e.data.type === 'space') {
      if (mode === 'ready' && !dlgGuide.open) startGame();
      else if (mode === 'playing') triggerTreat();
    }
    if (e.data.type === 'restart') startGame();
  });

  // --- Helper: find keycap closest to (x, y) ---
  function closestKey(x, y) {
    let bestK = keys[0], bestD = Infinity;
    for (const k of keys) {
      const d = Math.hypot(k.cx - x, k.cy - y);
      if (d < bestD) { bestD = d; bestK = k; }
    }
    return bestK;
  }

  // --- Simulation Step ---
  let dangerSpawnTimer = 2.5;
  let hotSpawnTimer = 6;

  function step(dt) {
    simTime += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 2.8);
    if (terminal.flash > 0) terminal.flash = Math.max(0, terminal.flash - dt * 2.2);
    if (catBubbleTimer > 0) {
      catBubbleTimer -= dt;
      if (catBubbleTimer <= 0) { catBubble = ''; catMood = 'curious'; }
    }
    if (laser.pulseTimer > 0) laser.pulseTimer = Math.max(0, laser.pulseTimer - dt);
    if (laser.pulseCd > 0) laser.pulseCd = Math.max(0, laser.pulseCd - dt);
    if (treat.cd > 0) treat.cd = Math.max(0, treat.cd - dt);
    if (treat.active) {
      treat.timer -= dt;
      if (treat.timer <= 0) treat.active = false;
    }

    // Animate keycaps, ripples, sparks
    for (const k of keys) {
      if (k.press > 0) k.press = Math.max(0, k.press - dt * 5.2);
      if (k.ripple > 0) k.ripple = Math.max(0, k.ripple - dt * 3.0);
      if (mode === 'playing' && k.state !== 'idle') {
        k.stateTimer -= dt;
        if (k.stateTimer <= 0) {
          k.state = 'idle';
          k.dangerSpec = null;
        }
      }
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.r += dt * 310;
      r.alpha -= dt * 1.65;
      if (r.alpha <= 0) ripples.splice(i, 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 240 * dt;
      s.life -= dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }

    if (mode !== 'playing') return;

    elapsed += dt;
    if (elapsed >= SHIFT_DURATION) {
      finishGame(true);
      return;
    }

    // Phase label
    let phaseMsg = PHASES[0][1];
    for (const [sec, txt] of PHASES) if (elapsed >= sec) phaseMsg = txt;
    elPhase.textContent = phaseMsg;

    // Unlock second mischievous paw at 18s (or immediately when danger is buffered!)
    if (elapsed > 18 || terminal.danger) paws[1].active = true;

    // Spawn tasks & hazards
    ensureGoodKeys();
    dangerSpawnTimer -= dt;
    if (dangerSpawnTimer <= 0) {
      spawnDangerKey();
      dangerSpawnTimer = Math.max(1.8, 4.4 - elapsed * 0.032);
    }
    hotSpawnTimer -= dt;
    if (hotSpawnTimer <= 0) {
      spawnHotKey();
      hotSpawnTimer = 6.5;
    }

    // Update each cat paw AI!
    const enterKey = keyById.enter;
    for (let i = 0; i < paws.length; i++) {
      const paw = paws[i];
      if (!paw.active) continue;

      // Determine attraction point for this paw
      let goalX, goalY;
      paw.rogue = false;

      if (treat.active) {
        // Fish treat overrides everything!
        goalX = treat.x + paw.side * 10;
        goalY = treat.y;
      } else if (i === 1 && terminal.danger && laser.pulseTimer <= 0) {
        // SECOND PAW SNEAKS STRAIGHT FOR THE GIANT RED ENTER KEY!
        const distLaserToEnter = Math.hypot(laser.x - enterKey.cx, laser.y - enterKey.cy);
        const laserFarEnough = distLaserToEnter > board.kw * 1.4;
        if (laserFarEnough) {
          paw.rogue = true;
          goalX = enterKey.cx;
          goalY = enterKey.cy;
        } else {
          goalX = laser.x + 28;
          goalY = laser.y;
        }
      } else if (i === 1) {
        // Mischievous second paw likes warm CPU keys or drifting near laser
        const hotK = normalKeys.find(k => k.state === 'hot');
        if (hotK && Math.hypot(laser.x - hotK.cx, laser.y - hotK.cy) > board.kw * 1.8) {
          paw.rogue = true;
          goalX = hotK.cx;
          goalY = hotK.cy;
        } else {
          goalX = laser.x + Math.sin(simTime * 2.1) * 46 + 26;
          goalY = laser.y + Math.cos(simTime * 1.7) * 26;
        }
      } else {
        // Primary paw faithfully stalks your laser dot (with cat-like slight inertia!)
        goalX = laser.x;
        goalY = laser.y;
      }

      if (paw.state === 'aim') {
        const speed = paw.rogue ? (125 + elapsed * 1.35) : (laser.pulseTimer > 0 ? 520 : 320);
        const dx = goalX - paw.x;
        const dy = goalY - paw.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const stepLen = Math.min(dist, speed * dt);
          paw.x += (dx / dist) * stepLen;
          paw.y += (dy / dist) * stepLen;
        }
        paw.timer -= dt;
        if (dist < 24 && paw.timer <= 0) {
          paw.targetKey = closestKey(paw.x, paw.y);
          paw.tx = paw.targetKey.cx;
          paw.ty = paw.targetKey.cy;
          paw.state = 'windup';
          // Give clear telegraph time before hitting ENTER so player can react!
          paw.timer = paw.targetKey.role === 'enter' && terminal.danger ? 0.68 : 0.24;
        }
      } else if (paw.state === 'windup') {
        paw.x += (paw.tx - paw.x) * Math.min(1, dt * 10);
        paw.y += (paw.ty - paw.y) * Math.min(1, dt * 10);
        paw.timer -= dt;
        if (paw.timer <= 0) {
          paw.state = 'slap';
          paw.slapDepth = 1;
          paw.timer = 0.14;
          if (paw.targetKey) pressKey(paw.targetKey, paw);
        }
      } else if (paw.state === 'slap') {
        paw.timer -= dt;
        paw.slapDepth = Math.max(0, paw.timer / 0.14);
        if (paw.timer <= 0) {
          paw.state = 'aim';
          paw.targetKey = null;
          paw.timer = paw.rogue ? 0.55 : Math.max(0.28, 0.58 - elapsed * 0.003);
        }
      }
    }

    // Update HUD text
    elScore.textContent = String(score);
    elCombo.textContent = `×${combo}`;
    elHp.textContent = '♥'.repeat(hp) + '♡'.repeat(MAX_HP - hp);
    elTimer.textContent = `${Math.max(0, Math.ceil(SHIFT_DURATION - elapsed))}s`;

    elPulseCd.textContent = laser.pulseCd > 0 ? `${laser.pulseCd.toFixed(1)}s` : '就绪';
    btnPulse.classList.toggle('cooling', laser.pulseCd > 0);
    elTreatCd.textContent = treat.cd > 0 ? `${treat.cd.toFixed(1)}s` : '就绪';
    btnTreat.classList.toggle('cooling', treat.cd > 0);
  }

  // --- Drawing Helpers ---
  function drawTerminal() {
    const { x, y, w, h } = termBox;
    ctx.save();
    // Monitor bezel
    ctx.fillStyle = terminal.flash > 0 ? `rgba(115, 22, 48, ${0.88})` : '#141026';
    ctx.strokeStyle = terminal.danger ? '#ff5b7d' : '#6c54c7';
    ctx.lineWidth = terminal.danger ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();

    // Mini header dots
    const dotCols = ['#ff6b81', '#ffcf6b', '#66f0b9'];
    dotCols.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x + 16 + i * 13, y + 14, 3.6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#9c92be';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('jackson@prod-k8s:~/deploy', x + 62, y + 18);

    if (terminal.danger) {
      const blink = Math.sin(simTime * 16) > 0;
      ctx.fillStyle = blink ? '#ff5d7e' : '#ff9db0';
      ctx.textAlign = 'right';
      ctx.fillText('🚨 高危指令待执行！快拍 ⌫ Ctrl+Z', x + w - 14, y + 18);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = '#73e5b8';
      ctx.textAlign = 'right';
      ctx.fillText(`● PROD READY · 已提交 ${shipped}`, x + w - 14, y + 18);
      ctx.textAlign = 'left';
    }

    // Divider
    ctx.strokeStyle = '#ffffff18';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 26);
    ctx.lineTo(x + w - 10, y + 26);
    ctx.stroke();

    // Terminal lines
    ctx.font = '600 12.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    const startY = y + 44;
    terminal.lines.slice(-2).forEach((ln, idx) => {
      ctx.fillStyle = ln.startsWith('💥') ? '#ff7d96' : ln.startsWith('⚠️') ? '#ffd075' : ln.startsWith('✓') ? '#87ffd0' : '#c6bce4';
      ctx.fillText(ln.slice(0, 62), x + 14, startY + idx * 17);
    });

    // Active prompt line at bottom of terminal
    const py = y + h - 10;
    if (terminal.danger) {
      ctx.fillStyle = '#ff6b8a';
      ctx.fillText(`$ ${terminal.danger.full}${Math.sin(simTime * 12) > 0 ? ' ▌' : ''}`, x + 14, py);
    } else {
      ctx.fillStyle = '#b9a6ff';
      ctx.fillText(`$ _`, x + 14, py);
    }
    ctx.restore();
  }

  function drawPixelCatHead() {
    // V1 Pixel Cat peeking right over the top edge of the mechanical keyboard!
    const cx = board.x + board.w * 0.5;
    const cy = board.y - 2;
    const s = Math.max(2.6, Math.min(3.8, board.w / 185));
    const px = (gx, gy, gw, gh, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(cx + gx * s), Math.round(cy + gy * s), Math.ceil(gw * s), Math.ceil(gh * s));
    };

    ctx.save();
    // Cat shoulders tucked neatly behind the keyboard top bezel
    px(-14, -4, 28, 6, '#221d35');
    // Ears + head silhouette (matching V1 Pixel Cat!)
    px(-11, -13, 22, 13, '#221d35');
    px(-11, -18, 5, 5, '#221d35');
    px(6, -18, 5, 5, '#221d35');
    px(-10, -17, 3, 3, '#b59eff');
    px(7, -17, 3, 3, '#b59eff');
    // Subtle violet top outline glow
    px(-6, -14, 12, 1, '#9d86fa');

    // Eyes tracking the laser dot (or fish treat)!
    const lookX = treat.active ? treat.x : laser.x;
    const lookY = treat.active ? treat.y : laser.y;
    const ang = Math.atan2(lookY - (cy - 6 * s), lookX - cx);
    const ox = Math.round(Math.cos(ang) * 1.1);
    const oy = Math.round(Math.sin(ang) * 0.9);
    const blinking = (simTime % 4.8) < 0.12;

    if (blinking) {
      px(-8, -7, 4, 1, '#fff8e2');
      px(4, -7, 4, 1, '#fff8e2');
    } else {
      // Big pixel eye whites
      px(-8, -10, 4, 5, '#fff9e6');
      px(4, -10, 4, 5, '#fff9e6');
      // Pupils tracking laser!
      px(-7 + ox, -8 + oy, 2, 3, '#1e1733');
      px(5 + ox, -8 + oy, 2, 3, '#1e1733');
      // Warm gold iris rim
      px(-8, -5, 4, 1, '#ffd470');
      px(4, -5, 4, 1, '#ffd470');
    }
    // Pink nose, blush & signature orange neckerchief peek
    px(-1, -6, 2, 1, '#ff9ab8');
    px(-10, -5, 2, 1, '#ff9ab8');
    px(8, -5, 2, 1, '#ff9ab8');
    px(-7, -1, 14, 2, '#ff6f52');
    px(-1, -1, 4, 2, '#ffb65c');

    // Speech bubble when cat reacts
    if (catBubble) {
      ctx.font = '700 12px -apple-system, PingFang SC, sans-serif';
      const tw = ctx.measureText(catBubble).width + 18;
      const bx = cx + 14 * s;
      const by = cy - 16 * s;
      ctx.fillStyle = '#7554f0';
      ctx.strokeStyle = '#d3c5ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(catBubble, bx + 9, by + 16);
    }
    ctx.restore();
  }

  function drawKeyboard() {
    const { x, y, w, h } = board;
    ctx.save();

    // Desk underglow beneath keyboard chassis
    const glow = ctx.createRadialGradient(x + w / 2, y + h / 2, 40, x + w / 2, y + h / 2, w * 0.65);
    glow.addColorStop(0, terminal.danger ? 'rgba(255, 65, 110, 0.28)' : 'rgba(130, 92, 255, 0.26)');
    glow.addColorStop(1, 'rgba(20, 15, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 60, y - 40, w + 120, h + 90);

    // 3D Aluminum Keyboard Case
    ctx.fillStyle = '#201a3a';
    ctx.beginPath();
    ctx.roundRect(x, y + 7, w, h, 18);
    ctx.fill();

    ctx.fillStyle = '#2c244d';
    ctx.strokeStyle = terminal.danger ? '#ff6485aa' : '#8d75f077';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 18);
    ctx.fill();
    ctx.stroke();

    // Inner switch plate recess
    ctx.fillStyle = '#151029';
    ctx.beginPath();
    ctx.roundRect(x + board.pad - 3, y + board.pad - 3, w - (board.pad - 3) * 2, h - (board.pad - 3) * 2, 12);
    ctx.fill();

    // Draw each 3D sculpted mechanical keycap
    for (const k of keys) {
      const dip = k.press * 5;
      const pulse = 0.5 + 0.5 * Math.sin(simTime * 7 + k.c + k.r);

      let sideCol = '#251e42';
      let topCol = '#352c5c';
      let borderCol = '#5c4d94';
      let textCol = '#d8cff4';
      let subText = '';

      if (k.role === 'enter') {
        const alert = !!terminal.danger;
        sideCol = alert ? '#7a1732' : '#4a1d39';
        topCol = alert ? (pulse > 0.5 ? '#df2b58' : '#b82047') : '#74284d';
        borderCol = alert ? '#ff99b0' : '#c95c84';
        textCol = '#ffffff';
        subText = alert ? '别踩！！' : '安全';
      } else if (k.role === 'undo') {
        const urgent = !!terminal.danger;
        sideCol = urgent ? '#114d6e' : '#213456';
        topCol = urgent ? (pulse > 0.5 ? '#2094c8' : '#1875a3') : '#2c4674';
        borderCol = urgent ? '#9ceeff' : '#658ac9';
        textCol = '#ffffff';
        subText = urgent ? '快拍撤回!' : '撤销键';
      } else if (k.state === 'good') {
        sideCol = '#0f5c44';
        topCol = '#198764';
        borderCol = '#7effcc';
        textCol = '#ffffff';
        subText = '✓ 上线';
      } else if (k.state === 'danger') {
        sideCol = '#731932';
        topCol = '#b8264c';
        borderCol = '#ff9bb0';
        textCol = '#fff0f4';
        subText = k.dangerSpec ? k.dangerSpec.short : '高危!';
      } else if (k.state === 'hot') {
        sideCol = '#7a4518';
        topCol = '#c47429';
        borderCol = '#ffe18f';
        textCol = '#fff7e0';
        subText = '🔥 88°C';
      }

      // Keycap 3D skirt / bottom body
      ctx.fillStyle = sideCol;
      ctx.beginPath();
      ctx.roundRect(k.x, k.y + 4, k.width, k.height - 2, 9);
      ctx.fill();

      // Keycap top surface (shifts down when depressed!)
      ctx.fillStyle = topCol;
      ctx.strokeStyle = k.ripple > 0.15 ? '#e0d4ff' : borderCol;
      ctx.lineWidth = (k.state !== 'idle' || (k.role && terminal.danger)) ? 2 : 1.2;
      ctx.beginPath();
      ctx.roundRect(k.x, k.y + dip, k.width, k.height - 6, 8);
      ctx.fill();
      ctx.stroke();

      // Subtle inner dish highlight
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.roundRect(k.x + 4, k.y + 3 + dip, k.width - 8, (k.height - 12) * 0.48, 5);
      ctx.fill();

      // Glowing ring on active task/danger keys
      if (k.state === 'good' || (k.role === 'undo' && terminal.danger)) {
        ctx.strokeStyle = k.state === 'good' ? `rgba(126,255,204,${0.35 + pulse * 0.5})` : `rgba(140,238,255,${0.4 + pulse * 0.55})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(k.x - 2, k.y - 2 + dip, k.width + 4, k.height - 2, 10);
        ctx.stroke();
      }

      // Keycap typography
      ctx.fillStyle = textCol;
      ctx.textAlign = 'center';
      const fontSize = Math.max(10.5, Math.min(14, board.kw * 0.17));
      ctx.font = `800 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillText(k.label, k.cx, k.cy + dip + (subText ? -3 : 3));

      if (subText) {
        ctx.font = `700 ${Math.max(9, fontSize - 3)}px -apple-system, PingFang SC, sans-serif`;
        ctx.fillStyle = '#ffffffdd';
        ctx.fillText(subText, k.cx, k.cy + dip + 12);
      }
    }

    // RGB Ripple waves
    for (const r of ripples) {
      ctx.strokeStyle = r.col;
      ctx.globalAlpha = Math.max(0, r.alpha * 0.55);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawTreat() {
    if (!treat.active) return;
    const bounce = Math.abs(Math.sin(simTime * 11)) * 6;
    ctx.save();
    ctx.translate(treat.x, treat.y - bounce);
    // Golden glowing aura
    ctx.fillStyle = 'rgba(255, 224, 125, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    // Cute pixel fish treat
    ctx.fillStyle = '#ffcf5c';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, 0); ctx.lineTo(16, -7); ctx.lineTo(16, 7); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#251a3d';
    ctx.beginPath();
    ctx.arc(-7, -1.5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPaws() {
    const enterKey = keyById.enter;
    const catCx = board.x + board.w * 0.5;
    const catS = Math.max(2.6, Math.min(3.8, board.w / 185));

    // In ready/ended mode, rest two cute white paws right on the keyboard rim beside the cat's chin!
    if (mode !== 'playing') {
      for (const side of [-1, 1]) {
        const rx = catCx + side * 12 * catS;
        const ry = board.y + 4 + Math.sin(simTime * 2.5 + side) * 1.5;
        ctx.save();
        ctx.fillStyle = '#f2ecff';
        ctx.strokeStyle = '#231d37';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(rx, ry, 14, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ff9eb9';
        for (const dx of [-5, 0, 5]) {
          ctx.beginPath();
          ctx.arc(rx + dx, ry + 2, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      return;
    }

    for (const paw of paws) {
      if (!paw.active) continue;
      ctx.save();

      // Warning dashed lock-on line when rogue paw is creeping toward ENTER!
      if (paw.rogue && terminal.danger) {
        ctx.strokeStyle = 'rgba(255, 92, 124, 0.85)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(paw.x, paw.y);
        ctx.lineTo(enterKey.cx, enterKey.cy);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Windup telegraph ring on target key
      if (paw.state === 'windup' && paw.targetKey) {
        ctx.strokeStyle = paw.targetKey.role === 'enter' && terminal.danger ? '#ff5478' : '#ffe082';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(paw.tx, paw.ty, 18 + Math.sin(simTime * 28) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Articulated furry arm anchored directly to the cat's own left/right shoulder!
      const shoulderX = catCx + paw.side * 10 * catS;
      const shoulderY = board.y + 1;
      const hoverLift = paw.state === 'windup' ? -10 : paw.state === 'slap' ? 4 : -4;
      const px = paw.x;
      const py = paw.y + hoverLift;

      // Drop shadow on keycaps
      ctx.fillStyle = 'rgba(10, 6, 24, 0.36)';
      ctx.beginPath();
      ctx.ellipse(paw.x, paw.y + 8, 22, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fuzzy dark-violet cat arm extending from cat's body
      ctx.strokeStyle = '#231d37';
      ctx.lineWidth = 26;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY);
      ctx.quadraticCurveTo((shoulderX + px) * 0.5 + paw.side * 18, (shoulderY + py) * 0.5 - 10, px, py);
      ctx.stroke();

      // Rim highlight along arm
      ctx.strokeStyle = '#473c6e';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(shoulderX + paw.side * 4, shoulderY + 2);
      ctx.quadraticCurveTo((shoulderX + px) * 0.5 + paw.side * 22, (shoulderY + py) * 0.5 - 8, px + paw.side * 3, py);
      ctx.stroke();

      // White pixel-cat paw mitten + cute pink toe beans!
      ctx.fillStyle = '#f2ecff';
      ctx.strokeStyle = '#231d37';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(px, py + 4, 19, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Toe bean pads
      ctx.fillStyle = paw.rogue ? '#ff6986' : '#ff9eb9';
      ctx.beginPath();
      ctx.ellipse(px, py + 8, 6.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [dx, dy] of [[-9, 1], [-3, -3], [3, -3], [9, 1]]) {
        ctx.beginPath();
        ctx.arc(px + dx, py + dy, 3.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawLaser() {
    if (!laser.active) return;
    ctx.save();
    // Pulse burst ring
    if (laser.pulseTimer > 0) {
      const t = 1 - laser.pulseTimer / 0.55;
      ctx.strokeStyle = `rgba(255, 118, 224, ${1 - t})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(laser.pulseX, laser.pulseY, 14 + t * 55, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Glowing violet-magenta laser dot
    const r = laser.pulseTimer > 0 ? 11 : 7.5;
    const grad = ctx.createRadialGradient(laser.x, laser.y, 1, laser.x, laser.y, r * 3.2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.28, 'rgba(255, 84, 196, 0.95)');
    grad.addColorStop(1, 'rgba(180, 74, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(laser.x, laser.y, r * 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Crisp core dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(laser.x, laser.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function render() {
    computeLayout();
    ctx.save();
    ctx.scale(dpr, dpr);

    // Desk mat backdrop with subtle dot-grid matching site theme
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#161129');
    bg.addColorStop(1, '#20183c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(184, 165, 255, 0.08)';
    for (let gx = 20; gx < W; gx += 26) {
      for (let gy = 20; gy < H; gy += 26) {
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }
    }

    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake * 12, (Math.random() - 0.5) * shake * 10);
    }

    drawTerminal();
    drawPixelCatHead();
    drawKeyboard();
    drawTreat();
    drawPaws();

    // Sparks
    for (const s of sparks) {
      ctx.fillStyle = s.col;
      ctx.globalAlpha = Math.max(0, s.life * 1.4);
      ctx.fillRect(s.x - 2.5, s.y - 2.5, 5, 5);
    }
    ctx.globalAlpha = 1;

    drawLaser();
    ctx.restore();
  }

  // Main loop with sandbox rAF guard
  let last = performance.now();
  let timer = 0;
  function loop(now) {
    clearTimeout(timer);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    step(dt);
    render();
    requestAnimationFrame(loop);
    timer = setTimeout(() => loop(performance.now()), 80);
  }

  loadBest();
  try { window.parent?.postMessage({ app: APP, type: 'load' }, '*'); } catch {}
  requestAnimationFrame(loop);
})();
