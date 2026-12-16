import * as THREE from 'three';
import { studio, makeBean, makeServices, makeVoice, makeGrains } from './scene.js';
import { makeSpace, warp } from './space.js';
import * as D from './data.js';

const $=(q,r=document)=>r.querySelector(q), $$=(q,r=document)=>[...r.querySelectorAll(q)], id=i=>document.getElementById(i);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, TEST=!!window.__BO_TEST;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,k)=>a+(b-a)*k, ease=k=>k*k*(3-2*k);
const el=(h)=>{ const t=document.createElement('template'); t.innerHTML=h.trim(); return t.content.firstChild; };

/* ---------- Content ---------- */
D.services.forEach((s,i)=>{
  id('svcIndex').append(el(`<button type="button" data-i="${i}">${s.name}</button>`));
  id('svcPanels').append(el(`<article data-i="${i}" class="${i%2?'right':'left'}"><h3 data-z="90">${s.name}</h3><p data-z="50">${s.text}</p><ul data-z="20">${s.list.map(x=>`<li>${x}</li>`).join('')}</ul><a class="go" data-z="70" href="${s.url}">More on this service</a></article>`));
});
D.moods.forEach((m,i)=>id('moods').append(el(`<button type="button" data-i="${i}" style="--c:${m.c[0]}">${m.k}</button>`)));
D.suite.forEach(([a,b],i)=>id('suite').append(el(`<details name="suite" ${i?'':'open'}><summary>${a}</summary><p>${b}</p></details>`)));
D.industries.forEach(([a,b],i)=>id('ind').append(el(`<div class="i" data-i="${i}"><button type="button">${a}</button><p>${b}</p></div>`)));
D.work.forEach(w=>id('depth').append(el(`<article style="--b:${w.bg};--i:${w.ink}"><img src="assets/logos/${w.l}.webp" alt="${w.n} logo"><div><h3>${w.n}</h3><p>${w.t}</p></div><span>${w.k}</span></article>`)));
D.wall.forEach(([f,n])=>id('wall').append(el(`<img src="assets/logos/${f}.webp" alt="${n}" loading="lazy">`)));
D.quotes.forEach(([q,n,r],i)=>{
  id('quotes').append(el(`<blockquote data-i="${i}"><p>${q.split(' ').map((w,k)=>`<i style="--k:${k}">${w}</i>`).join(' ')}</p></blockquote>`));
  id('who').append(el(`<button type="button" data-i="${i}"><b>${n}</b><span>${r}</span></button>`));
});
['All',...Object.keys(D.tech)].forEach((g,i)=>id('groups').append(el(`<button type="button" data-g="${i-1}">${g}</button>`)));
Object.values(D.tech).forEach((a,g)=>a.forEach(n=>id('cloud').append(el(`<li data-g="${g}">${n}</li>`))));
[...D.services.map(s=>s.name),'Something else'].forEach((n,i)=>id('chips').append(el(`<label><input type="checkbox" name="need" value="${n}" id="n${i}"><span>${n}</span></label>`)));
const lit=id('lit'); lit.innerHTML=lit.textContent.split(' ').map(w=>`<span>${w}</span>`).join(' '); const litW=$$('span',lit);
$$('.split>span').forEach((s,l)=>{ s.innerHTML=[...s.textContent].map((c,i)=>c===' '?' ':`<i style="--d:${l*110+i*26}ms">${c}</i>`).join(''); });

const articles=$$('#svcPanels article');
const on=(box,i)=>(Array.isArray(box)?box:$$('[data-i]',box)).forEach(b=>{ const y=+b.dataset.i===i; b.classList.toggle('on',y); const k=b.matches('button')?b:$('button',b); k?.setAttribute('aria-pressed',y); if(b.matches('article,blockquote')) b.inert=!y; });

/* ---------- Scroll map ---------- */
/* The services flight starts LEAD stations early and lasts SPAN stations */
const LEAD=.95, SPAN=6.65, flat=()=>document.body.classList.contains('flat');
let W,H,maxY,sec={},narrow;
const root=document.documentElement;
const measure=()=>{
  W=root.clientWidth; H=innerHeight; narrow=W<820||W/H<.85;
  for(const k of ['top','about','open','services','ai','industries','work','voices','why','stack','contact']){ const r=id(k).getBoundingClientRect(); sec[k]={ y:r.top+scrollY, h:r.height }; }
  maxY=root.scrollHeight-H;
};
const prog=(k)=>clamp((sy-sec[k].y)/(sec[k].h-H));
let sy=scrollY, ty=scrollY;

