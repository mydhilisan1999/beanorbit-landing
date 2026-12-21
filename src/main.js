import * as THREE from 'three';
import { makePlanet } from './planet.js';
import { studio, makeCore, makeBloom, makeServices } from './scene.js';
import { makeSpace } from './space.js';
import { makeOrbit } from './orbit.js';
import { makeTopics } from './topics.js';
import * as D from './data.js';

const $=(q,r=document)=>r.querySelector(q), $$=(q,r=document)=>[...r.querySelectorAll(q)], id=i=>document.getElementById(i);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches, TEST=!!window.__BO_TEST;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), mix=(a,b,k)=>a+(b-a)*k, ease=k=>k*k*(3-2*k);
const el=(h)=>{ const t=document.createElement('template'); t.innerHTML=h.trim(); return t.content.firstChild; };

/* ---------- Content ---------- */
D.services.filter(s=>D.tour.includes(s.name)).forEach((s,i)=>{
  id('svcIndex').append(el(`<button type="button" data-i="${i}">${s.name}</button>`));
  id('svcPanels').append(el(`<article data-i="${i}" class="${i%2?'right':'left'}"><h3 data-z="90">${s.name}</h3><p data-z="50">${s.text}</p><ul data-z="20">${s.list.map(x=>`<li>${x}</li>`).join('')}</ul></article>`));
});
D.suite.forEach(([a,b])=>id('orbSay').append(el(`<div><h4>${a}</h4><p>${b}</p></div>`)));
D.services.forEach(s=>id('orbNames').append(el(`<li>${s.name}</li>`)));
['All',...Object.keys(D.tech)].forEach((g,i)=>id('groups').append(el(`<button type="button" data-g="${i-1}">${g}</button>`)));
Object.values(D.tech).forEach((a,g)=>a.forEach(n=>id('cloud').append(el(`<li data-g="${g}">${n}</li>`))));
D.interests.forEach((n,i)=>id('chips').append(el(`<label><input type="checkbox" name="need" value="${n}" id="n${i}"><span>${n}</span></label>`)));
$$('.split>span').forEach((s,l)=>{ s.innerHTML=[...s.textContent].map((c,i)=>c===' '?' ':`<i style="--d:${l*110+i*26}ms">${c}</i>`).join(''); });
/* the hero heading takes turns with the ones in data-rotate: it fades away, and the next one slides in from the left */
const hTitle=$('.hero h1'), hTitles=[$$('span',hTitle).map(s=>s.textContent), ...(hTitle.dataset.rotate||'').split('||').filter(Boolean).map(h=>h.split('|'))];
let hAt=0;
const rotateTitle=()=>{ if(calm||hTitles.length<2) return;
  setTimeout(function away(){ if(document.hidden||scrollY>innerHeight*.5){ setTimeout(away,1000); return; }
    hTitle.classList.add('leave');
    setTimeout(()=>{ hAt=(hAt+1)%hTitles.length; const h=hTitles[hAt];
      hTitle.innerHTML=h.map((t,l)=>`<span aria-hidden="true">${[...t].map((c,i)=>c===' '?' ':`<i style="--d:${l*110+i*26}ms">${c}</i>`).join('')}</span>`).join('');
      hTitle.setAttribute('aria-label',h.join(' ')); hTitle.classList.replace('leave','enter'); hTitle.offsetWidth; hTitle.classList.remove('enter');
      setTimeout(away,5000); },650);
  },5000); };

const articles=$$('#svcPanels article'), LAST=articles.length-1;
const on=(box,i)=>(Array.isArray(box)?box:$$('[data-i]',box)).forEach(b=>{ const y=+b.dataset.i===i; b.classList.toggle('on',y); const k=b.matches('button')?b:$('button',b); k?.setAttribute('aria-pressed',y); if(b.matches('article,blockquote')) b.inert=!y; });

/* ---------- Scroll map ---------- */
/* The services flight, measured in screens of scroll: the first service is reached after LEAD, each next one STEP later, the whole lasts SPAN.
   On the way in he slows to a drift while the heading is up, then leaves it gently for the first service */
const LEAD=1.5, STEP=1.45, SPAN=LEAD+STEP*LAST+1;
const PATH=[[-.95,-1.12,.5],[-.5,-.85,.65],[-.05,-.58,.2],[.75,-.49,.10],[LEAD,0,.38/STEP]]; /* screens, place on the flight, pace there */
const flight=q=>{ const x=q*STEP+LEAD; if(x>=LEAD) return q-.62*Math.sin(2*Math.PI*q)/(2*Math.PI); if(x<=PATH[0][0]) return PATH[0][1]+(x-PATH[0][0])*PATH[0][2];
  let i=0; while(x>PATH[i+1][0]) i++; const [a,p,m]=PATH[i],[b,r,n]=PATH[i+1], d=b-a, t=(x-a)/d, u=t*t, w=u*t; return (2*w-3*u+1)*p+(w-2*u+t)*d*m+(3*u-2*w)*r+(w-u)*d*n; };
