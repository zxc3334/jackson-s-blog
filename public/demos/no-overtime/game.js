/**
 * G04《今天不加班》— 3D 城市滑翔与精准降落
 * Inspired by Cyanoir (flying home at dusk). Unifies Jackson's Pixel Cat IP.
 */
(function () {
  const APP = 'no-overtime.v1';
  const START = { x: 0, y: 152, z: -6 };
  const HOME = { x: 0, y: 42, z: -2050, padR: 28, perfectR: 15, bullseyeR: 7 };
  const BOSS_LINES = [
    '老板：在吗？',
    'PM：需求微调一下',
    '今晚顺手发个版？',
    '五分钟拉个对齐会',
    '线上日志帮忙看下',
    'PPT 再改一版配色',
    '周报记得今晚交',
    '这个 Bug 紧急修下',
    '甲方刚提了新想法',
    '明早 9 点过方案',
    '老板：先别走聊两句',
    '测试群 @了你',
  ];

  const glCanvas = document.getElementById('gl');
  const hudCanvas = document.getElementById('hud2d');
  const hud = hudCanvas.getContext('2d');
  const engine = window.NoOvertimeGL.createEngine(glCanvas);
  if (!engine) {
    document.getElementById('launch-card').innerHTML =
      '<h1>需要 WebGL</h1><p>当前浏览器未启用 WebGL，无法渲染 3D 城市滑翔场景。</p>';
    return;
  }

  // DOM refs
  const elDist = document.getElementById('dist');
  const elAlt = document.getElementById('alt');
  const elSpd = document.getElementById('spd');
  const elClock = document.getElementById('clock');
  const elLaunchCard = document.getElementById('launch-card');
  const elBestRow = document.getElementById('best-row');
  const elControls = document.getElementById('flight-controls');
  const elTip = document.getElementById('flight-tip');
  const elToasts = document.getElementById('toast-layer');
  const btnSound = document.getElementById('btn-sound');
  const btnGuide = document.getElementById('btn-guide');
  const btnRestart = document.getElementById('btn-restart');
  const btnLaunch = document.getElementById('btn-launch');
  const btnLeft = document.getElementById('btn-left');
  const btnRight = document.getElementById('btn-right');
  const btnDive = document.getElementById('btn-dive');
  const btnFlare = document.getElementById('btn-flare');
  const dlgGuide = document.getElementById('dlg-guide');
  const dlgResult = document.getElementById('dlg-result');
  const dlgPoster = document.getElementById('dlg-poster');

  // Seeded PRNG so every player flies the exact same fair, memorizable city route
  let seed = 20261230;
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // --- Procedural Web Audio (wind + chimes + boss blip + chord) ---
  let audioCtx = null;
  let soundOn = false;
  let windGain = null;
  let windFilter = null;

  function initAudio() {
    if (audioCtx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audioCtx = new AC();
    // Procedural filtered noise for glider wind
    const len = audioCtx.sampleRate * 2;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const noise = audioCtx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    windFilter = audioCtx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 1.6;
    windGain = audioCtx.createGain();
    windGain.gain.value = 0;
    noise.connect(windFilter).connect(windGain).connect(audioCtx.destination);
    noise.start();
  }

  function playTone(freq, dur, type = 'sine', vol = 0.08, slide = 1) {
    if (!soundOn || !audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * slide, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function sfxRing(combo) {
    const base = 523.25 * Math.pow(1.06, Math.min(combo, 10));
    playTone(base, 0.22, 'triangle', 0.1, 1.25);
    setTimeout(() => playTone(base * 1.5, 0.28, 'sine', 0.07), 55);
  }
  function sfxDodge() {
    playTone(784, 0.12, 'sine', 0.07, 1.3);
  }
  function sfxBossHit() {
    playTone(220, 0.25, 'sawtooth', 0.07, 0.55);
  }
  function sfxLand(rank) {
    const chord = rank === 'S' ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    chord.forEach((f, idx) => setTimeout(() => playTone(f, 0.55, 'triangle', 0.09), idx * 75));
  }
  function sfxCrash() {
    playTone(140, 0.35, 'sawtooth', 0.1, 0.32);
  }

  btnSound.addEventListener('click', () => {
    soundOn = !soundOn;
    if (soundOn) {
      initAudio();
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    } else if (windGain && audioCtx) {
      windGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.06);
    }
    btnSound.textContent = soundOn ? '🔊' : '🔇';
    btnSound.setAttribute('aria-pressed', String(soundOn));
  });

  // --- Build 3D World Geometry ---
  const colliders = []; // { x, z, hw, hd, h }
  const rings = [];     // { x, y, z, r, hit }
  const hazards = [];   // { baseX, x, y, z, amp, speed, phase, label, hit, dodged }

  const cityBuilder = engine.createBuilder();
  // Ground plane
  cityBuilder.quad(
    [-1200, 0, 260], [1200, 0, 260], [1200, 0, -2800], [-1200, 0, -2800],
    [0, 1, 0], [0.1, 0.09, 0.2], 1
  );

  // Starting Office Tower: 加班科技大厦 (42F)
  cityBuilder.box(0, 72, 18, 46, 144, 52, [0.19, 0.16, 0.33], 0);
  // Launch ramp & violet edge strips
  cityBuilder.box(0, 144.4, -4, 18, 1.2, 22, [0.27, 0.21, 0.45], 3);
  cityBuilder.box(-8.5, 145.1, -4, 0.8, 0.5, 22, [0.68, 0.55, 1.0], 2);
  cityBuilder.box(8.5, 145.1, -4, 0.8, 0.5, 22, [0.68, 0.55, 1.0], 2);

  // Home Tower: 温暖的家 · 落日阳台
  cityBuilder.box(HOME.x, HOME.y / 2, HOME.z, 62, HOME.y, 62, [0.26, 0.20, 0.36], 0);
  // Cozy warm rooftop penthouse wall behind pad
  cityBuilder.box(HOME.x, HOME.y + 5.5, HOME.z - 22, 34, 11, 10, [0.35, 0.24, 0.40], 3);
  // Warm glowing living room window facing player
  cityBuilder.box(HOME.x, HOME.y + 5.5, HOME.z - 16.8, 22, 5.5, 0.6, [1.0, 0.83, 0.48], 2);
  // Balcony landing pad rings (concentric bullseye)
  cityBuilder.box(HOME.x, HOME.y + 0.2, HOME.z + 2, 56, 0.5, 56, [0.20, 0.16, 0.34], 3);
  cityBuilder.ring(HOME.x, HOME.y + 0.55, HOME.z + 2, HOME.padR, 1.1, 32, [0.64, 0.52, 1.0], 2, true);
  cityBuilder.ring(HOME.x, HOME.y + 0.62, HOME.z + 2, HOME.perfectR, 1.1, 28, [0.46, 0.94, 0.72], 2, true);
  cityBuilder.ring(HOME.x, HOME.y + 0.7, HOME.z + 2, HOME.bullseyeR, 1.2, 24, [1.0, 0.85, 0.42], 2, true);
  // Tall golden skyward home beacon pillar (visible from 2km away)
  cityBuilder.box(HOME.x, HOME.y + 185, HOME.z + 2, 2.2, 370, 2.2, [1.0, 0.82, 0.44], 2);

  // Generate city skyline blocks along z = -80 to -2350
  const palette = [
    [0.18, 0.15, 0.32],
    [0.22, 0.17, 0.36],
    [0.16, 0.18, 0.34],
    [0.26, 0.18, 0.38],
    [0.21, 0.15, 0.30],
  ];

  function addBuilding(x, z, w, d, h, registerCollider = true) {
    const col = palette[Math.floor(rand() * palette.length)];
    cityBuilder.box(x, h / 2, z, w, h, d, col, 0);
    // Optional upper setback tower
    if (h > 85 && rand() > 0.45) {
      const sh = 14 + rand() * 24;
      cityBuilder.box(x, h + sh / 2, z, w * 0.62, sh, d * 0.62, col, 0);
      if (rand() > 0.4) {
        cityBuilder.box(x, h + sh + 6, z, 1.2, 12, 1.2, [0.75, 0.62, 1.0], 2);
      }
      if (registerCollider) colliders.push({ x, z, hw: w * 0.5, hd: d * 0.5, h: h + sh });
    } else {
      if (rand() > 0.6) {
        // Neon crown trim
        const neon = rand() > 0.5 ? [0.68, 0.52, 1.0] : [1.0, 0.62, 0.42];
        cityBuilder.box(x, h + 0.6, z, w * 0.92, 1.2, d * 0.92, neon, 2);
      }
      if (registerCollider) colliders.push({ x, z, hw: w * 0.5, hd: d * 0.5, h });
    }
  }

  // Left & Right main canyon walls + outer skyline
  for (let z = -95; z >= -2360; z -= 66) {
    const nearHome = Math.abs(z - HOME.z) < 130;
    for (const side of [-1, 1]) {
      const corridorHalf = nearHome ? 105 : 68 + Math.sin(z * 0.004) * 12;
      const w = 28 + rand() * 34;
      const d = 28 + rand() * 34;
      const x = side * (corridorHalf + w * 0.5 + rand() * 22);
      const h = (nearHome ? 45 : 68) + rand() * 115;
      addBuilding(x, z + (rand() - 0.5) * 18, w, d, h, true);

      // Second outer row for lush depth
      const w2 = 34 + rand() * 44;
      const d2 = 34 + rand() * 44;
      const x2 = side * (corridorHalf + w + 55 + rand() * 75);
      const h2 = 55 + rand() * 145;
      addBuilding(x2, z + (rand() - 0.5) * 28, w2, d2, h2, false);

      // Far skyline silhouettes
      if (rand() > 0.35) {
        addBuilding(side * (260 + rand() * 260), z, 52 + rand() * 48, 52 + rand() * 48, 70 + rand() * 160, false);
      }
    }
    // Occasional central slalom spire (leaves wide safe side lanes)
    if (!nearHome && z < -320 && z > -1760 && Math.abs(z % 264) < 66) {
      const sx = (rand() > 0.5 ? 1 : -1) * (12 + rand() * 16);
      addBuilding(sx, z, 20, 20, 58 + rand() * 52, true);
    }
  }

  // Twin Cyber Skybridges across the avenue for dramatic fly-under / fly-over feel
  for (const bz of [-680, -1380]) {
    cityBuilder.box(0, 74, bz, 136, 5, 11, [0.24, 0.19, 0.42], 3);
    cityBuilder.box(0, 76.8, bz, 136, 0.9, 11.6, [0.76, 0.64, 1.0], 2);
  }

  const cityMesh = cityBuilder.build(engine.gl);

  // Updraft Boost Rings (guided scenic line from office roof down toward Home)
  const ringSpecs = [
    [0, 126, -180],
    [-16, 112, -350],
    [14, 102, -520],
    [0, 94, -710],
    [-22, 92, -900],
    [20, 88, -1080],
    [0, 84, -1260],
    [-18, 92, -1450],
    [16, 80, -1640],
    [0, 68, -1820],
    [0, 56, -1940],
  ];
  ringSpecs.forEach(([x, y, z]) => rings.push({ x, y, z, r: 13.5, hit: false }));

  const ringBuilder = engine.createBuilder();
  ringBuilder.ring(0, 0, 0, 13.5, 1.15, 22, [0.78, 0.64, 1.0], 2, false);
  ringBuilder.ring(0, 0, 0, 11.5, 0.55, 22, [1.0, 0.85, 0.45], 2, false);
  const ringMesh = ringBuilder.build(engine.gl);

  // Boss Message Drones (drifting crimson panels along corridor)
  for (let i = 0; i < BOSS_LINES.length; i++) {
    const z = -260 - i * 142;
    const baseX = (i % 2 === 0 ? 1 : -1) * (10 + (i % 3) * 8);
    const y = 112 - i * 4.5 + Math.sin(i * 1.3) * 8;
    hazards.push({
      baseX, x: baseX, y, z,
      amp: 14 + (i % 3) * 6,
      speed: 0.9 + (i % 4) * 0.25,
      phase: i * 1.1,
      label: BOSS_LINES[i],
      hit: false,
      dodged: false,
    });
  }

  const hazardBuilder = engine.createBuilder();
  hazardBuilder.box(0, 0, 0, 12, 5.2, 2.2, [0.96, 0.25, 0.40], 2);
  hazardBuilder.box(0, 0, 0, 13.4, 6.2, 1.1, [1.0, 0.72, 0.45], 2);
  const hazardMesh = hazardBuilder.build(engine.gl);

  // 3D Pixel Cat Wingsuit Glider mesh (local space, facing -Z)
  const catBuilder = engine.createBuilder();
  // Dark purple-black cat body
  catBuilder.box(0, 0, 0.2, 1.25, 0.85, 2.1, [0.16, 0.13, 0.27], 3);
  // Pixel cat head
  catBuilder.box(0, 0.28, -1.15, 1.35, 1.1, 1.15, [0.18, 0.15, 0.30], 3);
  // Pointed pixel ears + lavender inner ears
  catBuilder.box(-0.46, 0.98, -1.12, 0.38, 0.42, 0.3, [0.18, 0.15, 0.30], 3);
  catBuilder.box(0.46, 0.98, -1.12, 0.38, 0.42, 0.3, [0.18, 0.15, 0.30], 3);
  catBuilder.box(-0.46, 0.92, -1.24, 0.2, 0.22, 0.12, [0.76, 0.62, 1.0], 2);
  catBuilder.box(0.46, 0.92, -1.24, 0.2, 0.22, 0.12, [0.76, 0.62, 1.0], 2);
  // Delta wingsuit canopy (violet + gold edge trim)
  catBuilder.box(0, 0.08, 0.15, 4.9, 0.14, 1.45, [0.46, 0.32, 0.88], 3);
  catBuilder.box(-2.45, 0.1, 0.25, 0.32, 0.18, 1.35, [1.0, 0.82, 0.44], 2);
  catBuilder.box(2.45, 0.1, 0.25, 0.32, 0.18, 1.35, [1.0, 0.82, 0.44], 2);
  // Signature coral neckerchief (tie-in with 摸鱼.exe!)
  catBuilder.box(0, 0.12, -0.55, 1.45, 0.36, 0.45, [0.98, 0.42, 0.31], 2);
  catBuilder.box(0.28, 0.24, 0.95, 0.34, 0.16, 1.75, [1.0, 0.56, 0.34], 2);
  // Tail
  catBuilder.box(0, 0.16, 1.65, 0.28, 0.28, 1.1, [0.22, 0.18, 0.36], 3);
  const catMesh = catBuilder.build(engine.gl);

  // Deployed brake parachute mesh (shown when flaring/braking)
  const chuteBuilder = engine.createBuilder();
  chuteBuilder.box(0, 2.3, 1.8, 3.8, 0.4, 2.4, [1.0, 0.78, 0.42], 2);
  chuteBuilder.box(-1.1, 1.3, 1.1, 0.08, 2.0, 0.08, [0.95, 0.92, 1.0], 2);
  chuteBuilder.box(1.1, 1.3, 1.1, 0.08, 2.0, 0.08, [0.95, 0.92, 1.0], 2);
  const chuteMesh = chuteBuilder.build(engine.gl);

  // Wingtip trail particles (sleek glowing contrails)
  const trailBuilder = engine.createBuilder();
  trailBuilder.box(0, 0, 0, 0.13, 0.11, 1.35, [0.95, 0.84, 1.0], 2);
  const trailMesh = trailBuilder.build(engine.gl);

  // --- Game State & Input ---
  let state = 'ready'; // 'ready' | 'flying' | 'landed' | 'crashed'
  let simTime = 0;
  let flightTime = 0;
  let shake = 0;
  let lastResult = null;
  let best = { time: null, score: 0, rank: '', flights: 0 };

  const player = {
    x: START.x, y: START.y, z: START.z,
    vx: 0, vy: 0, vz: -48,
    speed: 48,
    yaw: 0,
    pitch: -0.06,
    roll: 0,
    rings: 0,
    combo: 0,
    dodges: 0,
    hits: 0,
    bonus: 0,
  };
  const trails = []; // { x, y, z, life }

  const input = { left: false, right: false, dive: false, flare: false, touchSteer: 0 };

  function toast(msg, kind = '') {
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    elToasts.appendChild(el);
    setTimeout(() => el.remove(), 1700);
  }

  function updateBestDisplay() {
    if (!best.flights) { elBestRow.hidden = true; return; }
    elBestRow.hidden = false;
    const parts = [];
    if (best.rank) parts.push(`最高评级 ${best.rank}`);
    if (best.time != null) parts.push(`最快回家 ${best.time.toFixed(1)}s`);
    if (best.score) parts.push(`最高分 ${best.score}`);
    elBestRow.textContent = parts.join('  ·  ');
  }

  function loadLocalBest() {
    try {
      const raw = JSON.parse(localStorage.getItem(APP) || 'null');
      if (raw && typeof raw === 'object') mergeBest(raw);
    } catch {}
    updateBestDisplay();
  }

  function mergeBest(data) {
    if (!data || typeof data !== 'object') return;
    const ranks = { '': 0, C: 1, B: 2, A: 3, S: 4 };
    if (typeof data.score === 'number' && data.score > best.score) best.score = data.score;
    if (typeof data.time === 'number' && data.time > 0 && (best.time == null || data.time < best.time)) best.time = data.time;
    if (typeof data.rank === 'string' && (ranks[data.rank] || 0) > (ranks[best.rank] || 0)) best.rank = data.rank;
    if (typeof data.flights === 'number' && data.flights > best.flights) best.flights = data.flights;
    updateBestDisplay();
  }

  function saveBest() {
    try { localStorage.setItem(APP, JSON.stringify(best)); } catch {}
    try { window.parent?.postMessage({ app: APP, type: 'save', data: best }, '*'); } catch {}
  }

  function resetFlight(autoLaunch = false) {
    state = autoLaunch ? 'flying' : 'ready';
    flightTime = 0;
    shake = 0;
    player.x = START.x;
    player.y = START.y;
    player.z = START.z;
    player.speed = 50;
    player.yaw = 0;
    player.pitch = -0.05;
    player.roll = 0;
    player.rings = 0;
    player.combo = 0;
    player.dodges = 0;
    player.hits = 0;
    player.bonus = 0;
    trails.length = 0;
    rings.forEach(r => { r.hit = false; });
    hazards.forEach(h => { h.hit = false; h.dodged = false; });
    dlgResult.close();
    dlgPoster.close();
    elLaunchCard.hidden = autoLaunch;
    elControls.hidden = !autoLaunch;
    elToasts.replaceChildren();
    if (autoLaunch) {
      if (soundOn) initAudio();
      playTone(440, 0.25, 'triangle', 0.08, 1.45);
      toast('18:00 准点起飞！沿着金色光柱回家', 'good');
    }
  }

  function finishLanding(errDist, speedAtTouch) {
    state = 'landed';
    elControls.hidden = true;
    const rank = errDist <= HOME.bullseyeR && speedAtTouch < 54
      ? 'S'
      : errDist <= HOME.perfectR
        ? 'A'
        : errDist <= HOME.padR
          ? 'B'
          : 'C';
    const titles = {
      S: ['准时下班传奇', '完美稳落阳台靶心！晚霞和晚饭都刚刚好。'],
      A: ['丝滑溜号专家', '优雅压坡着陆阳台，手机已自动开启免打扰。'],
      B: ['踩点安全到家', '虽有小幅偏移，但成功在天黑前溜回沙发。'],
      C: ['翻滚进家门', '速度有点猛，好在阳台的猫爬架接住了你。'],
    };
    const precisionPts = Math.max(200, Math.round(1200 - errDist * 32));
    const speedPts = Math.max(100, Math.round((75 - flightTime) * 18));
    const totalScore = precisionPts + speedPts + player.rings * 180 + player.bonus;

    lastResult = {
      ok: true,
      rank,
      title: titles[rank][0],
      sub: titles[rank][1],
      time: flightTime,
      errDist,
      rings: player.rings,
      dodges: player.dodges,
      score: totalScore,
    };

    best.flights += 1;
    mergeBest({ time: flightTime, score: totalScore, rank, flights: best.flights });
    saveBest();
    sfxLand(rank);
    showResultDialog(lastResult);
  }

  function finishCrash(reason) {
    state = 'crashed';
    elControls.hidden = true;
    shake = 1.0;
    const rem = Math.max(0, Math.round(Math.hypot(player.x - HOME.x, player.z - HOME.z)));
    lastResult = {
      ok: false,
      rank: '×',
      title: '被迫回去改 Bug',
      sub: reason,
      time: flightTime,
      rem,
      rings: player.rings,
      dodges: player.dodges,
      score: player.rings * 120 + player.bonus,
    };
    sfxCrash();
    showResultDialog(lastResult);
  }

  function showResultDialog(res) {
    document.getElementById('res-kicker').textContent = res.ok ? 'SHIFT COMPLETE · 到家结算' : 'OVERTIME ALERT · 航线中断';
    const badge = document.getElementById('res-rank');
    badge.textContent = res.rank;
    badge.classList.toggle('crash', !res.ok);
    document.getElementById('res-title').textContent = res.title;
    document.getElementById('res-sub').textContent = res.sub;
    const stats = document.getElementById('res-stats');
    const items = res.ok
      ? [
          ['回家用时', `${res.time.toFixed(1)} s`],
          ['落点偏差', `${res.errDist.toFixed(1)} m`],
          ['穿过气流环', `${res.rings} / ${rings.length}`],
          ['已读不回', `${res.dodges} 条`],
          ['综合得分', `${res.score}`],
          ['历史最佳', best.time != null ? `${best.time.toFixed(1)} s (${best.rank})` : '首飞纪录'],
        ]
      : [
          ['飞行时长', `${res.time.toFixed(1)} s`],
          ['距离自家阳台', `${res.rem} m`],
          ['穿过气流环', `${res.rings} / ${rings.length}`],
          ['已读不回', `${res.dodges} 条`],
        ];
    stats.innerHTML = items.map(([k, v]) => `<div class="stat-box"><small>${k}</small><strong>${v}</strong></div>`).join('');
    document.getElementById('btn-poster').hidden = !res.ok;
    if (!dlgResult.open) dlgResult.showModal();
  }

  function buildPoster() {
    if (!lastResult || !lastResult.ok) return;
    const c = document.createElement('canvas');
    c.width = 900; c.height = 540;
    const g = c.getContext('2d');
    // Sunset gradient backdrop + snapshot of live 3D canvas
    g.drawImage(glCanvas, 0, 0, c.width, c.height);
    const shade = g.createLinearGradient(0, 0, c.width, c.height);
    shade.addColorStop(0, 'rgba(20, 15, 42, 0.88)');
    shade.addColorStop(0.55, 'rgba(28, 20, 56, 0.62)');
    shade.addColorStop(1, 'rgba(20, 15, 42, 0.86)');
    g.fillStyle = shade;
    g.fillRect(0, 0, c.width, c.height);

    g.strokeStyle = 'rgba(195, 176, 255, 0.45)';
    g.lineWidth = 3;
    g.strokeRect(24, 24, c.width - 48, c.height - 48);

    g.fillStyle = '#ffdf87';
    g.font = '700 18px ui-monospace, Menlo, monospace';
    g.fillText('G04 · VIBE LAB · EVALMYVIBE.CN', 56, 76);

    g.fillStyle = '#ffffff';
    g.font = '800 54px -apple-system, PingFang SC, sans-serif';
    g.fillText('今天不加班', 56, 148);
    g.fillStyle = '#d7cef2';
    g.font = '500 22px -apple-system, PingFang SC, sans-serif';
    g.fillText(`${lastResult.title} · ${lastResult.sub}`, 56, 192);

    // Big Rank Stamp
    g.fillStyle = '#ffcf6b';
    g.beginPath();
    g.roundRect(700, 58, 140, 140, 26);
    g.fill();
    g.fillStyle = '#1f1636';
    g.font = '900 84px ui-monospace, Menlo, monospace';
    g.textAlign = 'center';
    g.fillText(lastResult.rank, 770, 156);
    g.textAlign = 'left';

    const cols = [
      ['回家用时', `${lastResult.time.toFixed(1)}s`],
      ['阳台落点误差', `${lastResult.errDist.toFixed(1)}m`],
      ['穿过气流环', `${lastResult.rings}/${rings.length}`],
      ['已读不回', `${lastResult.dodges} 条`],
    ];
    cols.forEach(([k, v], i) => {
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

    g.fillStyle = '#b9aed8';
    g.font = '500 18px ui-monospace, Menlo, monospace';
    g.fillText(`TOTAL SCORE ${lastResult.score}   ·   18:00 ON-TIME ESCAPE`, 56, 468);

    document.getElementById('poster-img').src = c.toDataURL('image/png');
    dlgResult.close();
    dlgPoster.showModal();
  }

  // --- Controls ---
  function bindHold(btn, prop) {
    const set = (v) => {
      input[prop] = v;
      btn.classList.toggle('active', v);
    };
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); set(true); });
    btn.addEventListener('pointerup', () => set(false));
    btn.addEventListener('pointercancel', () => set(false));
    btn.addEventListener('pointerleave', () => set(false));
  }
  bindHold(btnLeft, 'left');
  bindHold(btnRight, 'right');
  bindHold(btnDive, 'dive');
  bindHold(btnFlare, 'flare');

  // Direct horizontal drag on canvas for smooth mobile/trackpad steering
  let dragId = null, dragStartX = 0;
  glCanvas.addEventListener('pointerdown', (e) => {
    if (state !== 'flying') return;
    dragId = e.pointerId;
    dragStartX = e.clientX;
  });
  glCanvas.addEventListener('pointermove', (e) => {
    if (dragId !== e.pointerId || state !== 'flying') return;
    input.touchSteer = Math.max(-1, Math.min(1, (e.clientX - dragStartX) / 95));
  });
  const endDrag = (e) => {
    if (dragId === e.pointerId) { dragId = null; input.touchSteer = 0; }
  };
  glCanvas.addEventListener('pointerup', endDrag);
  glCanvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (e) => {
    if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = true;
    if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') {
      if (state === 'ready' && !dlgGuide.open) {
        e.preventDefault();
        resetFlight(true);
        return;
      }
      if (state === 'flying') { e.preventDefault(); input.dive = true; btnDive.classList.add('active'); }
    }
    if (e.code === 'KeyS' || e.code === 'ArrowDown') {
      if (state === 'flying') { e.preventDefault(); input.flare = true; btnFlare.classList.add('active'); }
    }
    if (e.code === 'KeyR' && !e.repeat) {
      resetFlight(true);
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = false;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = false;
    if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') { input.dive = false; btnDive.classList.remove('active'); }
    if (e.code === 'KeyS' || e.code === 'ArrowDown') { input.flare = false; btnFlare.classList.remove('active'); }
  });
  window.addEventListener('blur', () => {
    input.left = input.right = input.dive = input.flare = false;
    input.touchSteer = 0;
    btnDive.classList.remove('active');
    btnFlare.classList.remove('active');
  });

  btnLaunch.addEventListener('click', () => resetFlight(true));
  btnRestart.addEventListener('click', () => resetFlight(true));
  document.getElementById('btn-again').addEventListener('click', () => resetFlight(true));
  document.getElementById('btn-poster').addEventListener('click', buildPoster);
  btnGuide.addEventListener('click', () => dlgGuide.showModal());
  document.querySelectorAll('[data-close]').forEach((b) =>
    b.addEventListener('click', () => b.closest('dialog')?.close())
  );

  // Host sandbox bridge
  window.addEventListener('message', (e) => {
    if (!e.data || e.data.app !== APP) return;
    if (e.data.type === 'restore') mergeBest(e.data.data);
    if (e.data.type === 'launch' && state === 'ready') resetFlight(true);
    if (e.data.type === 'restart') resetFlight(true);
    if (e.data.type === 'dive') { input.dive = !!e.data.active; btnDive.classList.toggle('active', input.dive); }
  });

  // --- Physics & Simulation Step ---
  function step(dt) {
    simTime += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 2.8);

    // Animate drifting boss hazards
    for (const h of hazards) {
      h.x = h.baseX + Math.sin(simTime * h.speed + h.phase) * h.amp;
    }

    if (state !== 'flying') return;
    flightTime += dt;

    // Steering with smooth banking
    const steer = (input.right ? 1 : 0) - (input.left ? 1 : 0) + input.touchSteer;
    const clampedSteer = Math.max(-1, Math.min(1, steer));
    const targetRoll = -clampedSteer * 0.56;
    player.roll += (targetRoll - player.roll) * Math.min(1, dt * 8.0);
    player.yaw -= clampedSteer * dt * 0.88;
    player.yaw = Math.max(-0.88, Math.min(0.88, player.yaw));
    // Gentle self-centering assist so flying feels smooth & heroic
    if (Math.abs(clampedSteer) < 0.05) player.yaw *= Math.max(0, 1 - dt * 0.42);

    // Cyanoir-style energy-conserving gliding physics
    if (input.dive) {
      player.pitch += (-0.42 - player.pitch) * Math.min(1, dt * 6);
      player.speed = Math.min(96, player.speed + 32 * dt);
    } else if (input.flare) {
      player.pitch += (0.14 - player.pitch) * Math.min(1, dt * 7);
      player.speed = Math.max(20, player.speed - 38 * dt);
    } else {
      // Natural glide: high speed converts into gentle climb!
      const liftPitch = player.speed > 58 ? 0.08 : -0.095;
      player.pitch += (liftPitch - player.pitch) * Math.min(1, dt * 4.5);
      const targetSpd = 46;
      player.speed += (targetSpd - player.speed) * Math.min(1, dt * 0.72);
    }

    const forward = player.speed * Math.cos(player.pitch);
    const sinkRate = input.flare ? -7.2 : input.dive ? -24 : Math.max(-9.5, (player.speed - 56) * 0.22 - 4.2);
    player.vx = -Math.sin(player.yaw) * forward;
    player.vz = -Math.cos(player.yaw) * forward;
    player.vy = sinkRate;

    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.z += player.vz * dt;
    player.x = Math.max(-240, Math.min(240, player.x));

    // Wingtip slipstream trails
    if (trails.length < 56) {
      const cosR = Math.cos(player.roll), sinR = Math.sin(player.roll);
      for (const side of [-2.4, 2.4]) {
        trails.push({
          x: player.x + side * cosR,
          y: player.y + side * sinR,
          z: player.z + 1.0,
          life: 0.36,
        });
      }
    }
    for (let i = trails.length - 1; i >= 0; i--) {
      trails[i].life -= dt;
      if (trails[i].life <= 0) trails.splice(i, 1);
    }

    // Wind audio modulation
    if (soundOn && windGain && windFilter && audioCtx) {
      const norm = Math.min(1, Math.max(0, (player.speed - 18) / 78));
      windGain.gain.setTargetAtTime(0.015 + norm * 0.06, audioCtx.currentTime, 0.08);
      windFilter.frequency.setTargetAtTime(240 + norm * 620, audioCtx.currentTime, 0.08);
    }

    // Check Updraft Rings
    for (const r of rings) {
      if (r.hit) continue;
      if (Math.abs(player.z - r.z) < 9 && Math.hypot(player.x - r.x, player.y - r.y) < r.r + 3.2) {
        r.hit = true;
        player.rings += 1;
        player.combo += 1;
        player.speed = Math.min(98, player.speed + 20);
        player.y += 11;
        sfxRing(player.combo);
        toast(`⚡ 穿环上升气流 +180 · 连击 ×${player.combo}`, 'good');
      }
    }

    // Check Boss Message Hazards (hit or near-miss "已读不回")
    for (const h of hazards) {
      const dz = Math.abs(player.z - h.z);
      if (dz < 7) {
        const dx = Math.abs(player.x - h.x);
        const dy = Math.abs(player.y - h.y);
        if (!h.hit && dx < 7.2 && dy < 4.2) {
          h.hit = true;
          player.hits += 1;
          player.combo = 0;
          player.speed = Math.max(24, player.speed - 18);
          shake = 0.65;
          sfxBossHit();
          toast(`💬 命中「${h.label}」速度降低！`, 'warn');
        } else if (!h.hit && !h.dodged && dx < 18 && dy < 11) {
          h.dodged = true;
          player.dodges += 1;
          player.bonus += 150;
          sfxDodge();
          toast('✓ 已读不回 +150', 'good');
        }
      }
    }

    // Dynamic flight tip near Home
    const distHome = Math.hypot(player.x - HOME.x, player.z - (HOME.z + 2));
    if (distHome < 320) {
      elTip.textContent = '🏠 马上到家！按住 S / 减速降落 对准金色靶心';
    } else if (player.y < 32) {
      elTip.textContent = '⚠️ 高度偏低！松开 Space 拉升滑翔或寻找紫色上升气流环';
    } else {
      elTip.textContent = '按住 Space 俯冲加速 · 松开滑翔 · 穿过紫金光环拉升';
    }

    // Check Home Balcony Landing!
    const homeErr = Math.hypot(player.x - HOME.x, player.z - (HOME.z + 2));
    if (homeErr <= HOME.padR + 4 && player.y <= HOME.y + 3.2 && player.y >= HOME.y - 8) {
      finishLanding(homeErr, player.speed);
      return;
    }

    // Check overshot past Home
    if (player.z < HOME.z - 95) {
      finishCrash('飞过头啦！错过了自家阳台，晚风吹得有点冷。');
      return;
    }

    // Check ground crash
    if (player.y <= 2.2) {
      finishCrash('高度掉太低被迫降落在晚高峰十字路口，刚好撞见加班同事。');
      return;
    }

    // Check skyscraper collisions
    for (const b of colliders) {
      if (Math.abs(player.z - b.z) < b.hd + 1.8 && Math.abs(player.x - b.x) < b.hw + 1.8 && player.y < b.h + 1) {
        finishCrash('擦到了写字楼玻璃幕墙，被保安礼貌送回工位改 Bug。');
        return;
      }
    }
  }

  // --- Render Frame (WebGL 3D + 2D HUD Overlay) ---
  function render() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = glCanvas.clientWidth || 960;
    const cssH = glCanvas.clientHeight || 540;
    const w = Math.round(cssW * dpr);
    const h = Math.round(cssH * dpr);
    if (hudCanvas.width !== w || hudCanvas.height !== h) {
      hudCanvas.width = w;
      hudCanvas.height = h;
    }

    const dusk = Math.min(1, flightTime / 75);
    const fov = 62 + Math.max(0, (player.speed - 45) * 0.34);

    // Camera orbits slightly on ready screen, chases cat in flight
    let camPos, camTarget, camRoll;
    if (state === 'ready') {
      const sway = Math.sin(simTime * 0.55) * 3.5;
      camPos = [START.x + sway, START.y + 4.8, START.z + 11.5];
      camTarget = [START.x, START.y - 3, START.z - 80];
      camRoll = 0;
    } else {
      const sx = shake > 0 ? (Math.random() - 0.5) * shake * 1.4 : 0;
      const sy = shake > 0 ? (Math.random() - 0.5) * shake * 1.1 : 0;
      camPos = [
        player.x + Math.sin(player.yaw) * 11.5 + sx,
        player.y + 4.0 - player.pitch * 3.2 + sy,
        player.z + Math.cos(player.yaw) * 11.5,
      ];
      camTarget = [
        player.x - Math.sin(player.yaw) * 28,
        player.y + player.pitch * 18,
        player.z - Math.cos(player.yaw) * 28,
      ];
      camRoll = player.roll * 0.32;
    }

    const vp = engine.beginFrame(w, h, camPos, camTarget, camRoll, fov, dusk, simTime, player.yaw, player.pitch);
    engine.drawMesh(cityMesh);

    // Draw Updraft Rings
    for (const r of rings) {
      if (r.hit) continue;
      if (r.z > player.z + 40 || r.z < player.z - 1200) continue;
      const m = engine.mat4Transform(r.x, r.y + Math.sin(simTime * 2 + r.z) * 1.2, r.z, 0, 0, simTime * 0.9);
      engine.drawMesh(ringMesh, m);
    }

    // Draw Boss Message Hazards
    for (const hz of hazards) {
      if (hz.z > player.z + 30 || hz.z < player.z - 900) continue;
      const m = engine.mat4Transform(hz.x, hz.y, hz.z, Math.sin(simTime * 2 + hz.phase) * 0.12, 0, 0);
      engine.drawMesh(hazardMesh, m);
    }

    // Draw Wingtip Trails
    for (const tr of trails) {
      const s = Math.max(0.08, tr.life * 2.1);
      engine.drawMesh(trailMesh, engine.mat4Transform(tr.x, tr.y, tr.z, 0, 0, 0, s, s, 1.15));
    }

    // Draw 3D Pixel Cat Wingsuit Glider
    const bob = state === 'ready' ? Math.sin(simTime * 3) * 0.22 : 0;
    const catMat = engine.mat4Transform(player.x, player.y + bob, player.z, player.yaw, player.pitch, player.roll);
    engine.drawMesh(catMesh, catMat);
    if (state === 'flying' && input.flare) {
      engine.drawMesh(chuteMesh, catMat);
    }

    // --- 2D Crisp Overlay (Home marker, floating boss chat pills, speed lines) ---
    hud.clearRect(0, 0, w, h);
    hud.save();
    hud.scale(dpr, dpr);

    // Speed lines when diving fast
    if (state === 'flying' && player.speed > 62) {
      const alpha = Math.min(0.42, (player.speed - 62) / 70);
      hud.strokeStyle = `rgba(255, 224, 150, ${alpha})`;
      hud.lineWidth = 1.6;
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + Math.floor(simTime * 16) * 0.17;
        const r0 = Math.min(cssW, cssH) * 0.36;
        const r1 = Math.max(cssW, cssH) * 0.68;
        hud.beginPath();
        hud.moveTo(cssW / 2 + Math.cos(ang) * r0, cssH / 2 + Math.sin(ang) * r0);
        hud.lineTo(cssW / 2 + Math.cos(ang) * r1, cssH / 2 + Math.sin(ang) * r1);
        hud.stroke();
      }
    }

    // Projected Home Balcony Beacon label
    const hp = engine.projectPoint(vp, HOME.x, HOME.y + 18, HOME.z + 2, cssW, cssH);
    const homeDist = Math.max(0, Math.round(Math.hypot(player.x - HOME.x, player.z - (HOME.z + 2))));
    if (hp && hp.x > -40 && hp.x < cssW + 40 && hp.y > 20 && hp.y < cssH - 20) {
      const lx = Math.max(54, Math.min(cssW - 54, hp.x));
      const ly = Math.max(66, Math.min(cssH - 80, hp.y));
      hud.fillStyle = 'rgba(22, 16, 42, 0.82)';
      hud.strokeStyle = '#ffdf85';
      hud.lineWidth = 1.5;
      hud.beginPath();
      hud.roundRect(lx - 54, ly - 15, 108, 28, 14);
      hud.fill();
      hud.stroke();
      hud.fillStyle = '#ffe9a6';
      hud.font = '700 12px -apple-system, PingFang SC, sans-serif';
      hud.textAlign = 'center';
      hud.fillText(`🏠 家 · ${homeDist}m`, lx, ly + 3);
    }

    // Projected readable Boss Message floating chat alerts
    hud.textAlign = 'center';
    for (const hz of hazards) {
      const dz = player.z - hz.z;
      if (dz < 8 || dz > 430) continue;
      const p = engine.projectPoint(vp, hz.x, hz.y + 6.5, hz.z, cssW, cssH);
      if (!p || p.x < 10 || p.x > cssW - 10 || p.y < 52 || p.y > cssH - 60) continue;
      const fade = Math.min(1, (430 - dz) / 140);
      hud.globalAlpha = fade;
      hud.font = '700 12px -apple-system, PingFang SC, sans-serif';
      const tw = hud.measureText(hz.label).width + 20;
      hud.fillStyle = hz.hit ? 'rgba(90, 20, 42, 0.88)' : 'rgba(228, 46, 86, 0.90)';
      hud.beginPath();
      hud.roundRect(p.x - tw / 2, p.y - 12, tw, 24, 12);
      hud.fill();
      hud.fillStyle = '#ffffff';
      hud.fillText(hz.label, p.x, p.y + 4);
    }
    hud.globalAlpha = 1;
    hud.restore();

    // Update top HUD telemetry
    elDist.textContent = `${homeDist}m`;
    elAlt.textContent = `${Math.max(0, Math.round(player.y))}m`;
    elSpd.textContent = state === 'flying' ? `${Math.round(player.speed * 3.6)}km/h` : '待起飞';
    elClock.textContent = `${flightTime.toFixed(1)}s`;
  }

  // Main loop with sandbox rAF fallback (handles throttled opaque-origin iframes smoothly)
  let last = performance.now();
  let timer = 0;
  function tick(now) {
    clearTimeout(timer);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    step(dt);
    render();
    requestAnimationFrame(tick);
    timer = setTimeout(() => tick(performance.now()), 80);
  }

  loadLocalBest();
  try { window.parent?.postMessage({ app: APP, type: 'load' }, '*'); } catch {}
  requestAnimationFrame(tick);
})();