/* ---------- Chosen states ---------- */
let svc=-1, mood=-1, ind=-1, quote=-1, group=-1;
const setSvc=i=>{ if(i===svc) return; svc=i; on(id('svcIndex'),i); on(articles,i); if(id('svcIndex').scrollWidth>id('svcIndex').clientWidth){ const b=id('svcIndex').children[i]; id('svcIndex').scrollTo({left:b.offsetLeft-24,behavior:calm?'auto':'smooth'}); } };
const setMood=i=>{ mood=i; on(id('moods'),i); const m=D.moods[i], t=id('talk'); t.classList.remove('in'); void t.offsetWidth; $('.them p',t).textContent=m.a; $('.us p',t).textContent=m.b; $('.then',t).textContent=m.t; t.classList.add('in'); if(voice){ voice.mood=m.m; voice.set(...m.c); } wake(); };
const setInd=i=>{ if(i===ind) return; ind=i; on(id('ind'),i); grains?.go(i); };
const setQuote=i=>{ quote=i; on(id('quotes'),i); on(id('who'),i); };
const setGroup=g=>{ group=g; $$('button',id('groups')).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.g===g)); wake(); };
const goSeg=(k,n,i)=>{ const s=sec[k]; scrollTo({ top:s.y+(s.h-H)*((i+.5)/n), behavior:calm?'auto':'smooth' }); };
id('svcIndex').onclick=e=>{ const b=e.target.closest('button'); if(b){ const s=sec.services; scrollTo({ top:s.y+(+b.dataset.i+LEAD)*(s.h-H)/SPAN, behavior:calm||flat()?'auto':'smooth' }); } };
id('moods').onclick=e=>{ const b=e.target.closest('button'); b&&setMood(+b.dataset.i); };
id('ind').onclick=e=>{ const b=e.target.closest('.i'); b&&goSeg('industries',7,+b.dataset.i); };
id('who').onclick=e=>{ const b=e.target.closest('button'); b&&setQuote(+b.dataset.i); };
id('groups').onclick=e=>{ const b=e.target.closest('button'); b&&setGroup(+b.dataset.g); };

const themed=$$('[data-theme]').filter(e=>e!==document.body);
const theme=()=>{ let t='night'; const m=H*.55; for(const e of themed){ if(e.getBoundingClientRect().top<=m) t=e.dataset.theme; } if(document.body.dataset.theme!==t) document.body.dataset.theme=t; };

/* ---------- 3D ---------- */
let R,cam,scene,bean,space,voice,grains,ok=false,dpr=1;
const canvas=id('stage'), rig=new THREE.Group();
try{
  if(location.hash==='#no3d') throw 0;
  R=new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true, powerPreference:'high-performance' });
  R.toneMapping=THREE.NeutralToneMapping; R.toneMappingExposure=1.08;
  scene=new THREE.Scene(); scene.environment=studio(R); scene.environmentIntensity=.85; scene.add(rig);
  cam=new THREE.PerspectiveCamera(30,1,.1,60); cam.position.z=12;
  const key=new THREE.DirectionalLight(0xffffff,1.6); key.position.set(-4,6,6); const rim=new THREE.DirectionalLight(0x6f8bff,2.2); rim.position.set(6,-1,-3); scene.add(key,rim);
  bean=makeBean(); rig.add(bean.root,bean.light);
  space=makeSpace({ env:studio(R,true), sculptures:makeServices(), title:id('svcTitle'), articles, layer:id('world'), small:innerWidth<820 });
  voice=makeVoice(); voice.w=0; rig.add(voice.g);
  grains=makeGrains(innerWidth<820?3600:6500); grains.w=0; rig.add(grains.g);
  ok=true;
}catch(e){ document.body.classList.add('flat'); }

const size=()=>{ measure(); if(!ok) return; const w=canvas.clientWidth,h=canvas.clientHeight; R.setPixelRatio(dpr); R.setSize(w,h,false); R.autoClear=false; space.size(w,h,narrow,h*dpr/(2*Math.tan(Math.PI/12))); cam.aspect=w/h; cam.updateProjectionMatrix(); grains.u.uPx.value=h*dpr/(2*Math.tan(Math.PI/12)); };
dpr=Math.min(devicePixelRatio||1, innerWidth<820?1.5:1.75);