const flat=()=>document.body.classList.contains('flat');
let W,H,maxY,sec={},narrow;
const root=document.documentElement;
const measure=()=>{
  W=root.clientWidth; H=innerHeight; narrow=W<820||W/H<.85;
  for(const k of ['top','about','open','services','eco','orb','stack','contact']){ const r=id(k).getBoundingClientRect(); sec[k]={ y:r.top+scrollY, h:r.height }; }
  maxY=root.scrollHeight-H; perch();
};
/* Connect with us: the same object, small, in the free space beside the form (above the heading on a phone). It belongs to the section: it comes in with it,
   stays alongside while the form is read, and leaves with it */
const rest={ x:0, s:0 }, perch=()=>{ const l=narrow?8:$('.contact-in').getBoundingClientRect().right+22, free=W-14-l; rest.x=(l+free/2)/W*2-1; rest.s=free<200?0:Math.min(narrow?.46:.84,free/H*Math.tan(Math.PI/12)*12/3.85); };
const perchY=()=>{ const c=sec.contact, a=c.y+H*(narrow?.205:.5), b=Math.max(a,c.y+c.h-H*.42), at=narrow?a:clamp(scrollY+H*.5,a,b); return 1-2*(at-scrollY)/H; };
const prog=(k)=>clamp((sy-sec[k].y)/(sec[k].h-H));
let sy=scrollY, ty=scrollY;

/* ---------- Chosen states ---------- */
let svc=-1, group=-1;
const setSvc=i=>{ if(i===svc) return; svc=i; on(id('svcIndex'),i); on(articles,i); if(id('svcIndex').scrollWidth>id('svcIndex').clientWidth){ const b=id('svcIndex').children[i]; id('svcIndex').scrollTo({left:b.offsetLeft-24,behavior:calm?'auto':'smooth'}); } };
const setGroup=g=>{ group=g; $$('button',id('groups')).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.g===g)); wake(); };
id('svcIndex').onclick=e=>{ const b=e.target.closest('button'); if(b){ const s=sec.services; scrollTo({ top:s.y+(+b.dataset.i*STEP+LEAD)*(s.h-H)/SPAN, behavior:calm||flat()?'auto':'smooth' }); } };
id('groups').onclick=e=>{ const b=e.target.closest('button'); b&&setGroup(+b.dataset.g); };

const themed=$$('[data-theme]').filter(e=>e!==document.body);
const theme=()=>{ let t='night'; const m=H*.55; for(const e of themed){ if(!e.offsetHeight) continue; if(e.getBoundingClientRect().top<=m) t=e.dataset.theme; } if(document.body.dataset.theme!==t) document.body.dataset.theme=t; };

/* ---------- 3D ---------- */
let R,cam,scene,bean,bloom,space,orbit,topics,ok=false,dpr=1;
const canvas=id('stage'), rig=new THREE.Group();
try{
  if(location.hash==='#no3d') throw 0;
  R=new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true, powerPreference:'high-performance' });
  R.toneMapping=THREE.NeutralToneMapping; R.toneMappingExposure=1.08;
  scene=new THREE.Scene(); scene.environment=studio(R); scene.environmentIntensity=.85; scene.add(rig);
  cam=new THREE.PerspectiveCamera(30,1,.1,60); cam.position.z=12;
  const key=new THREE.DirectionalLight(0xffffff,1.6); key.position.set(-4,6,6); const rim=new THREE.DirectionalLight(0xa994ff,2.2); rim.position.set(6,-1,-3); scene.add(key,rim);
  const cosmic=studio(R,true); bean=makeCore(makePlanet(innerWidth<820)); bloom=makeBloom(); rig.add(bean.root,bean.light);
  space=makeSpace({ env:cosmic, sculptures:makeServices().filter((o,i)=>D.tour.includes(D.services[i].name)), title:id('svcTitle'), articles, layer:id('world'), small:innerWidth<820, sky:'assets/space.webp' });
  ok=true; if(!calm) { try{ orbit=makeOrbit($('.orbit'),innerWidth<820); }catch(e){} try{ topics=makeTopics($('.topics'),innerWidth<820); }catch(e){} }
}catch(e){ document.body.classList.add('flat'); }

const size=()=>{ measure(); if(!ok) return; const w=canvas.clientWidth,h=canvas.clientHeight; R.setPixelRatio(dpr); R.setSize(w,h,false); R.autoClear=false; space.size(w,h,narrow,h*dpr/(2*Math.tan(Math.PI/12))); cam.aspect=w/h; cam.updateProjectionMatrix(); orbit?.size(dpr); topics?.size(dpr); };
dpr=Math.min(devicePixelRatio||1, innerWidth<820?1.5:1.75);

