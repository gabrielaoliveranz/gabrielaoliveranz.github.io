/* Turns the all-issues list into a 3D carousel, oldest issue first. */
(function () {
  var list = document.querySelector('.nl-list');
  if (!list) return;
  var items = Array.prototype.slice.call(list.children).reverse();
  var n = items.length;
  if (n < 3) return;

  /* One figure per issue, each taken from that issue's own page. */
  var figures = {
    'costs-went-up': ['$1,200', 'More in overheads every month'],
    'ai-and-customer-data': ['lock', "Your customers' data and AI"],
    'predict-your-income': ['29%', 'Used a personal credit card for business expenses'],
    'margin-vs-markup': ['swap', 'Margin and markup, side by side'],
    'hour-worth': ['1,350', 'Chargeable hours in a year, out of 2,080'],
    'best-customers': ['users', 'Who actually pays your bills']
  };

  /* Issues alternate a figure and a line icon (Lucide-style, 2px stroke). */
  var icons = {
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4M12 15.5v2"/>',
    swap: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'
  };

  var car = document.createElement('div');
  car.className = 'nl-car';
  car.setAttribute('role', 'region');
  car.setAttribute('aria-roledescription', 'carousel');
  car.setAttribute('aria-label', 'All issues');
  list.parentNode.insertBefore(car, list);
  car.appendChild(list);

  items.forEach(function (li) {
    var a = li.querySelector('a');
    var slug = a.getAttribute('href').replace(/\/$/, '').split('/').pop();
    var fig = figures[slug] || [String(items.indexOf(li) + 1), 'Issue number'];
    var box = document.createElement('span');
    box.className = 'nl-fig';
    var big = document.createElement('strong');
    if (icons[fig[0]]) {
      big.setAttribute('aria-hidden', 'true');
      big.innerHTML = '<svg width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">' + icons[fig[0]] + '</svg>';
    } else {
      big.textContent = fig[0];
    }
    var note = document.createElement('span');
    note.textContent = fig[1];
    box.appendChild(big);
    box.appendChild(note);
    a.insertBefore(box, a.firstChild);
    a.draggable = false;
    list.appendChild(li);
  });

  var ctrl = document.createElement('div');
  ctrl.className = 'nl-ctrl';
  car.appendChild(ctrl);
  function button(text, label, fn, cls) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    if (label) b.setAttribute('aria-label', label);
    if (cls) b.className = cls;
    b.addEventListener('click', fn);
    ctrl.appendChild(b);
    return b;
  }

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var turn = 0, playing = !reduce.matches, held = false;
  function index() { return ((turn % n) + n) % n; }
  function go(d) { turn += d; playing = false; draw(); }
  function show(k) { var d = (k - index() + n) % n; go(d > n / 2 ? d - n : d); }

  button('←', 'Previous issue', function () { go(-1); });
  var lines = items.map(function (li, k) { return button('', 'Show issue ' + (k + 1), function () { show(k); }, 'nl-line'); });
  button('→', 'Next issue', function () { go(1); });
  var count = document.createElement('span');
  count.className = 'nl-count';
  ctrl.appendChild(count);
  var toggle = button('', '', function () { playing = !playing; draw(); });

  function draw() {
    var i = index();
    var wide = car.clientWidth >= 700;
    items.forEach(function (li, k) {
      var off = (k - i + n) % n;
      if (off > n / 2) off -= n;
      var side = Math.abs(off) === 1;
      var x = side ? off * (wide ? 68 : 30) : 0;
      var z = off === 0 ? 90 : side ? -200 : -460;
      var r = side ? -off * 42 : 0;
      li.style.transform = 'translateX(' + (x - 50) + '%) translateZ(' + z + 'px) rotateY(' + r + 'deg)';
      li.style.zIndex = off === 0 ? 4 : side ? 3 : 1;
      li.style.opacity = off === 0 || side ? 1 : 0;
      li.classList.toggle('is-front', off === 0);
      var a = li.querySelector('a');
      a.tabIndex = off === 0 ? 0 : -1;
      if (off === 0) a.removeAttribute('aria-hidden'); else a.setAttribute('aria-hidden', 'true');
      if (off === 0) lines[k].setAttribute('aria-current', 'true'); else lines[k].removeAttribute('aria-current');
    });
    count.textContent = (i + 1) + ' of ' + n;
    toggle.textContent = playing ? 'Pause' : 'Play';
  }

  var x0 = null, dragged = false;
  list.addEventListener('pointerdown', function (e) { x0 = e.clientX; dragged = false; });
  list.addEventListener('pointerup', function (e) {
    if (x0 === null) return;
    var dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 40) { dragged = true; go(dx < 0 ? 1 : -1); }
  });
  list.addEventListener('click', function (e) {
    var li = e.target.closest('li');
    if (!li) return;
    if (dragged) { e.preventDefault(); dragged = false; return; }
    if (!li.classList.contains('is-front')) { e.preventDefault(); show(items.indexOf(li)); }
  });
  car.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    var onCard = list.contains(document.activeElement);
    go(e.key === 'ArrowRight' ? 1 : -1);
    if (onCard) items[index()].querySelector('a').focus({ preventScroll: true });
  });
  car.addEventListener('mouseenter', function () { held = true; });
  car.addEventListener('mouseleave', function () { held = false; });
  setInterval(function () {
    if (playing && !held && !car.contains(document.activeElement) && !document.hidden) { turn += 1; draw(); }
  }, 5000);
  reduce.addEventListener('change', function () { if (reduce.matches) { playing = false; draw(); } });
  window.addEventListener('resize', draw);
  draw();
})();
