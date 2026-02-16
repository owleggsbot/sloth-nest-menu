const LS_KEY = 'sloth_nest_menu_v1';

const el = (id) => document.getElementById(id);
const dlg = el('dlg');
const dlgTitle = el('dlg-title');
const dlgBody = el('dlg-body');

function toast(title, body=''){
  dlgTitle.textContent = title;
  dlgBody.textContent = body;
  dlg.showModal();
}

function todayKey(){
  const d = new Date();
  return d.toISOString().slice(0,10);
}

function clamp(n, a, b){ return Math.max(a, Math.min(b, n)); }

function uid(){
  return Math.random().toString(16).slice(2) + '-' + Date.now().toString(16);
}

function loadState(){
  try{
    const raw = localStorage.getItem(LS_KEY);
    if(!raw) return null;
    return JSON.parse(raw);
  }catch{ return null; }
}

function saveState(state){
  localStorage.setItem(LS_KEY, JSON.stringify(state));
}

function defaultState(){
  return {
    version: 1,
    prefs: {
      energy: 'canopy',
      time: 15,
      vibe: 'calm',
      menuSize: 6,
      includeBody: true,
      includeMind: true,
      includeSpace: true,
      includeJoy: true,
      note: ''
    },
    menu: [],
    progress: {
      today: todayKey(),
      doneToday: 0,
      totalDone: 0,
      streak: 0,
      lastDoneDay: null
    },
    savedMenus: []
  };
}

function normalizeState(s){
  const d = defaultState();
  if(!s || typeof s !== 'object') return d;
  const out = {...d, ...s};
  out.prefs = {...d.prefs, ...(s.prefs||{})};
  out.progress = {...d.progress, ...(s.progress||{})};
  out.savedMenus = Array.isArray(s.savedMenus) ? s.savedMenus : [];
  out.menu = Array.isArray(s.menu) ? s.menu : [];
  if(out.progress.today !== todayKey()){
    out.progress.today = todayKey();
    out.progress.doneToday = 0;
  }
  return out;
}

function packSnapshot(state){
  // read-only share snapshot; does NOT include savedMenus.
  const snap = {
    p: state.prefs,
    m: state.menu
  };
  const json = JSON.stringify(snap);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64;
}

function unpackSnapshot(b64){
  const json = decodeURIComponent(escape(atob(b64)));
  const snap = JSON.parse(json);
  const d = defaultState();
  const st = normalizeState(d);
  st.prefs = {...st.prefs, ...(snap.p||{})};
  st.menu = Array.isArray(snap.m) ? snap.m : [];
  return st;
}