/* Where the bean is, at each point in the story. x and y are fractions of half the screen. */
const keys=()=>{ const n=narrow, s=sec, e=(k,f=0)=>s[k].y+s[k].h*f;
  const big=n?1.05:1.42;
  return [
   { at:0, x:n?.22:.46, y:n?.34:.1, s:big, rx:.12, ry:-.42, rz:-.42, open:.05, orbit:1, glow:1 },
   { at:s.about.y-H*.1, x:n?0:.64, y:n?.42:-.08, s:big*.86, rx:.1, ry:.1, rz:.35, open:.22, orbit:.75, glow:1 },
   { at:s.open.y-H*.35, x:n?0:.5, y:n?.2:-.2, s:big*.86, rx:.06, ry:.1, rz:.3, open:.42, orbit:.5, glow:1 },
   { at:s.open.y+H*.1, x:0, y:n?-.06:-.02, s:n?.64:1.3, rx:.04, ry:0, rz:n?.1:.2, open:1, orbit:.25, glow:1 },
   { at:s.services.y-H*.95, x:0, y:n?-.06:-.02, s:n?.64:1.3, rx:.04, ry:.3, rz:.2, open:1, orbit:.25, glow:1 },
   { at:s.services.y-H*.25, x:.2, y:1.2, s:.12, rx:0, ry:2.4, rz:.6, open:0, orbit:0, glow:1 },
   { at:s.services.y, x:.2, y:1.6, s:0, rx:0, ry:2.4, rz:.6, open:0, orbit:0, glow:0 },
   { at:s.why.y-H*.8, x:n?.6:.62, y:-1.7, s:0, rx:.2, ry:-1.6, rz:-.9, open:0, orbit:0, glow:0 },
   { at:s.why.y-H*.1, x:n?.75:.6, y:n?.62:.05, s:n?.62:1.5, rx:.15, ry:-.5, rz:-.5, open:.05, orbit:.35, glow:.7 },
   { at:s.why.y+H*(n?.55:.9), x:n?.75:.6, y:n?1.9:.08, s:n?.62:1.5, rx:.12, ry:.1, rz:-.1, open:.25, orbit:.35, glow:.7 },
   { at:e('why',1)-H*1.1, x:n?.75:.6, y:n?1.9:.1, s:n?.62:1.5, rx:.1, ry:.5, rz:.25, open:.4, orbit:.35, glow:.7 },
   { at:s.stack.y-H*.05, x:0, y:n?-.12:-.1, s:n?.52:.72, rx:.15, ry:6.3, rz:-.4, open:0, orbit:.3, glow:1 },
   { at:e('stack',1)-H*.9, x:0, y:n?-.12:-.1, s:n?.52:.72, rx:.15, ry:6.9, rz:-.4, open:.03, orbit:.3, glow:1 },
   { at:s.contact.y-H*.05, x:n?.3:.56, y:n?.72:.05, s:n?.62:big, rx:.05, ry:6.25, rz:-.28, open:n?.5:.62, orbit:.8, glow:1 },
   { at:maxY, x:n?.3:.56, y:n?2.4:1.3, s:n?.62:big, rx:.05, ry:6.4, rz:-.2, open:.8, orbit:.6, glow:1 },
  ]; };
let K=[]; const st={};
const sample=y=>{ let i=0; while(i<K.length-2&&K[i+1].at<=y) i++; const a=K[i],b=K[i+1],k=ease(clamp((y-a.at)/Math.max(1,b.at-a.at))); for(const p in a) st[p]=mix(a[p],b[p],k); return st; };

const mouse={x:0,y:0,tx:0,ty:0,near:0}; let fq=null,fv=0,hintDone=false,intro=calm||TEST?1:0,T=0;
addEventListener('pointermove',e=>{ mouse.tx=e.clientX/W*2-1; mouse.ty=1-e.clientY/H*2; },{passive:true});

const hw=()=>Math.tan(Math.PI/12)*12*cam.aspect, hh=()=>Math.tan(Math.PI/12)*12;
const depth=$$('#depth article'), items=$$('#cloud li').map((n,i,a)=>({ n, g:+n.dataset.g, i, on:1, a:0 }));

