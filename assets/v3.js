/* v3.js: reveal on scroll, count-up numbers, process progress line. Respects reduced motion. */
(()=>{
  const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const els=document.querySelectorAll('.rv');
  if(rm||!('IntersectionObserver' in window)){els.forEach(e=>e.classList.add('in'));}
  else{
    const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:.18,rootMargin:'0px 0px -6% 0px'});
    els.forEach(e=>io.observe(e));
  }
  // count-up
  const fmt=(v,el)=>{const d=+el.dataset.dec||0,p=el.dataset.pre||'',s=el.dataset.suf||'';return p+v.toLocaleString('en-NZ',{minimumFractionDigits:d,maximumFractionDigits:d})+s;};
  const cio=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const el=e.target,to=+el.dataset.count;cio.unobserve(el);
    if(rm){el.textContent=fmt(to,el);return;}const t0=performance.now(),D=1400;
    const step=t=>{const k=Math.min(1,(t-t0)/D),v=to*(1-Math.pow(1-k,3));el.textContent=fmt(v,el);if(k<1)requestAnimationFrame(step);};requestAnimationFrame(step);}),{threshold:.6});
  document.querySelectorAll('[data-count]').forEach(e=>cio.observe(e));
  // process progress
  const proc=document.querySelector('.steps');
  if(proc){const st=[...proc.querySelectorAll('.step')];
    const upd=()=>{const r=proc.getBoundingClientRect(),vh=innerHeight;let p=(vh*.75-r.top)/(r.height+vh*.25);p=Math.max(0,Math.min(1,p));
      if(rm)p=1;proc.style.setProperty('--p',p);st.forEach((s,i)=>s.classList.toggle('on',p>=i/st.length));};
    addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);upd();}
})();
/* pipeline wires: connect nodes to the hub from their real positions */
(()=>{const box=document.querySelector('.flowbox');if(!box)return;const svg=box.querySelector('.wires');
  const src=[...box.querySelectorAll('.src .node')],out=[...box.querySelectorAll('.out .node')],hub=box.querySelector('.hub');
  const narrow=matchMedia('(max-width:860px)');
  const drawV=()=>{const b=box.getBoundingClientRect(),h=hub.getBoundingClientRect();svg.setAttribute('viewBox',`0 0 ${b.width} ${b.height}`);
    const hx=h.left-b.left+h.width/2,ht=h.top-b.top,hb=h.bottom-b.top;
    src.forEach((n,i)=>{const r=n.getBoundingClientRect(),x=r.left-b.left+r.width/2,y=r.bottom-b.top,m=(y+ht)/2;svg.querySelector('#w'+(i+1)).setAttribute('d',`M${x} ${y} C${x} ${m} ${hx} ${m} ${hx} ${ht}`);});
    out.forEach((n,i)=>{const r=n.getBoundingClientRect(),x=r.left-b.left+r.width/2,y=r.top-b.top,m=(hb+y)/2;svg.querySelector('#w'+(i+5)).setAttribute('d',`M${hx} ${hb} C${hx} ${m} ${x} ${m} ${x} ${y}`);});};
  const draw=()=>{if(narrow.matches)return drawV();const b=box.getBoundingClientRect(),h=hub.getBoundingClientRect();svg.setAttribute('viewBox',`0 0 ${b.width} ${b.height}`);
    const hl=h.left-b.left,hr=h.right-b.left,hy=h.top-b.top+h.height/2;
    src.forEach((n,i)=>{const r=n.getBoundingClientRect(),x=r.right-b.left,y=r.top-b.top+r.height/2,m=(x+hl)/2;svg.querySelector('#w'+(i+1)).setAttribute('d',`M${x} ${y} C${m} ${y} ${m} ${hy} ${hl} ${hy}`);});
    out.forEach((n,i)=>{const r=n.getBoundingClientRect(),x=r.left-b.left,y=r.top-b.top+r.height/2,m=(x+hr)/2;svg.querySelector('#w'+(i+5)).setAttribute('d',`M${hr} ${hy} C${m} ${hy} ${m} ${y} ${x} ${y}`);});};
  draw();addEventListener('resize',draw);document.fonts&&document.fonts.ready.then(draw);})();
