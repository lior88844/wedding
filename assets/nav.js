// Shared helpers for the album design examples: the idea switcher, time formatting, and a lightbox.
(function () {
  const IDEAS = [
    ['gallery-wall.html', 'Gallery wall'],
    ['magazine.html', 'Bridal magazine'],
    ['polaroids.html', 'Polaroids on a table'],
    ['contact-sheet.html', 'Film contact sheet'],
    ['eight-candles.html', 'Eight candles'],
    ['by-the-clock.html', 'The day by the clock'],
    ['darkroom.html', 'Darkroom reveal'],
    ['exhibition.html', 'One photo at a time'],
    ['mosaic.html', 'Giant mosaic'],
    ['flipbook.html', 'Flip-through album'],
  ];
  window.IDEAS = IDEAS;

  window.fmtTime = t => {
    if (t == null) return '';
    const d = new Date(t);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };

  // ---------- idea switcher ----------
  const here = location.pathname.split('/').pop();
  const i = IDEAS.findIndex(x => x[0] === here);
  if (i >= 0) {
    const prev = IDEAS[(i + IDEAS.length - 1) % IDEAS.length], next = IDEAS[(i + 1) % IDEAS.length];
    const nav = document.createElement('nav');
    nav.className = 'idea-nav';
    nav.innerHTML =
      `<a href="index.html" title="All ten ideas">All ideas</a>` +
      `<a href="${prev[0]}" title="${prev[1]}">←</a>` +
      `<span class="now">${i + 1} / 10 · <b>${IDEAS[i][1]}</b></span>` +
      `<a href="${next[0]}" title="${next[1]}">→</a>`;
    document.addEventListener('DOMContentLoaded', () => document.body.appendChild(nav));
  }

  // ---------- lightbox ----------
  let lb, img, cap, list = [], at = 0;
  function build() {
    lb = document.createElement('figure');
    lb.className = 'lb';
    lb.innerHTML = '<img alt=""><figcaption></figcaption>' +
      '<button class="prev" aria-label="Previous">‹</button><button class="next" aria-label="Next">›</button>' +
      '<button class="close" aria-label="Close">×</button>';
    document.body.appendChild(lb);
    img = lb.querySelector('img'); cap = lb.querySelector('figcaption');
    lb.querySelector('.prev').onclick = e => { e.stopPropagation(); show(at - 1); };
    lb.querySelector('.next').onclick = e => { e.stopPropagation(); show(at + 1); };
    lb.querySelector('.close').onclick = close;
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(at - 1);
      if (e.key === 'ArrowRight') show(at + 1);
    });
  }
  function show(k) {
    at = (k + list.length) % list.length;
    const p = list[at];
    img.style.opacity = 0;
    const pre = new Image();
    pre.onload = () => { img.src = p.src; img.style.opacity = 1; };
    pre.src = p.src;
    cap.innerHTML = `${p.caption}<span>${fmtTime(p.t)}</span>`;
  }
  function close() { lb.classList.remove('open'); }
  window.openLightbox = (photos, k) => {
    if (!lb) build();
    list = photos; show(k);
    requestAnimationFrame(() => lb.classList.add('open'));
  };
})();