/* Where the bean is, at each point in the story. x and y are fractions of half the screen. */
const keys=()=>{ const n=narrow, s=sec, e=(k,f=0)=>s[k].y+s[k].h*f;
  const big=n?1.05:1.42;
  return [
   { at:0, x:n?.22:.46, y:n?.34:.1, s:big, rx:.12, ry:-.42, rz:-.42, open:.05, orbit:1, glow:1 },
   { at:s.open.y+H*.1, x:0, y:n?-.06:-.02, s:n?.64:1.3, rx:.04, ry:0, rz:n?.1:.2, open:.05, orbit:.5, glow:1 },
   { at:s.services.y-H*.95, x:0, y:n?-.06:-.02, s:n?.64:1.3, rx:.04, ry:.3, rz:.2, open:.05, orbit:.5, glow:1 },
   { at:s.services.y-H*.25, x:.2, y:1.2, s:.12, rx:0, ry:2.4, rz:.6, open:0, orbit:0, glow:1 },
   { at:s.services.y, x:.2, y:1.6, s:0, rx:0, ry:2.4, rz:.6, open:0, orbit:0, glow:0 },
   ...(s.stack.h?[
   { at:s.stack.y-H*(n?.36:.78), x:0, y:n?-.12:-.1, s:0, rx:.15, ry:5.2, rz:-.4, open:0, orbit:0, glow:0 },
   { at:s.stack.y-H*.05, x:0, y:n?-.12:-.1, s:n?.52:.72, rx:.15, ry:6.3, rz:-.4, open:0, orbit:.3, glow:1 },
   { at:e('stack',1)-H*.9, x:0, y:n?-.12:-.1, s:n?.52:.72, rx:.15, ry:6.9, rz:-.4, open:.03, orbit:.3, glow:1 } ]
   :[{ at:s.contact.y-H*1.05, x:rest.x, y:0, s:0, rx:.05, ry:5.95, rz:-.28, open:n?.5:.62, orbit:0, glow:1 }, { at:s.contact.y-H*.98, x:rest.x, y:0, s:rest.s*.84, rx:.05, ry:5.95, rz:-.28, open:n?.5:.62, orbit:0, glow:1 }]),
   { at:s.contact.y, x:rest.x, y:0, s:rest.s, rx:.05, ry:6.25, rz:-.28, open:n?.5:.62, orbit:0, glow:1 },
   { at:maxY, x:rest.x, y:0, s:rest.s, rx:.05, ry:6.4, rz:-.24, open:n?.5:.62, orbit:0, glow:1 },
  ]; };
let K=[]; const st={};
const sample=y=>{ let i=0; while(i<K.length-2&&K[i+1].at<=y) i++; const a=K[i],b=K[i+1],k=ease(clamp((y-a.at)/Math.max(1,b.at-a.at))); for(const p in a) st[p]=mix(a[p],b[p],k); return st; };

/* the sphere, once it has left the hero, keeps the angle it had there: q is that angle, w how firmly it is held (eases off back in the hero) */
const pose=()=>new THREE.Quaternion().setFromEuler(new THREE.Euler(.12,-.42,-.42)), held={ on:false, w:0, q:pose(), shown:pose() };
const mouse={x:0,y:0,tx:0,ty:0,near:0}; let fq=null,fv=0,hintDone=false,intro=calm||TEST?1:0,T=0;
addEventListener('pointermove',e=>{ mouse.tx=e.clientX/W*2-1; mouse.ty=1-e.clientY/H*2; },{passive:true});

const hw=()=>Math.tan(Math.PI/12)*12*cam.aspect, hh=()=>Math.tan(Math.PI/12)*12;
const items=$$('#cloud li').map((n,i,a)=>({ n, g:+n.dataset.g, i, on:1, a:0 }));