const CATALOG = {
  body: [
    {t:'Drink water (tiny ceremony)', d:'Pour a glass, take 6 slow sips. Pretend you’re a rainforest plant for 30 seconds.', min:2, vibes:['calm','cozy','reset','spark','social']},
    {t:'Sloth stretch: neck + shoulders', d:'20 seconds each: look left/right, ear-to-shoulder, shoulder rolls. Keep it gentle.', min:5, vibes:['calm','reset']},
    {t:'Sunbeam walk to a window', d:'Stand near light. Breathe out longer than you breathe in (4 in, 6 out) x 5.', min:5, vibes:['calm','cozy']},
    {t:'Warm beverage (no multitasking)', d:'Tea/coffee/cocoa. Sit. Watch steam. You are allowed to just be a mammal.', min:10, vibes:['cozy','calm']},
    {t:'Sloth posture reset', d:'Feet on floor. Unclench jaw. Drop shoulders. Long exhale. Repeat 3 times.', min:3, vibes:['reset','calm']},
    {t:'Tiny outside air', d:'Step outside for 90 seconds. Find one leaf or cloud worth noticing.', min:5, vibes:['calm','spark','social']}
  ],
  mind: [
    {t:'Three-line journal', d:'1) What happened? 2) What do I feel? 3) What do I need (small)?', min:7, vibes:['calm','reset']},
    {t:'Sloth breath ladder', d:'Inhale 3, exhale 5 for 1 minute. Then inhale 4, exhale 6 for 1 minute.', min:4, vibes:['calm','cozy','reset']},
    {t:'Name the weather inside', d:'Pick 2 words: “foggy, prickly, tender, wired, heavy, bright…” No fixing. Just naming.', min:3, vibes:['calm','reset']},
    {t:'Tiny gratitude (specific)', d:'Write one grateful thing with detail: “the warm mug,” not “coffee.”', min:3, vibes:['cozy','calm']},
    {t:'One gentle boundary sentence', d:'Draft one sentence you might say: “I can do X, but not Y today.” Save it.', min:6, vibes:['reset','social']},
    {t:'Sloth brain-dump (2 minutes)', d:'Set a 2-minute timer. Write everything. Stop when it ends. Close the page.', min:2, vibes:['reset','calm','spark']}
  ],
  space: [
    {t:'Reset a 1m² patch', d:'Pick one tiny area: one corner of desk, one chair, one shelf. Clear + wipe.', min:10, vibes:['reset','calm']},
    {t:'Fresh nest air', d:'Open a window for 3 minutes or turn on a fan. You deserve oxygen drama.', min:3, vibes:['reset','cozy']},
    {t:'Light ritual', d:'Turn on one lamp or light a candle (safely). Declare it “soft mode.”', min:2, vibes:['cozy','calm','spark']},
    {t:'Laundry micro-move', d:'Start one tiny action: move clothes to basket, fold 5 items, or start a load.', min:8, vibes:['reset']},
    {t:'Phone nest', d:'Charge your phone in one consistent spot. Clear 6 notifications. Stop there.', min:6, vibes:['reset','calm']}
  ],
  joy: [
    {t:'Two-song reset', d:'Play two songs: one to match your mood, one to shift it by 5%. That’s enough.', min:8, vibes:['cozy','spark','social']},
    {t:'Doodle a sloth (badly)', d:'30 seconds. Stick figure allowed. Give it a name. You just made art.', min:3, vibes:['spark','cozy']},
    {t:'Tiny creative spark', d:'Write a 4-line poem or invent a fake product name. No sharing required.', min:7, vibes:['spark']},
    {t:'Gentle connection ping', d:'Text someone: “No need to reply fast. Just thinking of you.”', min:2, vibes:['social','cozy']},
    {t:'Mini-play', d:'Do one silly thing: balance a spoon, stack 5 coins, or play a 1-minute game.', min:5, vibes:['spark','cozy']}
  ]
};

function derivePools(prefs){
  const pools = [];
  if(prefs.includeBody) pools.push({k:'body', items: CATALOG.body});
  if(prefs.includeMind) pools.push({k:'mind', items: CATALOG.mind});
  if(prefs.includeSpace) pools.push({k:'space', items: CATALOG.space});
  if(prefs.includeJoy) pools.push({k:'joy', items: CATALOG.joy});
  if(pools.length === 0) pools.push({k:'mind', items: CATALOG.mind});
  return pools;
}

function weightedPick(arr, vibe, maxMin){
  const candidates = arr.filter(x => x.min <= maxMin);
  if(candidates.length === 0) return null;
  const scored = candidates.map(x => {
    const vibeBoost = (x.vibes||[]).includes(vibe) ? 2 : 0;
    const timeFit = Math.max(0, 3 - Math.abs(maxMin - x.min)/10);
    const score = 1 + vibeBoost + timeFit;
    return {x, w: score};
  });
  const total = scored.reduce((a,b)=>a+b.w,0);
  let r = Math.random() * total;
  for(const s of scored){
    r -= s.w;
    if(r <= 0) return s.x;
  }
  return scored[scored.length-1].x;
}

