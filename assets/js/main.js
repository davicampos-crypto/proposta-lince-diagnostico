/* LINCE — camada de interação (nível L3).
   Regras de performance seguidas de DESIGN.md §7.5:
   · um único loop rAF compartilhado para scroll e ponteiro
   · IntersectionObserver com unobserve após disparo
   · will-change aplicado e removido pelo JS
   · nenhuma dependência externa */

(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var isMobile = window.matchMedia('(max-width: 1023px)').matches;

  /* ---------------- loop rAF compartilhado ---------------- */
  var tasks = [];
  var running = false;
  function addTask(fn) { tasks.push(fn); kick(); }
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }
  function frame() {
    for (var i = 0; i < tasks.length; i++) tasks[i]();
    running = false;
    if (needsFrame) { needsFrame = false; kick(); }
  }
  var needsFrame = false;
  function requestFrame() { if (running) { needsFrame = true; } else { kick(); } }

  /* ---------------- 1. Reveal na entrada ---------------- */
  function initReveal() {
    var items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var pending = new Set(items);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        show(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
    items.forEach(function (el) { io.observe(el); });

    function show(el) { el.classList.add('in'); io.unobserve(el); pending.delete(el); }

    /* Rede de segurança: saltos instantâneos (âncoras, restauração de scroll,
       navegação por teclado) podem pular a entrega do IntersectionObserver.
       Varre o que sobrou usando o rAF compartilhado. */
    addTask(function () {
      if (!pending.size) return;
      var vh = window.innerHeight;
      pending.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.92) show(el);
      });
    });
    window.addEventListener('scroll', requestFrame, { passive: true });

    // stagger automático dentro de grupos
    document.querySelectorAll('[data-stagger]').forEach(function (group) {
      var step = parseInt(group.getAttribute('data-stagger'), 10) || 80;
      group.querySelectorAll('[data-reveal]').forEach(function (el, i) {
        el.style.setProperty('--d', (i * step) + 'ms');
      });
    });
  }

  /* ---------------- 2. Hero: máscara do título ---------------- */
  function initHero() {
    var hero = document.querySelector('.hero');
    if (!hero) return;
    hero.querySelectorAll('.hero__title .ln > span').forEach(function (s, i) {
      s.style.setProperty('--d', (140 + i * 95) + 'ms');
    });
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { hero.classList.add('ready'); });
    });
  }

  /* ---------------- 3. Contadores ---------------- */
  function initCounters() {
    var els = document.querySelectorAll('[data-count]');
    if (!els.length) return;
    if (reduce || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.textContent = el.getAttribute('data-count'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        run(e.target);
      });
    }, { threshold: 0.5 });
    els.forEach(function (el) { el.textContent = '0'; io.observe(el); });

    function run(el) {
      var target = parseFloat(el.getAttribute('data-count')) || 0;
      var dur = 1200;
      var t0 = performance.now();
      function step(now) {
        var p = Math.min(1, (now - t0) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = String(target);
      }
      requestAnimationFrame(step);
    }
  }

  /* ---------------- 4. Spotlight nos cards ---------------- */
  var spotCards = [];
  var spotPending = null;
  function initSpotlight() {
    if (!fine || reduce) return;
    spotCards = Array.prototype.slice.call(document.querySelectorAll('.card'));
    if (!spotCards.length) return;
    spotCards.forEach(function (card) {
      card.addEventListener('pointermove', function (ev) {
        spotPending = { card: card, x: ev.clientX, y: ev.clientY };
        requestFrame();
      }, { passive: true });
    });
    addTask(function () {
      if (!spotPending) return;
      var r = spotPending.card.getBoundingClientRect();
      spotPending.card.style.setProperty('--mx', (spotPending.x - r.left) + 'px');
      spotPending.card.style.setProperty('--my', (spotPending.y - r.top) + 'px');
      spotPending = null;
    });
  }

  /* ---------------- 5. Cursor halo ---------------- */
  function initCursor() {
    if (!fine || reduce) return;
    var halo = document.createElement('div'); halo.className = 'halo';
    var dot = document.createElement('div'); dot.className = 'dot';
    document.body.appendChild(halo); document.body.appendChild(dot);

    var tx = window.innerWidth / 2, ty = window.innerHeight / 2;
    var hx = tx, hy = ty;

    window.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      document.body.classList.add('cursor-on');
      dot.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
      requestFrame();
    }, { passive: true });
    window.addEventListener('pointerleave', function () { document.body.classList.remove('cursor-on'); });

    addTask(function () {
      hx += (tx - hx) * 0.16;
      hy += (ty - hy) * 0.16;
      halo.style.transform = 'translate3d(' + hx + 'px,' + hy + 'px,0)';
      if (Math.abs(tx - hx) > 0.4 || Math.abs(ty - hy) > 0.4) requestFrame();
    });

    var hot = 'a, button, summary, input, textarea, .card, .rail__item';
    document.addEventListener('pointerover', function (e) {
      if (e.target.closest && e.target.closest(hot)) document.body.classList.add('cursor-hot');
    }, { passive: true });
    document.addEventListener('pointerout', function (e) {
      if (e.target.closest && e.target.closest(hot)) document.body.classList.remove('cursor-hot');
    }, { passive: true });
  }

  /* ---------------- 6. CTA magnético ---------------- */
  function initMagnet() {
    if (!fine || reduce) return;
    document.querySelectorAll('[data-magnet]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
        dx = Math.max(-6, Math.min(6, dx));
        dy = Math.max(-6, Math.min(6, dy));
        el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      }, { passive: true });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------------- 7. Story: pin à esquerda / swap à direita ---------------- */
  function initStory() {
    var story = document.querySelector('[data-story]');
    if (!story) return;
    var panels = Array.prototype.slice.call(story.querySelectorAll('.story__panel'));
    var buttons = Array.prototype.slice.call(story.querySelectorAll('.story__index button'));
    if (!panels.length) return;

    buttons.forEach(function (b, i) {
      b.addEventListener('click', function () {
        panels[i].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      });
    });

    function select(i) {
      panels.forEach(function (p, j) { p.classList.toggle('is-active', j === i); });
      buttons.forEach(function (b, j) { b.setAttribute('aria-selected', String(j === i)); });
    }
    select(0);

    if (reduce || !('IntersectionObserver' in window)) {
      panels.forEach(function (p) { p.classList.add('is-active'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && e.intersectionRatio > 0.45) {
          select(panels.indexOf(e.target));
        }
      });
    }, { threshold: [0.45, 0.7], rootMargin: '-18% 0px -18% 0px' });
    panels.forEach(function (p) { io.observe(p); });
  }

  /* ---------------- 8. Rail: pin-scrub horizontal ---------------- */
  function initRail() {
    var rail = document.querySelector('[data-rail]');
    if (!rail) return;
    var track = rail.querySelector('.rail__track');
    var spacer = rail.querySelector('.rail__spacer');
    var bar = rail.querySelector('.rail__progress i');
    if (!track) return;

    if (isMobile || reduce) { if (spacer) spacer.style.display = 'none'; return; }

    var dist = 0, active = false;

    function measure() {
      dist = Math.max(0, track.scrollWidth - window.innerWidth + 48);
      if (spacer) spacer.style.height = dist + 'px';
    }
    measure();
    window.addEventListener('resize', function () { measure(); requestFrame(); }, { passive: true });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        active = e[0].isIntersecting;
        track.style.willChange = active ? 'transform' : '';
        if (active) requestFrame();
      }, { threshold: 0 }).observe(rail);
    } else { active = true; }

    addTask(function () {
      if (!active) return;
      var r = rail.getBoundingClientRect();
      var total = rail.offsetHeight - window.innerHeight;
      var p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
      track.style.transform = 'translate3d(' + (-p * dist).toFixed(1) + 'px,0,0)';
      if (bar) bar.style.width = (p * 100).toFixed(1) + '%';
    });
    window.addEventListener('scroll', requestFrame, { passive: true });
  }

  /* ---------------- 9. Convergência ---------------- */
  function initConverge() {
    var stage = document.querySelector('[data-converge]');
    if (!stage) return;
    var chips = Array.prototype.slice.call(stage.querySelectorAll('.converge__chip'));
    if (!chips.length) return;

    // posição de repouso (espalhada) declarada em data-from="x,y"
    var from = chips.map(function (c) {
      var v = (c.getAttribute('data-from') || '0,0').split(',');
      return { x: parseFloat(v[0]) || 0, y: parseFloat(v[1]) || 0 };
    });

    if (reduce) {
      chips.forEach(function (c, i) {
        c.style.setProperty('--tx', from[i].x + 'px');
        c.style.setProperty('--ty', from[i].y + 'px');
      });
      return;
    }

    var active = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        active = e[0].isIntersecting;
        if (active) requestFrame();
      }, { threshold: 0 }).observe(stage);
    } else { active = true; }

    addTask(function () {
      if (!active) return;
      var r = stage.getBoundingClientRect();
      var vh = window.innerHeight;
      // 0 quando o palco entra pela base, 1 quando está centralizado
      var raw = (vh - r.top) / (vh * 0.85);
      var p = Math.min(1, Math.max(0, raw));
      var eased = 1 - Math.pow(1 - p, 2.4);
      chips.forEach(function (c, i) {
        var k = 1 - eased;
        c.style.setProperty('--tx', (from[i].x * k).toFixed(1) + 'px');
        c.style.setProperty('--ty', (from[i].y * k).toFixed(1) + 'px');
        c.style.setProperty('--sc', (0.86 + 0.14 * eased).toFixed(3));
        c.style.setProperty('--op', (0.25 + 0.75 * eased).toFixed(3));
      });
    });
    window.addEventListener('scroll', requestFrame, { passive: true });
  }

  /* ---------------- 10. Parallax leve da faixa CTA ---------------- */
  function initBand() {
    var band = document.querySelector('.cta-band');
    if (!band || reduce) return;
    var active = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { active = e[0].isIntersecting; if (active) requestFrame(); },
        { threshold: 0 }).observe(band);
    } else { active = true; }
    addTask(function () {
      if (!active) return;
      var r = band.getBoundingClientRect();
      var p = (window.innerHeight - r.top) / (window.innerHeight + r.height);
      band.style.setProperty('--shift', ((p - 0.5) * 140).toFixed(1) + 'px');
    });
    window.addEventListener('scroll', requestFrame, { passive: true });
  }

  /* ---------------- 11. Filtro de listas ---------------- */
  function initFilter() {
    var wrap = document.querySelector('[data-filter]');
    if (!wrap) return;
    var tags = Array.prototype.slice.call(wrap.querySelectorAll('.tag[data-f]'));
    var listSel = wrap.getAttribute('data-filter');
    var items = Array.prototype.slice.call(document.querySelectorAll(listSel + ' [data-cat]'));
    var live = wrap.querySelector('[data-live]');

    tags.forEach(function (t) {
      t.addEventListener('click', function () {
        var f = t.getAttribute('data-f');
        tags.forEach(function (o) { o.setAttribute('aria-pressed', String(o === t)); });
        var n = 0;
        items.forEach(function (it) {
          var show = f === 'all' || (it.getAttribute('data-cat') || '').indexOf(f) > -1;
          it.hidden = !show;
          if (show) n++;
        });
        if (live) live.textContent = n + (n === 1 ? ' item' : ' itens');
      });
    });
  }

  /* ---------------- 12. Formulário (proposta — sem backend) ---------------- */
  function initForm() {
    var form = document.querySelector('[data-form]');
    if (!form) return;
    var out = form.querySelector('[data-form-msg]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var d = new FormData(form);
      var txt = 'Olá! Sou ' + (d.get('nome') || '') +
        '. Telefone: ' + (d.get('telefone') || '') +
        '. ' + (d.get('mensagem') || 'Gostaria de agendar um exame.');
      if (out) {
        out.hidden = false;
        out.textContent = 'Abrindo o WhatsApp com sua mensagem…';
      }
      window.open('https://wa.me/5511955551510?text=' + encodeURIComponent(txt), '_blank', 'noopener');
    });
  }

  /* ---------------- 13. Verificação de overflow (dev) ---------------- */
  function checkOverflow() {
    if (document.documentElement.scrollWidth > window.innerWidth + 1) {
      console.warn('[LINCE] overflow horizontal detectado:', document.documentElement.scrollWidth, 'x', window.innerWidth);
    }
  }

  function boot() {
    initReveal();
    initHero();
    initCounters();
    initSpotlight();
    initCursor();
    initMagnet();
    initStory();
    initRail();
    initConverge();
    initBand();
    initFilter();
    initForm();
    requestFrame();
    setTimeout(checkOverflow, 800);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
