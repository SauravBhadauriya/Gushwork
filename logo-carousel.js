
(function () {
  'use strict';

  function initLogoCarousel() {
    const grid = document.querySelector('.logo-grid');
    if (!grid) return;

    // ── Duplicate logos for seamless loop ──────────────────────────────────
    const originalItems = Array.from(grid.children);
    if (originalItems.length === 0) return;

    originalItems.forEach(function (item) {
      const clone = item.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      grid.appendChild(clone);
    });

    // ── Pause on touch (mobile tap) ────────────────────────────────────────
    grid.addEventListener('touchstart', function () {
      grid.style.animationPlayState = 'paused';
    }, { passive: true });

    grid.addEventListener('touchend', function () {
      grid.style.animationPlayState = 'running';
    }, { passive: true });

    // ── Respect reduced-motion preference ─────────────────────────────────
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

    function applyMotionPreference() {
      if (mq.matches) {
        grid.style.animation = 'none';
        grid.style.transform = 'none';
      } else {
        grid.style.animation = '';
      }
    }

    applyMotionPreference();
    if (mq.addEventListener) {
      mq.addEventListener('change', applyMotionPreference);
    }
  }


  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLogoCarousel);
  } else {
    initLogoCarousel();
  }
})();

(function () {
  'use strict';

  function isMobile() { return window.innerWidth < 768; }

  function destroy(el, cls) {
    var old = el && el.querySelector('.' + cls);
    if (old) old.parentNode.removeChild(old);
  }

  function init() {
    if (!isMobile()) return;

    var section = document.querySelector('.applications-section .container') ||
                  document.querySelector('.applications-section');
    var track   = document.querySelector('.apps-scroll-container');
    if (!track) return;

    var cards = Array.from(track.querySelectorAll('.app-card'));
    if (cards.length === 0) return;


    if (track._acCleanup) track._acCleanup();

    var current = 0;


    
    track.style.transition = 'transform 0.4s cubic-bezier(0.25,0.46,0.45,0.94)';
    track.style.willChange = 'transform';

    function go(idx) {
      current = ((idx % cards.length) + cards.length) % cards.length;
      track.style.transform = 'translateX(calc(' + current + ' * -100vw))';
      counter.textContent = (current + 1) + ' / ' + cards.length;
      dots.forEach(function (d, i) {
        d.classList.toggle('ac-active', i === current);
      });
    }

    
    
    var nav = document.createElement('div');
    nav.className = 'ac-nav';
    nav.innerHTML =
      '<button class="ac-btn" id="acPrev" aria-label="Previous">' +
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#374151" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
          '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>' +
        '</svg></button>' +
      '<span class="ac-counter">1 / ' + cards.length + '</span>' +
      '<button class="ac-btn" id="acNext" aria-label="Next">' +
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#374151" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
          '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>' +
        '</svg></button>';

    track.parentNode.insertBefore(nav, track);
    var counter = nav.querySelector('.ac-counter');
    nav.querySelector('#acPrev').addEventListener('click', function () { go(current - 1); });
    nav.querySelector('#acNext').addEventListener('click', function () { go(current + 1); });

    
    
    var dotsWrap = document.createElement('div');
    dotsWrap.className = 'ac-dots';
    cards.forEach(function (_, i) {
      var d = document.createElement('button');
      d.className = 'ac-dot' + (i === 0 ? ' ac-active' : '');
      d.setAttribute('aria-label', 'Slide ' + (i + 1));
      d.addEventListener('click', function () { go(i); });
      dotsWrap.appendChild(d);
    });
    track.parentNode.insertBefore(dotsWrap, track.nextSibling);
    var dots = Array.from(dotsWrap.querySelectorAll('.ac-dot'));

    
    
    var tx0 = 0;
    function onTouchStart(e) { tx0 = e.changedTouches[0].screenX; }
    function onTouchEnd(e) {
      var diff = tx0 - e.changedTouches[0].screenX;
      if (Math.abs(diff) > 40) go(diff > 0 ? current + 1 : current - 1);
    }
    track.addEventListener('touchstart', onTouchStart, { passive: true });
    track.addEventListener('touchend',   onTouchEnd,   { passive: true });

    
    var timer = setInterval(function () { go(current + 1); }, 4000);
    track.addEventListener('touchstart', function () { clearInterval(timer); }, { passive: true });


    track._acCleanup = function () {
      clearInterval(timer);
      track.style.transform = '';
      track.style.transition = '';
      if (nav.parentNode)      nav.parentNode.removeChild(nav);
      if (dotsWrap.parentNode) dotsWrap.parentNode.removeChild(dotsWrap);
      track.removeEventListener('touchstart', onTouchStart);
      track.removeEventListener('touchend',   onTouchEnd);
      delete track._acCleanup;
      delete track.dataset.acInit;
    };

    go(0);
  }


  
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var track = document.querySelector('.apps-scroll-container');
      if (track && track._acCleanup) track._acCleanup();
      init();
    }, 250);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();