function generateMenu(prefs){
  const size = Number(prefs.menuSize)||6;
  const maxMin = Number(prefs.time)||15;
  const vibe = prefs.vibe || 'calm';

  const pools = derivePools(prefs);

  // energy tunes difficulty/activation
  const energy = prefs.energy || 'canopy';
  const energyMultiplier = ({moss:0.8, branch:0.9, canopy:1.0, sun:1.15})[energy] ?? 1.0;
  const tunedMax = clamp(Math.round(maxMin * energyMultiplier), 3, 90);

  const picked = [];
  const used = new Set();

  // round-robin across pools to ensure variety
  let i = 0;
  while(picked.length < size){
    const pool = pools[i % pools.length];
    const item = weightedPick(pool.items, vibe, tunedMax);
    if(item){
      const key = item.t;
      if(!used.has(key)){
        used.add(key);
        picked.push({
          id: uid(),
          cat: pool.k,
          title: item.t,
          desc: item.d,
          minutes: item.min,
          done: false
        });
      }
    }
    i++;
    if(i > 200) break;
  }

  // pad with short items if needed
  while(picked.length < size){
    picked.push({id: uid(), cat:'mind', title:'One long exhale', desc:'Breathe out slowly. That’s the whole task.', minutes:1, done:false});
  }

  return picked;
}

function catLabel(k){
  return ({body:'Body', mind:'Mind', space:'Space', joy:'Joy'})[k] || 'Nest';
}

function renderMenu(state){
  const menuEl = el('menu');
  menuEl.innerHTML = '';
  if(!state.menu.length){
    const empty = document.createElement('div');
    empty.className = 'muted';
    empty.textContent = 'Generate a menu to get started.';
    menuEl.appendChild(empty);
    drawPostcard(state);
    renderEditor(state);
    return;
  }

  for(const it of state.menu){
    const row = document.createElement('div');
    row.className = 'item';

    const badge = document.createElement('div');
    badge.className = 'badge';
    badge.textContent = `${catLabel(it.cat)} • ${it.minutes}m`;

    const mid = document.createElement('div');
    const h = document.createElement('h4');
    h.textContent = it.title + (it.done ? ' ✓' : '');
    const p = document.createElement('p');
    p.textContent = it.desc;
    mid.appendChild(h); mid.appendChild(p);

    const right = document.createElement('div');
    right.className = 'right';

    const btnToggle = document.createElement('button');
    btnToggle.className = 'btn small';
    btnToggle.textContent = it.done ? 'Undo' : 'Done';
    btnToggle.addEventListener('click', ()=>{
      it.done = !it.done;
      if(it.done){
        incrementDone(state);
      }
      persistAndRerender(state);
    });

    const btnRemove = document.createElement('button');
    btnRemove.className = 'btn small danger';
    btnRemove.textContent = 'Remove';
    btnRemove.addEventListener('click', ()=>{
      state.menu = state.menu.filter(x => x.id !== it.id);
      persistAndRerender(state);
    });

    right.appendChild(btnToggle);
    right.appendChild(btnRemove);

    row.appendChild(badge);
    row.appendChild(mid);
    row.appendChild(right);

    menuEl.appendChild(row);
  }

  drawPostcard(state);
  renderEditor(state);
}

function incrementDone(state){
  const p = state.progress;
  const t = todayKey();
  if(p.today !== t){
    p.today = t;
    p.doneToday = 0;
  }

  p.doneToday++;
  p.totalDone++;

  if(p.lastDoneDay === t){
    // no streak change
  } else {
    // check if lastDoneDay was yesterday
    const last = p.lastDoneDay ? new Date(p.lastDoneDay+'T00:00:00Z') : null;
    const today = new Date(t+'T00:00:00Z');
    const diffDays = last ? Math.round((today-last)/(1000*60*60*24)) : null;

    if(diffDays === 1){
      p.streak++;
    } else {
      p.streak = 1;
    }
    p.lastDoneDay = t;
  }
}

