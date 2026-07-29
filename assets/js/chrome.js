/* LINCE — navegação e rodapé compartilhados.
   Injetados por JS para manter uma única fonte de verdade entre as 8 páginas.
   Funciona em file:// (sem fetch, sem build). */

(function () {
  'use strict';

  var WA = 'https://wa.me/5511955551510';
  var LOGO = 'https://static.wixstatic.com/media/839183_a676b1c3a0e0477497fa826b267d8c13~mv2.png/v1/crop/x_2,y_0,w_2456,h_575/fill/w_702,h_164,al_c,q_85,enc_auto/logo.png';

  var PAGES = [
    { href: 'index.html', label: 'Home' },
    { href: 'quem-somos.html', label: 'Quem Somos' },
    { href: 'exames.html', label: 'Exames' },
    { href: 'disfuncoes.html', label: 'Disfunções' },
    { href: 'tratamentos.html', label: 'Tratamentos' },
    { href: 'aparelhos.html', label: 'Aparelhos' },
    { href: 'sala-de-procedimentos.html', label: 'Sala de Procedimentos' },
    { href: 'contato.html', label: 'Contato' }
  ];

  var ICON_WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.25-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.01-1.04 2.470 0 1.46 1.06 2.87 1.21 3.07.15.2 2.09 3.2 5.07 4.49.71.3 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.28.17-1.41-.07-.13-.27-.2-.57-.35z"/><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm0 18.13h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.36c0-4.54 3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.83 2.41a8.19 8.19 0 0 1 2.41 5.83c0 4.54-3.7 8.24-8.24 8.24z"/></svg>';

  function current() {
    var p = location.pathname.split('/').pop();
    return (!p || p === '' || p === 'index.html') ? 'index.html' : p;
  }

  function buildNav() {
    var here = current();
    var links = PAGES.map(function (pg) {
      var cur = pg.href === here ? ' aria-current="page"' : '';
      return '<li><a class="nav__link" href="' + pg.href + '"' + cur + '>' + pg.label + '</a></li>';
    }).join('');

    var el = document.createElement('header');
    el.className = 'nav';
    el.innerHTML =
      '<a class="nav__logo" href="index.html" aria-label="LINCE — Centro de Diagnóstico dos Olhos, ir para a home">' +
        '<img src="' + LOGO + '" alt="LINCE Centro de Diagnóstico dos Olhos" width="351" height="82" decoding="async">' +
      '</a>' +
      '<nav aria-label="Navegação principal"><ul class="nav__list">' + links + '</ul></nav>' +
      '<div class="nav__cta"><a class="btn btn--sm" href="' + WA + '" target="_blank" rel="noopener">Agendar</a></div>' +
      '<button class="nav__burger" type="button" aria-expanded="false" aria-label="Abrir menu"><span></span></button>';
    document.body.insertBefore(el, document.body.firstChild);

    var burger = el.querySelector('.nav__burger');
    burger.addEventListener('click', function () {
      var open = el.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      document.body.classList.toggle('nav-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    el.querySelectorAll('.nav__link').forEach(function (a) {
      a.addEventListener('click', function () {
        el.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('nav-open');
        document.body.style.overflow = '';
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && el.classList.contains('is-open')) { burger.click(); burger.focus(); }
    });

    var stuck = false;
    function onScroll() {
      var s = window.scrollY > 40;
      if (s !== stuck) { stuck = s; el.classList.toggle('is-stuck', s); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function buildFooter() {
    var host = document.querySelector('[data-footer]');
    if (!host) return;

    var col1 = PAGES.slice(1, 5).map(function (p) { return '<li><a href="' + p.href + '">' + p.label + '</a></li>'; }).join('');
    var col2 = PAGES.slice(5).map(function (p) { return '<li><a href="' + p.href + '">' + p.label + '</a></li>'; }).join('');

    host.className = 'footer';
    host.innerHTML =
      '<div class="container">' +
        '<div class="footer__grid">' +
          '<div class="footer__logo">' +
            '<img src="' + LOGO + '" alt="LINCE Centro de Diagnóstico dos Olhos" width="351" height="82" loading="lazy" decoding="async">' +
            '<p class="muted" style="max-width:34ch">Complexo de alta tecnologia oftálmica na Avenida Paulista — extensão do consultório do oftalmologista.</p>' +
          '</div>' +
          '<div><h4>Navegação</h4><ul>' + col1 + '</ul></div>' +
          '<div><h4>Estrutura</h4><ul>' + col2 + '</ul></div>' +
          '<div>' +
            '<h4>Contato</h4>' +
            '<ul>' +
              '<li>Av. Paulista, 91 — 3º andar, sala 304</li>' +
              '<li>01311-000 · Bela Vista, São Paulo/SP</li>' +
              '<li><a href="mailto:atendimento@exameslince.com.br">atendimento@exameslince.com.br</a></li>' +
              '<li><a href="tel:+551147800737">(11) 4780-0737</a></li>' +
              '<li><a href="' + WA + '" target="_blank" rel="noopener">(11) 95555-1510 · WhatsApp</a></li>' +
              '<li style="margin-top:.9rem;color:var(--tx-low)">Seg. a sex., das 8h às 18h</li>' +
            '</ul>' +
          '</div>' +
        '</div>' +

        '<div class="snellen" aria-hidden="true">' +
          '<p>E F P T O Z</p><p>L P E D P E C F D</p><p>E D F C Z P F E L O P Z D</p>' +
          '<p>V O C E C H E G O U A T E A Q U I</p>' +
          '<p>e ainda consegue ler — visao excelente. obrigado por olhar com atencao.</p>' +
        '</div>' +

        '<div class="footer__bottom">' +
          '<span>© ' + new Date().getFullYear() + ' LINCE Centro de Diagnóstico dos Olhos</span>' +
          '<span>Proposta de redesign · identidade visual original preservada</span>' +
        '</div>' +
      '</div>';
  }

  function buildFloat() {
    var a = document.createElement('a');
    a.className = 'wa-float';
    a.href = WA;
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', 'Agendar pelo WhatsApp');
    a.innerHTML = ICON_WA;
    document.body.appendChild(a);
  }

  function boot() {
    buildNav();
    buildFooter();
    buildFloat();
    document.dispatchEvent(new CustomEvent('chrome:ready'));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