/* header border on scroll + contact modal (pages without site.js) */
(()=>{const top=document.querySelector('.top');if(top){const f=()=>top.classList.toggle('scrolled',scrollY>20);addEventListener('scroll',f,{passive:true});f();}
  const cm=document.getElementById('cmodal');if(!cm||window.__siteJs)return;
  const form=document.getElementById('cmForm'),note=document.getElementById('cmNote'),send=form.querySelector('button[type="submit"]'),mbox=cm.querySelector('.mbox'),title=document.getElementById('cmTitle'),sub=mbox.querySelector('.msub'),t0=title.textContent,s0=sub.textContent;let last=null;
  const done=document.createElement('div');done.className='mdone';done.innerHTML='<button class="btn" type="button">Close</button>';mbox.appendChild(done);
  const open=()=>{last=document.activeElement;mbox.classList.remove('sent');title.textContent=t0;sub.textContent=s0;note.className='mnote';note.textContent='';cm.removeAttribute('inert');cm.classList.add('open');cm.setAttribute('aria-hidden','false');document.documentElement.style.overflow='hidden';setTimeout(()=>document.getElementById('cmName').focus(),60);};
  const close=()=>{cm.classList.remove('open');cm.setAttribute('aria-hidden','true');cm.setAttribute('inert','');document.documentElement.style.overflow='';if(last)last.focus();};
  document.getElementById('cmClose').addEventListener('click',close);done.querySelector('button').addEventListener('click',close);
  cm.addEventListener('click',e=>{if(e.target===cm)close();});cm.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  form.addEventListener('submit',e=>{if(!window.fetch)return;e.preventDefault();send.disabled=true;note.textContent='Sending…';note.className='mnote on';
    fetch(form.action,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}}).then(r=>{if(!r.ok)throw 0;form.reset();mbox.classList.add('sent');title.textContent='Message sent';sub.textContent="Thanks for getting in touch. I'll reply within 2 working days.";note.className='mnote';})
    .catch(()=>{note.textContent="Sorry, that didn't send. Please email me at hello@gabrielaolivera.nz.";note.className='mnote on err';}).finally(()=>{send.disabled=false;});});
  document.addEventListener('click',e=>{const a=e.target.closest('a');if(!a||a.closest('[data-dot-open],[data-dot-topic]'))return;const t=a.textContent.trim();if(/^(Get in touch|Ask me|Got a different question)/.test(t)||(a.classList.contains('cta')&&location.pathname==='/'&&!/cal\.com/.test(a.href))){e.preventDefault();open();}},true);
})();
/* header goes dark over dark sections (home + case study) */
(()=>{const top=document.querySelector('.top');if(!top||window.__siteJs)return;
  const dk=[...document.querySelectorAll('.proc,.close,.csnums,.site-foot')];
  const f=()=>{const y=top.offsetHeight/2;top.classList.toggle('dark',dk.some(s=>{const r=s.getBoundingClientRect();return r.top<=y&&r.bottom>y;}));};
  addEventListener('scroll',f,{passive:true});addEventListener('resize',f);f();})();
/* The MailerLite form injects an h4 after the section's h2; announce it as level 3 (we don't control its markup). */
(()=>{const host=document.querySelector('.ml-embedded');if(!host)return;
  const fix=()=>host.querySelectorAll('.ml-form-embedContent > h4').forEach(h=>h.setAttribute('aria-level','3'));
  fix();new MutationObserver(fix).observe(host,{childList:true,subtree:true});})();
/* back to top, with a ring that fills as you read (pages without site.js) */
(()=>{const b=document.getElementById('totop'),ring=document.getElementById('totopRing');if(!b||window.__siteJs)return;
  const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  b.addEventListener('click',()=>scrollTo({top:0,behavior:rm?'auto':'smooth'}));
  const f=()=>{const y=scrollY,max=Math.max(1,document.documentElement.scrollHeight-innerHeight);b.classList.toggle('show',y>600);ring&&ring.setAttribute('stroke-dashoffset',(213.6*(1-Math.min(1,y/max))).toFixed(1));};
  addEventListener('scroll',f,{passive:true});f();})();
/* carousels on phones: previous/next buttons and a "1 / 3" counter; all cards stay in the page for screen readers */
(()=>{document.querySelectorAll('[data-carousel]').forEach(c=>{
  const items=[...c.children],n=items.length;c.setAttribute('aria-roledescription','carousel');c.tabIndex=0;
  const ctl=document.createElement('div');ctl.className='cctl';
  ctl.innerHTML='<button type="button" aria-label="Previous">←</button><output aria-live="polite">1 / '+n+'</output><button type="button" aria-label="Next">→</button>';
  c.after(ctl);const [prev,out,next]=ctl.children;
  const idx=()=>{let b=0,d=1e9;items.forEach((it,i)=>{const x=Math.abs(it.getBoundingClientRect().left-c.getBoundingClientRect().left-parseFloat(getComputedStyle(c).paddingLeft));if(x<d){d=x;b=i}});return b;};
  const go=i=>{i=Math.max(0,Math.min(n-1,i));c.scrollTo({left:items[i].offsetLeft-items[0].offsetLeft,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
  const upd=()=>{const i=idx();out.textContent=(i+1)+' / '+n;prev.disabled=i===0;next.disabled=i===n-1;};
  prev.addEventListener('click',()=>go(idx()-1));next.addEventListener('click',()=>go(idx()+1));
  c.addEventListener('scroll',()=>requestAnimationFrame(upd),{passive:true});
  c.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();go(idx()+1)}if(e.key==='ArrowLeft'){e.preventDefault();go(idx()-1)}});
  upd();});})();