function renderStats(state){
  el('stat-today').textContent = String(state.progress.doneToday||0);
  el('stat-streak').textContent = String(state.progress.streak||0);
  el('stat-total').textContent = String(state.progress.totalDone||0);
}

function renderSaved(state){
  const wrap = el('saved');
  wrap.innerHTML = '';
  if(!state.savedMenus.length){
    const p = document.createElement('div');
    p.className = 'muted';
    p.textContent = 'No saved menus yet. Make one you like and press Save.';
    wrap.appendChild(p);
    return;
  }

  for(const s of state.savedMenus.slice().reverse()){
    const row = document.createElement('div');
    row.className = 'saved-item';

    const meta = document.createElement('div');
    meta.className = 'meta';
    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = s.name;
    const date = document.createElement('div');
    date.className = 'date';
    date.textContent = new Date(s.at).toLocaleString();
    meta.appendChild(name); meta.appendChild(date);

    const actions = document.createElement('div');
    actions.className = 'right';

    const loadBtn = document.createElement('button');
    loadBtn.className = 'btn small';
    loadBtn.textContent = 'Load';
    loadBtn.addEventListener('click', ()=>{
      state.menu = s.menu;
      state.prefs = {...state.prefs, ...(s.prefs||{})};
      persistAndRerender(state);
      toast('Loaded', 'Menu loaded from your saved list.');
    });

    const shareBtn = document.createElement('button');
    shareBtn.className = 'btn small';
    shareBtn.textContent = 'Share';
    shareBtn.addEventListener('click', async ()=>{
      const tmp = normalizeState({prefs:s.prefs, menu:s.menu, progress: state.progress, savedMenus: state.savedMenus});
      const url = makeShareUrl(tmp);
      await copyText(url);
      toast('Share link copied', 'Send it to a friend. It’s a read-only snapshot.');
    });

    actions.appendChild(loadBtn);
    actions.appendChild(shareBtn);

    row.appendChild(meta);
    row.appendChild(actions);
    wrap.appendChild(row);
  }
}

function renderEditor(state){
  const wrap = el('editor');
  wrap.innerHTML = '';
  if(!state.menu.length){
    wrap.appendChild(Object.assign(document.createElement('div'), {className:'muted', textContent:'Generate a menu first.'}));
    return;
  }

  for(const it of state.menu){
    const row = document.createElement('div');
    row.className = 'editor-row';

    const title = document.createElement('input');
    title.type = 'text';
    title.value = it.title;
    title.addEventListener('input', ()=>{ it.title = title.value; drawPostcard(state); });

    const desc = document.createElement('input');
    desc.type = 'text';
    desc.value = it.desc;
    desc.addEventListener('input', ()=>{ it.desc = desc.value; });

    const mins = document.createElement('input');
    mins.type = 'text';
    mins.value = String(it.minutes);
    mins.addEventListener('input', ()=>{ it.minutes = clamp(Number(mins.value)||1, 1, 90); renderMenu(state); });

    const del = document.createElement('button');
    del.className = 'btn small danger';
    del.textContent = 'Delete';
    del.addEventListener('click', ()=>{ state.menu = state.menu.filter(x => x.id !== it.id); persistAndRerender(state); });

    row.appendChild(title);
    row.appendChild(desc);
    row.appendChild(mins);
    row.appendChild(del);

    wrap.appendChild(row);
  }
}

