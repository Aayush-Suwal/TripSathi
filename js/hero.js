/* Scroll-driven scenes. The page scrolls normally; we only read the position. */
(function () {
  const CONFIG = {                       // fractions of the opening sequence (0 to 1)
    zoomStart: 2.4, zoomStartMobile: 2.0, // initial photo zoom
    focus: { x: 0.54, y: 0.75 },          // the hiker, as a fraction of the photo
    zoomEnd: 0.28,                        // photo fully revealed
    fade: [0.27, 0.36],                   // photo to video
    scrub: [0.30, 0.90],                  // video plays across this range
    title: [0.72, 0.88],                  // title reveal
    smoothing: 0.14                       // lower = softer, slower to follow
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.add('still'); return;
  }
  const clamp = v => Math.min(1, Math.max(0, v));
  const range = (p, a, b) => clamp((p - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t);
  const small = () => innerWidth <= 700;
  const dim = document.querySelector('.dim');
  const $ = id => document.getElementById(id);
  const photo = document.querySelector('.photo'), title = $('heroTitle'), line = $('heroStatement'), cue = $('scrollCue');

  const scenes = [...document.querySelectorAll('.scene')].map(el => {
    el.style.setProperty('--len', el.dataset.len * (small() ? 0.75 : 1));
    return { el, hero: el.id === 'hero', video: el.querySelector('video'), bar: el.querySelector('.bar'),
      shade: el.querySelector('.shade'), veil: el.querySelector('.veil'), text: el.querySelector('.scene-text'),
      pan: el.dataset.pan.split(',').map(Number), p: null };
  });

  /* Only clips near the screen hold a video decoder. Data saver and very weak phones get stills. */
  const net = navigator.connection || {};
  const lite = net.saveData || /2g/.test(net.effectiveType || '') || navigator.deviceMemory <= 1;
  async function load(s) {
    const v = s.video, url = `assets/${v.dataset.clip}-${small() ? 720 : 1080}.mp4`;
    if (!s.src) s.src = fetch(url).then(r => r.ok ? r.blob() : Promise.reject()).then(b => URL.createObjectURL(b)).catch(() => url);
    const src = await s.src;
    if (!s.near || v.src) return;
    v.src = src; v.load();
    const play = v.play(); if (play) play.then(() => v.pause()).catch(() => {});   // wakes iOS Safari
  }
  const io = new IntersectionObserver(es => es.forEach(e => {
    const s = scenes.find(x => x.el === e.target);
    s.near = e.isIntersecting;
    if (s.near) load(s);
    else if (s.video.src) { s.video.removeAttribute('src'); s.video.load(); }
  }), { rootMargin: '60% 0px' });
  scenes.forEach(s => {
    s.video.addEventListener('loadeddata', kick);
    s.video.addEventListener('seeked', kick);
    if (!lite) io.observe(s.el);
  });

  function seek(v, t) {
    if (v.readyState < 2 || v.seeking) return;
    const to = t * (v.duration - 0.05);
    if (Math.abs(v.currentTime - to) > 0.03) v.currentTime = to;
  }

  function drawHero(s, p) {
    const vw = s.video.clientWidth, vh = s.video.clientHeight;
    const k = Math.max(vw / 2576, vh / 1718), w = 2576 * k, h = 1718 * k;
    const fx = (vw - w) * 0.52 + CONFIG.focus.x * w, fy = (vh - h) * 0.5 + CONFIG.focus.y * h;
    const left = 1 - smooth(range(p, 0, CONFIG.zoomEnd));
    const zoom = Math.pow(small() ? CONFIG.zoomStartMobile : CONFIG.zoomStart, left);
    const fade = smooth(range(p, ...CONFIG.fade));
    photo.style.transformOrigin = `${fx}px ${fy}px`;
    photo.style.transform = `translate3d(${(vw / 2 - fx) * left}px,${(vh * 0.62 - fy) * left}px,0) scale(${zoom * (1 + fade * 0.08)})`;
    photo.style.opacity = 1 - fade;
    dim.style.opacity = 0.65 * smooth(range(p, 0.18, CONFIG.fade[1])) * (1 - fade);  // dims the snow into the footage
    s.video.style.transform = `scale(${1.12 - 0.12 * smooth(range(p, CONFIG.fade[0], 0.5))})`;
    const t = smooth(range(p, ...CONFIG.title));
    title.style.opacity = t;
    title.style.visibility = t ? 'visible' : 'hidden';
    title.style.transform = `translate3d(0,${(1 - t) * 40}px,0)`;
    title.style.filter = t < 1 && !small() ? `blur(${(1 - t) * 14}px)` : 'none';
    s.shade.style.opacity = t;
    line.style.opacity = 1 - range(p, 0.04, 0.16);
    cue.style.opacity = 1 - range(p, 0, 0.08);
  }

  function draw(s) {
    const p = s.p, v = s.video;
    const t = s.hero ? range(p, ...CONFIG.scrub) : range(p, 0.05, 0.92);
    seek(v, t);
    v.style.objectPosition = `${s.pan[0] + (s.pan[1] - s.pan[0]) * t}% 50%`;
    s.bar.style.transform = `scaleX(${t})`;
    if (s.hero) return drawHero(s, p);
    const a = smooth(range(p, 0.06, 0.38));
    if (s.veil) s.veil.style.opacity = 0.9 * smooth(range(p, 0.72, 1));  // melts into the next section
    s.text.style.opacity = a;
    s.text.style.transform = `translate3d(0,${(1 - a) * 50}px,0)`;
  }

  let running = false;
  function frame() {
    running = false;
    for (const s of scenes) {
      const r = s.el.getBoundingClientRect();
      const target = clamp(-r.top / (r.height - s.video.clientHeight));
      if (s.p === null || r.bottom < 0 || r.top > innerHeight) s.p = target;
      else s.p += (target - s.p) * (small() ? 0.22 : CONFIG.smoothing);
      if (Math.abs(target - s.p) > 0.0005) kick(); else s.p = target;
      if (r.bottom > -innerHeight && r.top < innerHeight * 2) draw(s);
    }
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  kick();
})();