function dom(dt,k){
  id('open').classList.toggle('in',sy>sec.open.y-H*.25);
  /* names orbiting the bean */
  if(sec.stack.h&&sy>sec.stack.y-H&&sy<sec.stack.y+sec.stack.h){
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
  const k=calm||TEST?1:1-Math.exp(-dt*7); ty=scrollY; sy=Math.abs(ty-sy)>H*3||calm?ty:mix(sy,ty,1-Math.exp(-dt*22)); if(Math.abs(ty-sy)<.3) sy=ty; if(TEST) sy=ty;
  if(!calm) T+=dt; mouse.x+=(mouse.tx-mouse.x)*k*.6; mouse.y+=(mouse.ty-mouse.y)*k*.6; intro=Math.min(1,intro+(ready?dt/1.7:0));
  dom(dt,k); if(!ok) return;
  const s=sample(sy), I=1-Math.pow(1-intro,4), X=hw(), Y=hh(), b=bean.root, c=sy>sec.contact.y-H*1.05&&!calm?1:0, glow=s.glow*(1+c*.10*Math.sin(T*.55)); let any=false; if(sy>sec.contact.y-H*1.05) s.y=perchY();
  const bx=s.x*X, by=s.y*Y, dist=Math.hypot(mouse.x*X-bx,mouse.y*Y-by), hot=sy<H*.6&&!narrow?clamp(1-dist/(s.s*1.7)):0;
  mouse.near+=(hot-mouse.near)*k*.5; if(hot>.5&&!hintDone){ hintDone=true; id('hint').classList.add('gone'); }
  b.visible=s.s>.01; if(!b.visible){ bean.light.intensity=0; spin=0; } if(b.visible){ any=true;
    b.position.set(bx,by+(calm?0:Math.sin(T*.7)*.07),mix(-14,0,I)); b.scale.setScalar(s.s*mix(.2,1,I));
    bean.light.position.copy(b.position);
    b.rotation.set(s.rx-mouse.y*.16+c*.05*Math.sin(T*.21),s.ry+mouse.x*.28+(1-I)*4+c*.11*Math.sin(T*.16),s.rz+(1-I)*-2+c*.035*Math.sin(T*.19));
    /* once the Hero is left the shells stay shut, whatever the pointer does */
    const ajar=1-ease(clamp((sy-H*.04)/(H*.3)));
    /* Powering businesses: still shut, and its orbit holds still: no turn about its axis, and the lights on the rings pause */
    const turn=sy<sec.services.y?ease(clamp((sy-sec.open.y+H*.35)/(H*.45))):0;
    if(TEST) spin=0; else if(!calm) spin-=clamp(spin*1.5,-.5,.5)*dt; ringT+=dt*(1-turn);
    if(sy>2){ if(!held.on){ held.on=true; held.q.copy(held.shown); held.w=1; } } else { held.on=false; held.w*=calm?0:Math.exp(-dt*5); if(held.w<.002) held.w=0; }
    /* on its way to Services it lets go, and turns as it always has */
    const fly=1-ease(clamp((sy-sec.services.y+H*.95)/(H*.5)));
    bean.update(T,{ open:clamp(s.open+mouse.near*.34*ajar+(sy<H?(1-I)*.1:0)), orbit:s.orbit*I, glow, spin, rt:ringT, hold:{ ...held, w:held.w*fly } }); }
  /* services: scroll only says where he should be next. Time decides how he gets there: he gathers way, glides at a steady pace, lingers by the heading
     and at every service, and settles, however hard the wheel is turned. Left well behind, he picks up a little. The same in both directions */
  const S=sec.services, lo=S.y-H*.95, hi=S.y+S.h-H*.78, after=S.y+S.h-H*.04, inS=sy>lo&&sy<after; let show=0, sky=0, top=1; /* the sky holds until he has gone, then gives way to the backdrop, and the same backwards */
  if(inS){ if(soon!=null&&sy<after-(after-hi)*.55) aim=soon; const want=flight(((Math.min(aim??sy,hi)-S.y)/(S.h-H)*SPAN-LEAD)/STEP);
    if(fq==null||Math.abs(want-fq)>8||TEST||calm){ fq=calm&&!TEST?clamp(Math.round(want),0,LAST):want; fv=0; if(TEST) fv=window.__BO_V||0; }
    else for(let n=0;n<2;n++){ const h=dt/2, gap=want-fq, far=Math.abs(gap), stop=fq<-.26?-.52:clamp(Math.round(fq),0,LAST), pace=((going?2.2:.5)+.8*Math.max(0,far-1.25))*(1-((going?(fq<-.26?.15:.22):.84)-.5*clamp((far-1.6)/.9))*Math.exp(-Math.pow((fq-stop)/.15,2))); fv+=(pace*Math.tanh(gap*(going?1.9:1.2)/pace)-fv)*(1-Math.exp(-(going?9:4.5)*h)); /* on a turn of the wheel he gets going at once */ fq+=fv*h; }
    show=ease(clamp((sy-lo)/(H*.7)))*ease(clamp((hi-sy)/(H*.7))); top=clamp((sy-lo)/(H*.75)); sky=ease(clamp((sy-lo)/(H*.7)))*ease(clamp((after-sy)/(after-hi))); setSvc(clamp(Math.round(fq),0,LAST)); }
  if(scrollY+H>sec.eco.y&&scrollY<sec.eco.y+sec.eco.h){ orbit?.draw(T); topics?.draw(T); }
  if(any||inS||frame.was){ R.clear(); if(inS){ space.draw(R,fq,fv*1.6,T,calm?0:dt,show,mouse,sky,top); R.clearDepth(); } else if(fq!=null){ fq=null; space.hide(); } if(any) R.render(scene,cam); if(b.visible) bloom.draw(R,scene,cam,glow*I); } frame.was=any||inS;
}

/* ---------- Loop, with resolution that steps down on slow devices ---------- */
let last=0,jam=0,live=false,ready=false,slow=0;
const tick=t=>{ if(!live) return; const raw=(t-last)/1000; last=t; jam+=Math.max(0,raw*1000-60); /* time the page was too busy to listen */ const dt=Math.min(.05,raw); frame(dt);
  if(ok&&raw>.026&&raw<.5) slow++; else slow=Math.max(0,slow-.5); if(slow>50&&dpr>.8){ dpr=Math.max(.8,dpr*.8); slow=0; size(); }
  if(calm&&--calmLeft<0){ live=false; return; } requestAnimationFrame(tick); };
let calmLeft=40; const wake=()=>{ calmLeft=40; if(!live&&!TEST&&!document.hidden){ live=true; last=performance.now(); requestAnimationFrame(tick); } };
document.addEventListener('visibilitychange',()=>{ if(document.hidden) live=false; else wake(); });
addEventListener('scroll',()=>{ theme(); id('bar').classList.toggle('moved',scrollY>40); if(calm) wake(); },{passive:true});
let rw=0; const resize=()=>{ size(); K=keys(); theme(); wake(); }; addEventListener('resize',()=>{ const w=innerWidth; if(w===rw&&narrow&&Math.abs(innerHeight-H)<140) return; rw=w; resize(); });
new ResizeObserver(()=>{ measure(); K=keys(); }).observe($('main'));

/* ---------- One wheel gesture, one stage: only moves the scroll position, the scenes follow it as they always have ---------- */
const stages=()=>{ const at=(k,n,f)=>sec[k]?.h?Array.from({length:n},(_,i)=>sec[k].y+f(i)*(sec[k].h-H)):[];
  return [0,sec.open.y+H*.2,...at('services',LAST+2,i=>(i?LEAD+(i-1)*STEP:.2)/SPAN),sec.eco.y,...(sec.eco.h>H*1.15?[sec.eco.y+sec.eco.h-H]:[]),...at('orb',5,i=>i/4.35),...at('why',6,i=>(i+.12)/5.42),...at('stack',1,()=>.5),sec.contact.y]; };
/* aim: where the wheel is taking him within Our Services. He sets off for it at once, while the page is still easing into its own move */
let aim=null, soon=null, spin=0, ringT=0, going=false, queued=0, dest=0, heading=0, there=false, openAt=0, freeAt=0;
/* the gesture being read: when its last event came, its direction, its strongest and since then weakest event */
let wheelAt=0, dirAt=0, notch=0, peak=0, low=0, rises=0, began=0, jamAt=0;
const inTour=y=>y>=sec.services.y-2&&y<=sec.services.y+sec.services.h-H+2;
/* From "Turn your ideas..." through to the Our Services heading, and back, the page answers the wheel at once: no pause to sit out on arrival,
   a start that is already moving, and a new gesture on the way turns round or carries on from the speed it has */
const first=()=>sec.services.y+.2/SPAN*(sec.services.h-H), inFlow=y=>y>=sec.open.y+H*.2-2&&y<=first()+2;
let flow=false, speed=0, run0=0;
const stream=(y,to)=>{ const v0=speed, D=to-y, ms=1050+330*Math.abs(D)/H, v=Math.sign(D)===Math.sign(v0)&&Math.abs(v0)>Math.abs(D)/ms?Math.sign(D)*Math.min(Math.abs(v0),2.6*Math.abs(D)/ms):v0||D/ms*.9, me=++run0, rest=Math.abs(to-first())<2?700:0; let at=y, el=0, was=performance.now(), done=0; going=flow=true; queued=0; dest=to; heading=Math.sign(D); there=false;
  const go=()=>{ if(me!==run0) return; const n=performance.now(), dt=Math.min(120,n-was); was=n; if(Math.abs(scrollY-at)>4){ going=flow=false; queued=speed=0; openAt=n; return; }
    if(!done){ el+=dt; const k=Math.min(1,el/ms), q=k*k*(3-2*k), next=y+D*q+v*ms*k*(1-k)*(1-k); if(dt) speed=(next-at)/dt; at=next; scrollTo(0,at); if(k===1){ done=n; there=true; speed=0; } }
    if(done&&(queued||n-done>=rest||n-wheelAt>160)){ going=flow=false; openAt=n; onward(); return; }
    requestAnimationFrame(go); }; go(); };
/* already moving on the first frame, still settling softly at the end */
const lift=k=>.4*(.5-.5*Math.cos(Math.PI*k))+.6*(1-(1-k)*(1-k));
const glide=d=>{ const y=scrollY, to=step(d,flow&&going&&!there?dest:y); aim=soon=null; if(to==null) return; if(inFlow(y)&&inFlow(to)){ stream(y,to); return; } flow=false; /* a move that leaves that stretch takes over: the glide's flag must not outlive it */ speed=0; const arrive=inFlow(to)&&!inTour(to); const t0=performance.now(), me=++run0, sv=sec.services, ms=clamp(1100+550*Math.abs(to-y)/H,1500,2300)*(y>=sv.y&&to>=sv.y&&y<sv.y+sv.h-H&&to<sv.y+sv.h-H?.52:Math.min(y,to)>=sec.eco.y-2&&Math.max(y,to)<=sec.contact.y+2?.62:1); /* quicker between topics, and between Transform and what follows it */ head=sv.y+.2/SPAN*(sv.h-H), leaves=Math.abs(y-head)<H*.08, hold=arrive?0:Math.abs(to-head)<2?700:1500; let at=y, done=0; going=true; queued=0; dest=to; heading=d; there=false; if(inTour(y)&&y<sv.y+sv.h-H-2) aim=to; else if(d<0&&inTour(to)) soon=to; /* from below: as soon as the sky is back */
  const go=()=>{ if(me!==run0) return; const n=performance.now(), k=Math.min(1,(n-t0)/ms); if(Math.abs(scrollY-at)>4){ going=false; queued=0; aim=soon=null; openAt=n; return; } /* something else moved the page: leave it be */
    if(!done){ at=mix(y,to,leaves?.5-.5*Math.cos(Math.PI*Math.pow(k,.48)):lift(k)); scrollTo(0,at); if(k===1){ done=n; there=true; } }
    else if(queued||n-done>(arrive?0:fq==null?700:hold)||n-wheelAt>160){ /* arrived and the wheel has gone quiet: the next turn is a new gesture, so answer it at once */ going=false; aim=soon=null; openAt=n; onward(); return; } /* he has arrived, the stage can be read */
    requestAnimationFrame(go); }; go(); };
/* The stop after the one he is heading for, never counted from a place in between. Gestures made on the way are counted, one back takes off one forward,
   and they are played one stop at a time as each move lands */
const step=(d,from)=>{ const L=stages(); return d>0?L.find(v=>v>from+H*.2):L.filter(v=>v<from-H*.2).pop(); };
const more=d=>{ const L=stages(), i=L.reduce((b,v,j)=>Math.abs(v-dest)<Math.abs(L[b]-dest)?j:b,0); if(L[i+queued+d]!=null) queued+=d; };
const onward=()=>{ const q=queued, d=Math.sign(q); queued=0; if(!d) return; glide(d); if(going) queued=q-d; };
/* Is this event the start of a new gesture? A pause, a change of direction, or a swipe that had died down and clearly picks up again.
   The last weak events of a swipe, a page that was busy for a moment, and an event without vertical movement are not */
const begins=(d,a,n)=>{ const quiet=n-wheelAt, gap=quiet-(jam+Math.max(0,n-last-60)-jamAt), flip=d!==dirAt, rate=a/Math.max(1,quiet/17); wheelAt=n; jamAt=jam+Math.max(0,n-last-60);
  let anew;
  if(flip&&dirAt&&gap<=140&&(a<4||a<notch*.25)){ notch*=.7; return false; } /* a finger lifting off */
  if(flip) anew=true;
  else if(gap>140) anew=!(gap<600&&a<50&&a<=notch&&a*3<peak); /* the last of a fading swipe */
  else { rises=low<peak*.35&&rate>low*2+8&&n-began>250?rises+1:0; anew=rises>1; }
  dirAt=d; notch=a; if(anew){ began=n; peak=low=a; rises=0; } else if(a>peak) peak=low=a; else low=Math.min(low,a); return anew; };
addEventListener('wheel',e=>{ const d=Math.sign(e.deltaY), n=performance.now(), a=Math.abs(e.deltaY)*(e.deltaMode===1?33:e.deltaMode===2?H:1);
  if(e.ctrlKey) return; if(busy){ e.preventDefault(); if(d) begins(d,a,n); return; }
  if(calm||flat()||!ready||!menu.hidden) return;
  if(!d||Math.abs(e.deltaX)>Math.abs(e.deltaY)){ if(going) e.preventDefault(); return; } /* sideways: must not nudge the page off its move */
  const same=a===notch&&a>=50, anew=begins(d,a,n);
  if(!going&&(d>0?scrollY>=sec.contact.y-2:scrollY>sec.contact.y+2)){ freeAt=n; return; } /* the form and footer scroll freely */
  e.preventDefault();
  if(going){ if(!anew) return; if(flow&&!there&&!queued&&d!==heading) glide(d); /* turns round where it is */ else more(d); }
  else if(anew||(same&&n-(inTour(scrollY)?openAt:freeAt)>900)) glide(d); },{passive:false});

/* ---------- Navigation: an orbit closes over the page, then opens on the new section ---------- */
const menu=id('menu'), burger=id('burger');
const toggle=o=>{ menu.hidden=!o; burger.setAttribute('aria-expanded',o); burger.setAttribute('aria-label',o?'Close menu':'Open menu'); document.body.classList.toggle('menu-open',o); if(o) $('a',menu).focus(); };
burger.onclick=()=>toggle(menu.hidden); addEventListener('keydown',e=>{ if(busy&&/^(Arrow|Page|Home|End| )/.test(e.key)) e.preventDefault(); if(!busy&&e.key==='Escape'&&!menu.hidden){ toggle(false); burger.focus(); } });
const wipe=id('wipe'); let busy=false;
/* Links in the menu: the opening screen itself comes back, draws its ring once more, and opens on the chosen section as it did on the first visit */
const loader=id('loader'), moved=()=>new Promise(r=>{ const end=e=>{ if(e&&(e.target!==loader||e.propertyName!=='clip-path')) return; clearTimeout(late); loader.removeEventListener('transitionend',end); r(); }, late=setTimeout(end,1400); loader.addEventListener('transitionend',end); });
const reload=async to=>{ busy=true; root.style.touchAction='none'; const t0=performance.now();
  loader.getAnimations({ subtree:true }).forEach(a=>{ if(a.animationName){ a.play(); a.currentTime=-450; } }); document.body.classList.add('again'); await moved();
  await new Promise(r=>setTimeout(r,Math.max(0,1650-performance.now()+t0))); if(!loader.isConnected) return; /* the ring is drawn */
  if(!menu.hidden) toggle(false); scrollTo({ top:to.id==='services'&&!flat()?first():to.id==='about'&&!flat()?sec.open.y+H*.2:to.getBoundingClientRect().top+scrollY, behavior:'instant' }); sy=ty=scrollY; to.tabIndex=-1; to.focus({ preventScroll:true }); theme(); wake();
  await new Promise(r=>setTimeout(r,120)); if(!loader.isConnected) return; /* the section is drawn behind it */
  document.body.classList.remove('again'); await moved(); root.style.touchAction=''; busy=false; };
document.addEventListener('click',e=>{ const a=e.target.closest('a[href^="#"]'); if(!a) return; const to=id(a.getAttribute('href').slice(1)); if(!to) return; e.preventDefault(); if(busy) return; if(!calm&&a.closest('.links,.menu,.hero-foot .row,.bar > .btn,.bar > .logo')){ reload(to); return; } if(!menu.hidden) toggle(false);
  const jump=()=>{ scrollTo({top:to.getBoundingClientRect().top+scrollY,behavior:'instant'}); to.tabIndex=-1; to.focus({preventScroll:true}); theme(); wake(); };
  if(calm||!wipe.animate||Math.abs(to.getBoundingClientRect().top)<H*.6){ jump(); return; }
  busy=true; const x=(e.clientX||W/2)+'px',y=(e.clientY||H/2)+'px', o={ duration:560, easing:'cubic-bezier(.7,0,.2,1)', fill:'forwards' }; wipe.style.visibility='visible';
  wipe.animate({ clipPath:[`circle(0 at ${x} ${y})`,`circle(150% at ${x} ${y})`] },o).onfinish=()=>{ jump(); const b=wipe.animate({ clipPath:['circle(150% at 50% 120%)','circle(0 at 50% 120%)'] },{...o,duration:720,delay:90}); b.onfinish=()=>{ wipe.getAnimations().forEach(q=>q.cancel()); wipe.style.visibility='hidden'; busy=false; }; }; });

if(!calm&&matchMedia('(hover:hover)').matches) $$('[data-magnet]').forEach(b=>{ b.addEventListener('pointermove',e=>{ const r=b.getBoundingClientRect(); b.style.translate=`${(e.clientX-r.left-r.width/2)*.22}px ${(e.clientY-r.top-r.height/2)*.32}px`; }); b.addEventListener('pointerleave',()=>b.style.translate=''); });

/* the big logo in the footer comes in once a good part of it is in view */
{ const big=$('.biglogo'), wrap=big?.parentElement; if(big){ const go=()=>{ big.classList.add('on'); wrap.classList.add('on'); }; if(!('IntersectionObserver' in window)) go(); else { /* its wrapper is watched: the logo itself starts hidden, and never counts as seen */
  const io=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)){ go(); io.disconnect(); } },{ threshold:.6 }); io.observe(wrap); } } }