function drawPostcard(state){
  const canvas = el('postcard');
  const ctx = canvas.getContext('2d');

  const w = canvas.width, h = canvas.height;

  // background gradient
  const g = ctx.createLinearGradient(0,0,w,h);
  g.addColorStop(0, '#062015');
  g.addColorStop(1, '#0b2a1a');
  ctx.fillStyle = g;
  ctx.fillRect(0,0,w,h);

  // soft blobs
  function blob(x,y,r,color){
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fill();
  }
  blob(w*0.18, h*0.22, 160, 'rgba(97,209,155,.12)');
  blob(w*0.82, h*0.20, 170, 'rgba(255,211,138,.10)');
  blob(w*0.65, h*0.78, 210, 'rgba(97,209,155,.08)');

  // frame
  ctx.strokeStyle = 'rgba(232,245,238,.18)';
  ctx.lineWidth = 4;
  roundRect(ctx, 28, 28, w-56, h-56, 26);
  ctx.stroke();

  // title
  ctx.fillStyle = '#e8f5ee';
  ctx.font = '800 44px ui-sans-serif, system-ui';
  ctx.fillText('Sloth Nest Menu', 64, 102);

  // meta line
  ctx.fillStyle = 'rgba(232,245,238,.80)';
  ctx.font = '600 20px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas';
  const p = state.prefs;
  const meta = `${p.energy} • ${p.time}m • ${p.vibe} • ${new Date().toLocaleDateString()}`;
  ctx.fillText(meta, 64, 136);

  // items
  const items = state.menu.slice(0, 8);
  ctx.font = '700 26px ui-sans-serif, system-ui';
  let y = 196;
  for(const it of items){
    const line = `• ${it.title} (${it.minutes}m)`;
    ctx.fillStyle = it.done ? 'rgba(97,209,155,.95)' : '#e8f5ee';
    ctx.fillText(truncate(ctx, line, w-140), 72, y);
    y += 40;
    if(y > h-160) break;
  }

  // note
  const note = (state.prefs.note||'').trim();
  if(note){
    ctx.fillStyle = 'rgba(232,245,238,.82)';
    ctx.font = '600 20px ui-sans-serif, system-ui';
    wrapText(ctx, `Note: ${note}`, 64, h-120, w-128, 26);
  }

  // sloth stamp
  ctx.fillStyle = 'rgba(232,245,238,.75)';
  ctx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas';
  ctx.fillText('Made at sloth speed • owleggsbot.github.io', 64, h-70);

  // tiny emoji
  ctx.font = '44px ui-sans-serif, system-ui';
  ctx.fillText('🦥', w-110, 110);
}

function roundRect(ctx, x, y, w, h, r){
  const rr = Math.min(r, w/2, h/2);
  ctx.beginPath();
  ctx.moveTo(x+rr, y);
  ctx.arcTo(x+w, y, x+w, y+h, rr);
  ctx.arcTo(x+w, y+h, x, y+h, rr);
  ctx.arcTo(x, y+h, x, y, rr);
  ctx.arcTo(x, y, x+w, y, rr);
  ctx.closePath();
}

