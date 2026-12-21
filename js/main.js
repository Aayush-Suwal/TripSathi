/* Header tone, mobile drawer, destination grid + detail dialog, heading reveals. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  // Header: transparent over hero, then follows the tone of the section beneath it
  const header = $('#siteHeader');
  const tones = [...document.querySelectorAll('[data-tone]')].filter(e => e !== header);
  function tone() {
    const y = header.offsetHeight / 2;
    const el = tones.find(t => { const r = t.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
    header.dataset.tone = el ? el.dataset.tone : 'over-hero';
  }
  let queued = false;
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; tone(); }); } }, { passive: true });
  tone();

  // Mobile drawer
  const burger = $('#burger'), nav = $('#nav');
  const setNav = open => { nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : ''; };
  burger.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setNav(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setNav(false); });

  // Destinations
  const data = window.TRIPSATHI_DESTINATIONS || [];
  const grid = $('#destGrid');
  const pic = (d, sizes, alt) => `<img src="${d.img}-800.webp" srcset="${d.img}-800.webp 800w, ${d.img}-1600.webp ${d.tall ? 1200 : 1600}w" sizes="${sizes}" alt="${esc(alt)}" style="object-position:${d.pos}" loading="lazy" decoding="async">`;
  grid.innerHTML = data.map(d => `
    <button class="tile" data-id="${esc(d.id)}" aria-haspopup="dialog">
      ${d.img ? pic(d, '(max-width:700px) 100vw, 60vw', '') : ''}
      <span class="tile-info"><small>${esc(d.region.split(',')[0])}</small><h3>${esc(d.name)}</h3><p>${esc(d.blurb)}</p></span>
    </button>`).join('');
  // soft fade-in once each photo arrives; a failed photo leaves a plain tile
  const watch = root => root.querySelectorAll('img').forEach(i => {
    const done = () => i.classList.add('ready');
    if (i.complete && i.naturalWidth) done(); else { i.onload = done; i.onerror = () => i.remove(); }
  });
  watch(grid);

  const dlg = $('#destDialog'), body = $('#dlgBody');
  const list = a => `<ul>${a.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
  grid.addEventListener('click', e => {
    const t = e.target.closest('.tile'); if (!t) return;
    const d = data.find(x => x.id === t.dataset.id);
    dlg.classList.toggle('tall', !!d.tall);
    body.innerHTML = `
      ${d.img ? `<div class="dlg-hero">${pic(d, '(max-width:700px) 94vw, 1100px', d.name)}</div>` : ''}
      <div class="dlg-content">
        <p class="dlg-loc">${esc(d.region)} · ${esc(d.coords)}</p>
        <h3 id="dlgTitle">${esc(d.name)}</h3>
        <p class="dlg-lead">${esc(d.about)}</p>
        <div class="dlg-cols"><div><h4>Highlights</h4>${list(d.highlights)}</div><div><h4>Good to know</h4>${list(d.info)}</div></div>
        <p><strong>Best time to visit:</strong> ${esc(d.best)}</p>
        <p class="sample">Sample content, not verified travel advice. Permits, prices and access rules change; confirm with official sources before you go.</p>
      </div>`;
    watch(body);
    document.documentElement.style.overflow = 'hidden';
    dlg.showModal(); dlg.scrollTop = 0;
  });
  const shut = () => { dlg.classList.add('closing'); setTimeout(() => { dlg.classList.remove('closing'); dlg.close(); }, 220); };
  dlg.addEventListener('close', () => { document.documentElement.style.overflow = ''; });
  dlg.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  $('#dlgClose').addEventListener('click', shut);
  dlg.addEventListener('click', e => { if (e.target === dlg) shut(); });
  addEventListener('resize', () => { if (!burger.offsetParent) setNav(false); });

  // Heading reveals (observe the parent: IntersectionObserver ignores elements clipped to nothing)
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.querySelectorAll(':scope > .reveal').forEach(r => r.classList.add('in')); io.unobserve(e.target); } }), { threshold: 0.12 });
  new Set([...document.querySelectorAll('.reveal')].map(r => r.parentElement)).forEach(p => io.observe(p));
})();