function dom(dt,k){
  /* manifesto lights up word by word */
  const a=calm?1:clamp((sy-sec.about.y+H*.45)/(H*.75)); litW.forEach((w,i)=>w.style.opacity=mix(.22,1,clamp(a*(litW.length+6)-i,0,1)));
  id('open').classList.toggle('in',sy>sec.open.y-H*.25);
  /* pinned sections */
  setInd(Math.min(6,Math.floor(prog('industries')*7)));
  if(sy>sec.work.y-H&&sy<sec.work.y+sec.work.h){
    const n=depth.length,pr=prog('work')*(n-1), p=Math.floor(pr)+ease(clamp((pr%1-.22)/.56)), gap=narrow?620:1050;
    depth.forEach((c,i)=>{ const d=i-p, z=-d*gap, side=(i%2?1:-1)*(narrow?14:W*.17), o=d<0?clamp(1-(-d-.12)*2.4):clamp(2.6-d*.75);
      c.style.transform=`translate3d(${side*(1-clamp(1-Math.abs(d)))+(d<0?side*-d*2.4:0)}px,${d>0?-d*(narrow?26:44):d*-60}px,${Math.min(z,820)}px) rotateY(${clamp(d,-1,1)*(i%2?-16:16)}deg)`;
      c.style.opacity=o; c.style.visibility=o<.02?'hidden':'visible'; c.style.zIndex=50-i; });
  }
  /* names orbiting the bean */
  if(sy>sec.stack.y-H&&sy<sec.stack.y+sec.stack.h){
    /* stacked belts, so names pass each other without touching */
    const all=group<0, N=all?items.length:items.filter(i=>i.g===group).length, belts=narrow?(all?6:Math.min(4,Math.ceil(N/2))):(all?3:Math.min(2,Math.ceil(N/3)));
    const rx=narrow?W*.36:Math.min(W*.38,640), ry=narrow?H*.012:H*.066, step=narrow?H*.078:H*.185; let c=0;
    items.forEach(i=>{ const show=all||i.g===group; i.on+=((show?1:0)-i.on)*k; const r=all?i.i:show?c++:i.r||0; i.r=r;
      const belt=r%belts, per=Math.ceil((N-belt)/belts)||1, ang=Math.floor(r/belts)/per*Math.PI*2+belt*.8+(calm?.4:T*(belt%2?-.1:.085)+(sy-sec.stack.y)/H*(belt%2?-.6:.6));
      const z=Math.sin(ang), X=Math.cos(ang)*rx*(1-.16*Math.abs(belt-(belts-1)/2)/Math.max(1,(belts-1)/2)), Y=z*ry+(belt-(belts-1)/2)*step+X*-.06;
      const m=i.x==null?1:Math.min(1,k*1.2); i.x=mix(i.x||0,X,m); i.y=mix(i.y||0,Y,m); const f=(z+1)/2;
      i.n.style.transform=`translate(-50%,-50%) translate(${i.x.toFixed(1)}px,${i.y.toFixed(1)}px) scale(${mix(.66,1.08,f).toFixed(3)})`;
      i.n.style.opacity=((narrow?clamp((z+.15)*1.6):mix(.28,1,f))*i.on).toFixed(3); i.n.style.zIndex=f>.5?2:0; });
  }
}