/* questions on phones: cards sit on an arc as you swipe */
document.querySelectorAll('.arc').forEach(c=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const mq=matchMedia('(max-width:760px), (max-width:1024px) and (orientation:portrait)'),cards=[...c.children];let raf=0;
  const upd=()=>{raf=0;if(!mq.matches){cards.forEach(k=>{k.style.removeProperty('--ay');k.style.removeProperty('--ar')});return;}
    const b=c.getBoundingClientRect(),mid=b.left+b.width/2;
    cards.forEach(k=>{const r=k.getBoundingClientRect(),d=Math.max(-1.6,Math.min(1.6,(r.left+r.width/2-mid)/r.width));
      k.style.setProperty('--ay',(d*d*34).toFixed(1)+'px');k.style.setProperty('--ar',(d*9).toFixed(2)+'deg');});};
  const q=()=>{if(!raf)raf=requestAnimationFrame(upd)};
  c.addEventListener('scroll',q,{passive:true});addEventListener('resize',q);mq.addEventListener('change',q);upd();});
/* question cards on phones: the arrow in each card moves to the next one */
(()=>{const c=document.querySelector('.qcards.arc');if(!c)return;const cards=[...c.children];
  c.querySelectorAll('.qnx').forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.to;
    c.scrollTo({left:cards[i].offsetLeft-cards[0].offsetLeft,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    setTimeout(()=>cards[i].querySelector('.qnx').focus({preventScroll:true}),450);}));})();
/* phones: every carousel card gets its own arrow (next card; the last one goes back to the first), instead of separate buttons below */
(()=>{const R='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  B='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>';
  document.querySelectorAll('[data-carousel]:not(.qcards)').forEach(c=>{const items=[...c.children],n=items.length;
    items.forEach((it,i)=>{const b=document.createElement('button');b.type='button';
      b.className='cnx'+(it.matches('.hero2,.rec')?' lt':'');b.setAttribute('aria-label',i<n-1?'Next':'Back to the first');b.innerHTML=i<n-1?R:B;
      b.addEventListener('click',()=>{const j=(i+1)%n;c.scrollTo({left:items[j].offsetLeft-items[0].offsetLeft,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
        setTimeout(()=>items[j].querySelector('.cnx').focus({preventScroll:true}),450);});
      it.appendChild(b);});});})();
/* phones: sticky "Book a call" bar after the hero buttons scroll away, hidden again near the contact section and footer */
(()=>{const bar=document.getElementById('sbar');if(!bar)return;
  /* phone dock: appears when the visitor scrolls back up, never over the hero button, the diagram, the Xero examples, the plans, the contact block or the footer */
  const keep=[...document.querySelectorAll('.hero .cta,.qcards,.flowbox,.xd,.plans .table,main .btn,#bizContact,.site-foot')];
  let lastY=scrollY,up=false,tick=false;
  const f=()=>{tick=false;const y=scrollY,d=y-lastY;if(Math.abs(d)>6){up=d<0;lastY=y;}
    const band=innerHeight-110;const clash=keep.some(e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.bottom>band;});
    const heroR=keep[0]&&keep[0].getBoundingClientRect();const pastHero=!heroR||heroR.bottom<0;
    const on=up&&pastHero&&!clash&&y>200;bar.classList.toggle('on',on);document.documentElement.classList.toggle('sbar-on',on);};
  addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(f);}},{passive:true});addEventListener('resize',f);f();})();