/* the small spheres on the O go round their own orbits, and slip behind the O where its orbit line breaks */
{ const moons=$$('.biglogo .moon'); if(moons.length&&!calm&&'IntersectionObserver' in window){
  const O={ a:{x:619.751,y:190.5241,r1:145.6653,r2:41.2242,ux:-.8331,uy:.5531,p:11,gaps:[[-2.275,-2.058],[.739,1.139],[1.308,1.872]]},
            b:{x:622.1338,y:197.0939,r1:138.8873,r2:49.4786,ux:.2383,uy:.9712,p:14,gaps:[[-1.925,-1.195],[1.307,1.824]]} };
  const wrapT=t=>{ t=(t+Math.PI)%(2*Math.PI); return (t<0?t+2*Math.PI:t)-Math.PI; };
  const seen=(o,t)=>{ let v=1; for(const [s,e] of o.gaps){ if(t>s&&t<e) return 0; v=Math.min(v,Math.abs(t-s)/.14,Math.abs(t-e)/.14); } return v; };
  let on=false, age=0, last=0;
  const tick=now=>{ if(!on) return; age+=Math.min(now-last,100)/1000; last=now;
    for(const m of moons){ const o=O[m.dataset.o], t=wrapT(+m.dataset.t+age/o.p*2*Math.PI), c=Math.cos(t), s=Math.sin(t);
      m.setAttribute('cx',(o.x+o.r1*c*o.ux-o.r2*s*o.uy).toFixed(2)); m.setAttribute('cy',(o.y+o.r1*c*o.uy+o.r2*s*o.ux).toFixed(2)); m.style.opacity=seen(o,t).toFixed(3); }
    requestAnimationFrame(tick); };
  new IntersectionObserver(es=>{ const v=es.some(e=>e.isIntersecting); if(v&&!on){ on=true; last=performance.now(); requestAnimationFrame(tick); } else if(!v) on=false; }).observe(moons[0].ownerSVGElement); } }

