'use strict';
// The phone screen. A device with no mouse or trackpad can't play, so it gets a card saying so over a slow
// drift across each stage in turn (empty stages: no fighters, no CPU, no physics, no hazards, no input).
// The stages' own ambient animation (crowd, water, flags) keeps running because it follows game.t.

const PHONE_STAY = 12, PHONE_FADE = 1.2;  // seconds on each stage, seconds of fade at each end
const phone = { idx: 0, t: 0, last: 0, hz: null, dir: 1, w: 0, h: 0, running: false };

function phoneStage(i) {
  phone.idx = i % STAGES.length;
  const st = STAGES[phone.idx];
  game.stage = st;
  game.stageIdx = phone.idx;
  resetStagePlats();
  game.hz = st.init ? st.init() : null;  // the state the stage draws from; never updated, so no hazard fires
  phone.t = 0;
  phone.dir = Math.random() < 0.5 ? -1 : 1;
}

function startPhone() {
  game.screen = 'phone';  // not select, stage or fight: tick() never runs and nothing reads a key
  document.getElementById('phoneCard').hidden = false;
  const btn = document.getElementById('phoneShare'), url = location.href.split(/[?#]/)[0];
  btn.addEventListener('click', () => {
    if (navigator.share) { navigator.share({ title: 'Mascot Brawl', url }).catch(() => {}); return; }
    const done = () => { btn.textContent = 'Link copied'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, () => { btn.textContent = url; });
    else btn.textContent = url;
  });
  phoneStage(Math.floor(Math.random() * STAGES.length));
  phone.last = performance.now();
  phone.running = true;
  requestAnimationFrame(phoneFrame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) phone.running = false;
    else if (!phone.running) { phone.running = true; phone.last = performance.now(); requestAnimationFrame(phoneFrame); }
  });
}

let phoneSkip = 0;
function phoneFrame(now) {
  if (!phone.running) return;
  requestAnimationFrame(phoneFrame);
  if (++phoneSkip % 2) return;  // about 30 frames a second is plenty for a slow drift
  const dt = Math.min((now - phone.last) / 1000, 0.25);
  phone.last = now;
  phone.t += dt;
  game.t += dt * 60;  // the stages' ambient animation counts in 60ths of a second
  if (phone.t >= PHONE_STAY) phoneStage(phone.idx + 1);

  // canvas: the whole screen, at most 1.5 pixels per CSS pixel to stay cheap
  const cssW = window.innerWidth, cssH = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const pw = Math.round(cssW * dpr), ph = Math.round(cssH * dpr);
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }

  // a window onto the 1280 x 720 stage that covers the screen, a little zoomed in, panning slowly
  const k = phone.t / PHONE_STAY, portrait = ph > pw;
  // upright: frame the vertical band that holds the stands, platforms and floor (y 30 to 610) so it fills the screen height
  // and pan across the wider stage; sideways: cover the screen, a little zoomed in
  const cover = portrait ? Math.max(pw / 1280, ph / 580) : Math.max(pw / 1280, ph / 720);
  const zoom = portrait ? 1 + 0.04 * Math.sin(k * Math.PI) : 1.12 + 0.1 * Math.sin(k * Math.PI);
  const s = cover * zoom, vw = pw / s, vh = ph / s;
  const ax = Math.max(0, (1280 - vw) / 2), ay = Math.max(0, (720 - vh) / 2);
  const p = phone.dir * (k * 2 - 1);  // sweeps from one side to the other
  const cx = 640 + ax * p;
  const cy = portrait ? Math.min(720 - vh / 2, 320 + (580 - vh) / 2 + 0) : 360 + ay * Math.sin(k * Math.PI * 2) * 0.8;
  const place = depth => {  // the sky and stands move less than the field, for depth
    const x = 640 + (cx - 640) * depth, y = 360 + (cy - 360) * depth;
    ctx.setTransform(s, 0, 0, s, pw / 2 - x * s, ph / 2 - y * s);
  };
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, pw, ph);
  const st = game.stage;
  ctx.save();
  place(0.45); st.back(ctx, game.hz);
  place(1); st.ground(ctx, game.hz);
  if (st.drawFront) st.drawFront(ctx, game.hz);
  ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const fade = Math.min(1, Math.min(phone.t, PHONE_STAY - phone.t) / PHONE_FADE);
  if (fade < 1) { ctx.fillStyle = `rgba(11,18,32,${1 - fade})`; ctx.fillRect(0, 0, pw, ph); }
}