/* Why not just use Xero: four answers the person picks from; the chart grows and the number counts once when picked. */
(()=>{const d=document.querySelector('.xd');if(!d)return;const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tabs=[...d.querySelectorAll('[role="tab"]')];
  const fmt=(v,el)=>{const dec=+el.dataset.dec||0,pre=el.dataset.pre||'',suf=el.dataset.suf||'';return (v<0?'−':'')+pre+Math.abs(v).toFixed(dec)+suf;};
  const count=el=>{const to=+el.dataset.to;if(rm){el.textContent=fmt(to,el);return;}const t0=performance.now(),D=700;
    const step=t=>{const k=Math.min(1,(t-t0)/D);el.textContent=fmt(to*(1-Math.pow(1-k,3)),el);if(k<1)requestAnimationFrame(step);};requestAnimationFrame(step);};
  const show=(t,focus,quiet)=>{d.dataset.tab=t;
    tabs.forEach(b=>{const on=b.id==='xt-'+t;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;if(on&&focus)b.focus();});
    d.querySelectorAll('[role="tabpanel"]').forEach(p=>{const on=p.id==='xp-'+t;p.hidden=!on;
      if(on&&!quiet){if(!rm){p.classList.add('grow');void p.offsetWidth;requestAnimationFrame(()=>requestAnimationFrame(()=>p.classList.remove('grow')));}const n=p.querySelector('[data-to]');n&&count(n);}});};
  tabs.forEach((b,i)=>{b.addEventListener('click',()=>show(b.id.slice(3)));
    b.addEventListener('keydown',e=>{let j=null;if(e.key==='ArrowRight')j=(i+1)%tabs.length;if(e.key==='ArrowLeft')j=(i-1+tabs.length)%tabs.length;if(e.key==='Home')j=0;if(e.key==='End')j=tabs.length-1;
      if(j!==null){e.preventDefault();show(tabs[j].id.slice(3),true);}});});
  show('delivery',false,true);const cur=d.querySelector('[role="tabpanel"]:not([hidden])');if(cur&&!rm)cur.classList.add('grow');
  if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.disconnect();show(d.dataset.tab);}}),{threshold:.35});io.observe(d);}else show('delivery');})();
/* one sentence reveals word by word as you scroll past it */
(()=>{const el=document.querySelector('[data-words]');if(!el)return;
  const words=el.textContent.trim().split(/\s+/);const full=el.textContent.trim();
  el.innerHTML='<span class="vh">'+full+'</span>'+words.map(w=>'<span class="w8" aria-hidden="true">'+w+'</span>').join(' ');
  const sp=[...el.querySelectorAll('.w8')];
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){sp.forEach(s=>s.classList.add('on'));return;}
  let raf=0;const upd=()=>{raf=0;const r=el.getBoundingClientRect(),vh=innerHeight;const p=Math.max(0,Math.min(1,(vh*.9-r.top)/(vh*.45)));
    const n=Math.round(p*sp.length);sp.forEach((s,i)=>s.classList.toggle('on',i<n));};
  addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(upd)},{passive:true});addEventListener('resize',upd);upd();})();
/* question cards: only the arrow asks Dot (a tap on the card itself does nothing, so phones can swipe freely); hover lifts without the entrance delay */
(()=>{document.querySelectorAll('.qcards .qc').forEach(c=>{const b=c.querySelector('.qask');if(!b)return;
  c.addEventListener('click',e=>{if(e.target.closest('button,a'))return;const row=c.parentElement;if(getComputedStyle(row).display==='flex')return;b.click();});
  c.addEventListener('transitionend',e=>{if(e.target===c&&c.classList.contains('in'))c.classList.add('ready');});
  b.addEventListener('click',()=>{if(!window.__dot)location.href='mailto:hello@gabrielaolivera.nz';});});})();
/* question cards: all four charts play when the row arrives (on phones the cards beside the first are off to the side) */
(()=>{const q=document.querySelector('.qcards');if(!q||!('IntersectionObserver' in window))return;
  const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){q.querySelectorAll('.qc').forEach(c=>c.classList.add('in'));io.disconnect();}},{threshold:.2});io.observe(q);})();
/* question cards carousel (phones and portrait tablets): with a mouse or trackpad the row can be dragged sideways too */
(()=>{const c=document.querySelector('.qcards.arc');if(!c)return;let down=false,moved=false,x0=0,s0=0;
  const on=()=>getComputedStyle(c).display==='flex';
  c.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||!on())return;down=true;moved=false;x0=e.clientX;s0=c.scrollLeft;});
  addEventListener('pointermove',e=>{if(!down)return;const d=e.clientX-x0;if(!moved&&Math.abs(d)>5){moved=true;c.style.scrollSnapType='none';c.style.cursor='grabbing';}if(moved){c.scrollLeft=s0-d;e.preventDefault();}});
  addEventListener('pointerup',()=>{if(!down)return;down=false;c.style.cursor='';if(!moved)return;
    const cards=[...c.children],cen=k=>k.offsetLeft+k.offsetWidth/2-c.clientWidth/2;
    let i0=0,bd=1e9;cards.forEach((k,i)=>{const dd=Math.abs(cen(k)-s0);if(dd<bd){bd=dd;i0=i;}});
    const d=c.scrollLeft-s0,i=Math.max(0,Math.min(cards.length-1,i0+(d>50?1:d<-50?-1:0)));
    const target=cen(cards[i]);
    c.scrollTo({left:target,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    setTimeout(()=>{c.style.scrollSnapType='';},450);});
  c.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopPropagation();moved=false;}},true);
  c.addEventListener('dragstart',e=>e.preventDefault());})();
