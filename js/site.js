// small, dependency-free bits: theme toggle, masthead signal, copy buttons, tag filter
(function () {
  var root = document.documentElement;

  // ---- theme toggle (initial value is set by the inline script in <head>) ----
  var themeBtn = document.getElementById('theme-toggle');
  function currentTheme() {
    if (root.dataset.theme) return root.dataset.theme;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function labelToggle() {
    if (themeBtn) themeBtn.textContent = currentTheme() === 'dark' ? 'light' : 'dark';
  }
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
      labelToggle();
    });
    labelToggle();
  }

  // ---- masthead signal: a squiggle seeded by this page's path, so every page draws its own ----
  var sig = document.querySelector('.masthead__signal');
  if (sig) {
    var seed = 2166136261, key = location.pathname.replace(/index\.html$/, '');
    for (var i = 0; i < key.length; i++) { seed ^= key.charCodeAt(i); seed = Math.imul(seed, 16777619) >>> 0; }
    function rand() { seed = (Math.imul(seed ^ (seed >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return seed / 4294967296; }
    var n = 32, pts = [];
    for (var j = 0; j <= n; j++) pts.push([j * 1000 / n, 22 + rand() * 62]);
    var d = 'M' + pts[0][0] + ',' + pts[0][1].toFixed(2);
    for (var k = 1; k < pts.length; k++) {
      var a = pts[k - 1], b = pts[k], c = (b[0] - a[0]) / 4;
      d += ' C' + (a[0] + c).toFixed(2) + ',' + a[1].toFixed(2) + ' ' + (b[0] - c).toFixed(2) + ',' + b[1].toFixed(2) + ' ' + b[0].toFixed(2) + ',' + b[1].toFixed(2);
    }
    sig.innerHTML =
      '<svg viewBox="0 0 1000 100" preserveAspectRatio="none" focusable="false">' +
      '<defs><linearGradient id="sig-ramp" x1="0" y1="0" x2="1" y2="0">' +
      '<stop class="sig-lead" offset="0"/><stop class="sig-body" offset="0.24"/><stop class="sig-body" offset="1"/>' +
      '</linearGradient></defs><path pathLength="100" d="' + d + '"/></svg>';
  }

  // ---- copy buttons on code blocks ----
  document.querySelectorAll('pre').forEach(function (pre) {
    if (pre.classList.contains('shell') || pre.querySelector('.copy-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.textContent = 'copy';
    btn.setAttribute('aria-label', 'copy code');
    btn.addEventListener('click', function () {
      var codeEl = pre.querySelector('code');
      var txt = (codeEl ? codeEl.innerText : pre.innerText.replace(/copy$/, '')).trim();
      function done() { btn.textContent = 'copied'; setTimeout(function () { btn.textContent = 'copy'; }, 1100); }
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(done, function () {});
    });
    pre.appendChild(btn);
  });


  // ---- reading progress on post pages ----
  var article = document.querySelector('article .body');
  if (article) {
    var bar = document.createElement('div');
    bar.className = 'progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var tick = false;
    function update() {
      var r = article.getBoundingClientRect();
      var total = r.height - window.innerHeight * 0.6;
      var done = Math.min(1, Math.max(0, -r.top / (total > 0 ? total : 1)));
      bar.style.setProperty('--read', done.toFixed(4));
      tick = false;
    }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  // ---- heading anchors ----
  var used = {};
  document.querySelectorAll('.prose h2, .prose h3').forEach(function (h) {
    if (!h.id) {
      var base = h.textContent.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
      var id = base, n = 2;
      while (used[id] || document.getElementById(id)) id = base + '-' + n++;
      h.id = id;
    }
    used[h.id] = true;
    var a = document.createElement('a');
    a.className = 'hanchor';
    a.href = '#' + h.id;
    a.textContent = '§';
    a.setAttribute('aria-label', 'link to this section');
    h.insertBefore(a, h.firstChild);
  });

  // ---- image lightbox ----
  if (typeof HTMLDialogElement === 'function') {
    var box = null;
    document.addEventListener('click', function (e) {
      var img = e.target.closest('.prose img');
      if (!img || img.closest('a')) return;
      if (!box) {
        box = document.createElement('dialog');
        box.className = 'lightbox';
        box.addEventListener('click', function () { box.close(); });
        document.body.appendChild(box);
      }
      box.innerHTML = '';
      var big = document.createElement('img');
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      box.appendChild(big);
      box.showModal();
    });
  }

  // ---- tag filter on the archive page ----
  var filterBar = document.getElementById('tag-filter');
  if (filterBar) {
    function applyTag(want) {
      var btn = filterBar.querySelector('button[data-tag="' + (window.CSS && CSS.escape ? CSS.escape(want) : want) + '"]');
      filterBar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      document.querySelectorAll('.entry').forEach(function (t) {
        var tags = (t.getAttribute('data-tags') || '').split(/\s+/);
        t.hidden = !!want && tags.indexOf(want) === -1;
      });
      document.querySelectorAll('.year').forEach(function (y) {
        y.hidden = !y.querySelector('.entry:not([hidden])');
      });
    }
    filterBar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-tag]');
      if (!b) return;
      var want = b.getAttribute('data-tag');
      applyTag(want);
      history.replaceState(null, '', want ? '?tag=' + encodeURIComponent(want) : location.pathname);
    });
    var q = new URLSearchParams(location.search).get('tag');
    if (q) applyTag(q);
  }
})();
