(function () {
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  window.addEventListener('load', function () {
    window.scrollTo(0, 0);
  });

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  /* —— Scroll reveal (resto de la página) —— */
  var revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) {
        el.classList.add('is-in');
      });
    } else {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          });
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.06 }
      );
      revealEls.forEach(function (el) {
        io.observe(el);
      });
    }
  }

  /* —— Contador (Impacto económico) —— */
  (function initImpactCounter() {
    var el = document.querySelector('.impact-big');
    if (!el) return;

    var finalText = (el.textContent || '').trim();
    var match = finalText.match(/^(\D*)([\d,.]+)(\D*)$/);
    if (!match) return;

    var prefix = match[1] || '';
    var numRaw = (match[2] || '').replace(/,/g, '');
    var suffix = match[3] || '';

    var endValue = parseFloat(numRaw);
    if (!isFinite(endValue)) return;

    var decimals = numRaw.indexOf('.') >= 0 ? Math.min(3, (numRaw.split('.')[1] || '').length) : 0;
    var started = false;

    function setValue(v) {
      el.textContent = prefix + v.toFixed(decimals) + suffix;
    }

    if (reduceMotion) {
      setValue(endValue);
      return;
    }

    // Siempre inicia visualmente en 0.0 (como pediste) hasta que arranque la animación.
    setValue(0);

    function animate() {
      if (started) return;
      started = true;

      var start = 0;
      var duration = 1400;
      var t0 = performance.now();

      function easeOutExpo(t) {
        return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      }

      function tick(now) {
        var t = (now - t0) / duration;
        if (t >= 1) {
          setValue(endValue);
          return;
        }
        var eased = easeOutExpo(Math.max(0, Math.min(1, t)));
        var v = start + (endValue - start) * eased;
        setValue(v);
        requestAnimationFrame(tick);
      }

      requestAnimationFrame(tick);
    }

    if (!('IntersectionObserver' in window)) {
      animate();
      return;
    }

    var counterIo = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animate();
          counterIo.disconnect();
        });
      },
      { rootMargin: '0px 0px -15% 0px', threshold: 0.25 }
    );

    counterIo.observe(el);
  })();

  if (reduceMotion) return;

  var hero = document.getElementById('hero');
  var layerBg = document.querySelector('[data-hero-plax="bg"]');
  var layerDeep = document.querySelector('[data-hero-plax="deep"]');
  var layerMid = document.querySelector('[data-hero-plax="mid"]');
  var bindContent = document.querySelector('[data-hero-plax="content"]');
  var bindPanel = document.querySelector('[data-hero-plax="panel"]');
  var orb1 = document.querySelector('.bg-stage__orb--1');
  var orb2 = document.querySelector('.bg-stage__orb--2');

  /* Objetivos suaves (max ~60px acumulado en capa más rápida) */
  var CFG = {
    bg: { y: 12 },
    deep: { y: 22, scale: 0.011 },
    mid: { y: 40 },
    content: { y: 18, scale: 0.006 },
    panel: { y: 26, scale: 0.009 },
    orb: { x: 10, y: 14 },
  };

  var state = {
    bgY: 0,
    deepY: 0,
    deepS: 1,
    midY: 0,
    contentY: 0,
    contentS: 1,
    panelY: 0,
    panelS: 1,
    o1x: 0,
    o1y: 0,
    o2x: 0,
    o2y: 0,
  };

  var target = {
    bgY: 0,
    deepY: 0,
    deepS: 1,
    midY: 0,
    contentY: 0,
    contentS: 1,
    panelY: 0,
    panelS: 1,
    o1x: 0,
    o1y: 0,
    o2x: 0,
    o2y: 0,
  };

  var smooth = 0.11;
  var animating = false;

  function computeHeroShift() {
    if (!hero) return 0;
    var rect = hero.getBoundingClientRect();
    var vh = window.innerHeight || 1;
    var heroCenter = rect.top + rect.height * 0.5;
    var viewCenter = vh * 0.5;
    var shift = (viewCenter - heroCenter) / (vh * 0.85);
    return clamp(shift, -0.9, 0.9);
  }

  function computeTargets() {
    var mobile = window.innerWidth < 768;
    var intensity = mobile ? 0.42 : 1;
    var shift = computeHeroShift();

    /* Imagen: más lenta que el contenido (menor factor que content.y) */
    target.bgY = shift * CFG.bg.y * intensity;

    /* Fondo: más lento + leve escala */
    target.deepY = shift * CFG.deep.y * intensity;
    target.deepS = 1 + shift * CFG.deep.scale * intensity;

    /* Decorativo: velocidad media */
    target.midY = shift * CFG.mid.y * intensity;

    /* Copy: más “cerca”, menos desplazamiento */
    target.contentY = shift * CFG.content.y * intensity;
    target.contentS = 1 + shift * CFG.content.scale * intensity;

    /* Panel: ritmo distinto (ligera divergencia) */
    target.panelY = shift * CFG.panel.y * 0.88 * intensity;
    target.panelS = 1 + shift * CFG.panel.scale * intensity;

    target.o1x = shift * CFG.orb.x * 0.6 * intensity;
    target.o1y = shift * CFG.orb.y * intensity;
    target.o2x = shift * -CFG.orb.x * 0.45 * intensity;
    target.o2y = shift * -CFG.orb.y * 0.55 * intensity;
  }

  function step() {
    computeTargets();

    state.bgY = lerp(state.bgY, target.bgY, smooth);
    state.deepY = lerp(state.deepY, target.deepY, smooth);
    state.deepS = lerp(state.deepS, target.deepS, smooth);
    state.midY = lerp(state.midY, target.midY, smooth);
    state.contentY = lerp(state.contentY, target.contentY, smooth);
    state.contentS = lerp(state.contentS, target.contentS, smooth);
    state.panelY = lerp(state.panelY, target.panelY, smooth);
    state.panelS = lerp(state.panelS, target.panelS, smooth);
    state.o1x = lerp(state.o1x, target.o1x, smooth);
    state.o1y = lerp(state.o1y, target.o1y, smooth);
    state.o2x = lerp(state.o2x, target.o2x, smooth);
    state.o2y = lerp(state.o2y, target.o2y, smooth);

    if (layerBg) {
      layerBg.style.transform = 'translate3d(0, ' + state.bgY.toFixed(2) + 'px, 0)';
    }
    if (layerDeep) {
      layerDeep.style.transform =
        'translate3d(0, ' + state.deepY.toFixed(2) + 'px, 0) scale(' + state.deepS.toFixed(4) + ')';
    }
    if (layerMid) {
      layerMid.style.transform = 'translate3d(0, ' + state.midY.toFixed(2) + 'px, 0)';
    }
    if (bindContent) {
      bindContent.style.transform =
        'translate3d(0, ' + state.contentY.toFixed(2) + 'px, 0) scale(' + state.contentS.toFixed(4) + ')';
    }
    if (bindPanel) {
      bindPanel.style.transform =
        'translate3d(0, ' + state.panelY.toFixed(2) + 'px, 0) scale(' + state.panelS.toFixed(4) + ')';
    }
    if (orb1) {
      orb1.style.transform =
        'translate3d(' + state.o1x.toFixed(2) + 'px, ' + state.o1y.toFixed(2) + 'px, 0)';
    }
    if (orb2) {
      orb2.style.transform =
        'translate3d(' + state.o2x.toFixed(2) + 'px, ' + state.o2y.toFixed(2) + 'px, 0)';
    }

    var eps = 0.04;
    var settled =
      Math.abs(state.bgY - target.bgY) < eps &&
      Math.abs(state.deepY - target.deepY) < eps &&
      Math.abs(state.midY - target.midY) < eps &&
      Math.abs(state.contentY - target.contentY) < eps &&
      Math.abs(state.panelY - target.panelY) < eps &&
      Math.abs(state.o1x - target.o1x) < eps &&
      Math.abs(state.deepS - target.deepS) < 0.002 &&
      Math.abs(state.panelS - target.panelS) < 0.002;

    if (!settled) {
      requestAnimationFrame(step);
    } else {
      animating = false;
    }
  }

  function schedule() {
    if (!animating) {
      animating = true;
      requestAnimationFrame(step);
    }
  }

  /* Spotlight: sigue al puntero (variables en .hero) */
  if (hero) {
    hero.addEventListener(
      'mousemove',
      function (e) {
        var r = hero.getBoundingClientRect();
        var x = ((e.clientX - r.left) / Math.max(r.width, 1)) * 100;
        var y = ((e.clientY - r.top) / Math.max(r.height, 1)) * 100;
        hero.style.setProperty('--hx', x + '%');
        hero.style.setProperty('--hy', y + '%');
      },
      { passive: true }
    );
  }

  window.addEventListener(
    'scroll',
    function () {
      schedule();
    },
    { passive: true }
  );

  window.addEventListener(
    'resize',
    function () {
      schedule();
    },
    { passive: true }
  );

  schedule();
})();