function frame(dt){
  const k=calm||TEST?1:1-Math.exp(-dt*7); ty=scrollY; sy=Math.abs(ty-sy)>H*3||calm?ty:mix(sy,ty,1-Math.exp(-dt*11)); if(Math.abs(ty-sy)<.3) sy=ty; if(TEST) sy=ty;
  if(!calm) T+=dt; mouse.x+=(mouse.tx-mouse.x)*k*.6; mouse.y+=(mouse.ty-mouse.y)*k*.6; intro=Math.min(1,intro+(ready?dt/1.7:0));
  dom(dt,k); if(!ok) return;
  const s=sample(sy), I=1-Math.pow(1-intro,4), X=hw(), Y=hh(), b=bean.root; let any=false;
  const bx=s.x*X, by=s.y*Y, dist=Math.hypot(mouse.x*X-bx,mouse.y*Y-by), hot=sy<H*.6&&!narrow?clamp(1-dist/(s.s*1.7)):0;
  mouse.near+=(hot-mouse.near)*k*.5; if(hot>.5&&!hintDone){ hintDone=true; id('hint').classList.add('gone'); }
  b.visible=s.s>.01; if(!b.visible) bean.light.intensity=0; if(b.visible){ any=true;
    b.position.set(bx,by+(calm?0:Math.sin(T*.7)*.07),mix(-14,0,I)); b.scale.setScalar(s.s*mix(.2,1,I));
    bean.light.position.copy(b.position);
    b.rotation.set(s.rx-mouse.y*.16,s.ry+mouse.x*.28+(1-I)*4,s.rz+(1-I)*-2);
    bean.update(T,{ open:clamp(s.open+mouse.near*.34+(sy<H?(1-I)*.1:0)), orbit:s.orbit*I, glow:s.glow }); }
  /* services: scroll sets where the flight should be; a spring with weight carries the camera there */
  const S=sec.services, lo=S.y-H*.95, hi=S.y+S.h-H*.12, inS=sy>lo&&sy<hi; let show=0;
  if(inS){ const want=(sy-S.y)/(S.h-H)*SPAN-LEAD;
    if(fq==null||Math.abs(want-fq)>7||TEST||calm){ fq=calm&&!TEST?clamp(Math.round(want),0,5):want; fv=0; if(TEST) fv=window.__BO_V||0; }
    else for(let n=0;n<2;n++){ const h=dt/2; fv+=((want-fq)*30-fv*10.5)*h; fq+=fv*h; }
    show=ease(clamp((sy-lo)/(H*.7)))*ease(clamp((hi-sy)/(H*.7))); setSvc(clamp(Math.round(fq),0,5)); }
  /* voice */
  const inV=sy>sec.ai.y-H*.5&&sy<sec.ai.y+Math.min(sec.ai.h*.6,H*.95); voice.w+=((inV?1:0)-voice.w)*(TEST?1:1-Math.exp(-dt*5)); voice.g.visible=voice.w>.01;
  if(voice.g.visible){ any=true; const off=(sy-sec.ai.y)/H*2*Y; voice.g.position.set((narrow?0:.34)*X,(narrow?-.36:.2)*Y+off,0); voice.g.scale.setScalar(voice.w*(narrow?Math.min(.62,X/2.1):1.12)); voice.g.rotation.set(.62-mouse.y*.15,T*.14+mouse.x*.3,-.16); voice.update(T,TEST?3:dt); }
  /* industries */
  const inI=sy>sec.industries.y-H*.45&&sy<sec.industries.y+sec.industries.h-H*.5; grains.w+=((inI?1:0)-grains.w)*(TEST?1:1-Math.exp(-dt*4)); grains.g.visible=grains.w>.01;
  if(grains.g.visible){ any=true; const u=grains.u; u.uM.value=TEST||calm?1:Math.min(1,u.uM.value+dt/1.25); u.uT.value=T; u.uO.value=grains.w; grains.g.position.set((narrow?0:.44)*X,(narrow?.42:.02)*Y,0); grains.g.scale.setScalar(narrow?Math.min(.5,X/2.7):1.02); grains.g.rotation.set(-.08-mouse.y*.2,(calm?.35:Math.sin(T*.45)*.5)+mouse.x*.4,0); }
  if(any||inS||frame.was){ R.clear(); if(inS){ space.draw(R,warp(fq),fv,T,dt,show,mouse); R.clearDepth(); } else if(fq!=null){ fq=null; space.hide(); } if(any) R.render(scene,cam); } frame.was=any||inS;
}

/* ---------- Loop, with resolution that steps down on slow devices ---------- */
let last=0,live=false,ready=false,slow=0;
const tick=t=>{ if(!live) return; const raw=(t-last)/1000; last=t; const dt=Math.min(.05,raw); frame(dt);
  if(ok&&raw>.026&&raw<.5) slow++; else slow=Math.max(0,slow-.5); if(slow>50&&dpr>.8){ dpr=Math.max(.8,dpr*.8); slow=0; size(); }
  if(calm&&--calmLeft<0){ live=false; return; } requestAnimationFrame(tick); };
let calmLeft=40; const wake=()=>{ calmLeft=40; if(!live&&!TEST&&!document.hidden){ live=true; last=performance.now(); requestAnimationFrame(tick); } };
document.addEventListener('visibilitychange',()=>{ if(document.hidden) live=false; else wake(); });
addEventListener('scroll',()=>{ theme(); id('bar').classList.toggle('moved',scrollY>40); if(calm) wake(); },{passive:true});
let rw=0; const resize=()=>{ size(); K=keys(); theme(); wake(); }; addEventListener('resize',()=>{ const w=innerWidth; if(w===rw&&narrow&&Math.abs(innerHeight-H)<140) return; rw=w; resize(); });
new ResizeObserver(()=>{ measure(); K=keys(); }).observe($('main'));