/* ---------- Enquiry: composes a message, the visitor sends it ---------- */
const form=id('form'), compose=()=>{ const f=new FormData(form), need=f.getAll('need'), name=f.get('name').trim(), firm=f.get('company').trim(), mail=f.get('email').trim(), msg=f.get('msg').trim();
  const t=[`Hi BeanOrbit, ${name?`I’m ${name}${firm?` from ${firm}`:''}. `:firm?`I’m from ${firm}. `:''}I’d like to talk about ${need.length?need.map(x=>x==='Other'?'something else':x).join(', '):'a project'}.`,msg,mail&&`Email: ${mail}`].filter(Boolean).join('\n\n');
  id('wa').href='https://wa.me/916282182642?text='+encodeURIComponent(t); id('em').href='mailto:admin@beanorbit.com?subject='+encodeURIComponent('Project enquiry'+(name?' from '+name:''))+'&body='+encodeURIComponent(t); };
form.addEventListener('input',compose); form.addEventListener('submit',e=>e.preventDefault()); compose();

/* On a slow connection the astronaut can arrive after the page opens: prepare him right away, while he is out of sight */
if(ok) space.ready.then(()=>{ if(ready&&!TEST){ space.prepare(R,()=>going).catch(()=>{}).then(()=>{ if(fq==null){ space.draw(R,0,0,0,0,1,mouse); space.draw(R,0,0,0,0,1,mouse,1,.5); space.hide(); R.clear(); frame.was=true; frame(0); } wake(); }); } },()=>console.warn('The astronaut model could not be loaded'));

