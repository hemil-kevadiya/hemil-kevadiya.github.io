(function () {
  var root = document.documentElement;
  root.classList.add('js');
  document.getElementById('year').textContent = new Date().getFullYear();

  // Theme toggle (remembered per browser).
  document.querySelector('.theme-btn').addEventListener('click', function () {
    var dark = root.dataset.theme ? root.dataset.theme === 'dark' : !matchMedia('(prefers-color-scheme: light)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
  });

  // Nav border on scroll + active section highlight.
  var nav = document.querySelector('.nav');
  var onScroll = function () { nav.classList.toggle('scrolled', scrollY > 8); };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var links = {};
  document.querySelectorAll('.nav-links a').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });

  if ('IntersectionObserver' in window) {
    var sections = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var key = e.target.dataset.nav || e.target.id;
        if (e.isIntersecting && links[key]) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove('active'); });
          links[key].classList.add('active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (s) { sections.observe(s); });

    // Reveal on scroll.
    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.reveal').forEach(function (el) { reveal.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  // Case studies stay collapsed until expanded or linked to directly.
  var csBody = document.getElementById('case-studies-body');
  var csToggle = document.querySelector('.cs-toggle');
  var setCases = function (open) {
    csBody.classList.toggle('open', open);
    csToggle.setAttribute('aria-expanded', open);
    csToggle.textContent = open ? 'Hide case studies' : 'Show case studies';
  };
  var openForHash = function (hash) {
    var target = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (target && csBody.contains(target) && !csBody.classList.contains('open')) { setCases(true); return true; }
    return false;
  };
  csToggle.hidden = false;
  csToggle.addEventListener('click', function () { setCases(!csBody.classList.contains('open')); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (a) openForHash(a.getAttribute('href'));
  });
  addEventListener('hashchange', function () { openForHash(location.hash); });
  if (openForHash(location.hash)) document.getElementById(location.hash.slice(1)).scrollIntoView();

  // Copy email.
  var copy = document.querySelector('.copy');
  copy.addEventListener('click', function () {
    var done = function () { copy.textContent = 'Copied!'; setTimeout(function () { copy.textContent = 'Copy email'; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(copy.dataset.copy).then(done, function () {});
  });

  // Screenshot lightbox, navigates within one game's gallery.
  var lb = document.querySelector('.lightbox');
  var lbImg = lb.querySelector('img');
  var lbCap = lb.querySelector('figcaption');
  var lbVid = lb.querySelector('video');
  var set = [], idx = 0;
  var show = function (i) {
    lbVid.pause(); lbVid.hidden = true; lbImg.hidden = false;
    idx = (i + set.length) % set.length;
    lbImg.src = set[idx].src;
    lbImg.alt = set[idx].alt;
    lbCap.textContent = set[idx].alt;
    lb.querySelectorAll('.lb-nav').forEach(function (b) { b.hidden = set.length < 2; });
  };
  document.querySelectorAll('.gallery').forEach(function (g) {
    var imgs = Array.prototype.slice.call(g.querySelectorAll('img'));
    g.querySelectorAll('button.shot').forEach(function (btn, i) {
      btn.setAttribute('aria-label', 'Enlarge: ' + imgs[i].alt);
      btn.addEventListener('click', function () {
        set = imgs; show(i);
        if (lb.showModal) lb.showModal();
      });
    });
  });
  // Recording viewer: same lightbox, playing the clip with full controls.
  var showClip = function (v) {
    v.pause();
    set = [];
    lbImg.hidden = true;
    lbVid.hidden = false;
    lbVid.src = v.currentSrc || v.src;
    lbVid.poster = v.poster;
    lbVid.muted = v.muted;
    lbCap.textContent = v.getAttribute('aria-label');
    lb.querySelectorAll('.lb-nav').forEach(function (b) { b.hidden = true; });
    if (lb.showModal) lb.showModal();
    lbVid.currentTime = v.currentTime;
    var p = lbVid.play(); if (p && p.catch) p.catch(function () {});
  };
  lb.addEventListener('close', function () { lbVid.pause(); });
  lb.querySelector('.lb-close').addEventListener('click', function () { lb.close(); });
  lb.querySelector('.lb-prev').addEventListener('click', function () { show(idx - 1); });
  lb.querySelector('.lb-next').addEventListener('click', function () { show(idx + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target.tagName === 'FIGURE') lb.close(); });
  lb.addEventListener('keydown', function (e) {
    if (!set.length) return;
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });

  // Gameplay recordings: tap to play or pause, pause when scrolled out of view.
  document.querySelectorAll('.clip').forEach(function (c) {
    var v = c.querySelector('video'), box = c.querySelector('.clip-vid'), time = c.querySelector('.clip-time');
    var toggle = function () {
      if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
    };
    box.addEventListener('click', toggle);
    var full = document.createElement('button');
    full.type = 'button';
    full.className = 'clip-full';
    full.setAttribute('aria-label', 'Open recording full screen');
    full.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
    full.addEventListener('click', function (e) { e.stopPropagation(); showClip(v); });
    box.appendChild(full);
    if (!v.hasAttribute('data-silent')) {
      var sound = document.createElement('button');
      sound.type = 'button';
      sound.className = 'clip-sound';
      var paintSound = function () {
        sound.setAttribute('aria-label', v.muted ? 'Turn sound on' : 'Turn sound off');
        sound.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M4 9h4l5-4v14l-5-4H4z"/>' +
          (v.muted ? '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M16 9l5 6M21 9l-5 6"/>'
                   : '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>') + '</svg>';
      };
      sound.addEventListener('click', function (e) { e.stopPropagation(); v.muted = !v.muted; });
      v.addEventListener('volumechange', paintSound);
      paintSound();
      box.appendChild(sound);
    }
    v.addEventListener('play', function () { c.classList.add('playing'); });
    v.addEventListener('pause', function () { c.classList.remove('playing'); });
    v.addEventListener('ended', function () { c.classList.remove('playing'); v.currentTime = 0; });
    v.addEventListener('loadedmetadata', function () {
      var s = Math.round(v.duration);
      time.textContent = Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (!e.isIntersecting) v.pause(); });
      }, { threshold: 0.2 }).observe(v);
    }
  });

  // On desktop-style devices (mouse + hover), open external links in a new tab.
  try {
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      document.querySelectorAll('a[href^="http"]').forEach(function (a) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      });
    }
  } catch (e) {}
})();