/* ---------- Navigation: an orbit closes over the page, then opens on the new section ---------- */
const menu=id('menu'), burger=id('burger');
const toggle=o=>{ menu.hidden=!o; burger.setAttribute('aria-expanded',o); burger.setAttribute('aria-label',o?'Close menu':'Open menu'); document.body.classList.toggle('menu-open',o); if(o) $('a',menu).focus(); };
burger.onclick=()=>toggle(menu.hidden); addEventListener('keydown',e=>{ if(e.key==='Escape'&&!menu.hidden){ toggle(false); burger.focus(); } });
const wipe=id('wipe'); let busy=false;
document.addEventListener('click',e=>{ const a=e.target.closest('a[href^="#"]'); if(!a) return; const to=id(a.getAttribute('href').slice(1)); if(!to) return; e.preventDefault(); if(busy) return; if(!menu.hidden) toggle(false);
  const jump=()=>{ scrollTo({top:to.getBoundingClientRect().top+scrollY,behavior:'instant'}); to.tabIndex=-1; to.focus({preventScroll:true}); theme(); wake(); };
  if(calm||!wipe.animate||Math.abs(to.getBoundingClientRect().top)<H*.6){ jump(); return; }
  busy=true; const x=(e.clientX||W/2)+'px',y=(e.clientY||H/2)+'px', o={ duration:560, easing:'cubic-bezier(.7,0,.2,1)', fill:'forwards' }; wipe.style.visibility='visible';
  wipe.animate({ clipPath:[`circle(0 at ${x} ${y})`,`circle(150% at ${x} ${y})`] },o).onfinish=()=>{ jump(); const b=wipe.animate({ clipPath:['circle(150% at 50% 120%)','circle(0 at 50% 120%)'] },{...o,duration:720,delay:90}); b.onfinish=()=>{ wipe.getAnimations().forEach(q=>q.cancel()); wipe.style.visibility='hidden'; busy=false; }; }; });

if(!calm&&matchMedia('(hover:hover)').matches) $$('[data-magnet]').forEach(b=>{ b.addEventListener('pointermove',e=>{ const r=b.getBoundingClientRect(); b.style.translate=`${(e.clientX-r.left-r.width/2)*.22}px ${(e.clientY-r.top-r.height/2)*.32}px`; }); b.addEventListener('pointerleave',()=>b.style.translate=''); });

/* ---------- Enquiry: composes a message, the visitor sends it ---------- */
const form=id('form'), compose=()=>{ const f=new FormData(form), need=f.getAll('need'), name=f.get('name').trim(), msg=f.get('msg').trim();
  const t=[`Hi BeanOrbit, ${name?`I’m ${name}. `:''}I’d like to talk about ${need.length?need.map(x=>x==='DevOps'?x:x[0].toLowerCase()+x.slice(1)).map(x=>x.replace(/^aI/,'AI')).join(', '):'a project'}.`,msg].filter(Boolean).join('\n\n');
  id('wa').href='https://wa.me/916282182642?text='+encodeURIComponent(t); id('em').href='mailto:admin@beanorbit.com?subject='+encodeURIComponent('Project enquiry'+(name?' from '+name:''))+'&body='+encodeURIComponent(t); };
form.addEventListener('input',compose); form.addEventListener('submit',e=>e.preventDefault()); compose();

/* On a slow connection the astronaut can arrive after the page opens: prepare him right away, while he is out of sight */
if(ok) space.ready.then(()=>{ if(ready&&!TEST){ if(fq==null){ space.draw(R,0,0,0,0,1,mouse); space.hide(); R.clear(); frame.was=true; frame(0); } wake(); } },()=>console.warn('The astronaut model could not be loaded'));

/* ---------- Start ---------- */
setMood(0); setQuote(4); setGroup(-1); rw=innerWidth; resize();
const open=()=>{ if(ready) return; resize(); if(ok) try{ [voice.g,grains.g].forEach(o=>o.visible=true); /* draw everything once behind the loader, so nothing is prepared mid-scroll */ const cull=[]; scene.traverse(o=>{ if(o.frustumCulled){ o.frustumCulled=false; cull.push(o); } }); R.render(scene,cam); for(let i=0;i<6;i++) space.draw(R,i,0,0,0,1,mouse); space.hide(); cull.forEach(o=>o.frustumCulled=true); }catch(e){} ready=true; document.body.classList.add('ready'); wake(); };
if(TEST){ open(); window.__bo={ draw(t){ T=t; frame(0); theme(); frame(0); }, setGroup,setMood,measure,resize,get err(){ return R?.getContext().getError(); } }; }
else Promise.race([ Promise.all([document.fonts.load('500 40px "Mona Sans"'),new Promise(r=>setTimeout(r,calm?0:900)),ok&&space.ready.catch(()=>{})]), new Promise(r=>setTimeout(r,2600)) ]).then(open,open);
