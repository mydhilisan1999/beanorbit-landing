/* The three pictures in the glass boxes, alive: sheets that float, rings that turn, a wave that flows. Each keeps its own time.
   One canvas lies over the row and draws only where the still pictures are, so the boxes and their words never move. Without WebGL, or with reduced motion, the stills stay */
import * as THREE from 'three';
import { glowTexture, makeBloom } from './scene.js';
import { NOISE } from './ecosystem.js';
const { sin, cos, PI, min, max, abs, tan } = Math, mix=(a,b,k)=>a+(b-a)*k;
const VIEW=`varying vec3 vN,vP,vO; varying vec2 vU; void main(){ vU=uv; vO=position; vec4 v=modelViewMatrix*vec4(position,1.); vP=v.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*v; }`;


export function makeTopics(row,small){
  const imgs=[...row.querySelectorAll('img')], canvas=document.createElement('canvas'); canvas.setAttribute('aria-hidden','true');
  const R=new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true }); R.toneMapping=THREE.NeutralToneMapping; R.toneMappingExposure=1.08; R.autoClear=false;
  const cam=new THREE.PerspectiveCamera(20,1,.1,90), T={value:0}, O={value:1}, S={value:4}, PX={value:1}, soft=glowTexture(), bloom=makeBloom(), K=tan(PI/18); let scene=null;
  const mat=(fs,u={},o={},vs=VIEW)=>new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ uO:O,uT:T,uS:S,uPx:PX, ...u }, vertexShader:vs, fragmentShader:`uniform float uO,uT,uS; ${fs}`, ...o });
  const add={ blending:THREE.AdditiveBlending }, mesh=(g,m,order=0,p)=>{ const k=new THREE.Mesh(g,m); k.renderOrder=order; k.frustumCulled=false; p.add(k); return k; };
  const sprite=(color,size,order,p)=>{ const k=new THREE.Sprite(new THREE.SpriteMaterial({ map:soft, color, transparent:true, depthWrite:false, ...add })); k.scale.setScalar(size); k.renderOrder=order; k.userData.c=new THREE.Color(color); p.add(k); return k; };
  const light=(k,v)=>{ k.material.color.copy(k.userData.c).multiplyScalar(v); k.material.opacity=O.value; k.visible=v*O.value>.004; };

  const pts=(a,m,order,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(a,3)); const k=new THREE.Points(g,m); k.frustumCulled=false; k.renderOrder=order; p.add(k); return k; };
  const uni=()=>({ uL:{value:1},uA:{value:1} });
  function layers(){ const g=new THREE.Group(), u=uni(), tilt=new THREE.Group(); tilt.rotation.x=.50; g.add(tilt);
    const m=mat(`uniform float uL,uA; varying vec2 vU; varying vec3 vP; void main(){ vec2 p=abs(vU-.5)*2.; float d=1.-max(p.x,p.y); vec2 q=fract(vU*15.)-.5; float dot_=smoothstep(.20,.05,length(q)), c0=exp(-dot(vU-.5,vU-.5)*5.), sw=exp(-pow((fract((vU.x+vU.y)*.5-uT*.11+vP.y*.2)-.5)*8.,2.));
        vec3 c=mix(vec3(.80,.48,.15),vec3(.98,.74,.40),vU.x*.6+vU.y*.4); c=mix(c,vec3(.46,.32,.80),smoothstep(.75,0.,vU.x+vU.y)*.35); c=mix(c,vec3(1.06,.92,.70),max(exp(-d*46.)*.8,dot_*.6)); float a=.17+.22*c0+.24*sw+dot_*(.30+.5*sw)+exp(-d*46.)*1.1+exp(-d*9.)*.22; gl_FragColor=vec4(c*(.85+.6*exp(-d*46.)),a*uL*uA*uO); }`,u,{ ...add, side:2 });
    const e=mat(`uniform float uL,uA; varying vec2 vU; void main(){ vec2 p=abs(vU-.5)*2.; float d=1.-max(p.x,p.y); gl_FragColor=vec4(.90,.65,.32,(exp(-d*40.)*.55+.05)*uL*uA*uO); }`,u,{ ...add, side:2 });
    const pl=new THREE.PlaneGeometry(1.42,1.42), L=[-1,0,1].map(y=>{ const k=new THREE.Group(); [[m,0],[e,-.07]].forEach(([q,z])=>{ const b=mesh(pl,q,3,k); b.rotation.set(-PI/2,0,PI/4); b.position.y=z; }); tilt.add(k); return { k,y }; });
    return { g,u,update(t,w){ L.forEach(({k,y})=>{ k.position.y=y*.66+.052*sin(t*(.66+.13*y)+y*2.1); k.rotation.y=.045+.014*sin(t*.31+y); }); } }; }
  function wave(){ const g=new THREE.Group(), u=uni(), nx=small?70:104, nz=small?30:44, H=`float hgt(vec2 p){ float a=exp(-pow(p.x-.42-.10*sin(uT*.3),2.)*5.5)*1.05+exp(-pow(p.x+.62,2.)*6.)*.52; a*=(.72+.28*cos(p.y*1.9+uT*.25))*(1.+.075*sin(uT*1.05)+.04*sin(uT*1.73+p.x*2.)); a+=.052*sin(p.x*4.2-uT*1.15+p.y*1.4); return a+.085*sin(p.x*5.+uT*.8+p.y*3.)+.05*sin(p.y*7.-uT*.6); }`;
    const vs=`uniform float uT,uL,uPx; varying float vH,vZ,vX; ${H} void main(){ vec2 p=position.xy; float y=hgt(p)*(.12+.88*uL); vH=y; vZ=p.y; vX=p.x; vec3 q=vec3(p.x,-.92+y+(p.y+1.)*.32,-.30*p.y); vec4 v=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; gl_PointSize=uPx*.019/max(-v.z,.5)+.7; }`;
    const col=`vec3 c=mix(vec3(.15,.40,.78),vec3(.50,.69,1.06),smoothstep(0.,.55,vH)); c=mix(c,vec3(.92,.96,1.08),smoothstep(.72,1.2,vH));`;
    const G=new THREE.PlaneGeometry(2.6,2,nx,nz); mesh(G,mat(`uniform float uL,uA; varying float vH,vZ,vX; void main(){ ${col} float a=(.02+.075*smoothstep(0.,1.1,vH))*smoothstep(1.3,1.1,abs(vX)); gl_FragColor=vec4(c,a*uL*uA*uO); }`,u,{ ...add, side:2 },vs),3,g);
    const a=[]; for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++) a.push(-1.27+2.54*i/nx,-1+2*j/nz,0);
    pts(a,mat(`uniform float uL,uA; varying float vH,vZ,vX; void main(){ float d=length(gl_PointCoord-.5)*2.; ${col} gl_FragColor=vec4(c,smoothstep(1.,.25,d)*(.14+.50*smoothstep(1.,-1.,vZ))*(.45+.55*smoothstep(0.,.8,vH))*smoothstep(1.28,1.12,abs(vX))*uL*uA*uO); }`,u,add,vs),4,g); return { g,u,update(){} }; }
  function ring(){ const g=new THREE.Group(), u=uni(), tilt=new THREE.Group(); tilt.rotation.set(-.95,.42,0); g.add(tilt);
    const body=mesh(new THREE.TorusGeometry(.80,.135,28,150),mat(`uniform float uL,uA; varying vec3 vN,vP; varying vec2 vU; ${NOISE} void main(){ vec3 n=normalize(vN), e=normalize(-vP); float f=pow(1.-clamp(dot(n,e),0.,1.),1.7), run=exp(-pow((fract(vU.x-uT*.06)-.5)*6.,2.)); vec2 q=vU*vec2(150.,16.); float s=smoothstep(.30,.06,length(fract(q)-.5))*step(.45,h2(floor(q)));
        vec3 c=mix(vec3(.05,.31,.54),vec3(.26,.88,1.10),f); c=mix(c,vec3(.18,.78,.76),.28*(.5+.5*sin(vU.x*6.2832+.8))); c+=vec3(.74,.98,1.08)*(s*(.35+.9*run)+run*f*.8); gl_FragColor=vec4(c,(.34+.5*f+.45*s)*uL*uA*uO); }`,u),3,tilt);
    const line=mat(`uniform float uL,uA; varying vec2 vU; void main(){ float r=exp(-pow((fract(vU.x-uT*.10)-.5)*7.,2.)); gl_FragColor=vec4(mix(vec3(.19,.76,.98),vec3(.88,.99,1.08),r),(.34+.85*r)*uL*uA*uO); }`,u,add), orb=[[1.08,.25,.1],[1.13,-.35,.5],[.60,.15,-.4]].map(([r,x,y])=>{ const k=new THREE.Group(); k.rotation.set(x,y,0); mesh(new THREE.TorusGeometry(r,.0055,6,160),line,4,k); const b=sprite(0xb4f2ff,.17,5,k); tilt.add(k); return { k,b,r }; });
    return { g,u,update(t,w){ body.rotation.z=t*.06; tilt.rotation.z=t*.085; orb.forEach(({b,r},i)=>{ const a=t*(.34-.08*i)+i*2.2; b.position.set(cos(a)*r,sin(a)*r,0); light(b,u.uL.value*u.uA.value); }); } }; }


  /* make, half height of the view, turn, its own clock, and how its glow breathes */
  const all=[[layers,1.28,.18,t=>t,t=>.85],[ring,1.28,0,t=>t*.91+7,t=>.85],[wave,1.18,-.14,t=>t*1.07+19,t=>.90+.24*sin(t*.62)]].map(([make,v,ry,time,glow])=>{ const s=new THREE.Scene(), o=make(); o.g.rotation.y=ry; s.add(o.g); s.traverse(k=>{ if(k.material) k.layers.enable(1); }); return { s,o,v,time,glow }; });
  const PAD=1.42; let w=0,h=0,d=1,box=[]; const buf=new THREE.Vector2(); R.getDrawingBufferSize=v=>v.copy(buf);
  row.append(canvas); row.classList.add('alive');
  return {
    size(dpr){ const a=row.clientWidth, b=row.clientHeight; if(!a||!b) return; if(a!==w||b!==h||d!==dpr){ w=a; h=b; d=dpr; R.setPixelRatio(d); R.setSize(w,h,false); }
      /* where each still sits inside its box, with a little room round it so nothing is cut while it moves */
      box=imgs.map((e,i)=>{ const q=e.width&&e.naturalWidth?e.naturalWidth/e.naturalHeight:i===2?616/520:1, W=e.offsetWidth, H=e.offsetHeight, y=min(H,W/q), x=y*q; return { x:e.offsetLeft+W/2-x*PAD/2, y:e.offsetTop+H/2-y*PAD/2, w:x*PAD, h:y*PAD }; });
      const m=box.map(b=>`radial-gradient(ellipse closest-side,#000 74%,transparent) ${b.x.toFixed(1)}px ${b.y.toFixed(1)}px/${b.w.toFixed(1)}px ${b.h.toFixed(1)}px no-repeat`).join(); canvas.style.webkitMask=m; canvas.style.mask=m; },
    draw(t){ if(!box.length) return; R.setScissorTest(false); R.setViewport(0,0,w,h); R.clear(); R.setScissorTest(true);
      all.forEach(({ s,o,v,time,glow },i)=>{ const b=box[i], q=time(t); scene=s; R.setViewport(b.x,h-b.y-b.h,b.w,b.h); R.setScissor(b.x,h-b.y-b.h,b.w,b.h); buf.set(Math.round(800*PAD*b.w/b.h),Math.round(800*PAD)); /* the glow is as wide, next to the picture, as in the still */
        T.value=q; cam.aspect=b.w/b.h; cam.position.set(0,0,v*PAD/(K*PAD)); cam.fov=2*Math.atan(K*PAD)*180/PI; cam.updateProjectionMatrix(); PX.value=b.h*d/(2*K*PAD); o.update(q,1); R.render(s,cam); PX.value=800/(2*K); bloom.draw(R,s,cam,glow(q)); }); },
    end(){ R.dispose(); R.forceContextLoss(); } };
}
