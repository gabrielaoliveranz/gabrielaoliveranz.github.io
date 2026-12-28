/* Dot, Gabriela's website assistant.
   Adds a chat bubble to the bottom corner. Questions go to a small Cloudflare Worker
   (repo microapps, folder dot-assistant), which answers with Claude using only the facts
   Gabriela wrote. The conversation is not stored anywhere: it lives in this page until
   the visitor closes or leaves it. Only anonymous counts are kept (opened, asked, contacted).
   An interested visitor can send their details to Gabriela with the small form in the chat. It is sent
   only when they tick the consent box, goes straight to her inbox (never to the AI) and is not stored.
   "Book a 20-minute call" opens Gabriela's Cal.com page in a new tab (the Worker says which page). No personal
   details travel in that link (they would stay in the browser's history): the visitor types them on Cal.com.
   Without a booking page, the button opens the site's contact form.
   When Dot can't answer, nothing is sent unless the visitor taps "Send this question to Gabriela". */
(() => {
  if (window.__dot) return; window.__dot = true;
  const API = 'https://dot-assistant.plainmoney.workers.dev';
  const EMAIL = 'hello@gabrielaolivera.nz';
  const MAX_CHARS = 500, MAX_TURNS = 15, MIN_WORK = 1200, WAIT = 25000;
  const SLOW = "Sorry, that took me too long. Please try again, or email " + 'hello@gabrielaolivera.nz' + " and Gabriela will reply within 2 working days.";
  /* phones and tablets: Enter adds a new line and the arrow sends; with a mouse and keyboard, Enter sends */
  const touch = () => matchMedia('(pointer: coarse)').matches;
  const DOWN = "I can't answer right now. Please email " + EMAIL + " and Gabriela will reply within 2 working days.";
  const rm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* the stylesheet sits next to this file */
  const me = document.currentScript && document.currentScript.src;
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = me ? me.replace(/dot\.js(\?.*)?$/, 'dot.css$1') : '/assets/dot.css';
  document.head.appendChild(css);

  /* Perch Dot: a sky-blue ball sitting on the three bars of the logo */
  /* Dot: soft 3D character (viewBox -7 -16 254 254 for the whole body; the round button and the header crop to his face) */
  const DOT = `<ellipse class="d-shadow" cx="120" cy="216" rx="58" ry="9" fill="url(#dotn-shadow)"/>
  <g class="d-all">
    <ellipse cx="98" cy="206" rx="17" ry="10" fill="url(#dotn-navy)"/>
    <ellipse cx="142" cy="206" rx="17" ry="10" fill="url(#dotn-navy)"/>
    <ellipse cx="94" cy="202" rx="7" ry="3" fill="#ffffff" opacity=".18"/>
    <ellipse cx="138" cy="202" rx="7" ry="3" fill="#ffffff" opacity=".18"/>
    <path d="M120 58 C120 44 124 36 132 28" fill="none" stroke="#2e6fb0" stroke-width="5" stroke-linecap="round"/>
    <circle class="d-glow" cx="134" cy="24" r="17" fill="url(#dotn-glow)"/>
    <circle cx="134" cy="24" r="9.5" fill="url(#dotn-bulb)"/>
    <circle class="d-bulbhi" cx="134" cy="24" r="9.5" fill="#e6fffb"/><circle cx="131" cy="20.5" r="3" fill="#ffffff" opacity=".9"/>
    <path d="M56 134 C40 140 30 156 35 168 C40 177 54 171 58 158 Z" fill="url(#dotn-arm)"/>
    <ellipse cx="40" cy="160" rx="4" ry="2.6" fill="#ffffff" opacity=".3" transform="rotate(-60 40 160)"/>
    <path d="M120 56 C170 56 196 88 196 132 C196 176 166 202 120 202 C74 202 44 176 44 132 C44 88 70 56 120 56 Z" fill="url(#dotn-body)"/>
    <path d="M120 56 C170 56 196 88 196 132 C196 176 166 202 120 202 C74 202 44 176 44 132 C44 88 70 56 120 56 Z" fill="url(#dotn-rim)"/>
    <ellipse cx="94" cy="78" rx="26" ry="11" fill="#ffffff" opacity=".45" transform="rotate(-18 94 78)"/>
    <ellipse cx="120" cy="136" rx="56" ry="46" fill="#1f6fb3" opacity=".18" transform="translate(0 3)"/>
    <ellipse cx="120" cy="134" rx="56" ry="46" fill="url(#dotn-face)"/>
    <g class="d-lids">
      <ellipse cx="99" cy="128" rx="13" ry="16" fill="url(#dotn-eye)"/>
      <ellipse cx="141" cy="128" rx="13" ry="16" fill="url(#dotn-eye)"/>
      <circle cx="94.5" cy="121.5" r="4.6" fill="#ffffff"/>
      <circle cx="136.5" cy="121.5" r="4.6" fill="#ffffff"/>
      <circle cx="103" cy="134" r="2" fill="#ffffff" opacity=".7"/>
      <circle cx="145" cy="134" r="2" fill="#ffffff" opacity=".7"/>
    </g>
    <ellipse cx="80" cy="148" rx="9" ry="5.5" fill="#7fcff8" opacity=".55"/>
    <ellipse cx="160" cy="148" rx="9" ry="5.5" fill="#7fcff8" opacity=".55"/>
    <path d="M108 151 Q120 162 132 151" fill="none" stroke="#16345e" stroke-width="4.2" stroke-linecap="round"/>
    <g class="d-wave">
      <path d="M184 140 C198 132 212 116 215 102 C217 91 206 86 199 94 C190 104 182 122 180 134 Z" fill="url(#dotn-arm)"/>
      <ellipse cx="206" cy="96" rx="5" ry="3" fill="#ffffff" opacity=".4" transform="rotate(-40 206 96)"/>
    </g>
  </g>`;
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<radialGradient id="dotn-body" cx="36%" cy="28%" r="78%">
      <stop offset="0" stop-color="#e3f6ff"/>
      <stop offset=".32" stop-color="#9fdcff"/>
      <stop offset=".7" stop-color="#4fb8f0"/>
      <stop offset="1" stop-color="#2479c2"/>
    </radialGradient>
    <radialGradient id="dotn-rim" cx="50%" cy="38%" r="62%">
      <stop offset=".72" stop-color="#0f3c6e" stop-opacity="0"/>
      <stop offset="1" stop-color="#0f3c6e" stop-opacity=".32"/>
    </radialGradient>
    <radialGradient id="dotn-face" cx="42%" cy="34%" r="72%">
      <stop offset="0" stop-color="#fffdf8"/>
      <stop offset=".75" stop-color="#f7f0e2"/>
      <stop offset="1" stop-color="#e9dfcb"/>
    </radialGradient>
    <radialGradient id="dotn-eye" cx="45%" cy="40%" r="65%">
      <stop offset="0" stop-color="#2e5f9e"/>
      <stop offset=".55" stop-color="#16345e"/>
      <stop offset="1" stop-color="#0d1a2e"/>
    </radialGradient>
    <linearGradient id="dotn-navy" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2a5590"/>
      <stop offset="1" stop-color="#12233f"/>
    </linearGradient>
    <radialGradient id="dotn-arm" cx="35%" cy="30%" r="80%">
      <stop offset="0" stop-color="#bfe9ff"/>
      <stop offset=".6" stop-color="#5cbff2"/>
      <stop offset="1" stop-color="#2a82c8"/>
    </radialGradient>
    <radialGradient id="dotn-bulb" cx="38%" cy="32%" r="70%">
      <stop offset="0" stop-color="#e6fffb"/>
      <stop offset=".45" stop-color="#7fe3d8"/>
      <stop offset="1" stop-color="#22a9a0"/>
    </radialGradient>
    <radialGradient id="dotn-glow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#7fe3d8" stop-opacity=".55"/>
      <stop offset="1" stop-color="#7fe3d8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="dotn-shadow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#0f2440" stop-opacity=".28"/>
      <stop offset="1" stop-color="#0f2440" stop-opacity="0"/>
    </radialGradient>
<linearGradient id="dotn-bara" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3d82c6"/><stop offset="1" stop-color="#2e6fb0"/></linearGradient>
<linearGradient id="dotn-barb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#245a9a"/><stop offset="1" stop-color="#1a4a82"/></linearGradient>
</defs></svg>`;
  const ICON = {
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    again: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 10v11H4V10z"/><path d="M7 10l4-7a2 2 0 0 1 3 2l-1 5h6a2 2 0 0 1 2 2.3l-1.3 7A2 2 0 0 1 17.7 21H7"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 14V3H4v11z"/><path d="M7 14l4 7a2 2 0 0 0 3-2l-1-5h6a2 2 0 0 0 2-2.3l-1.3-7A2 2 0 0 0 17.7 3H7"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h13M13 6l6 6-6 6"/></svg>'
  };
  /* suggested questions: answered from here (Gabriela's own facts), without calling the Worker.
     After every answer Dot offers the next ones the visitor hasn't asked yet. */
  const CASE = '/case-studies/litchfields-grain/';
  /* after these local answers Dot offers the form to send details to Gabriela */
  const LEAD_Q = new Set(['How do I start?', 'How much does it cost?']);
  const QUICK = {
    'What services does Gabriela offer?': ["Gabriela offers three plans, each at a fixed price confirmed in writing: a One-off Snapshot Report (the place to start), a Quarterly Check-in, and a Quarterly Growth Dashboard in Power BI. All of them turn the numbers you already have into a dashboard and a plain-English summary of what to do next.", false],
    'Is this for my business?': ["If you have sales records, invoices or spreadsheets you never get time to look at, it probably is. Gabriela works with small businesses across New Zealand. What kind of business do you run?", false, null, ['Café or restaurant', 'Shop or online store', 'Trades or services', 'Something else']],
    'How do I start?': ["Email Gabriela at " + EMAIL + ", or use the contact form, and tell her what you need. She replies within 2 working days with the plan that fits and her service catalogue.", true],
    'How much does it cost?': ["Snapshot Report from NZ$1,450. Quarterly Check-in from NZ$395 a month (if you've already done a Snapshot, it's credited). Growth Dashboard from NZ$595 a month plus setup from NZ$1,450. Prices are in NZD, with no GST added. Your final price is fixed and confirmed in writing before work starts, based on the size of your business, your data sources and how much history you have. To get yours, email " + EMAIL + " to arrange a 20-minute call with Gabriela.", true],
    'Which systems does she use?': ["Xero, MYOB, QuickBooks, Shopify, Square, Lightspeed, Unleashed, Cin7, Excel, Google Sheets, Power BI, CSV exports and bank statements. You don't need Xero, and there's no new software to install.", false],
    'How long does it take?': ["About 2 weeks once all your data is in: first findings within a week and the final dashboard within 2 weeks (the Growth Dashboard can take up to 4). Then a walkthrough call, and a check-in 30 days later.", false],
    'Is my data safe?': ["Yes. Your files are shared through a private OneDrive folder with two-step verification and worked on an encrypted laptop, by Gabriela only. AI is never used with client data, and everything is deleted within 30 days of the project ending.", false],
    'Can I see an example?': ["Yes. For Litchfields Grain, a family-run maize company in Te Puke, Gabriela combined three sets of records into one dashboard. It showed which products bring most of the sales and that price is their main lever.", false, { href: CASE, text: 'Read the case study' }]
  };
  const ORDER = ['What services does Gabriela offer?', 'Is this for my business?', 'How do I start?', 'How much does it cost?', 'Can I see an example?', 'Which systems does she use?', 'How long does it take?', 'Is my data safe?'];

  const root = document.createElement('div');
  root.className = 'dot-root';
  root.innerHTML = DEFS + `
<div class="dot-launch" id="dotLaunch">
  <div class="dot-teaser" id="dotTeaser" hidden>
    <button type="button" class="dot-teaser-open" id="dotTeaserOpen">Hi! I'm <b>Dot</b> 👋 Got a question about your numbers?</button>
    <button type="button" class="dot-teaser-x" id="dotTeaserX" aria-label="Hide this message">${ICON.x}</button>
  </div>
  <button type="button" class="dot-bub" id="dotBub" aria-expanded="false" aria-controls="dotPanel" aria-label="Chat with Dot, Gabriela's assistant"><svg class="dot-c" viewBox="14 8 212 212" aria-hidden="true" focusable="false">${DOT}</svg></button>
</div>
<section class="dot-panel" id="dotPanel" role="dialog" aria-labelledby="dotName" hidden>
  <div class="dot-head">
    <div class="dot-av"><svg class="dot-c" id="dotHead" viewBox="14 8 212 212" aria-hidden="true" focusable="false">${DOT}</svg></div>
    <div><h2 class="dot-name" id="dotName">Dot</h2><span class="dot-status">Gabriela's assistant</span></div>
    <div class="dot-hbtns">
      <button type="button" class="dot-ibtn" id="dotAgain" aria-label="Start a new chat" title="Start a new chat">${ICON.again}</button>
      <button type="button" class="dot-ibtn" id="dotClose" aria-label="Close chat" title="Close chat">${ICON.x}</button>
    </div>
  </div>
  <div class="dot-log" id="dotLog" role="log" aria-live="polite"></div>
  <div class="dot-quick" id="dotQuick" role="group" aria-label="Suggested replies"></div>
  <form class="dot-form" id="dotForm">
    <label for="dotIn" class="dot-sr">Your question</label>
    <textarea class="dot-in" id="dotIn" rows="1" placeholder="Ask about Gabriela's services" autocomplete="off" maxlength="${MAX_CHARS}"></textarea>
    <button class="dot-send" id="dotSend" type="submit" aria-label="Send">${ICON.send}</button>
  </form>
  <p class="dot-fine">Dot is an AI assistant and can make mistakes. Please keep personal and business details out of your messages. <a href="/privacy/#dot">Privacy</a></p>
</section>`;
  document.body.appendChild(root);

  const $ = id => document.getElementById(id);
  const launch = $('dotLaunch'), bub = $('dotBub'), teaser = $('dotTeaser'), panel = $('dotPanel'), log = $('dotLog'),
        quick = $('dotQuick'), form = $('dotForm'), input = $('dotIn'), send = $('dotSend'), head = $('dotHead');
  const bubDot = bub.querySelector('.dot-c');

  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const linkify = t => esc(t).replace(/hello@gabrielaolivera\.nz/g, `<a href="mailto:${EMAIL}">${EMAIL}</a>`);
  const replay = (el, c) => { if (!el || rm()) return; el.classList.remove(c); void el.getBoundingClientRect(); el.classList.add(c); };
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  const store = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: k => { try { sessionStorage.setItem(k, '1'); } catch (e) {} } };

  /* anonymous counts: GoatCounter (already on the site) and a daily total on the Worker */
  const count = (name, title) => { try { window.goatcounter && window.goatcounter.count && window.goatcounter.count({ path: name, title, event: true }); } catch (e) {} };
  const ping = type => { try { fetch(API + '/api/event', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type }), keepalive: true }).catch(() => {}); } catch (e) {} };

  /* offer = { book: "Book a 20-minute call", lead: "Send my details to Gabriela", ask: { q, ticket } to offer sending an unanswered question } */
  function add(text, who, cta, link, rate, offer) {
    const d = document.createElement('div');
    d.className = 'dot-msg ' + (who === 'me' ? 'dot-me' : 'dot-bot');
    const o = offer || {};
    d.innerHTML = (who === 'me' ? esc(text) : linkify(text)) +
      (link ? `<br><a class="dot-more" href="${esc(link.href)}">${esc(link.text)}</a>` : '') +
      (o.book ? `<br><a class="dot-cta dot-book" href="${esc(bookHref())}" target="_blank" rel="noopener">Book a 20-minute call<span class="dot-sr"> (opens in a new tab)</span></a>` : '') +
      (o.lead ? (o.book ? `<br><button type="button" class="dot-link dot-leadbtn">Or send your details to Gabriela first</button>` : `<br><button type="button" class="dot-cta dot-leadbtn">Send my details to Gabriela</button>`) : '') +
      (o.ask ? `<br><button type="button" class="dot-cta dot-askbtn">Send this question to Gabriela</button>` : '') +
      (!o.book && !o.lead && !o.ask && cta ? `<br><a class="dot-cta" href="mailto:${EMAIL}">Get in touch with Gabriela</a>` : '');
    log.appendChild(d);
    if (o.lead) d.querySelector('.dot-leadbtn').addEventListener('click', leadForm);
    if (o.book) d.querySelector('.dot-book').addEventListener('click', book);
    if (o.ask) d.querySelector('.dot-askbtn').addEventListener('click', e => sendAsk(e.currentTarget, o.ask));
    /* thumbs under each answer: only anonymous counts are kept, nothing about the visitor */
    if (rate) {
      const r = document.createElement('div');
      r.className = 'dot-rate';
      r.innerHTML = `<button type="button" data-v="up" aria-label="Helpful answer" aria-pressed="false">${ICON.up}</button><button type="button" data-v="down" aria-label="Not helpful" aria-pressed="false">${ICON.down}</button><span class="dot-thanks" aria-live="polite"></span>`;
      r.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || r.dataset.done) return;
        r.dataset.done = '1'; b.setAttribute('aria-pressed', 'true');
        r.querySelectorAll('button').forEach(x => { x.disabled = true; });
        r.querySelector('.dot-thanks').textContent = 'Thanks!';
        const v = b.dataset.v; count('dot-thumb-' + v, v === 'up' ? 'Dot: helpful' : 'Dot: not helpful'); ping(v);
      });
      log.appendChild(r);
    }
    /* a long answer opens at its first line, not its last */
    if (who !== 'me' && d.offsetHeight > log.clientHeight * 0.6) log.scrollTop = Math.max(0, d.offsetTop - 12); else scroll();
  }

  let askedQ = new Set(), hist = [], turns = 0, busy = false, ended = false, started = false, openedOnce = false, asked = false;
  /* what the visitor has told Dot so far (kind of business, systems, question...), never names or contact details;
     sent back with each question so Dot doesn't ask twice, and used to fill in the form */
  let known = {}, offered = false, leadSent = false, booking = '', counted = {};
  /* the booking page comes from the Worker (BOOKING_URL); only a Cal.com page is accepted */
  const okBooking = u => typeof u === 'string' && /^https:\/\/cal\.com\/[\w-]+\/[\w-]+$/.test(u);
  /* only a non-personal tag travels in the link, so Gabriela can count bookings that came from Dot */
  function bookHref() {
    if (!booking) return 'mailto:' + EMAIL;
    return booking + '?' + new URLSearchParams({ 'metadata[source]': 'dot' }).toString();
  }
  /* the visitor chose to send the question Dot couldn't answer: only that question goes, by email */
  async function sendAsk(btn, a) {
    btn.disabled = true; btn.textContent = 'Sending...';
    let ok = false;
    try {
      const r = await fetch(API + '/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: a.q, ticket: a.ticket }) });
      const j = await r.json(); ok = !!(j && j.ok);
    } catch (x) { ok = false; }
    const note = document.createElement('span');
    note.className = 'dot-asked'; note.setAttribute('role', 'status');
    note.textContent = ok ? 'Sent. Thanks! Gabriela will add the answer.' : "Sorry, that didn't go through. Please email " + EMAIL + '.';
    btn.replaceWith(note);
    if (ok) count('dot-ask-sent', 'Dot: unanswered question sent');
  }
  function book(e) {
    ping('book'); count('dot-book', 'Dot: book a call clicked');
    if (booking) return; /* the link opens Cal.com in a new tab */
    /* no booking page yet: open the site's contact form (its scripts open it for "Get in touch" links) */
    if (document.getElementById('cmodal')) {
      e.preventDefault(); close(false);
      const a = document.createElement('a'); a.href = 'mailto:' + EMAIL; a.textContent = 'Get in touch'; a.hidden = true;
      document.body.appendChild(a); a.click(); a.remove();
    }
  }
  /* while the form is open the chat box steps aside so it doesn't distract */
  const chatBox = on => { form.hidden = !on; };
  const DEFAULTS = { intent: 'other', urgency: 'unknown', plan: 'none', topic: 'other' };
  function remember(l) {
    if (!l || typeof l !== 'object') return;
    for (const k of ['business', 'systems', 'question']) if (typeof l[k] === 'string' && l[k].trim()) known[k] = l[k].trim();
    for (const k of Object.keys(DEFAULTS)) if (typeof l[k] === 'string' && l[k] && l[k] !== DEFAULTS[k]) known[k] = l[k];
  }

  function setWork(on) {
    [head].forEach(el => {
      if (!el) return;
      if (on) { if (!rm()) el.classList.add('work'); }
      else el.classList.remove('work'); /* no extra hop after each answer: Dot stays still */
    });
  }
  function setBusy(on) { busy = on; send.disabled = on; quick.querySelectorAll('button').forEach(b => { b.disabled = on; }); }

  async function think(q) {
    if (QUICK[q]) return { reply: QUICK[q][0], cta: QUICK[q][1], link: QUICK[q][2], options: QUICK[q][3], flag: 'none' };
    /* never leave the visitor waiting: after 25 seconds Dot apologises and points to email */
    const ctl = window.AbortController ? new AbortController() : null;
    const timer = setTimeout(() => ctl && ctl.abort(), WAIT);
    try {
      const r = await fetch(API + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: hist.concat([{ role: 'user', content: q }]), known }), signal: ctl ? ctl.signal : undefined });
      const j = await r.json();
      if (!j || typeof j.reply !== 'string') throw 0;
      return j;
    } catch (e) { return { reply: e && e.name === 'AbortError' ? SLOW : DOWN, cta: true, flag: 'none' }; }
    finally { clearTimeout(timer); }
  }

  async function ask(q) {
    q = (q || '').trim();
    if (busy || ended || !q) return;
    if (q.length > MAX_CHARS) { add('Could you shorten that a little? I can read up to 500 characters at a time.', 'bot'); return; }
    if (turns >= MAX_TURNS) { add("That's all I can answer for now. For anything else, email " + EMAIL + '.', 'bot', true); return; }
    turns++; setBusy(true); add(q, 'me'); setWork(true);
    if (!asked) { asked = true; count('dot-question', 'Dot: first question'); }
    const ty = document.createElement('div');
    ty.className = 'dot-msg dot-bot dot-typing';
    /* while Dot works, his antenna light glows softly next to the typing dots (he stays put) */
    ty.innerHTML = `<svg class="dot-c work dot-bars" viewBox="0 -40 240 240" aria-hidden="true" focusable="false"><rect x="20" y="126" width="60" height="70" rx="14" fill="url(#dotn-bara)"/><rect class="d-lit d-lit1" x="20" y="126" width="60" height="70" rx="14" fill="#9fdcff"/><rect x="90" y="86" width="60" height="110" rx="14" fill="url(#dotn-barb)"/><rect class="d-lit d-lit2" x="90" y="86" width="60" height="110" rx="14" fill="#9fdcff"/><rect x="160" y="106" width="60" height="90" rx="14" fill="url(#dotn-barb)"/><rect class="d-lit d-lit3" x="160" y="106" width="60" height="90" rx="14" fill="#9fdcff"/><g class="d-hopper"><g transform="scale(.42)">${DOT}</g></g></svg><span class="dot-typing-t">Dot is checking <i aria-hidden="true"></i><i aria-hidden="true"></i><i aria-hidden="true"></i></span>`;
    log.appendChild(ty); scroll();
    const t0 = Date.now();
    const r = await think(q);
    const wait = MIN_WORK - (Date.now() - t0);
    if (wait > 0) await new Promise(x => setTimeout(x, wait));
    if (QUICK[q]) askedQ.add(q);
    remember(r.lead);
    if (okBooking(r.booking)) booking = r.booking;
    if (r.offer_call) offered = true;
    /* anonymous counts, once per conversation: qualified (kind of business + main question known),
       call offered, and the first plan Dot recommended */
    if (!counted.q && known.business && known.question) { counted.q = 1; ping('qualified'); }
    if (!counted.o && r.offer_call) { counted.o = 1; ping('offered'); }
    if (!counted.p && ['snapshot', 'checkin', 'growth'].includes(known.plan)) { counted.p = 1; ping('plan_' + known.plan); }
    const want = r.flag !== 'end' && (r.offer_call || LEAD_Q.has(q) || (r.cta && ['interested', 'price', 'call'].includes(known.intent)));
    let offer = want ? { book: !!r.offer_call || leadSent, lead: !leadSent } : null;
    if (r.ask && r.flag !== 'end') offer = Object.assign(offer || {}, { ask: { q, ticket: r.ask } });
    if (offer) log.querySelectorAll('.dot-leadbtn,.dot-book').forEach(b => { if (b.previousElementSibling && b.previousElementSibling.tagName === 'BR') b.previousElementSibling.remove(); b.remove(); }); /* only the newest offer stays */
    ty.remove(); setWork(false); suggest(r.options); add(r.reply, 'bot', !!r.cta, r.link, true, offer);
    /* Dot's own replies carry a signature from the server; replies without one are ignored there */
    hist.push({ role: 'user', content: q }, r.sig ? { role: 'assistant', content: r.reply, sig: r.sig } : { role: 'assistant', content: r.reply });
    setBusy(false);
    if (r.flag === 'end') endChat(); else if (!panel.hidden && !touch()) input.focus({ preventScroll: true }); /* on phones the keyboard stays closed until they tap */
  }

  /* the form to send details to Gabriela: inside the chat, nothing sent until they tick the box and press Send */
  function leadForm() {
    const old = log.querySelector('.dot-lead'); if (old) { old.querySelector('.dot-lead-t').focus(); return; }
    log.querySelectorAll('.dot-leadbtn').forEach(b => { if (b.previousElementSibling && b.previousElementSibling.tagName === 'BR') b.previousElementSibling.remove(); b.remove(); });
    const f = document.createElement('form');
    f.className = 'dot-lead'; f.noValidate = true; f.setAttribute('aria-labelledby', 'dotLeadT');
    f.innerHTML = `<p class="dot-lead-t" id="dotLeadT" tabindex="-1">Send your details to Gabriela</p>
<p class="dot-lead-s">She replies within 2 working days. Please don't include figures, client details or files.</p>
<label for="dotLn">Your name</label><input id="dotLn" name="name" autocomplete="name" maxlength="80" required>
<label for="dotLe">Email</label><input id="dotLe" name="email" type="email" autocomplete="email" inputmode="email" maxlength="120" required>
<label for="dotLb">Business <span>(name or type)</span></label><input id="dotLb" name="business" autocomplete="organization" maxlength="80" required>
<label for="dotLt">What would you like to talk about? <span>(optional)</span></label><textarea id="dotLt" name="topic" rows="2" maxlength="300"></textarea>
<div class="dot-hp" aria-hidden="true"><label for="dotLw">Leave this empty</label><input id="dotLw" name="website" tabindex="-1" autocomplete="off"></div>
<div class="dot-ok"><input id="dotLc" name="consent" type="checkbox" required><label for="dotLc">I agree to send these details, Dot's short summary of this chat and the messages I wrote to Gabriela, so she can reply. <a href="/privacy/#dot">Privacy</a></label></div>
<p class="dot-err" id="dotLerr" role="alert"></p>
<div class="dot-lead-b"><button type="submit" class="dot-cta">Send to Gabriela</button><button type="button" class="dot-lead-x">Not now</button></div>`;
    log.appendChild(f); quick.hidden = true; chatBox(false); /* the form gets the room */
    f.elements.business.value = known.business || '';
    f.elements.topic.value = known.question || '';
    const err = f.querySelector('.dot-err');
    f.querySelector('.dot-lead-x').addEventListener('click', () => { f.remove(); chatBox(true); suggest(); add('No problem. You can also email ' + EMAIL + ' any time.', 'bot', false, null, false, { lead: !leadSent, book: offered && !!booking }); input.focus({ preventScroll: true }); });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const el = k => f.elements[k], v = k => el(k).value.trim();
      const bad = [];
      f.querySelectorAll('input,textarea').forEach(x => x.removeAttribute('aria-invalid'));
      if (!v('name')) bad.push(['name', 'your name']);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) bad.push(['email', 'a valid email']);
      if (!v('business')) bad.push(['business', 'your business']);
      if (!el('consent').checked) bad.push(['consent', 'your consent (tick the box)']);
      if (bad.length) {
        bad.forEach(([k]) => el(k).setAttribute('aria-invalid', 'true'));
        err.textContent = 'Please add ' + bad.map(b => b[1]).join(', ') + '.';
        /* focus the first field to fix, then keep the message and the Send button in view (phones) */
        el(bad[0][0]).focus({ preventScroll: true });
        f.querySelector('.dot-lead-b').scrollIntoView({ block: 'nearest' }); return;
      }
      const btn = f.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'Sending...'; err.textContent = '';
      let ok = false, why = '';
      try {
        const r = await fetch(API + '/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
          name: v('name'), email: v('email'), business: v('business'), topic: v('topic'), website: el('website').value, consent: true,
          lead: known, offered_call: offered, said: hist.filter(m => m.role === 'user').map(m => m.content) }) });
        const j = await r.json(); ok = !!(j && j.ok); why = j && j.error; if (j && okBooking(j.booking)) booking = j.booking;
      } catch (x) { ok = false; }
      if (ok) {
        leadSent = true;
        f.remove(); chatBox(true); quick.hidden = true; /* next step is the call, not more suggested questions */
        count('dot-lead', 'Dot: details sent');
        /* older "Book" buttons go, so the one they use has their details filled in */
        log.querySelectorAll('.dot-book').forEach(b => { if (b.previousElementSibling && b.previousElementSibling.tagName === 'BR') b.previousElementSibling.remove(); b.remove(); });
        if (booking) add('Thanks, ' + v('name') + '. Gabriela has your details. The next step is a 20-minute call: pick a time that suits you. Gabriela is in New Zealand (Pacific/Auckland) and the booking page shows times in your own time zone. Cal.com will email you a confirmation with links to reschedule or cancel.', 'bot', false, null, false, { book: true });
        else add('Thanks, ' + v('name') + '. Gabriela has your details and will email you within 2 working days to arrange a 20-minute call.', 'bot');
        log.lastElementChild.setAttribute('tabindex', '-1'); log.lastElementChild.focus({ preventScroll: true });
      } else {
        btn.disabled = false; btn.textContent = 'Send to Gabriela';
        err.textContent = why === 'fields' ? 'Please check your name, email and business.' : why === 'limit' ? "We've already received your details today. Gabriela will be in touch." : "Sorry, that didn't go through. Please email " + EMAIL + '.';
      }
    });
    scroll(); f.querySelector('.dot-lead-t').focus({ preventScroll: true }); f.scrollIntoView({ block: 'start' });
  }

  function endChat() {
    ended = true; chatBox(true); input.disabled = true; input.placeholder = 'Chat ended'; send.disabled = true; quick.hidden = true;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'dot-cta'; b.textContent = 'Start a new chat';
    b.addEventListener('click', restart);
    log.appendChild(b); scroll(); b.focus();
  }

  function restart() {
    if (busy) return;
    hist = []; turns = 0; ended = false; started = false; askedQ = new Set(); known = {}; offered = false; leadSent = false; counted = {}; chatBox(true); suggest();
    input.disabled = false; input.placeholder = "Ask about Gabriela's services"; send.disabled = false; quick.hidden = false;
    open();
  }

  function open() {
    panel.hidden = false; launch.hidden = true; bub.setAttribute('aria-expanded', 'true');
    store.set('dot-teased');
    if (!openedOnce) { openedOnce = true; ping('open'); count('dot-open', 'Dot: opened'); }
    if (!started) {
      started = true;
      log.innerHTML = `<div class="dot-intro"><svg class="dot-c" viewBox="-7 -16 254 254" aria-hidden="true" focusable="false">${DOT}</svg><span class="dot-intro-t">Hi, I'm Dot</span><span class="dot-intro-s">Gabriela's assistant</span></div>`;
      replay(log.querySelector('.dot-intro .dot-c'), 'hello');
      setTimeout(() => add('I can tell you what Gabriela does and whether it fits your business. Pick a question or type your own.', 'bot'), rm() ? 0 : 500);
    }
    replay(head, 'hello');
    if (!touch()) input.focus({ preventScroll: true });
  }

  function close(back) {
    panel.hidden = true; launch.hidden = false; teaser.hidden = true; bub.setAttribute('aria-expanded', 'false');
    if (back !== false) bub.focus({ preventScroll: true });
  }

  /* three suggestions to start, then two at a time (the next ones not asked yet) so answers keep their room;
     when all are used, typing is the way */
  /* when Dot has just asked something, its quick replies (up to 4) take the place of the suggestions */
  function suggest(options) {
    const mine = Array.isArray(options) ? options.filter(o => typeof o === 'string' && o.trim()).slice(0, 4) : [];
    const next = mine.length ? mine : ORDER.filter(q => !askedQ.has(q)).slice(0, turns ? 2 : 3);
    quick.innerHTML = next.map(q => `<button type="button">${esc(q)}</button>`).join('');
    quick.hidden = !next.length || ended;
  }
  suggest();
  quick.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ask(b.textContent); });
  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 120) + 'px'; };
  form.addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; grow(); ask(v); });
  input.addEventListener('input', grow);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !touch()) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true })); }
  });
  /* question cards and "Ask Dot" links: open Dot on that topic. Nothing is sent for the visitor:
     Dot names the topic and offers the question as a button they can tap, or they type their own. */
  function openTopic(q) {
    const fresh = !started;
    open();
    const say = () => {
      add('You picked: "' + q + '" Tap it below to ask, or type your own question about it.', 'bot');
      suggest([q, 'How does it work?', 'How much does it cost?']);
    };
    if (fresh) setTimeout(say, rm() ? 0 : 900); else say();
    count('dot-topic', 'Dot: question card');
  }
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-dot-topic],[data-dot-open]');
    if (!t || t.closest('.dot-root')) return;
    e.preventDefault();
    const q = t.getAttribute('data-dot-topic');
    if (q) openTopic(q); else open();
  });
  /* phones: over the question cards (each one opens Dot anyway) the bubble and the back-to-top button step aside, so they never cover a card */
  const qcs = [...document.querySelectorAll('.qcards .qc')];
  if (qcs.length) {
    let qt = false;
    const away = () => { qt = false;
      const row = qcs[0].parentElement; const on = getComputedStyle(row).display === 'flex' && panel.hidden && qcs.some(c => { const r = c.getBoundingClientRect(); return r.top < innerHeight - 8 && r.bottom > innerHeight - 100; });
      document.documentElement.classList.toggle('dot-away', on); };
    addEventListener('scroll', () => { if (!qt) { qt = true; requestAnimationFrame(away); } }, { passive: true });
    addEventListener('resize', away); away();
  }
  bub.addEventListener('click', open);
  $('dotTeaserOpen').addEventListener('click', open);
  $('dotTeaserX').addEventListener('click', () => { teaser.hidden = true; store.set('dot-teased'); bub.focus(); });
  $('dotClose').addEventListener('click', () => close());
  $('dotAgain').addEventListener('click', restart);
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });

  /* "Get in touch with Gabriela": counted, the chat closes, and the site's own contact form
     opens (the page scripts open it for any "Get in touch" link; without them it is a mailto link).
     Runs in the capture phase on window so it happens before the page's handler. */
  window.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('.dot-cta[href^="mailto:"]');
    if (!a) return;
    ping('contact'); count('dot-contact', 'Dot: contact clicked');
    if (document.getElementById('cmodal')) close(); /* focus goes back to the bubble when the form closes */
  }, true);

  /* one little hop when Dot first appears in a visit, then she stays still (none with "reduce motion") */
  const hopOnce = () => { if (panel.hidden && !store.get('dot-hopped')) { store.set('dot-hopped'); replay(bubDot, 'hello'); } };
  /* the greeting never covers the footer links, and closes itself after a few seconds */
  const foot = document.querySelector('.site-foot');
  const atFoot = () => !!foot && foot.getBoundingClientRect().top < innerHeight;
  if (foot && 'IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) teaser.hidden = true; })).observe(foot);
  let teaseHold = false;
  teaser.addEventListener('pointerenter', () => { teaseHold = true; });
  teaser.addEventListener('focusin', () => { teaseHold = true; });
  /* greet once the visitor has scrolled past the hero, so the bubble never sits on the hero cards */
  const heroEl = document.querySelector('.hero');
  const tease = () => {
    if (!panel.hidden || store.get('dot-teased')) return;
    hopOnce();
    if (atFoot()) return;
    teaser.hidden = false;
    setTimeout(() => { if (!teaseHold) teaser.hidden = true; }, 9000);
  };
  if (!store.get('dot-teased')) setTimeout(() => {
    if (!heroEl) { tease(); return; }
    const busy = [...document.querySelectorAll('.qcards,.flowbox,.xd,.plans .table,main .btn,main h2,main h3,.site-foot')];
    const clash = () => busy.some(e => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > innerHeight - 200 && r.right > innerWidth - 420; });
    const chk = () => { if (heroEl.getBoundingClientRect().bottom < innerHeight * .25 && !clash()) { removeEventListener('scroll', chk); tease(); addEventListener('scroll', () => { if (!teaser.hidden && clash()) teaser.hidden = true; }, { passive: true }); } };
    addEventListener('scroll', chk, { passive: true }); chk();
  }, 4000);
  else setTimeout(hopOnce, 1400);
})();
