/* Home hero: the example dashboard switches between three kinds of small business
   (café, online shop, trades) so visitors from any industry see themselves in it.
   All businesses and numbers are invented. Without JavaScript the café example shows. */
(() => {
  const cl = document.querySelector('.hero .cluster');
  if (!cl) return;
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pct = v => (v * 3.016).toFixed(1); /* share of the ring's 301.6 circumference */

  const EX = {
    cafe: {
      tab: 'Café', who: 'an invented café',
      trend: 'This year vs last year · Example café',
      main: 'M0 70 C30 52 50 40 80 48 S130 80 170 86 S230 78 260 60 S320 40 360 46',
      last: 'M0 80 C30 66 50 58 80 64 S130 92 170 96 S230 90 260 76 S320 60 360 64',
      pt: [260, 60], tip: 'Jan $52k',
      big: '$0.51m', count: '0.51', sub: '↑ 6.3% on $0.48m last year',
      bars: [30, 22, 18, 20, 26, 34, 40, 44],
      ring: 64.0, legend: ['Gross margin', 'Wages 36.5%', 'Overheads 18.2%'],
      sowhat: 'Weekday mornings carry the week, but Sunday wages eat the profit.'
    },
    shop: {
      tab: 'Online shop', who: 'an invented online shop',
      trend: 'This year vs last year · Example online shop',
      main: 'M0 104 C40 100 70 96 100 92 S160 84 190 80 S240 50 270 30 S330 60 360 56',
      last: 'M0 110 C40 106 70 104 100 100 S160 94 190 92 S240 74 270 62 S330 80 360 78',
      pt: [270, 30], tip: 'Nov $96k',
      big: '$0.94m', count: '0.94', sub: '↑ 11.9% on $0.84m last year',
      bars: [18, 20, 22, 24, 26, 30, 44, 36],
      ring: 48.5, legend: ['Gross margin', 'Shipping 11.6%', 'Ad spend 14.9%'],
      sowhat: 'Repeat customers bring 6 in 10 sales, but most of the ad spend chases new ones.'
    },
    trades: {
      tab: 'Trades', who: 'an invented trades business',
      trend: 'This year vs last year · Example trades business',
      main: 'M0 100 C40 92 60 96 90 84 S150 70 180 66 S240 52 270 44 S330 30 360 22',
      last: 'M0 106 C40 100 70 104 100 96 S160 86 190 84 S250 74 280 70 S330 62 360 58',
      pt: [270, 44], tip: 'Mar $74k',
      big: '$0.78m', count: '0.78', sub: '↑ 4.0% on $0.75m last year',
      bars: [24, 28, 26, 30, 32, 30, 34, 38],
      ring: 42.0, legend: ['Gross margin', 'Vehicles 8.4%', 'Overheads 12.7%'],
      sowhat: 'Jobs are up, but invoices go out three weeks after the work is done.'
    }
  };
  const KEYS = Object.keys(EX);

  /* pieces of the cards that change */
  const q = s => cl.querySelector(s);
  const c1 = q('.c1'), svg = c1 && c1.querySelector('svg');
  if (!svg) return;
  const small = c1.querySelector('.cc-h small'), area = svg.querySelector('.area'), draw = svg.querySelector('.draw'),
        last = svg.querySelector('path[stroke-dasharray]'), vline = svg.querySelector('line'), dot = svg.querySelector('circle'),
        tipR = svg.querySelector('g rect'), tipT = svg.querySelector('g text'),
        big = q('.c2 .big'), sub = q('.c2 .sub'), bars = [...cl.querySelectorAll('.c2 .bars rect')],
        rg = q('.c3 .rg'), ringB = q('.c3 .ringc b'), lis = [...cl.querySelectorAll('.c3 li')], chip = q('.chip2');

  function paint(k) {
    const e = EX[k];
    small.textContent = e.trend;
    draw.setAttribute('d', e.main); area.setAttribute('d', e.main + ' V130 H0Z'); last.setAttribute('d', e.last);
    const [x, y] = e.pt;
    vline.setAttribute('x1', x); vline.setAttribute('x2', x); dot.setAttribute('cx', x); dot.setAttribute('cy', y);
    const ty = Math.max(4, y - 38);
    tipR.setAttribute('x', x - 74); tipR.setAttribute('y', ty); tipT.setAttribute('x', x - 41); tipT.setAttribute('y', ty + 15); tipT.textContent = e.tip;
    big.textContent = e.big; big.dataset.count = e.count; sub.textContent = e.sub;
    bars.forEach((b, i) => { const h = e.bars[i]; b.setAttribute('height', h); b.setAttribute('y', 46 - h); });
    rg.style.setProperty('--v', pct(e.ring)); ringB.textContent = e.ring.toFixed(1) + '%';
    lis.forEach((li, i) => { li.textContent = e.legend[i]; });
    chip.innerHTML = '<b>SO WHAT</b>' + e.sowhat;
    cl.setAttribute('aria-label', 'Example dashboard cards for ' + e.who + ': sales trend, revenue and profitability. So what: ' + e.sowhat);
  }

  /* the tabs sit above the cards */
  const wrap = document.createElement('div');
  wrap.className = 'hx';
  cl.parentNode.insertBefore(wrap, cl);
  const tabs = document.createElement('div');
  tabs.className = 'hx-tabs';
  tabs.innerHTML = '<span class="hx-lab" id="hxLab">See an example</span><div role="tablist" aria-labelledby="hxLab">' +
    KEYS.map((k, i) => `<button type="button" role="tab" id="hx-${k}" aria-controls="heroCluster" aria-selected="${i ? 'false' : 'true'}" tabindex="${i ? -1 : 0}">${EX[k].tab}</button>`).join('') + '</div>';
  wrap.append(tabs, cl);
  cl.id = 'heroCluster';
  cl.setAttribute('aria-live', 'polite');
  const btns = [...tabs.querySelectorAll('[role=tab]')];

  let cur = 'cafe', timer = 0;
  function show(k, focus) {
    if (k === cur) return;
    cur = k;
    btns.forEach(b => { const on = b.id === 'hx-' + k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    if (rm) { paint(k); return; }
    clearTimeout(timer);
    cl.classList.add('hx-out');
    timer = setTimeout(() => { paint(k); cl.classList.remove('hx-out'); }, 220);
  }
  tabs.addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) show(b.id.slice(3)); });
  tabs.addEventListener('keydown', e => {
    const i = btns.indexOf(document.activeElement); if (i < 0) return;
    let n = null;
    if (e.key === 'ArrowRight') n = (i + 1) % btns.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + btns.length) % btns.length;
    else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = btns.length - 1;
    if (n === null) return;
    e.preventDefault(); show(KEYS[n], true);
  });
  paint('cafe');
})();