function truncate(ctx, text, maxWidth){
  if(ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while(t.length > 0 && ctx.measureText(t + '…').width > maxWidth){
    t = t.slice(0, -1);
  }
  return t + '…';
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight){
  const words = text.split(/\s+/);
  let line = '';
  let yy = y;
  for(const w of words){
    const test = line ? line + ' ' + w : w;
    if(ctx.measureText(test).width > maxWidth){
      ctx.fillText(line, x, yy);
      line = w;
      yy += lineHeight;
      if(yy > y + lineHeight*3) break;
    } else {
      line = test;
    }
  }
  if(line) ctx.fillText(line, x, yy);
}

async function exportPNG(state){
  const canvas = el('postcard');
  const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sloth-nest-menu-${todayKey()}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function copyText(t){
  await navigator.clipboard.writeText(t);
}

function makeShareUrl(state){
  const b64 = packSnapshot(state);
  const u = new URL(location.href);
  u.hash = `#snap=${encodeURIComponent(b64)}`;
  return u.toString();
}

function applyPrefsToUI(state){
  const p = state.prefs;
  el('energy').value = p.energy;
  el('time').value = String(p.time);
  el('vibe').value = p.vibe;
  el('menuSize').value = String(p.menuSize);
  el('includeBody').checked = !!p.includeBody;
  el('includeMind').checked = !!p.includeMind;
  el('includeSpace').checked = !!p.includeSpace;
  el('includeJoy').checked = !!p.includeJoy;
  el('note').value = p.note || '';
}

function readPrefsFromUI(state){
  const p = state.prefs;
  p.energy = el('energy').value;
  p.time = Number(el('time').value);
  p.vibe = el('vibe').value;
  p.menuSize = Number(el('menuSize').value);
  p.includeBody = el('includeBody').checked;
  p.includeMind = el('includeMind').checked;
  p.includeSpace = el('includeSpace').checked;
  p.includeJoy = el('includeJoy').checked;
  p.note = el('note').value;
}

function persistAndRerender(state){
  saveState(state);
  renderMenu(state);
  renderStats(state);
  renderSaved(state);
}

function setupPWA(){
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  }
}

function main(){
  setupPWA();

  // load snapshot from URL (read-only)
  const hash = location.hash || '';
  let state = normalizeState(loadState());
  const snapMatch = hash.match(/snap=([^&]+)/);
  if(snapMatch){
    try{
      const decoded = decodeURIComponent(snapMatch[1]);
      const snapState = unpackSnapshot(decoded);
      // merge snapshot into local state, but keep progress and saved menus.
      state.prefs = {...state.prefs, ...snapState.prefs};
      state.menu = snapState.menu;
      toast('Read-only snapshot loaded', 'This menu came from a share link. You can edit and Save to keep it.');
    } catch {
      // ignore
    }
  }

  applyPrefsToUI(state);
  renderMenu(state);
  renderStats(state);
  renderSaved(state);

  // wiring
  el('btn-generate').addEventListener('click', ()=>{
    readPrefsFromUI(state);
    state.menu = generateMenu(state.prefs);
    persistAndRerender(state);
  });

  el('btn-new').addEventListener('click', ()=>{
    readPrefsFromUI(state);
    state.menu = [];
    state.prefs.note = '';
    applyPrefsToUI(state);
    persistAndRerender(state);
  });

  el('btn-save').addEventListener('click', ()=>{
    readPrefsFromUI(state);
    if(!state.menu.length){ toast('Nothing to save', 'Generate a menu first.'); return; }
    const name = `Menu • ${new Date().toLocaleDateString()} • ${state.prefs.energy}/${state.prefs.time}m/${state.prefs.vibe}`;
    state.savedMenus.push({
      id: uid(),
      name,
      at: Date.now(),
      prefs: state.prefs,
      menu: state.menu
    });
    persistAndRerender(state);
    toast('Saved', 'Stored locally on this device.');
  });

  el('btn-export').addEventListener('click', async ()=>{
    readPrefsFromUI(state);
    drawPostcard(state);
    await exportPNG(state);
  });

  el('btn-share').addEventListener('click', async ()=>{
    readPrefsFromUI(state);
    if(!state.menu.length){ toast('No menu yet', 'Generate a menu first.'); return; }
    const url = makeShareUrl(state);
    await copyText(url);
    toast('Share link copied', 'It’s a read-only snapshot in the URL.');
  });

  el('btn-done').addEventListener('click', ()=>{
    const firstUndone = state.menu.find(x => !x.done);
    if(!firstUndone){ toast('Already done', 'Your menu is fully checked off.'); return; }
    firstUndone.done = true;
    incrementDone(state);
    persistAndRerender(state);
  });

  el('btn-reset-progress').addEventListener('click', ()=>{
    state.menu.forEach(x => x.done = false);
    persistAndRerender(state);
  });

  el('btn-add').addEventListener('click', ()=>{
    state.menu.push({id: uid(), cat:'joy', title:'Custom sloth thing', desc:'Write what would help. Keep it tiny.', minutes:5, done:false});
    persistAndRerender(state);
  });

  el('btn-reset').addEventListener('click', ()=>{
    localStorage.removeItem(LS_KEY);
    location.href = location.pathname;
  });

  // redraw postcard when note changes
  el('note').addEventListener('input', ()=>{ readPrefsFromUI(state); drawPostcard(state); saveState(state); });
}

main();
