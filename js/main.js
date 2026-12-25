(() => {
  const $ = id => document.getElementById(id), S = window.SITE;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t), span = (p, a, b) => clamp((p - a) / (b - a));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, hover = matchMedia('(hover: hover)').matches;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const play = v => { const p = v.play(); if (p) p.catch(() => {}); };
  const mouse = { x: innerWidth / 2, y: innerHeight * .4, on: false };
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; } }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => mouse.on = false);

  /* ---------- glass: real edge refraction where the browser allows it ---------- */
  const chromium = !!(navigator.userAgentData && navigator.userAgentData.brands.some(b => /Chromium/.test(b.brand)));
  let gid = 0;
  function liquid(node, depth = 26) {
    if (!chromium) return;
    const w = Math.round(node.offsetWidth), h = Math.round(node.offsetHeight); if (!w || !h) return;
    const c = el('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), R = Math.min(w, h) / 2, band = R * .62;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const cx = clamp(i, R, w - R), cy = clamp(j, R, h - R), dx = i - cx, dy = j - cy, d = Math.hypot(dx, dy) || 1, t = clamp((d - (R - band)) / band), k = t * t * t, n = (j * w + i) * 4;
      im.data[n] = 128 - dx / d * k * 127; im.data[n + 1] = 128 - dy / d * k * 127; im.data[n + 2] = 128; im.data[n + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    const id = node.dataset.g || (node.dataset.g = 'glass' + gid++); const old = $(id); if (old) old.remove();
    $('glassDefs').insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${depth}" xChannelSelector="R" yChannelSelector="G"/></filter>`);
    node.style.backdropFilter = `blur(5px) url(#${id}) saturate(1.6)`;
  }

  /* ---------- hero: camera, lens, reel ---------- */
  const stage = $('stage'), reel = $('reel'), canvas = $('cam'), hero = $('hero'), wrap = $('stripWrap'), strip = $('strip'), head = $('head');
  reel.muted = true;
  let cam3 = null;
  try { cam3 = createShoyoCamera(canvas, { drop: () => innerWidth < 760 ? -.42 : -.72 }); } catch (e) { canvas.remove(); }
  const LEN = 3, shots = S.reel.map((n, i) => { const s = el('span'); s.style.backgroundImage = `url(reel/t${i}.jpg)`; strip.insertBefore(s, head); return { s, m: 0 }; });
  const DUR = LEN * shots.length;
  let p = 0, mx = 0, my = 0, near = 0, iris = 0, shut = 0, light = 0, t0 = performance.now(), stripX = null, scrub = false, shot = -1, seekTo = null;
  if (calm) light = 1;
  canvas.addEventListener('click', () => { shut = 1; });

  const seek = t => { t = clamp(t, 0, DUR - .05); if (reel.seeking) { seekTo = t; return; } reel.currentTime = t; };
  reel.addEventListener('seeked', () => { if (seekTo != null) { const t = seekTo; seekTo = null; reel.currentTime = t; } });
  const fromX = x => { for (let i = 0; i < shots.length; i++) { const r = shots[i].s.getBoundingClientRect(); if (x < r.right + 2 || i === shots.length - 1) return (i + clamp((x - r.left) / r.width, 0, .98)) * LEN; } };
  strip.addEventListener('pointerdown', e => { scrub = true; strip.setPointerCapture(e.pointerId); reel.pause(); stripX = e.clientX; seek(fromX(e.clientX)); });
  strip.addEventListener('pointermove', e => { stripX = e.clientX; if (scrub) seek(fromX(e.clientX)); });
  const drop = () => { if (scrub) { scrub = false; play(reel); } }; strip.addEventListener('pointerup', e => { drop(); if (e.pointerType === 'touch') stripX = null; }); strip.addEventListener('pointercancel', () => { drop(); stripX = null; });
  strip.addEventListener('pointerleave', () => { if (!scrub) stripX = null; });
  strip.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); seek((reel.currentTime + d * LEN + DUR) % DUR); } });

  function frame(now) {
    const vw = document.documentElement.clientWidth, vh = canvas.clientHeight || stage.firstElementChild.clientHeight, box = stage.getBoundingClientRect(), target = clamp(-box.top / (box.height - vh));
    p = calm ? target : lerp(p, target, .14); if (Math.abs(p - target) < .0004) p = target;
    if (box.bottom < -50) return;
    const e = calm ? 0 : Math.pow(span(p, 0, .52), 1.1), settle = ease(span(p, .62, .88)), inLens = calm ? p < .3 : p < .56;
    const tl = clamp((now - t0 - 500) / 1500); if (!calm) light = ease(tl);

    let L = null;
    if (cam3 && inLens) {
      canvas.style.visibility = 'visible';
      const idle = now / 1000, tx = mouse.on ? mouse.x / vw * 2 - 1 : calm ? 0 : Math.sin(idle * .5) * .5, ty = mouse.on ? mouse.y / vh * 2 - 1 : calm ? 0 : Math.sin(idle * .37) * .3;
      mx = lerp(mx, tx, .07); my = lerp(my, ty, .07);
      shut = Math.max(0, shut - .045);
      const base = lerp(.44, .97, near), want = light * lerp(base, 1, span(e, 0, .35)) * (1 - Math.sin(Math.min(1, shut) * Math.PI) * (1 - e));
      iris = shut > 0 ? want : lerp(iris, want, .12);
      L = cam3.render({ mx, my, near, e, light: lerp(.02, 1, light), iris });
      const d = mouse.on ? Math.hypot(mouse.x - L.x, mouse.y - L.y) : 1e4;
      near = lerp(near, clamp(1 - (d - L.r) / (Math.min(vw, vh) * .42)), .1);
    } else canvas.style.visibility = 'hidden';

    // the reel fits the lens, then the window, then settles above the strip
    const avail = vh - 74 - (vw < 760 ? 160 : 176), fw = Math.min(vw * (vw < 760 ? .92 : .84), avail * 16 / 9), fh = fw * 9 / 16, fy = 74 + (avail - fh) / 2 + 4;
    let x = 0, y = 0, w = vw, h = vh, rad = 0;
    if (L) { h = Math.min(vh, L.r * 2.08); w = Math.min(vw, Math.max(h * 16 / 9, L.r * 2.08)); x = clamp(L.x - w / 2, Math.min(0, vw - w), Math.max(0, vw - w)); y = clamp(L.y - h / 2, 0, vh - h); if (h < L.r * 2.08 || w < vw) { x = w >= vw ? 0 : L.x - w / 2; y = h >= vh ? 0 : L.y - h / 2; } }
    else { x = lerp(0, (vw - fw) / 2, settle); y = lerp(0, fy, settle); w = lerp(vw, fw, settle); h = lerp(vh, fh, settle); rad = settle * 22; }
    reel.style.cssText = `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px);border-radius:${rad}px`;

    const hp = span(p, .02, .16); hero.style.opacity = (1 - hp) * (calm ? 1 : clamp((now - t0 - 700) / 900)); hero.style.transform = `translateY(${-hp * 40}px)`;
    const sp = ease(span(p, .74, .9)); wrap.style.opacity = sp; wrap.style.visibility = sp > .01 ? 'visible' : 'hidden'; wrap.style.transform = `translateY(${(1 - sp) * 40}px)`;
    wrap.style.bottom = vw < 760 ? Math.max(18, vh - fy - fh - wrap.offsetHeight - 30) + 'px' : ''; if (sp > .01) dock(vw);
  }
  // Dock-style proximity: the closer the pointer, the larger the shot
  const baseW = () => innerWidth < 760 ? (innerWidth - 40 - 21) / 8.9 : Math.min(92, innerWidth / 13);
  function dock(vw) {
    const b = baseW(), n = shots.length, gap = vw < 760 ? 3 : 4, start = vw / 2 - (n * b + (n - 1) * gap) / 2; let moving = 0;
    shots.forEach((o, i) => {
      const c = start + i * (b + gap) + b / 2, d = stripX == null ? 9 : Math.abs(stripX - c) / b, m = d < 2.4 ? Math.pow(Math.cos(d / 2.4 * Math.PI / 2), 2) : 0;
      o.m = calm ? 0 : lerp(o.m, m, .22); const k = 1 + o.m * (vw < 760 ? .35 : .85); o.s.style.width = b * k + 'px'; o.s.style.height = b * 9 / 16 * k + 'px';
    });
    const t = reel.currentTime || 0, i = clamp(Math.floor(t / LEN), 0, n - 1), s = shots[i].s;
    head.style.transform = `translateX(${s.offsetLeft + (t / LEN - i) * s.offsetWidth - 1}px)`; head.style.height = s.offsetHeight + 12 + 'px';
    if (i !== shot) { shot = i; shots.forEach((o, j) => o.s.classList.toggle('on', j === i)); $('shotName').textContent = S.reel[i]; strip.setAttribute('aria-valuenow', Math.round(t)); strip.setAttribute('aria-valuetext', S.reel[i]); }
  }

  /* ---------- rough cut against finished ---------- */
  const cv = $('cmpVideo'), cc = $('cmpCanvas'), cx = cc.getContext('2d'), cmp = $('cmp'), line = $('cmpLine'); let cut = .5, cutTo = .5, cmpOn = false, held = false;
  const setCut = v => { cutTo = clamp(v, .02, .98); line.setAttribute('aria-valuenow', Math.round(cutTo * 100)); };
  const cmpX = e => { const r = cmp.getBoundingClientRect(); setCut((e.clientX - r.left) / r.width); };
  cmp.addEventListener('pointerdown', e => { held = true; cmp.setPointerCapture(e.pointerId); cmpX(e); }); cmp.addEventListener('pointermove', e => { if (held) cmpX(e); });
  ['pointerup', 'pointercancel'].forEach(n => cmp.addEventListener(n, () => held = false));
  line.addEventListener('keydown', e => { const d = { ArrowRight: .05, ArrowLeft: -.05 }[e.key]; if (d) { e.preventDefault(); setCut(cutTo + d); } });
  function drawCmp() {
    if (!cmpOn) return; cut = calm ? cutTo : lerp(cut, cutTo, .3);
    if (cv.readyState > 1) { const k = Math.round(cut * 1280); cx.drawImage(cv, 0, 720, 1280, 720, 0, 0, 1280, 720); if (k < 1280) cx.drawImage(cv, k, 0, 1280 - k, 720, k, 0, 1280 - k, 720); }
    line.style.left = cut * 100 + '%'; cmp.children[2].style.opacity = cut > .16 ? 1 : 0; cmp.children[3].style.opacity = cut < .86 ? 1 : 0;
  }
  const see = (node, fn, o) => new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting)), o).observe(node);
  see(cmp, v => { cmpOn = v; v ? play(cv) : cv.pause(); }, { rootMargin: '100px' });

  /* ---------- films ---------- */
  const rail = $('rail'); let films = [], live = null, railOn = false;
  S.films.forEach(f => {
    const b = el('button', 'film', `<div class="pic"><img src="films/${f.id}.jpg" alt="" loading="lazy"><video src="films/${f.id}.mp4" muted loop playsinline preload="none"></video></div><div class="cap"><h3>${f.title}</h3><p>${f.note}</p><div class="tags">${f.tags.map(t => `<span${t === 'AI video' ? ' class="ai"' : ''}>${t}</span>`).join('')}</div></div>`);
    b.setAttribute('aria-label', `Play ${f.title}`); const o = { f, b, pic: b.firstChild, cap: b.lastChild, v: b.querySelector('video') };
    b.addEventListener('click', () => { if (o !== live) b.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); else open(f.yt, f.title, 16 / 9); });
    rail.append(b); films.push(o);
  });
  const kinds = ['All', ...new Set(S.films.flatMap(f => f.tags))];
  kinds.forEach((k, i) => { const b = el('button', '', k); b.setAttribute('aria-pressed', i === 0); b.onclick = () => { [...$('filters').children].forEach(c => c.setAttribute('aria-pressed', c === b)); films.forEach(o => o.b.hidden = !(k === 'All' || o.f.tags.includes(k))); rail.scrollTo({ left: 0, behavior: 'instant' }); }; $('filters').append(b); });
  const shown = () => films.filter(o => !o.b.hidden);
  const step = d => { const a = shown(), n = a[clamp(a.indexOf(live) + d, 0, a.length - 1)]; rail.scrollTo({ left: n.b.offsetLeft + n.b.offsetWidth / 2 - rail.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' }); };
  $('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
  see(rail, v => { railOn = v; if (!v && live) { live.v.pause(); live.b.classList.remove('live'); live = null; } }, { threshold: .25 });
  function coverflow() {
    if (!railOn) return; const mid = rail.clientWidth / 2, a = shown(); let best = null, bd = 1e9;
    const rs = a.map(o => o.b.getBoundingClientRect());
    a.forEach((o, i) => { const d = (rs[i].left + rs[i].width / 2 - mid) / rs[i].width, c = clamp(d, -1, 1); if (Math.abs(d) < bd) { bd = Math.abs(d); best = o; }
      o.pic.style.transform = calm ? '' : `translateX(${-c * 5}%) translateZ(${-Math.abs(c) * 170}px) rotateY(${-c * 24}deg)`; o.pic.style.filter = `brightness(${1 - Math.min(1, Math.abs(d)) * .55})`; o.cap.style.opacity = 1 - clamp(Math.abs(d) * 1.8); });
    if (best && best !== live) { if (live) { live.v.pause(); live.b.classList.remove('live'); } live = best; const o = best; if (!calm) { play(o.v); const go = () => { if (o === live) o.b.classList.add('live'); }; o.v.readyState > 2 ? go() : o.v.addEventListener('playing', go, { once: true }); } $('prev').disabled = a[0] === best; $('next').disabled = a[a.length - 1] === best; }
  }

  /* ---------- shorts: phones turn and lean toward the pointer ---------- */
  const phones = S.shorts.map((s, i) => { const b = el('button', '', `<div class="scr"><video src="shorts/${s.id}.mp4" poster="shorts/${s.id}.jpg" muted loop playsinline preload="none"></video></div><p>${s.title}</p>`); b.setAttribute('aria-label', `Play ${s.title}`); const v = b.querySelector('video'); b.onclick = () => open(s.yt, s.title, 9 / 16); $('phones').append(b); see(b, on => on && !calm ? play(v) : v.pause()); return { b, i, rx: 0, ry: 0, z: 0 }; });
  let phOn = false; see($('phones'), v => phOn = v);
  function lean() {
    if (!phOn || calm || innerWidth < 760) { if (innerWidth < 760) phones.forEach(o => o.b.style.transform = ''); return; }
    const box = $('phones').getBoundingClientRect(), w = box.width / 3.4, inside = mouse.on && hover && mouse.y > box.top - 120 && mouse.y < box.bottom + 120;
    phones.forEach(o => { const cx = innerWidth / 2 + (o.i - 1) * (o.b.offsetWidth + 40), cy = box.top + box.height / 2; let ry = (1 - o.i) * 20, rx = 0, z = o.i === 1 ? 40 : -40;
      if (inside) { const dx = mouse.x - cx, dy = mouse.y - cy, n = clamp(1 - Math.hypot(dx, dy * .5) / (w * 1.6)); ry = lerp(ry, clamp(dx / w, -1, 1) * 20, n); rx = -clamp(dy / box.height, -.5, .5) * 22 * n; z = lerp(z, 110, n); }
      o.rx = lerp(o.rx, rx, .1); o.ry = lerp(o.ry, ry, .1); o.z = lerp(o.z, z, .1); o.b.style.transform = `translateZ(${o.z.toFixed(1)}px) rotateX(${o.rx.toFixed(2)}deg) rotateY(${o.ry.toFixed(2)}deg)`; });
  }

  /* ---------- tools: letters gain weight near the pointer ---------- */
  const letters = []; Object.entries(S.tools).forEach(([group, names]) => { const row = el('div', 'row', `<h3>${group}</h3>`), ul = el('ul'); row.append(ul); $('toolList').append(row); names.forEach(t => { const li = el('li'); li.setAttribute('aria-label', t); [...t].forEach(ch => { const s = el('span', '', ch); s.setAttribute('aria-hidden', 'true'); li.append(s); letters.push({ s, k: 0, last: -1 }); }); ul.append(li); }); });
  let tOn = false; const measure = () => letters.forEach(o => { o.x = o.s.offsetLeft + o.s.offsetWidth / 2; o.y = o.s.offsetTop + o.s.offsetHeight / 2; o.w = o.s.offsetWidth; });
  // fix each letter's box to its widest state so the lines never reflow
  const lock = () => { letters.forEach(o => { o.s.style.width = ''; o.s.style.fontWeight = 640; }); const w = letters.map(o => o.s.getBoundingClientRect().width); letters.forEach((o, i) => { o.s.style.width = w[i] + 'px'; o.s.style.textAlign = 'center'; o.s.style.fontWeight = 300; o.last = -1; }); measure(); };
  see($('tools'), v => tOn = v);
  function weigh() {
    if (!tOn) return; const box = $('toolList').getBoundingClientRect(), par = $('toolList').offsetParent === null ? 0 : 0, R = Math.max(150, innerWidth * .15);
    const ox = box.left - $('toolList').offsetLeft + par, oy = box.top - $('toolList').offsetTop, px = hover && mouse.on ? mouse.x : innerWidth / 2, py = hover && mouse.on ? mouse.y : innerHeight * .5;
    letters.forEach(o => { const d = Math.hypot(px - o.x - ox, py - o.y - oy); o.k = lerp(o.k, clamp(1 - d / R), calm ? 1 : .16); const q = Math.round(o.k * 40); if (q !== o.last) { o.last = q; const k = ease(q / 40); o.s.style.fontWeight = 300 + 340 * k; o.s.style.color = `rgb(${lerp(142, 249, k) | 0},${lerp(142, 177, k) | 0},${lerp(147, 95, k) | 0})`; } });
  }

  /* ---------- player: the full video, played from YouTube ---------- */
  const dlg = $('player'), holder = $('plVideo');
  function open(yt, title, ar) {
    $('plFrame').style.setProperty('--ar', ar); $('plTitle').textContent = title; $('plLink').href = `https://youtu.be/${yt}`;
    const f = el('iframe'); f.title = title; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.src = `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&playsinline=1&rel=0`; holder.replaceChildren(f);
    dlg.showModal(); liquid($('plClose'), 18);
  }
  $('plClose').onclick = () => dlg.close(); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => holder.replaceChildren());

  /* ---------- contact ---------- */
  $('mail').textContent = S.email; $('mail').href = `mailto:${S.email}`;
  if (S.phone) { $('tel').textContent = S.phone.replace(/(\d{5})(\d{5})/, '$1 $2'); $('tel').href = `tel:+91${S.phone}`; } else $('tel').remove();
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText(S.email); $('copy').textContent = 'Copied'; } catch (e) { $('copy').textContent = 'Press the email instead'; } setTimeout(() => $('copy').textContent = 'Copy email', 1800); };

  const fit = () => { if (cam3) cam3.size(); lock(); liquid($('nav')); }; let ft; addEventListener('resize', () => { clearTimeout(ft); ft = setTimeout(fit, 120); });
  fit(); if (document.fonts) document.fonts.load('300 40px "Inter V"').then(lock);
  if (calm) reel.pause(); else play(reel);
  (function loop(now) { frame(now); drawCmp(); coverflow(); lean(); weigh(); requestAnimationFrame(loop); })(performance.now());
})();