/* ---------- Start ---------- */
setGroup(-1); rw=innerWidth; resize();
const open=()=>{ if(ready) return; resize(); if(ok) try{ /* draw everything once behind the loader, so nothing is prepared mid-scroll */ const cull=[]; scene.traverse(o=>{ if(o.frustumCulled){ o.frustumCulled=false; cull.push(o); } }); bean.root.visible=true; R.render(scene,cam); bloom.draw(R,scene,cam,1); for(let i=0;i<=LAST;i++) space.draw(R,i,0,0,0,1,mouse); space.draw(R,LAST,0,0,0,1,mouse,1,.5); space.hide(); orbit?.draw(0); topics?.draw(0); R.clear(); frame.was=true; cull.forEach(o=>o.frustumCulled=true); }catch(e){} ready=true; document.body.classList.add('ready'); wake(); rotateTitle(); };
if(TEST){ open(); window.__bo={ draw(t){ T=t; frame(0); theme(); frame(0); }, setGroup,measure,resize,get err(){ return R?.getContext().getError(); } }; }
else Promise.race([ Promise.all([document.fonts.load('500 40px "Mona Sans"'),new Promise(r=>setTimeout(r,calm?0:900)),ok&&space.ready.catch(()=>{})]), new Promise(r=>setTimeout(r,2600)) ]).then(open,open);
