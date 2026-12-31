'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const action = $('action');
  const rodCount = 5;
  const ranks = ['普通', '稀有', '史诗', '传说', '隐藏'];
  const points = [50, 100, 180, 300, 500];
  // Stable ids are also the keys in the field guide save file.
  const items = [
    ['carp', 0, '落霞小鲫鱼', '尾巴上沾了一点晚霞。', 'fish', '#ffa164'],
    ['bream', 0, '银鳞鳊鱼', '每一片鱼鳞都是一枚小月亮。', 'fish', '#bad6ff'],
    ['slipper', 0, '左脚拖鞋', '右脚的那只还在海上漂流。', 'slipper', '#90ddcc'],
    ['todo', 0, '废弃的 TODO', '三年前的注释：明天一定修。', 'note', '#fae1a2'],
    ['perch', 0, '薄荷鲈鱼', '在缓存里躲了一整天，终于过期了。', 'fish', '#69dcbb'],
    ['key', 1, '过期的 API Key', '虽然已经失效，还是别往仓库里放。', 'key', '#ffb980'],
    ['friday', 1, '周五下午的需求', '只改一行。真的，就一行。', 'note', '#f399ad'],
    ['koi', 1, '咸鱼锦鲤', '今天不想逆流而上，今天想躺平。', 'fish', '#ff8066'],
    ['puffer', 1, '气鼓鼓的河豚', '它刚刚收到第六版设计稿。', 'puffer', '#f8d579'],
    ['bug', 2, '消失的 Bug', '调试器一打开，它就不见了。', 'bug', '#a3eb9c'],
    ['review', 2, '一次通过的 PR', '没有修改意见，只有一句 LGTM。', 'note', '#80e5ae'],
    ['comet', 2, '彗星灯鱼', '它把星星藏在背鳍上。', 'fish', '#c4a2ff'],
    ['server', 3, '永不宕机的服务器', '没有插电，自然从未宕机。', 'server', '#b2bcff'],
    ['leave', 3, '准时下班通知书', '此刻生效。请关机，去看晚霞。', 'note', '#ffe370'],
    ['dragon', 3, '湖心金龙鱼', '金色的影子，每天只在日落时出现。', 'fish', '#ffcf4c'],
    ['coder', 4, '正在摸鱼的程序员', '你们互相看了一眼，默契地没有说话。', 'cat', '#b99bff'],
  ].map(([id, rank, name, story, shape, color]) => ({ id, rank, name, story, shape, color }));
  const groups = ranks.map((_, rank) => items.filter((item) => item.rank === rank));
  const session = { score: 0, catches: [], combo: 0, bestCombo: 0 };
  const state = {
    phase: 'ready',
    elapsed: 0,
    power: 0,
    progress: 0,
    tension: 0,
    held: false,
    event: false,
    won: false,
  };
  const seen = new Set();
  let high = 0,
    last = null,
    fish,
    biteTime,
    lastTime = 0,
    running = false;
  let workMode = false,
    activeInput = null,
    sound = false,
    audio;
  const gameTitle = document.title;
  const inLab = window.parent !== window;
  const saveKey = 'moyu.v1';

  // The opaque Lab iframe has no storage privileges. Only exchange ids and best score.
  function send(type, data) {
    if (inLab) window.parent.postMessage({ app: saveKey, type, data }, '*');
  }
  function restore(data) {
    if (!data || !Array.isArray(data.ids)) return;
    for (const item of items) if (data.ids.includes(item.id)) seen.add(item.id);
    if (Number.isSafeInteger(data.high)) high = Math.max(high, data.high);
    refreshCount();
  }
  function save() {
    const data = { ids: [...seen], high };
    if (inLab) return send('save', data);
    try {
      localStorage.setItem(saveKey, JSON.stringify(data));
    } catch {
      $('saveState').textContent = '存储不可用，图鉴只在本页保留。';
    }
  }
  function refreshCount() {
    $('found').textContent = $('total').textContent = `${seen.size}/${items.length}`;
  }
  $('saveState').textContent = '图鉴仅在本次页面中保留。';
  if (!inLab) {
    try {
      restore(JSON.parse(localStorage.getItem(saveKey) || 'null'));
      $('saveState').textContent = '图鉴与最高分保存在当前浏览器。';
    } catch {
      /* Continue in memory in private browsing. */
    }
  } else {
    window.addEventListener('message', (e) => {
      if (e.source !== parent || e.data?.app !== saveKey) return;
      if (e.data.type === 'restore') {
        restore(e.data.data);
        $('saveState').textContent = e.data.persisted
          ? '图鉴与最高分由 Vibe Lab 保存在当前浏览器。'
          : '存储不可用，图鉴只在本页保留。';
      }
      if (e.data.type === 'work' && !document.querySelector('dialog[open]')) toggleWork();
      if (e.data.type === 'press') down('parent');
      if (e.data.type === 'release' || e.data.type === 'cancel') up('parent', e.data.type === 'cancel');
    });
    send('load');
  }

  // Original pixel icons, reused in the catch log, collection and export.
  function icon(canvas, item) {
    const pen = canvas.getContext('2d');
    pen.clearRect(0, 0, 24, 24);
    const dark = '#251d3c',
      white = '#fff1d6',
      color = item.color;
    const rect = (x, y, w, h, c) => {
      pen.fillStyle = c;
      pen.fillRect(x, y, w, h);
    };
    const stripe = (x, y, w, h) => rect(x, y, w, h, '#47315180');
    if (item.shape === 'fish' || item.shape === 'puffer') {
      const fat = item.shape === 'puffer';
      rect(3, 8, 2, 9, color);
      rect(5, 10, 2, 5, color);
      rect(7, 9, 14, 7, color);
      rect(9, 7, 10, 11, color);
      rect(10, 6, 6, 2, color);
      rect(11, 5, 4, 2, color);
      if (fat) {
        rect(10, 4, 7, 16, color);
        rect(7, 7, 12, 11, color);
      }
      rect(10, 15, 9, 2, white);
      rect(17, 10, 2, 2, dark);
      rect(18, 9, 1, 1, white);
      rect(10, 9, 4, 1, white);
      stripe(7, 10, 2, 5);
      stripe(11, 12, 3, 2);
      stripe(3, 14, 2, 3);
      if (item.rank > 0) {
        rect(12, 8, 2, 3, white);
        rect(9, 12, 1, 2, white);
      }
    } else if (item.shape === 'key') {
      rect(3, 7, 9, 10, color);
      rect(5, 5, 6, 2, color);
      rect(5, 17, 6, 2, color);
      rect(6, 9, 3, 6, dark);
      rect(11, 10, 11, 4, color);
      rect(15, 14, 2, 3, color);
      rect(19, 14, 3, 3, color);
      rect(5, 7, 5, 1, white);
    } else if (item.shape === 'slipper') {
      rect(7, 5, 10, 14, color);
      rect(9, 3, 6, 18, color);
      stripe(8, 6, 8, 12);
      rect(7, 7, 10, 5, white);
      rect(9, 8, 6, 2, '#ffa182');
    } else if (item.shape === 'note') {
      rect(5, 4, 14, 16, color);
      rect(7, 3, 10, 18, color);
      rect(8, 8, 8, 1, dark);
      rect(8, 11, 6, 1, dark);
      rect(8, 14, 4, 1, dark);
      rect(14, 14, 3, 4, '#d35a65');
      rect(6, 5, 1, 13, white);
      rect(6, 4, 9, 1, white);
    } else if (item.shape === 'server') {
      for (let y = 4; y < 20; y += 6) {
        rect(4, y, 16, 5, color);
        rect(6, y + 1, 3, 3, '#60ff9f');
        rect(11, y + 2, 7, 1, dark);
        stripe(4, y + 4, 16, 1);
      }
    } else if (item.shape === 'bug') {
      rect(8, 6, 8, 13, color);
      rect(6, 9, 12, 8, color);
      stripe(11, 10, 2, 9);
      for (const x of [5, 17]) {
        rect(x, 6, 2, 2, color);
        rect(x - 1, 11, 4, 2, color);
        rect(x, 15, 2, 4, color);
      }
      rect(9, 8, 2, 2, dark);
      rect(13, 8, 2, 2, dark);
    } else {
      rect(3, 7, 18, 11, dark);
      rect(5, 6, 14, 13, dark);
      rect(3, 4, 4, 4, dark);
      rect(17, 4, 4, 4, dark);
      rect(5, 6, 2, 2, color);
      rect(17, 6, 2, 2, color);
      rect(7, 10, 3, 5, white);
      rect(15, 10, 3, 5, white);
      rect(11, 15, 2, 1, '#ff99ad');
      rect(6, 18, 12, 2, '#ff8758');
    }
    if (item.rank >= 2 && !item.intro) {
      rect(19, 3, 1, 5, white);
      rect(17, 5, 5, 1, white);
    }
  }
  const mascot = { shape: 'cat', color: '#bda1ff', intro: true };
  function thumb(item) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 24;
    icon(canvas, item);
    return canvas;
  }
  function chooseFish(perfect) {
    const n = Math.random();
    const rates = perfect ? [0.045, 0.2, 0.46, 0.79] : [0.006, 0.05, 0.18, 0.51];
    const rank = 4 - rates.filter((rate) => n >= rate).length;
    const pool = groups[rank];
    const newOnes = pool.filter((item) => !seen.has(item.id));
    const options = newOnes.length && Math.random() < 0.6 ? newOnes : pool;
    return options[Math.floor(Math.random() * options.length)];
  }
  function fx(kind) {
    if (!audio || !sound) return;
    const osc = audio.createOscillator(),
      amp = audio.createGain();
    const [from, to, duration] = {
      splash: [360, 74, 0.16],
      bite: [440, 1040, 0.12],
      caught: [310, 1280, 0.25],
      missed: [200, 69, 0.26],
      cast: [120, 390, 0.14],
    }[kind];
    const t = audio.currentTime;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + duration);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.linearRampToValueAtTime(0.14, t + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(amp).connect(audio.destination);
    osc.start();
    osc.stop(t + duration);
  }
  $('sound').onclick = async () => {
    try {
      audio ??= new AudioContext();
      await audio.resume();
      sound = !sound;
      $('sound').setAttribute('aria-pressed', String(sound));
      $('sound').title = sound ? '关闭音效' : '打开音效';
      $('sound')
        .querySelector('use')
        .setAttribute('href', sound ? '#volume' : '#mute');
      if (sound) fx('splash');
    } catch {
      $('sound').title = '当前浏览器无法播放音效';
    }
  };

  function message(title, hint, text) {
    $('headline').textContent = title;
    $('hint').textContent = hint;
    $('actionText').textContent = text;
  }
  function phase(next) {
    state.phase = next;
    state.elapsed = 0;
    action.dataset.state = next;
    action.classList.remove('danger');
    $('meter').hidden = !['charge', 'reel'].includes(next);
    $('progressRow').hidden = next !== 'reel';
    $('zone').hidden = next !== 'charge';
    $('cue').hidden = next !== 'bite';
    $('prize').hidden = true;
    if (next === 'ready' || next === 'charge') {
      state.progress = state.power = state.tension = 0;
      $('round').textContent = `第 ${session.catches.length + 1}/${rodCount} 竿`;
      icon($('catchIcon'), mascot);
    }
    switch (next) {
      case 'ready':
        message('在落霞湖摸会儿鱼', '按住蓄力，松开抛竿。瞄准金色区更容易钓到稀有渔获。', '按住抛竿');
        break;
      case 'charge':
        $('measure').textContent = '力道';
        message('瞄准金色区', '力度越大，浮漂落得越远。', '松开抛出');
        break;
      case 'cast': {
        const sweet = state.power >= 0.64 && state.power <= 0.86;
        fish = chooseFish(sweet);
        biteTime = 1.4 + Math.random() * 2.1;
        message(
          sweet ? '漂亮的抛竿！' : '鱼饵飞出去了',
          sweet ? '稀有渔获概率提升。' : '看好你的浮漂。',
          '抛出中…',
        );
        fx('cast');
        break;
      }
      case 'wait':
        state.event = true;
        message('等鱼儿上钩…', '浮漂上方出现「!」再按住，别惊动它。', '等待咬钩');
        fx('splash');
        break;
      case 'bite':
        $('cue').textContent = '!';
        state.event = true;
        message('咬钩了！', '现在按住按钮或空格，开始收线。', '立即提竿');
        fx('bite');
        break;
      case 'reel':
        state.tension = 0.08;
        $('measure').textContent = '张力';
        message('拉近一点，再近一点', '按住收线，张力变红时松手，回落后再按住。', '按住收线');
        break;
    }
    draw();
  }
  function resolve(won, reason) {
    state.won = won;
    state.event = true;
    state.held = false;
    action.classList.remove('held');
    phase('result');
    session.catches.push(won ? fish : null);
    const next = session.catches.length === rodCount ? '查看成绩' : '再抛一竿';
    if (won) {
      const fresh = !seen.has(fish.id);
      last = fish;
      seen.add(fish.id);
      session.combo++;
      session.bestCombo = Math.max(session.bestCombo, session.combo);
      const earned = points[fish.rank] + (session.combo - 1) * 20;
      session.score += earned;
      $('score').textContent = session.score;
      icon($('catchIcon'), fish);
      icon($('reward'), fish);
      $('prize').querySelector('span').textContent = `${ranks[fish.rank]} +${earned}`;
      $('prize').hidden = false;
      message(
        `${fresh ? '新图鉴 · ' : ''}${fish.name} +${earned}`,
        `${ranks[fish.rank]}${session.combo > 1 ? ` · ${session.combo} 连钓` : ''}　${fish.story}`,
        next,
      );
      refreshCount();
      fx('caught');
    } else {
      session.combo = 0;
      message('鱼溜走了', reason, next);
      fx('missed');
    }
    high = Math.max(high, session.score);
    save();
  }
  function tick(dt) {
    state.elapsed += dt;
    switch (state.phase) {
      case 'charge':
        state.power = 1 - Math.abs(((state.elapsed * 0.9) % 2) - 1);
        break;
      case 'cast':
        if (state.elapsed > 0.48) phase('wait');
        break;
      case 'wait':
        if (state.elapsed >= biteTime) phase('bite');
        break;
      case 'bite':
        if (state.elapsed > 2.75) resolve(false, '提竿慢了。看到「!」立刻按住。');
        break;
      case 'reel': {
        if (state.elapsed >= 17 && Math.floor(state.elapsed) !== Math.floor(state.elapsed - dt)) {
          $('hint').textContent = `还剩 ${Math.max(1, Math.ceil(22 - state.elapsed))} 秒，抓紧收线！`;
        }
        const force = 0.36 + fish.rank * 0.03 + Math.sin(state.elapsed * 4) * 0.055;
        state.tension = Math.max(0, state.tension + (state.held ? force : -0.66) * dt);
        state.progress = Math.max(0, state.progress + (state.held ? 0.248 - fish.rank * 0.013 : -0.04) * dt);
        // Keep the warning on until the line has slack, rather than flickering at the threshold.
        const warned = action.classList.contains('danger');
        const danger = state.tension >= (warned ? 0.32 : 0.73);
        if (danger !== warned) {
          action.classList.toggle('danger', danger);
          $('actionText').textContent = danger ? '松手降张力' : '按住收线';
          $('headline').textContent = danger ? '线快断了，松手！' : '继续收线';
        }
        if (state.tension >= 1) resolve(false, '鱼线断了。下次张力变红就松手，降下来再按。');
        else if (state.progress >= 1) resolve(true);
        else if (state.elapsed > 22) resolve(false, '鱼儿挣脱了。别让它在水里待太久。');
        break;
      }
    }
  }
  function draw(dt = 0) {
    if (workMode) return;
    const pos = Lake.render(state, dt);
    if (state.phase === 'bite') {
      $('cue').style.left = `${pos.left}%`;
      $('cue').style.bottom = `calc(${pos.bottom}% + 18px)`;
    }
    if (!$('meter').hidden) {
      const reel = state.phase === 'reel';
      $('fill').style.width = `${100 * (reel ? state.tension : state.power)}%`;
      $('fill').style.background = reel
        ? action.classList.contains('danger')
          ? '#ff886c'
          : '#ffe38c'
        : '#b396ff';
      $('progress').style.width = `${100 * state.progress}%`;
    }
  }
  function paused() {
    return document.hidden || workMode || !!document.querySelector('dialog[open]');
  }
  function frame(now) {
    running = false;
    if (paused()) return;
    if (!lastTime) lastTime = now;
    // Bound big deltas after throttling; gameplay uses elapsed seconds, not frame counts.
    if (now - lastTime >= 1000 / 32) {
      const dt = Math.min(0.09, (now - lastTime) / 1000);
      lastTime = now;
      tick(dt);
      draw(dt);
    }
    if (!Lake.reduce.matches || !['ready', 'result'].includes(state.phase)) start();
  }
  function start() {
    if (running || paused()) return;
    running = true;
    // Some browsers throttle rAF in an opaque frame even when the game is visible.
    // Race a timer only in the embed. Cancel the slower callback to avoid double steps.
    let fallback;
    const next = requestAnimationFrame(() => {
      clearTimeout(fallback);
      frame(performance.now());
    });
    if (inLab)
      fallback = setTimeout(() => {
        cancelAnimationFrame(next);
        frame(performance.now());
      }, 55);
  }
  function down(source) {
    if (activeInput !== null || paused() || state.phase === 'cast') return;
    if (state.phase === 'result' && session.catches.length === rodCount) {
      report();
      return;
    }
    activeInput = source;
    state.held = true;
    action.classList.add('held');
    if (state.phase === 'ready' || state.phase === 'result') phase('charge');
    else if (state.phase === 'wait') resolve(false, '太心急了，等浮漂出现「!」再提竿。');
    else if (state.phase === 'bite') phase('reel');
    start();
  }
  function up(source, cancelled = false) {
    if (activeInput !== source) return;
    activeInput = null;
    state.held = false;
    action.classList.remove('held');
    if (state.phase === 'charge') phase(cancelled ? 'ready' : 'cast');
    start();
  }
  function relax() {
    if (activeInput !== null) up(activeInput, true);
    lastTime = 0;
  }
  action.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    action.setPointerCapture(e.pointerId);
    action.focus({ preventScroll: true });
    down(e.pointerId);
  });
  action.addEventListener('pointerup', (e) => up(e.pointerId));
  action.addEventListener('lostpointercapture', (e) => up(e.pointerId, true));
  action.addEventListener('contextmenu', (e) => e.preventDefault());
  // Assistive-technology activation without pointer or key events.
  action.addEventListener('click', (e) => {
    if (e.detail !== 0 || paused()) return;
    if (activeInput === 'click') up('click');
    else down('click');
  });
  document.addEventListener('keydown', (e) => {
    if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape' && !e.repeat) {
      e.preventDefault();
      toggleWork();
      return;
    }
    if (workMode || (e.target instanceof HTMLButtonElement && e.target !== action)) return;
    if (e.code === 'Space' || (e.key === 'Enter' && e.target === action)) {
      e.preventDefault();
      if (!e.repeat) down(e.code);
    }
  });
  document.addEventListener('keyup', (e) => {
    if (activeInput === e.code) {
      e.preventDefault();
      up(e.code);
    }
  });
  window.addEventListener('blur', relax);
  document.addEventListener('visibilitychange', () => {
    relax();
    start();
  });
  new ResizeObserver(() => {
    if (!workMode) {
      Lake.resize();
      draw();
    }
  }).observe($('lake'));
  Lake.reduce.addEventListener('change', () => {
    draw();
    start();
  });

  function toggleWork() {
    relax();
    workMode = !workMode;
    $('game').hidden = workMode;
    $('work').hidden = !workMode;
    send('work', workMode);
    document.title = workMode ? 'Service Console · Overview' : gameTitle;
    if (workMode) $('work').querySelector('h2').focus({ preventScroll: true });
    else {
      action.focus({ preventScroll: true });
      Lake.resize();
      draw();
      start();
    }
  }
  $('back').onclick = $('boss').onclick = toggleWork;
  function open(dialog) {
    relax();
    dialog.showModal();
  }
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.querySelectorAll('.close, [data-close]').forEach((btn) => (btn.onclick = () => dialog.close()));
    dialog.addEventListener('close', () => {
      if (!document.querySelector('dialog[open]')) {
        action.focus({ preventScroll: true });
        lastTime = 0;
        start();
      }
    });
  }
  $('help').onclick = () => open($('guide'));
  $('collection').onclick = () => {
    const slots = $('slots');
    slots.replaceChildren();
    for (const item of items) {
      const unlocked = seen.has(item.id);
      const btn = document.createElement('button');
      btn.setAttribute('aria-label', unlocked ? item.name : `未发现的${ranks[item.rank]}渔获`);
      btn.append(unlocked ? thumb(item) : '?');
      btn.onclick = () => {
        for (const b of slots.children) b.setAttribute('aria-pressed', String(b === btn));
        icon($('specimen'), unlocked ? item : mascot);
        $('itemTitle').textContent = `${ranks[item.rank]} · ${unlocked ? item.name : '未发现'}`;
        $('itemStory').textContent = unlocked ? item.story : '湖底有惊喜。在金色区抛竿试试。';
      };
      slots.append(btn);
    }
    const selected = last ?? items.find((item) => seen.has(item.id)) ?? items[0];
    slots.children[items.indexOf(selected)].click();
    open($('album'));
  };
  function report() {
    const count = session.catches.filter(Boolean).length;
    const title = ['空军司令', '摸鱼实习生', '码头常客', '带薪钓手', '资深摸鱼官', '落霞湖钓王'][count];
    $('reportTitle').textContent = `${title} · ${session.score} 分`;
    $('summary').textContent =
      `钓起 ${count}/${rodCount}　最高连钓 ${session.bestCombo}　历史最高 ${high} 分`;
    $('haul').replaceChildren(
      ...session.catches.map((item) => {
        const slot = document.createElement('span');
        slot.title = item?.name ?? '空竿';
        slot.setAttribute('aria-label', slot.title);
        slot.append(item ? thumb(item) : '—');
        return slot;
      }),
    );
    open($('report'));
  }
  $('again').onclick = () => {
    $('report').close();
    session.catches = [];
    session.score = session.combo = session.bestCombo = 0;
    $('score').textContent = '0';
    phase('ready');
    action.focus({ preventScroll: true });
  };
  $('share').onclick = () => {
    const card = document.createElement('canvas');
    card.width = 800;
    card.height = 824;
    const pen = card.getContext('2d');
    pen.fillStyle = '#211d39';
    pen.fillRect(0, 0, 800, 824);
    pen.imageSmoothingEnabled = false;
    const lake = $('lake');
    const imageHeight = Math.min(425, (800 * lake.height) / lake.width);
    const imageWidth = (imageHeight * lake.width) / lake.height;
    pen.drawImage(lake, (800 - imageWidth) / 2, 0, imageWidth, imageHeight);
    pen.textAlign = 'center';
    pen.fillStyle = '#ffda78';
    pen.font = 'bold 30px system-ui';
    pen.fillText('摸鱼.exe  /  落霞湖', 400, 476);
    pen.fillStyle = '#fff6df';
    pen.font = 'bold 46px system-ui';
    pen.fillText($('reportTitle').textContent, 400, 550);
    pen.font = '26px system-ui';
    pen.fillText($('summary').textContent, 400, 610);
    session.catches.forEach((item, i) => {
      if (item) pen.drawImage(thumb(item), 91 + i * 130, 632, 98, 98);
      else pen.fillText('—', 140 + i * 130, 690);
    });
    pen.fillStyle = '#c4afe9';
    pen.font = '24px monospace';
    pen.fillText('evalmyvibe.cn/lab/moyu/', 400, 778);
    $('poster').src = card.toDataURL('image/png');
    open($('card'));
  };
  refreshCount();
  phase('ready');
  start();
})();
