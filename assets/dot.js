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
  const MAX_CHARS = 500, MAX_TURNS = 15, WAIT = 25000;
  /* Dot's buttons and texts follow the visitor's language: the browser's language at first, then the language the visitor writes in (the Worker says which) */
  const TX = {
    en: { book: 'Book a 20-minute call', tab: ' (opens in a new tab)', leadOr: 'Or send your details to Gabriela first', lead: 'Send my details to Gabriela', ask: 'Send this question to Gabriela', touch: 'Get in touch with Gabriela', checking: 'Dot is checking', ph: "Ask about Gabriela's services", label: 'Your question', send: 'Send', fine: 'Dot is an AI assistant and can make mistakes. Please keep personal and business details out of your messages.', priv: 'Privacy', ended: 'Chat ended', again: 'Start a new chat', long: 'Could you shorten that a little? I can read up to 500 characters at a time.', limit: "That's all I can answer for now. For anything else, email ", slow: 'Sorry, that took me too long. Please try again, or email EMAIL and Gabriela will reply within 2 working days.', down: "I can't answer right now. Please email EMAIL and Gabriela will reply within 2 working days.", hi: 'I can tell you what Gabriela does and whether it fits your business. Pick a question or type your own.', role: "Gabriela's assistant", hiname: "Hi, I'm Dot", sugg: 'Suggested replies', close: 'Close chat',
      lt: 'Send your details to Gabriela', ls: "She replies within 2 working days. Please don't include figures, client details or files.", ln: 'Your name', le: 'Email', lb: 'Business', lbs: '(name or type)', lq: 'What would you like to talk about?', opt: '(optional)', lc: "I agree to send these details, Dot's short summary of this chat and the messages I wrote to Gabriela, so she can reply.", lsend: 'Send to Gabriela', lno: 'Not now', sending: 'Sending...', add: 'Please add ', fn: 'your name', fe: 'a valid email', fb: 'your business', fc: 'your consent (tick the box)', efields: 'Please check your name, email and business.', elimit: "We've already received your details today. Gabriela will be in touch.", efail: "Sorry, that didn't go through. Please email ", nop: 'No problem. You can also email EMAIL any time.', thx: 'Thanks, NAME. Gabriela has your details. The next step is a 20-minute call: pick a time that suits you. Gabriela is in New Zealand (Pacific/Auckland) and the booking page shows times in your own time zone. Cal.com will email you a confirmation with links to reschedule or cancel.', thx2: 'Thanks, NAME. Gabriela has your details and will email you within 2 working days to arrange a 20-minute call.',
      order: ['What services does Gabriela offer?', 'Is this for my business?', 'Want a Dot for your business?', 'How do I start?', 'How much does it cost?', 'Can I see an example?', 'Which systems does she use?', 'How long does it take?', 'Is my data safe?'] },
    es: { book: 'Reservar una llamada de 20 minutos', tab: ' (se abre en otra pestaña)', leadOr: 'O enviarle tus datos a Gabriela primero', lead: 'Enviar mis datos a Gabriela', ask: 'Enviar esta pregunta a Gabriela', touch: 'Contactar a Gabriela', checking: 'Dot está revisando', ph: 'Escribe tu pregunta', label: 'Tu pregunta', send: 'Enviar', fine: 'Dot es un asistente con IA y puede equivocarse. No escribas datos personales ni de tu negocio en los mensajes.', priv: 'Privacidad', ended: 'Chat terminado', again: 'Empezar un chat nuevo', long: '¿Podrías acortarlo un poco? Puedo leer hasta 500 caracteres por mensaje.', limit: 'Hasta acá puedo responder por ahora. Para lo demás, escribe a ', slow: 'Perdón, tardé demasiado. Prueba otra vez o escribe a EMAIL y Gabriela responde dentro de 2 días hábiles.', down: 'Ahora no puedo responder. Escribe a EMAIL y Gabriela responde dentro de 2 días hábiles.', hi: 'Te cuento qué hace Gabriela y si le sirve a tu negocio. Elige una pregunta o escribe la tuya.', role: 'El asistente de Gabriela', hiname: 'Hola, soy Dot', sugg: 'Respuestas sugeridas', close: 'Cerrar el chat',
      lt: 'Enviarle tus datos a Gabriela', ls: 'Responde dentro de 2 días hábiles. No incluyas cifras, datos de clientes ni archivos.', ln: 'Tu nombre', le: 'Email', lb: 'Negocio', lbs: '(nombre o rubro)', lq: '¿De qué te gustaría hablar?', opt: '(opcional)', lc: 'Acepto enviar estos datos, un breve resumen de este chat hecho por Dot y los mensajes que escribí, para que Gabriela pueda responderme.', lsend: 'Enviar a Gabriela', lno: 'Ahora no', sending: 'Enviando...', add: 'Falta: ', fn: 'tu nombre', fe: 'un email válido', fb: 'tu negocio', fc: 'tu consentimiento (marca la casilla)', efields: 'Revisa tu nombre, email y negocio.', elimit: 'Ya recibimos tus datos hoy. Gabriela se va a comunicar contigo.', efail: 'Perdón, no se pudo enviar. Escribe a ', nop: 'No hay problema. También puedes escribir a EMAIL cuando quieras.', thx: 'Gracias, NAME. Gabriela ya tiene tus datos. El próximo paso es una llamada de 20 minutos: elige el horario que te quede mejor. Gabriela está en Nueva Zelanda y la página de reservas muestra los horarios en tu zona horaria. Cal.com te enviará una confirmación con enlaces para cambiar o cancelar.', thx2: 'Gracias, NAME. Gabriela ya tiene tus datos y te escribirá dentro de 2 días hábiles para coordinar una llamada de 20 minutos.',
      order: ['¿Qué servicios ofrece Gabriela?', '¿Sirve para mi negocio?', '¿Quieres un Dot para tu negocio?', '¿Cómo empiezo?', '¿Cuánto cuesta?', '¿Atiende en español?', '¿Tienes un ejemplo?', '¿Mis datos están seguros?'] },
    pt: { book: 'Agendar uma chamada de 20 minutos', tab: ' (abre em outra aba)', leadOr: 'Ou enviar seus dados para a Gabriela antes', lead: 'Enviar meus dados para a Gabriela', ask: 'Enviar esta pergunta para a Gabriela', touch: 'Falar com a Gabriela', checking: 'Dot está verificando', ph: 'Escreva sua pergunta', label: 'Sua pergunta', send: 'Enviar', fine: 'Dot é um assistente com IA e pode errar. Não escreva dados pessoais nem do seu negócio nas mensagens.', priv: 'Privacidade', ended: 'Chat encerrado', again: 'Começar um novo chat', long: 'Pode encurtar um pouco? Consigo ler até 500 caracteres por mensagem.', limit: 'Por enquanto é tudo o que posso responder. Para o resto, escreva para ', slow: 'Desculpe, demorei demais. Tente de novo ou escreva para EMAIL e a Gabriela responde em até 2 dias úteis.', down: 'Agora não consigo responder. Escreva para EMAIL e a Gabriela responde em até 2 dias úteis.', hi: 'Posso contar o que a Gabriela faz e se serve para o seu negócio. Escolha uma pergunta ou escreva a sua.', role: 'O assistente da Gabriela', hiname: 'Olá, sou o Dot', sugg: 'Respostas sugeridas', close: 'Fechar o chat',
      lt: 'Enviar seus dados para a Gabriela', ls: 'Ela responde em até 2 dias úteis. Não inclua números, dados de clientes nem arquivos.', ln: 'Seu nome', le: 'Email', lb: 'Negócio', lbs: '(nome ou tipo)', lq: 'Sobre o que você gostaria de falar?', opt: '(opcional)', lc: 'Concordo em enviar estes dados, um breve resumo deste chat feito pelo Dot e as mensagens que escrevi, para que a Gabriela possa responder.', lsend: 'Enviar para a Gabriela', lno: 'Agora não', sending: 'Enviando...', add: 'Falta: ', fn: 'seu nome', fe: 'um email válido', fb: 'seu negócio', fc: 'seu consentimento (marque a caixa)', efields: 'Confira seu nome, email e negócio.', elimit: 'Já recebemos seus dados hoje. A Gabriela vai entrar em contato.', efail: 'Desculpe, não foi possível enviar. Escreva para ', nop: 'Sem problema. Você também pode escrever para EMAIL quando quiser.', thx: 'Obrigado, NAME. A Gabriela já tem seus dados. O próximo passo é uma chamada de 20 minutos: escolha o horário que preferir. A Gabriela está na Nova Zelândia e a página de agendamento mostra os horários no seu fuso. O Cal.com vai enviar uma confirmação com links para remarcar ou cancelar.', thx2: 'Obrigado, NAME. A Gabriela já tem seus dados e vai escrever em até 2 dias úteis para combinar uma chamada de 20 minutos.',
      order: ['Que serviços a Gabriela oferece?', 'Serve para o meu negócio?', 'Quer um Dot para o seu negócio?', 'Como começo?', 'Quanto custa?', 'Tem um exemplo?', 'Meus dados estão seguros?'] }
  };
  let L = /^(es|pt)/i.test(navigator.language || '') ? navigator.language.slice(0, 2).toLowerCase() : 'en';
  const T = k => (TX[L] && TX[L][k]) || TX.en[k];
  const TE = k => T(k).replace('EMAIL', EMAIL);
  /* Dot "works" for at least one full chart animation, so the magic can be seen (shorter with reduced motion) */
  const MIN_WORK = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? 1200 : 2700);
  
  /* phones and tablets: Enter adds a new line and the arrow sends; with a mouse and keyboard, Enter sends */
  const touch = () => matchMedia('(pointer: coarse)').matches;
  
  const rm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* the stylesheet sits next to this file */
  const me = document.currentScript && document.currentScript.src;
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = me ? me.replace(/dot\.js(\?.*)?$/, 'dot.css$1') : '/assets/dot.css';
  document.head.appendChild(css);

  /* Perch Dot: a sky-blue ball sitting on the three bars of the logo */
  /* Dot is a set of images (WebP, PNG fallback) in assets/dot/, next to this file; the "working" magic is a light SVG layer on top */
  const ASSET = me ? me.replace(/dot\.js(\?.*)?$/, 'dot/') : '/assets/dot/';
  const pic = (n, w, cls) => `<picture${cls ? ` class="${cls}"` : ''}><source type="image/webp" srcset="${ASSET}${n}.webp"><img src="${ASSET}${n}.png" alt="" width="${w}" height="${w}" decoding="async" draggable="false"></picture>`;
  /* Dot's clips were generated with the Meta Model API (Muse Video 2) from one start image and are used exactly as downloaded: no trimming, re-encoding or background changes (prompts, video IDs and SHA-256 hashes are kept in a private clip record).
     Idle: 5-second loop (breathing, a blink, a glance) on top of the start image. With "reduce motion" only the still image shows */
  const IDLEVID = `<video class="n-vid" muted playsinline autoplay preload="auto" aria-hidden="true" tabindex="-1" disablepictureinpicture poster="${ASSET}dot-api-start-crema.webp"><source src="${ASSET}dot-api-idle.mp4" type="video/mp4"></video>`;
  /* Hello: a 4-second clip from the same still image (lifts the arm, waves twice, back to rest), played on top and then hidden */
  const WAVEVID = `<video class="n-wv" muted playsinline preload="auto" aria-hidden="true" tabindex="-1" disablepictureinpicture><source src="${ASSET}dot-api-wave.mp4" type="video/mp4"></video>`;
  /* Searching (header only): a 5-second clip where he looks through a magnifying glass and puts it away, while his antenna lights up */
  const LUPAVID = `<video class="n-lupa" muted loop playsinline preload="auto" aria-hidden="true" tabindex="-1" disablepictureinpicture><source src="${ASSET}dot-api-lupa.mp4" type="video/mp4"></video>`;
  document.addEventListener('ended', e => { const v = e.target; if (v && v.classList && v.classList.contains('n-vid')) { try { v.currentTime = 0.5; } catch (x) {} v.play().catch(() => {}); } }, true); /* idle loops from 0.5 s: its first half second has a brighter antenna; the MP4 itself is not edited */
  const RIG = (lupa) => `<span class="d-new">${pic('dot-api-start-crema', 96, 'n-idle')}${IDLEVID}${WAVEVID}${lupa ? LUPAVID : ''}<i class="n-glow" aria-hidden="true"></i></span>`;
  const STAR = (x, y, r, c, k) => `<path class="fx-star fx-s${k}" d="M${x} ${y - r} Q${x + r * .18} ${y - r * .18} ${x + r} ${y} Q${x + r * .18} ${y + r * .18} ${x} ${y + r} Q${x - r * .18} ${y + r * .18} ${x - r} ${y} Q${x - r * .18} ${y - r * .18} ${x} ${y - r}Z" fill="${c}"/>`;
  const MAGIC = `<svg class="d-fx" viewBox="75 75 874 874" aria-hidden="true" focusable="false">
<circle class="fx-glow" cx="464" cy="116" r="78" fill="url(#dotfx-glow)"/>
<g transform="matrix(1.73 .18 -.32 1.96 714 436)">
<rect x="2" y="2" width="92" height="95" rx="5" fill="#eeeeea"/>
<rect class="fx-bar fx-b1" x="12" y="66" width="14" height="22" rx="2.5" fill="#1a4a82"/>
<rect class="fx-bar fx-b2" x="33" y="53" width="14" height="35" rx="2.5" fill="#2e6fb0"/>
<rect class="fx-bar fx-b3" x="54" y="43" width="14" height="45" rx="2.5" fill="#3d8fd6"/>
<rect class="fx-bar fx-b4" x="74" y="30" width="14" height="58" rx="2.5" fill="#2fb9ad"/>
<polyline class="fx-arrow" points="10,52 38,40 52,44 84,14" pathLength="1" fill="none" stroke="#2fb9ad" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<path class="fx-head" d="M75 13.5 L85 13 L83.5 23" fill="none" stroke="#2fb9ad" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
<circle class="fx-flash" cx="84.5" cy="14" r="17" fill="url(#dotfx-flash)"/>
</g>
${STAR(640, 395, 52, '#4fd8cc', 1)}${STAR(915, 400, 40, '#7fd5ff', 2)}${STAR(915, 760, 46, '#4fd8cc', 3)}${STAR(612, 700, 34, '#7fd5ff', 4)}${STAR(935, 585, 30, '#4fd8cc', 5)}
</svg>`;
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<radialGradient id="dotfx-glow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7fe8de" stop-opacity=".85"/><stop offset=".45" stop-color="#4fd8cc" stop-opacity=".45"/><stop offset="1" stop-color="#4fd8cc" stop-opacity="0"/></radialGradient>
<radialGradient id="dotfx-flash" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#bff4ee" stop-opacity=".8"/><stop offset="1" stop-color="#4fd8cc" stop-opacity="0"/></radialGradient>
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
  const LEAD_Q = new Set(['How do I start?', 'How much does it cost?', '¿Cómo empiezo?', '¿Cuánto cuesta?', 'Como começo?', 'Quanto custa?']);
  const QUICK = {
    'Want a Dot for your business?': ["Dot is the first assistant from VioPop, Gabriela's studio for friendly AI assistants for small businesses. Yours gets its own name, character, colours and voice, and is added to the website you already have.", true, null, null, true],
    'What services does Gabriela offer?': ["Gabriela offers three plans, each at a fixed price confirmed in writing: a One-off Snapshot Report (the place to start), a Quarterly Check-in, and a Quarterly Growth Dashboard in Power BI. All of them turn the numbers you already have into a dashboard and a plain-English summary of what to do next.", false],
    'Is this for my business?': ["If you have sales records, invoices or spreadsheets you never get time to look at, it probably is. Gabriela works with small businesses across New Zealand. What kind of business do you run?", false, null, ['Café or restaurant', 'Shop or online store', 'Trades or services', 'Something else']],
    'How do I start?': ["Email Gabriela at " + EMAIL + ", or use the contact form, and tell her what you need. She replies within 2 working days with the plan that fits and her service catalogue.", true],
    'How much does it cost?': ["Snapshot Report from NZ$1,450. Quarterly Check-in from NZ$395 a month (if you've already done a Snapshot, it's credited). Growth Dashboard from NZ$595 a month plus setup from NZ$1,450. Prices are in NZD, with no GST added. Your final price is fixed and confirmed in writing before work starts, based on the size of your business, your data sources and how much history you have. To get yours, email " + EMAIL + " to arrange a 20-minute call with Gabriela.", true],
    'Which systems does she use?': ["Xero, MYOB, QuickBooks, Shopify, Square, Lightspeed, Unleashed, Cin7, Excel, Google Sheets, Power BI, CSV exports and bank statements. You don't need Xero, and there's no new software to install.", false],
    'How long does it take?': ["About 2 weeks once all your data is in: first findings within a week and the final dashboard within 2 weeks (the Growth Dashboard can take up to 4). Then a walkthrough call, and a check-in 30 days later.", false],
    'Is my data safe?': ["Yes. Your files are shared through a private OneDrive folder with two-step verification and worked on an encrypted laptop, by Gabriela only. AI is never used with client data, and everything is deleted within 30 days of the project ending.", false],
    'Can I see an example?': ["Yes. For Litchfields Grain, a family-run maize company in Te Puke, Gabriela combined three sets of records into one dashboard. It showed which products bring most of the sales and that price is their main lever.", false, { href: CASE, text: 'Read the case study' }]
  };
  const ORDER = () => T('order');

  const root = document.createElement('div');
  root.className = 'dot-root';
  root.innerHTML = DEFS + `
<div class="dot-launch" id="dotLaunch">
  <div class="dot-teaser" id="dotTeaser" hidden>
    <button type="button" class="dot-teaser-open" id="dotTeaserOpen">Hi! I'm <b>Dot</b> 👋 Got a question about your numbers?</button>
    <button type="button" class="dot-teaser-x" id="dotTeaserX" aria-label="Hide this message">${ICON.x}</button>
  </div>
  <button type="button" class="dot-bub" id="dotBub" aria-expanded="false" aria-controls="dotPanel" aria-label="Chat with Dot, Gabriela's assistant"><span class="dot-c dot-img dot-rig" aria-hidden="true">${RIG()}</span></button>
</div>
<section class="dot-panel" id="dotPanel" role="dialog" aria-labelledby="dotName" hidden>
  <div class="dot-head">
    <div class="dot-av"><span class="dot-c dot-img dot-rig" id="dotHead" aria-hidden="true">${RIG(true)}</span></div>
    <div><h2 class="dot-name" id="dotName">${T('hiname')}</h2><span class="dot-status" id="dotStatus">${T('role')}</span></div>
    <div class="dot-hbtns">
      <button type="button" class="dot-ibtn" id="dotAgain" aria-label="${T('again')}" title="${T('again')}">${ICON.again}</button>
      <button type="button" class="dot-ibtn" id="dotClose" aria-label="${T('close')}" title="${T('close')}">${ICON.x}</button>
    </div>
  </div>
  <div class="dot-log" id="dotLog" role="log" aria-live="polite"></div>
  <div class="dot-quick" id="dotQuick" role="group" aria-label="${T('sugg')}"></div>
  <form class="dot-form" id="dotForm">
    <label for="dotIn" class="dot-sr">${T('label')}</label>
    <textarea class="dot-in" id="dotIn" rows="1" placeholder="${T('ph')}" autocomplete="off" maxlength="${MAX_CHARS}"></textarea>
    <button class="dot-send" id="dotSend" type="submit" aria-label="${T('send')}">${ICON.send}</button>
  </form>
  <p class="dot-fine" id="dotFine">${T('fine')} <a href="/privacy/#dot">${T('priv')}</a></p>
</section>`;
  document.body.appendChild(root);
  /* some phones refuse to play videos on their own (iPhone in Low Power Mode, data saver): then Dot stays on his still image
     instead of showing a play button */
  const tryPlay = v => {
    if (!v || rm()) return;
    const r = v.closest('.dot-rig');
    v.addEventListener('playing', () => { if (r) r.classList.remove('still'); });
    /* only a real refusal (NotAllowedError) means the phone blocks video; an interrupted start (AbortError while loading) is normal */
    const go = () => { if (!v.paused) return; const p = v.play(); if (p && p.catch) p.catch(e => { if (e && e.name === 'NotAllowedError' && r) r.classList.add('still'); }); };
    if (v.readyState >= 2) go(); else v.addEventListener('canplay', go, { once: true });
  };
  root.querySelectorAll('video.n-vid').forEach(tryPlay);
  /* if the phone blocked the clips, the visitor's first tap is allowed to start them: idle starts for good, the other clips
     are started and paused at once so later plays (wave, search) are allowed too. Nothing happens if the clips already play */
  const unlock = () => {
    if (rm() || !root.querySelector('.dot-rig.still')) return;
    ['touchend', 'click', 'keydown'].forEach(ev => document.removeEventListener(ev, unlock, true));
    root.querySelectorAll('.dot-rig video').forEach(v => {
      const r = v.closest('.dot-rig'), keep = v.classList.contains('n-vid');
      const p = v.play();
      if (p && p.then) p.then(() => { if (!keep) { v.pause(); try { v.currentTime = 0; } catch (e) {} } if (r) r.classList.remove('still'); }).catch(() => {});
    });
  };
  ['touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlock, true));

  const $ = id => document.getElementById(id);
  const launch = $('dotLaunch'), bub = $('dotBub'), teaser = $('dotTeaser'), panel = $('dotPanel'), log = $('dotLog'),
        quick = $('dotQuick'), form = $('dotForm'), input = $('dotIn'), send = $('dotSend'), head = $('dotHead');
  const bubDot = bub.querySelector('.dot-c');

  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const linkify = t => esc(t).replace(/hello@gabrielaolivera\.nz/g, `<a href="mailto:${EMAIL}">${EMAIL}</a>`);
  /* the hello clip starts when the idle loop is back at its first frame, so a blink is never cut and the two clips meet on the same pose */
  const helloWait = el => {
    const iv = el && el.querySelector && el.querySelector('.n-vid');
    if (!iv || rm() || iv.paused || !iv.duration) return 0;
    return Math.max(0, (iv.duration - iv.currentTime) * 1000 - 40);
  };
  const waveClip = el => {
    if (el._waveT) return;
    const wait = helloWait(el);
    el._waveT = setTimeout(() => { el._waveT = 0; waveNow(el); }, wait);
  };
  const waveNow = el => {
    const v = el.querySelector('.n-wv'); if (!v) return;
    v.onended = () => el.classList.remove('waving');
    try { v.currentTime = 0; } catch (e) {}
    const p = v.play(); el.classList.add('waving');
    if (p && p.catch) p.catch(() => el.classList.remove('waving'));
  };
  const replay = (el, c) => { if (!el || rm()) return; if (c === 'hello' && el.classList.contains('dot-rig')) { waveClip(el); return; } if (el.classList.contains('dot-rig')) return; el.classList.remove(c); void el.getBoundingClientRect(); el.classList.add(c); };
  /* where the chat stays anchored: the bottom, the start of a long answer, or wherever the visitor scrolled to.
     Re-applied whenever the log changes size (the suggestion chips below it can add a row after an answer arrives) */
  let pin = 'bottom', pinEl = null;
  const place = () => {
    if (pin === 'bottom') log.scrollTop = log.scrollHeight;
    else if (pin === 'answer' && pinEl) {
      /* everything after the answer fits: show it all; if not, at least the answer with its thumbs; if not, the answer's first line */
      const r = pinEl.nextElementSibling && pinEl.nextElementSibling.classList.contains('dot-rate') ? pinEl.nextElementSibling : pinEl;
      const endR = r.offsetTop + r.offsetHeight + 16;
      if (log.scrollHeight - pinEl.offsetTop + 12 <= log.clientHeight) log.scrollTop = log.scrollHeight;
      else if (endR - pinEl.offsetTop + 12 <= log.clientHeight) log.scrollTop = endR - log.clientHeight;
      else log.scrollTop = Math.max(0, pinEl.offsetTop - 12);
    }
  };
  const scroll = () => { pin = 'bottom'; place(); };
  ['wheel', 'touchstart', 'keydown'].forEach(ev => log.addEventListener(ev, () => { pin = 'user'; }, { passive: true }));
  if (window.ResizeObserver) new ResizeObserver(place).observe(log);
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
      (o.book ? `<br><a class="dot-cta dot-book" href="${esc(bookHref())}" target="_blank" rel="noopener">${T('book')}<span class="dot-sr">${T('tab')}</span></a>` : '') +
      (o.lead ? (o.book ? `<br><button type="button" class="dot-link dot-leadbtn">${T('leadOr')}</button>` : `<br><button type="button" class="dot-cta dot-leadbtn">${T('lead')}</button>`) : '') +
      (o.ask ? `<br><button type="button" class="dot-cta dot-askbtn">${T('ask')}</button>` : '') +
      (!o.book && !o.lead && !o.ask && cta ? `<br><a class="dot-cta" href="mailto:${EMAIL}">${T('touch')}</a>` : '');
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
    /* an answer shows whole with its thumbs when it fits; a longer one opens at its first line */
    if (who !== 'me') { pin = 'answer'; pinEl = d; place(); } else scroll();
  }

  let askedQ = new Set(), hist = [], turns = 0, busy = false, ended = false, started = false, openedOnce = false, asked = false;
  /* what the visitor has told Dot so far (kind of business, systems, question...), never names or contact details;
     sent back with each question so Dot doesn't ask twice, and used to fill in the form */
  let replyN = 0, lastOffer = -9, langNoted = false;
  let known = {}, offered = false, leadSent = false, booking = 'https://cal.com/gabrielaolivera/intro', counted = {};
  /* the booking page comes from the Worker (BOOKING_URL); only a Cal.com page is accepted */
  const okBooking = u => typeof u === 'string' && /^https:\/\/cal\.com\/[\w-]+\/[\w-]+$/.test(u);
  /* only a non-personal tag travels in the link, so Gabriela can count bookings that came from Dot */
  function bookHref() {
    if (!booking) return 'mailto:' + EMAIL;
    return booking + '?' + new URLSearchParams({ 'metadata[source]': 'dot' }).toString();
  }
  /* the visitor chose to send the question Dot couldn't answer: only that question goes, by email */
  async function sendAsk(btn, a) {
    btn.disabled = true; btn.textContent = T('sending');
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
      const lv = el.querySelector('.n-lupa');
      if (on) {
        if (rm()) return;
        el.classList.add('work');
        if (lv) {
          /* start with the magnifying glass already coming up, so even a quick answer shows it */
          lv.loop = true; lv.onended = null;
          if (!el.classList.contains('lupa')) { try { lv.currentTime = 0.3; } catch (e) {} }
          el.classList.add('lupa');
          const p = lv.play(); if (p && p.catch) p.catch(() => el.classList.remove('lupa'));
        }
      } else {
        el.classList.remove('work'); /* the light goes off when the answer is in */
        if (lv && el.classList.contains('lupa')) { lv.loop = false; lv.onended = () => { el.classList.remove('lupa'); lv.onended = null; }; } /* he finishes putting the glass away, then back to the calm loop */
      }
    });
  }
  function setBusy(on) { busy = on; send.disabled = on; quick.querySelectorAll('button').forEach(b => { b.disabled = on; }); }

  async function think(q) {
    if (QUICK[q] && L === 'en') return { reply: QUICK[q][0], cta: QUICK[q][1], link: QUICK[q][2], options: QUICK[q][3], offer_call: !!QUICK[q][4], flag: 'none' };
    /* never leave the visitor waiting: after 25 seconds Dot apologises and points to email */
    const ctl = window.AbortController ? new AbortController() : null;
    const timer = setTimeout(() => ctl && ctl.abort(), WAIT);
    try {
      const r = await fetch(API + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: hist.concat([{ role: 'user', content: q }]), known }), signal: ctl ? ctl.signal : undefined });
      const j = await r.json();
      if (!j || typeof j.reply !== 'string') throw 0;
      return j;
    } catch (e) { return { reply: e && e.name === 'AbortError' ? TE('slow') : TE('down'), cta: true, flag: 'none' }; }
    finally { clearTimeout(timer); }
  }

  async function ask(q) {
    q = (q || '').trim();
    if (busy || ended || !q) return;
    if (q.length > MAX_CHARS) { add(T('long'), 'bot'); return; }
    if (turns >= MAX_TURNS) { add(T('limit') + EMAIL + '.', 'bot', true); return; }
    turns++; setBusy(true); add(q, 'me'); setWork(true);
    if (!asked) { asked = true; count('dot-question', 'Dot: first question'); }
    const ty = document.createElement('div');
    ty.className = 'dot-msg dot-bot dot-typing';
    /* while Dot works he holds his chart: the antenna glows, sparkles appear, the bars rise and the arrow draws itself */
    /* while the answer is on its way, Dot juggles three little charts (a 5-second clip that starts and ends on his still pose, so it repeats without a jump) */
    ty.innerHTML = `<span class="dot-c dot-img dot-rig dot-juggle" aria-hidden="true"><span class="d-new">${pic('dot-api-start-celeste', 96, 'n-idle')}<video class="n-jug" muted loop playsinline autoplay preload="auto" aria-hidden="true" tabindex="-1" disablepictureinpicture><source src="${ASSET}dot-api-juggle.mp4" type="video/mp4"></video></span></span><span class="dot-typing-t">${T('checking')} <i aria-hidden="true"></i><i aria-hidden="true"></i><i aria-hidden="true"></i></span>`;
    { const jv = ty.querySelector('.n-jug'); if (jv) { jv.playbackRate = 1; const go = () => { try { jv.currentTime = 0.6; } catch (e) {} }; if (jv.readyState >= 1) go(); else jv.addEventListener('loadedmetadata', go, { once: true }); } }
    log.appendChild(ty); scroll(); tryPlay(ty.querySelector('.n-jug'));
    const t0 = Date.now();
    const r = await think(q);
    const wait = MIN_WORK() - (Date.now() - t0);
    if (wait > 0) await new Promise(x => setTimeout(x, wait));
    if (QUICK[q]) askedQ.add(q);
    if (r.lang && TX[r.lang] && r.lang !== L) { L = r.lang; relabel(); }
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
    /* the booking buttons don't follow every reply: after they show, the next two replies go without them
       (the earlier ones stay in the chat), unless the visitor asks about a call, prices or getting started */
    replyN++;
    const askedCall = LEAD_Q.has(q) || known.intent === 'call' || /\b(call|book|meet|talk|price|prices|cost|quote|start|llamada|reservar|hablar|precio|cuesta|empezar|chamada|agendar|preço|custa|começar)\b/i.test(q);
    if (offer && !askedCall && replyN - lastOffer < 3) offer = null;
    if (offer) lastOffer = replyN;
    if (r.ask && r.flag !== 'end') offer = Object.assign(offer || {}, { ask: { q, ticket: r.ask } });
    if (offer) log.querySelectorAll('.dot-leadbtn,.dot-book').forEach(b => { if (b.previousElementSibling && b.previousElementSibling.tagName === 'BR') b.previousElementSibling.remove(); b.remove(); }); /* only the newest offer stays */
    ty.remove(); setWork(false); suggest(r.options); add(r.reply, 'bot', !!r.cta, r.link, true, offer);
    /* a visitor writing in another language is told once that Gabriela works in English and Spanish (shown by the page, so it never depends on the model) */
    if (typeof r.lang === 'string' && r.lang !== 'en' && r.lang !== 'es' && !langNoted) {
      langNoted = true;
      const n = document.createElement('p'); n.className = 'dot-langnote';
      n.textContent = r.lang === 'pt' ? 'A Gabriela trabalha em inglês e espanhol (chamadas, e-mails e relatórios).' : 'Gabriela works in English and Spanish (calls, emails and reports). Gabriela trabaja en inglés y español.';
      log.appendChild(n); place();
    }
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
    f.innerHTML = `<p class="dot-lead-t" id="dotLeadT" tabindex="-1">${T('lt')}</p>
<p class="dot-lead-s">${T('ls')}</p>
<label for="dotLn">${T('ln')}</label><input id="dotLn" name="name" autocomplete="name" maxlength="80" required>
<label for="dotLe">${T('le')}</label><input id="dotLe" name="email" type="email" autocomplete="email" inputmode="email" maxlength="120" required>
<label for="dotLb">${T('lb')} <span>${T('lbs')}</span></label><input id="dotLb" name="business" autocomplete="organization" maxlength="80" required>
<label for="dotLt">${T('lq')} <span>${T('opt')}</span></label><textarea id="dotLt" name="topic" rows="2" maxlength="300"></textarea>
<div class="dot-hp" aria-hidden="true"><label for="dotLw">Leave this empty</label><input id="dotLw" name="website" tabindex="-1" autocomplete="off"></div>
<div class="dot-ok"><input id="dotLc" name="consent" type="checkbox" required><label for="dotLc">${T('lc')} <a href="/privacy/#dot">${T('priv')}</a></label></div>
<p class="dot-err" id="dotLerr" role="alert"></p>
<div class="dot-lead-b"><button type="submit" class="dot-cta">${T('lsend')}</button><button type="button" class="dot-lead-x">${T('lno')}</button></div>`;
    log.appendChild(f); quick.hidden = true; chatBox(false); /* the form gets the room */
    f.elements.business.value = known.business || '';
    f.elements.topic.value = known.question || '';
    const err = f.querySelector('.dot-err');
    f.querySelector('.dot-lead-x').addEventListener('click', () => { f.remove(); chatBox(true); suggest(); add(TE('nop'), 'bot', false, null, false, { lead: !leadSent, book: offered && !!booking }); input.focus({ preventScroll: true }); });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const el = k => f.elements[k], v = k => el(k).value.trim();
      const bad = [];
      f.querySelectorAll('input,textarea').forEach(x => x.removeAttribute('aria-invalid'));
      if (!v('name')) bad.push(['name', T('fn')]);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) bad.push(['email', T('fe')]);
      if (!v('business')) bad.push(['business', T('fb')]);
      if (!el('consent').checked) bad.push(['consent', T('fc')]);
      if (bad.length) {
        bad.forEach(([k]) => el(k).setAttribute('aria-invalid', 'true'));
        err.textContent = T('add') + bad.map(b => b[1]).join(', ') + '.';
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
        if (booking) add(T('thx').replace('NAME', v('name')), 'bot', false, null, false, { book: true });
        else add(T('thx2').replace('NAME', v('name')), 'bot');
        log.lastElementChild.setAttribute('tabindex', '-1'); log.lastElementChild.focus({ preventScroll: true });
      } else {
        btn.disabled = false; btn.textContent = T('lsend');
        err.textContent = why === 'fields' ? T('efields') : why === 'limit' ? T('elimit') : T('efail') + EMAIL + '.';
      }
    });
    scroll(); f.querySelector('.dot-lead-t').focus({ preventScroll: true }); f.scrollIntoView({ block: 'start' });
  }

  function endChat() {
    ended = true; chatBox(true); input.disabled = true; input.placeholder = T('ended'); send.disabled = true; quick.hidden = true;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'dot-cta'; b.textContent = T('again');
    b.addEventListener('click', restart);
    log.appendChild(b); scroll(); b.focus();
  }

  function restart() {
    if (busy) return;
    hist = []; turns = 0; ended = false; started = false; askedQ = new Set(); known = {}; offered = false; leadSent = false; counted = {}; replyN = 0; lastOffer = -9; langNoted = false; chatBox(true); suggest();
    input.disabled = false; input.placeholder = T('ph'); send.disabled = false; quick.hidden = false;
    open();
  }

  function open() {
    panel.hidden = false; launch.hidden = true; bub.setAttribute('aria-expanded', 'true');
    store.set('dot-teased');
    if (!openedOnce) { openedOnce = true; ping('open'); count('dot-open', 'Dot: opened'); }
    if (!started) {
      started = true;
      log.innerHTML = ''; /* the header already says Hi, I'm Dot */
      setTimeout(() => add(T('hi'), 'bot'), rm() ? 0 : 500);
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
    const next = mine.length ? mine : ORDER().filter(q => !askedQ.has(q)).slice(0, turns ? 2 : 3);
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
  function relabel() {
    if (!input.disabled) input.placeholder = T('ph');
    send.setAttribute('aria-label', T('send')); $('dotStatus').textContent = T('role'); $('dotName').textContent = T('hiname');
    for (const [id, k] of [['dotAgain', 'again'], ['dotClose', 'close']]) { const e = $(id); if (e) { e.setAttribute('aria-label', T(k)); e.title = T(k); } }
    const ip = log.querySelector('.dot-intro-s'); if (ip) ip.textContent = T('role'); quick.setAttribute('aria-label', T('sugg'));
    const lab = root.querySelector('label[for=dotIn]'); if (lab) lab.textContent = T('label');
    const fine = $('dotFine'); if (fine) fine.innerHTML = esc(T('fine')) + ' <a href="/privacy/#dot">' + esc(T('priv')) + '</a>';
  }
  function openTopic(q) {
    const fresh = !started;
    open();
    const say = () => ask(q); /* the card's question is sent straight away */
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
  /* greet once per visit, as soon as the corner is clear (not over a button, a heading, the diagram, the cards or the plans) */
  const heroEl = document.querySelector('.hero');
  const tease = () => {
    if (!panel.hidden || store.get('dot-teased')) return;
    const wait = helloWait(bubDot);
    replay(bubDot, 'hello');
    if (atFoot()) return;
    setTimeout(() => { if (!panel.hidden) return; teaser.hidden = false; setTimeout(() => { if (!teaseHold) teaser.hidden = true; }, 5000); }, wait);
  };
  if (!store.get('dot-teased')) setTimeout(() => {
    if (!heroEl) { tease(); return; }
    const busy = [...document.querySelectorAll('.qcards,.flowbox,.xd,.plans .table,main .btn,main h2,main h3,.site-foot')];
    const clash = () => busy.some(e => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > innerHeight - 200 && r.right > innerWidth - 420; });
    const chk = () => { if (!clash()) { removeEventListener('scroll', chk); tease();  } };
    addEventListener('scroll', chk, { passive: true }); chk();
  }, 2500);
  else setTimeout(hopOnce, 1400); setInterval(() => { if (panel.hidden && !store.get('dot-teased') && !atFoot()) { const wait = helloWait(bubDot); replay(bubDot, 'hello'); setTimeout(() => { if (!panel.hidden) return; teaser.hidden = false; setTimeout(() => { if (!teaseHold) teaser.hidden = true; }, 5000); }, wait); } }, 45000); setInterval(() => { if (panel.hidden && teaser.hidden) { bubDot.classList.remove('hello'); replay(bubDot, 'look'); } }, 12000);
})();
