/* "Transform your business with AI": one ride along a track of light. A glowing core, three glass panels that each hold one statement,
   then the core again, joined by trails of light to the services it powers. s is the one number behind every pose: 0 core, 1 to 3 panels, 4 the whole system. */
import * as THREE from 'three';
import { glowTexture } from './scene.js';
import { warp } from './space.js';
import { makeCenter } from './center.js';
import { makeRocks } from './rocks.js';
const { sin, cos, PI, min, max, abs, tan } = Math, clamp=(v,a=0,b=1)=>min(b,max(a,v)), mix=(a,b,k)=>a+(b-a)*k, sm=(a,b,v)=>{ v=clamp((v-a)/(b-a)); return v*v*(3-2*v); };
const D=11, E=6.6, HUB=8.4, FLOOR=-.62, SIDE=[1,-1,1,-1,0];

export const NOISE=`float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }`;
const VIEW=`varying vec3 vN,vP,vO; varying vec2 vU; void main(){ vU=uv; vO=position; vec4 v=modelViewMatrix*vec4(position,1.); vP=v.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*v; }`;

const roundRect=(w,h,r)=>{ const s=new THREE.Shape(),x=-w/2,y=-h/2; s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.absarc(x+w-r,y+r,r,-PI/2,0); s.lineTo(x+w,y+h-r); s.absarc(x+w-r,y+h-r,r,0,PI/2); s.lineTo(x+r,y+h); s.absarc(x+r,y+h-r,r,PI/2,PI); s.lineTo(x,y+r); s.absarc(x+r,y+r,r,PI,1.5*PI); return s; };

/* small line icons, drawn once */
export const ICON={
  chat(c){ c.beginPath(); c.roundRect(26,32,76,52,16); c.stroke(); c.beginPath(); c.moveTo(44,84); c.lineTo(40,102); c.lineTo(62,84); c.stroke(); [48,64,80].forEach(x=>{ c.beginPath(); c.arc(x,58,4.2,0,7); c.fill(); }); },
  loop(c){ [0,PI].forEach(a=>{ c.save(); c.translate(64,64); c.rotate(a); c.beginPath(); c.arc(0,0,33,-2.75,-.35); c.stroke(); c.beginPath(); c.moveTo(19,-15); c.lineTo(32,-10); c.lineTo(36,-25); c.stroke(); c.restore(); }); c.beginPath(); c.arc(64,64,8,0,7); c.fill(); },
  code(c){ c.beginPath(); c.moveTo(44,40); c.lineTo(22,64); c.lineTo(44,88); c.moveTo(84,40); c.lineTo(106,64); c.lineTo(84,88); c.moveTo(72,34); c.lineTo(56,94); c.stroke(); },
  web(c){ c.beginPath(); c.roundRect(22,30,84,68,11); c.moveTo(22,50); c.lineTo(106,50); c.stroke(); c.beginPath(); c.moveTo(38,66); c.lineTo(62,66); c.moveTo(38,81); c.lineTo(54,81); c.stroke(); c.strokeRect(74,64,18,19); [34,45].forEach(x=>{ c.beginPath(); c.arc(x,40,3,0,7); c.fill(); }); },
  team(c){ [[64,48,12],[34,56,8.5],[94,56,8.5]].forEach(([x,y,r])=>{ c.beginPath(); c.arc(x,y,r,0,7); c.stroke(); }); c.beginPath(); c.moveTo(42,96); c.bezierCurveTo(42,66,86,66,86,96); c.moveTo(16,90); c.bezierCurveTo(17,76,26,72,35,73); c.moveTo(112,90); c.bezierCurveTo(111,76,102,72,93,73); c.stroke(); },
  ops(c){ c.beginPath(); for(let i=0;i<=80;i++){ const a=i/80*2*PI, d=1+sin(a)**2, x=64+42*cos(a)/d, y=64+50*sin(a)*cos(a)/d; i?c.lineTo(x,y):c.moveTo(x,y); } c.stroke(); } };
export const iconTexture=n=>{ const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d'); x.scale(2,2); x.lineWidth=5; x.lineCap=x.lineJoin='round'; x.strokeStyle=x.fillStyle='#fff'; ICON[n](x); x.shadowColor='#fff'; x.shadowBlur=22; x.globalAlpha=.6; ICON[n](x); const t=new THREE.CanvasTexture(c); t.anisotropy=4; return t; };
const NODES=['chat','loop','code','web','ops'];

export function makeEcosystem({ small, nebula, rock:grain, heads, says, nodes, center:parts }){
  const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(38,1,.1,90), O={value:0}, T={value:0}, S={value:0}, PX={value:1}, soft=glowTexture();
  const mat=(fs,u={},o={},vs=VIEW)=>new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ uO:O,uT:T,uS:S,uPx:PX, ...u }, vertexShader:vs, fragmentShader:`uniform float uO,uT,uS; ${fs}`, ...o });
  const add={ blending:THREE.AdditiveBlending }, mesh=(g,m,order=0,p=scene)=>{ const k=new THREE.Mesh(g,m); k.renderOrder=order; k.frustumCulled=false; p.add(k); return k; };
  const sprite=(color,size,order,p=scene)=>{ const k=new THREE.Sprite(new THREE.SpriteMaterial({ map:soft, color, transparent:true, depthWrite:false, ...add })); k.scale.setScalar(size); k.renderOrder=order; k.userData.c=new THREE.Color(color); p.add(k); return k; };
  const light=(k,v)=>{ k.material.color.copy(k.userData.c).multiplyScalar(v); k.material.opacity=O.value; k.visible=v*O.value>.004; };

  /* ---------- sky: one nebula behind every section. It wraps round without a seam when the camera turns ---------- */
  let skyDone; const skyReady=new Promise(r=>skyDone=r), sky={ value:new THREE.TextureLoader().load(nebula,skyDone,undefined,skyDone) }; sky.value.generateMipmaps=false; sky.value.minFilter=THREE.LinearFilter; sky.value.wrapS=THREE.RepeatWrapping;
  const SKY=`uniform sampler2D uM; vec3 sky(vec2 p){ float x=mod(p.x,.88); p.y=clamp(p.y,.001,.999); vec3 c=texture2D(uM,vec2(x,p.y)).rgb; if(x<.12) c=mix(texture2D(uM,vec2(x+.88,p.y)).rgb,c,smoothstep(0.,.12,x)); return c; }`;
  const tri=new THREE.PlaneGeometry(2,2), flatV=`varying vec2 q; void main(){ q=position.xy*.5+.5; gl_Position=vec4(position.xy,.99999,1.); }`;
  const back=mesh(tri,mat(`${SKY} uniform vec2 uA,uK; varying vec2 q; void main(){ vec3 c=sky(.5+(q-.5)*uK+uA); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/220.; gl_FragColor=vec4(c,uO); }`,{ uM:sky, uA:{value:new THREE.Vector2()}, uK:{value:new THREE.Vector2(1,1)} },{},flatV),-50);

  /* a quiet scatter of stars */
  let seed=77; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
  const pts=(a,m,order,p=scene)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(a,3)); const k=new THREE.Points(g,m); k.frustumCulled=false; k.renderOrder=order; p.add(k); return k; };
  { const a=[]; for(let i=0;i<(small?260:460);i++) a.push((rnd()-.5)*46,-3+rnd()*18,4-rnd()*76); pts(a,mat(`varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(.78,.76,1.,vA*pow(max(0.,1.-d),2.)*uO); }`,{},add,`uniform float uPx,uT; varying float vA; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); float r=fract(position.x*7.31+position.y*3.7); gl_PointSize=min(uPx*(.03+.07*r*r)/max(-v.z,1.)*2.2,uPx*.03)+1.; vA=(.25+.6*r)*(.75+.25*sin(uT*.9+r*40.))*smoothstep(5.,11.,-v.z); gl_Position=projectionMatrix*v; }`),-40); }

  /* ---------- the track ---------- */
  let amp=2.6, narrow=false; const X=s=>cos(PI*s)*amp*(s>3?1-sm(3,3.9,s):1);
  const at=(s,v=0,h=0,o=new THREE.Vector3())=>{ const e=.01, dx=(X(s+e)-X(s-e))/(2*e), L=Math.hypot(dx,D); return o.set(X(s)+v*D/L,FLOOR+h+v*cos(PI*s)*-.10*(s>3?1-sm(3,3.9,s):1),-D*s+v*dx/L); };
  const S0=-1.15,S1=4.75,NS=small?420:640, PROF=[[-1,-.30],[-1.06,-.16],[-1.04,-.02],[-.98,.035],[-.92,.03],[-.84,-.015],[-.5,-.03],[0,-.035],[.5,-.03],[.84,-.015],[.92,.03],[.98,.035],[1.04,-.02],[1.06,-.16],[1,-.30]];
  const ribbon=new THREE.BufferGeometry(), W=PROF.length, rp=new Float32Array((NS+1)*W*3), ru=new Float32Array((NS+1)*W*2), idx=[];
  for(let i=0;i<=NS;i++) for(let j=0;j<W;j++){ ru[(i*W+j)*2]=S0+(S1-S0)*i/NS; ru[(i*W+j)*2+1]=PROF[j][0]; if(i<NS&&j<W-1){ const a=i*W+j; idx.push(a,a+1,a+W,a+1,a+W+1,a+W); } }
  ribbon.setAttribute('position',new THREE.BufferAttribute(rp,3)); ribbon.setAttribute('uv',new THREE.BufferAttribute(ru,2)); ribbon.setIndex(idx);
  const DIM={value:0}; mesh(ribbon,mat(`uniform float uD; varying vec3 vN,vP; varying vec2 vU; ${NOISE}
    void main(){ float s=vU.x, v=vU.y, av=abs(v); vec3 n=normalize(vN), e=normalize(-vP); if(dot(n,e)<0.) n=-n; float f=pow(1.-clamp(dot(n,e),0.,1.),2.2);
      float lit=mix(.30,1.,smoothstep(uS+1.15,uS-.1,s));                                       /* light reaches each stretch as you do */
      float a=n2(vec2(v*5.+3.,s*1.3-uT*.05)), b=n2(vec2(v*17.+sin(s*1.3)*.6,s*2.1-uT*.09)), st=pow(a,2.2)*.8+pow(b,4.)*1.15;
      float near=0.; for(int i=0;i<5;i++){ float d=s-float(i); near+=exp(-d*d*16.)*(.45+.55*smoothstep(1.3,.2,abs(uS-float(i)))); }
      vec3 c=mix(vec3(.022,.021,.080),vec3(.135,.115,.40),f)+vec3(.24,.22,.66)*st*(.16+.62*f)*lit+vec3(.34,.25,.86)*near*(.13+.30*a)*lit;
      c+=vec3(.78,.74,1.25)*exp(-abs(av-.955)*60.)*(.20+.50*lit)+vec3(.36,.28,.95)*exp(-abs(av-.955)*10.)*.24*lit;                       /* lit rims */
      float w=fract(s*.42-uT*.055), pulse=exp(-pow((w-.5)*9.,2.)); c+=vec3(.62,.56,1.2)*pulse*(exp(-pow((v-.32*sin(s*1.7))*7.,2.))*.34+exp(-av*2.5)*.10)*lit;
      c*=mix(.45,1.,step(av,1.01)); c*=1.-uD*smoothstep(-8.5,-5.2,vP.z); float far=smoothstep(34.,12.,-vP.z), end=smoothstep(4.72,4.15,s)*smoothstep(-1.15,-.8,s);
      gl_FragColor=vec4(c,.95*far*end*uO); }`,{ uD:DIM },{ depthWrite:true, side:2 }),-20);

  /* two fine trails ride above the track and tie every stop together */
  const trailF=`uniform float uL,uF; varying vec2 vU; void main(){ float u=vU.x, on=smoothstep(uL+.02,uL-.10,u), p=0.; for(int i=0;i<2;i++){ float w=fract(u-uT*uF+float(i)*.5+uF*31.); p+=exp(-pow((w-.5)*15.,2.)); }
      float ends=smoothstep(0.,.10,u)*smoothstep(1.,.93,u); gl_FragColor=vec4(mix(vec3(.36,.42,1.),vec3(.80,.66,1.),u),(.10+on*(.42+1.25*p))*ends*uO); }`;
  const rails=[-.46,.5].map((v,i)=>mesh(new THREE.BufferGeometry(),mat(trailF,{ uL:{value:0},uF:{value:.05+.012*i} },add),-10)).map((m,i)=>({ m, v:i?.5:-.46 }));

  /* ---------- glass ---------- */
  const glassG=(w,h,r,d,b)=>{ const g=new THREE.ExtrudeGeometry(roundRect(w,h,r),{ depth:d, bevelSize:b, bevelThickness:b, bevelSegments:4, curveSegments:16 }); g.translate(0,0,-d/2); return g; };
  /* body, light rising from below, sheen, then the edge from its cool corner to its bright one, and the corner that keeps the violet of the place */
  const GLASS={ violet:['.045,.040,.17','.13,.11,.46','.20,.18,.52','.42,.50,1.35','.92,.74,1.45',0],
    cyan:['.020,.052,.140','.030,.165,.300','.100,.300,.430','.17,.74,1.06','.70,.97,1.10',.60],
    ice:['.034,.056,.160','.090,.155,.370','.250,.330,.480','.44,.64,1.12','.88,.94,1.08',.55],
    amber:['.046,.040,.104','.185,.118,.080','.330,.250,.170','1.02,.69,.26','1.10,.93,.68',.60] };
  const glassM=(w,h,r,k=1,[g0,g1,g2,eA,eB,vio]=GLASS.violet)=>mat(`uniform float uL,uA; varying vec3 vN,vP,vO; void main(){ vec3 n=normalize(vN), e=normalize(-vP); float side=1.-smoothstep(.5,.95,abs(dot(normalize(cross(dFdx(vO),dFdy(vO))),vec3(0.,0.,1.)))); float f=pow(1.-abs(dot(n,e)),2.2);
      vec2 B=vec2(${(w/2).toFixed(3)},${(h/2).toFixed(3)}), q=abs(vO.xy)-B+${r.toFixed(3)}; float d=-(length(max(q,0.))+min(max(q.x,q.y),0.)-${r.toFixed(3)}); vec2 p=vO.xy/B;                /* distance to the border */
      float sheen=smoothstep(.0,.5,sin((p.x*.9+p.y*.7+vP.x*.10+.4)*2.6))*.5+smoothstep(.75,1.,sin((p.x*.8-p.y*.5+vP.x*.14)*3.1))*.35;
      vec3 c=vec3(${g0})+vec3(${g1})*smoothstep(.5,-1.,p.y)+vec3(${g2})*sheen*smoothstep(-1.,1.,p.y)*.55; float a=.30+.14*sheen+f*.35;
      float edge=exp(-d*${(26/k).toFixed(1)}), halo=exp(-d*${(5.5/k).toFixed(1)}); vec3 ec=mix(vec3(${eA}),vec3(${eB}),smoothstep(-1.,1.,p.x*.6-p.y*.8));${vio?` ec=mix(ec,vec3(.50,.36,.98),smoothstep(.35,1.5,-p.x*.9-p.y*.8)*${vio.toFixed(2)});`:''}
      c+=ec*(edge*.55+halo*.13)*(.4+.8*uL); a+=edge*.35+halo*.08; float spark=pow(.5+.5*sin(p.x*2.2-p.y*2.9+1.2),6.); c=mix(c,ec*(.42+.95*spark)*(.45+.75*uL),side); a=mix(a,.92,side); gl_FragColor=vec4(c,clamp(a,0.,1.)*uA*uO); }`,{ uL:{value:0},uA:{value:1} });
  const PW=2.75,PH=3.1, panelG=glassG(PW,PH,.17,.09,.028);

  /* ---------- what the panels hold ---------- */
  const uni=()=>({ uL:{value:0},uA:{value:1} });
  function layers(){ const g=new THREE.Group(), u=uni(), tilt=new THREE.Group(); tilt.rotation.x=.50; g.add(tilt);
    const m=mat(`uniform float uL,uA; varying vec2 vU; varying vec3 vP; void main(){ vec2 p=abs(vU-.5)*2.; float d=1.-max(p.x,p.y); vec2 q=fract(vU*15.)-.5; float dot_=smoothstep(.20,.05,length(q)), c0=exp(-dot(vU-.5,vU-.5)*5.), sw=exp(-pow((fract((vU.x+vU.y)*.5-uT*.10+vP.y*.2)-.5)*8.,2.));
        vec3 c=mix(vec3(.80,.48,.15),vec3(.98,.74,.40),vU.x*.6+vU.y*.4); c=mix(c,vec3(.46,.32,.80),smoothstep(.75,0.,vU.x+vU.y)*.35); c=mix(c,vec3(1.06,.92,.70),max(exp(-d*46.)*.8,dot_*.6)); float a=.17+.22*c0+.14*sw+dot_*(.30+.5*sw)+exp(-d*46.)*1.1+exp(-d*9.)*.22; gl_FragColor=vec4(c*(.85+.6*exp(-d*46.)),a*uL*uA*uO); }`,u,{ ...add, side:2 });
    const e=mat(`uniform float uL,uA; varying vec2 vU; void main(){ vec2 p=abs(vU-.5)*2.; float d=1.-max(p.x,p.y); gl_FragColor=vec4(.90,.65,.32,(exp(-d*40.)*.55+.05)*uL*uA*uO); }`,u,{ ...add, side:2 });
    const pl=new THREE.PlaneGeometry(1.42,1.42), L=[-1,0,1].map(y=>{ const k=new THREE.Group(); [[m,0],[e,-.07]].forEach(([q,z])=>{ const b=mesh(pl,q,3,k); b.rotation.set(-PI/2,0,PI/4); b.position.y=z; }); tilt.add(k); return { k,y }; });
    return { g,u,update(t,w){ L.forEach(({k,y})=>{ k.position.y=y*mix(.10,.66,w)+.03*sin(t*.8+y*1.3); k.rotation.y=.07*sin(t*.35)+(1-w)*.8; }); } }; }
  function wave(){ const g=new THREE.Group(), u=uni(), nx=small?70:104, nz=small?30:44, H=`float hgt(vec2 p){ float a=exp(-pow(p.x-.42-.10*sin(uT*.3),2.)*5.5)*1.05+exp(-pow(p.x+.62,2.)*6.)*.52; a*=.72+.28*cos(p.y*1.9+uT*.25); return a+.085*sin(p.x*5.+uT*.8+p.y*3.)+.05*sin(p.y*7.-uT*.6); }`;
    const vs=`uniform float uT,uL,uPx; varying float vH,vZ,vX; ${H} void main(){ vec2 p=position.xy; float y=hgt(p)*(.12+.88*uL); vH=y; vZ=p.y; vX=p.x; vec3 q=vec3(p.x,-.92+y+(p.y+1.)*.32,-.30*p.y); vec4 v=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v; gl_PointSize=uPx*.019/max(-v.z,.5)+.7; }`;
    const col=`vec3 c=mix(vec3(.15,.40,.78),vec3(.50,.69,1.06),smoothstep(0.,.55,vH)); c=mix(c,vec3(.92,.96,1.08),smoothstep(.72,1.2,vH));`;
    const G=new THREE.PlaneGeometry(2.6,2,nx,nz); mesh(G,mat(`uniform float uL,uA; varying float vH,vZ,vX; void main(){ ${col} float a=(.02+.075*smoothstep(0.,1.1,vH))*smoothstep(1.3,1.1,abs(vX)); gl_FragColor=vec4(c,a*uL*uA*uO); }`,u,{ ...add, side:2 },vs),3,g);
    const a=[]; for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++) a.push(-1.27+2.54*i/nx,-1+2*j/nz,0);
    pts(a,mat(`uniform float uL,uA; varying float vH,vZ,vX; void main(){ float d=length(gl_PointCoord-.5)*2.; ${col} gl_FragColor=vec4(c,smoothstep(1.,.25,d)*(.14+.50*smoothstep(1.,-1.,vZ))*(.45+.55*smoothstep(0.,.8,vH))*smoothstep(1.28,1.12,abs(vX))*uL*uA*uO); }`,u,add,vs),4,g); return { g,u,update(){} }; }
  function ring(){ const g=new THREE.Group(), u=uni(), tilt=new THREE.Group(); tilt.rotation.set(-.95,.42,0); g.add(tilt);
    const body=mesh(new THREE.TorusGeometry(.80,.135,28,150),mat(`uniform float uL,uA; varying vec3 vN,vP; varying vec2 vU; ${NOISE} void main(){ vec3 n=normalize(vN), e=normalize(-vP); float f=pow(1.-clamp(dot(n,e),0.,1.),1.7), run=exp(-pow((fract(vU.x-uT*.06)-.5)*6.,2.)); vec2 q=vU*vec2(150.,16.); float s=smoothstep(.30,.06,length(fract(q)-.5))*step(.45,h2(floor(q)));
        vec3 c=mix(vec3(.05,.31,.54),vec3(.26,.88,1.10),f); c=mix(c,vec3(.18,.78,.76),.28*(.5+.5*sin(vU.x*6.2832+.8))); c+=vec3(.74,.98,1.08)*(s*(.35+.9*run)+run*f*.8); gl_FragColor=vec4(c,(.34+.5*f+.45*s)*uL*uA*uO); }`,u),3,tilt);
    const line=mat(`uniform float uL,uA; varying vec2 vU; void main(){ float r=exp(-pow((fract(vU.x-uT*.10)-.5)*7.,2.)); gl_FragColor=vec4(mix(vec3(.19,.76,.98),vec3(.88,.99,1.08),r),(.34+.85*r)*uL*uA*uO); }`,u,add), orb=[[1.08,.25,.1],[1.13,-.35,.5],[.60,.15,-.4]].map(([r,x,y])=>{ const k=new THREE.Group(); k.rotation.set(x,y,0); mesh(new THREE.TorusGeometry(r,.0055,6,160),line,4,k); const b=sprite(0xb4f2ff,.17,5,k); tilt.add(k); return { k,b,r }; });
    return { g,u,update(t,w){ body.rotation.z=t*.16; tilt.rotation.z=(1-w)*1.2; orb.forEach(({b,r},i)=>{ const a=t*(.45-.1*i)+i*2.2; b.position.set(cos(a)*r,sin(a)*r,0); light(b,u.uL.value*u.uA.value); }); } }; }

  const panels=[layers(),wave(),ring()].map((o,i)=>{ const g=new THREE.Group(), m=glassM(PW,PH,.17,1,GLASS[['amber','ice','cyan'][i]]), k=new THREE.Group(); mesh(panelG,m,2,g); k.add(o.g); g.add(k); const aura=sprite([0x5f3d18,0x3059b4,0x0d6a9c][i],4.6,1,g); aura.position.z=-.6; scene.add(g); return { g,m,o,aura,n:i+1 }; });

  /* ---------- the core ---------- */
  function core(R){ const g=new THREE.Group(), u=uni(), air=sprite(0x4a2ce0,R*5.2,0,g), heart=sprite(0x8f7bff,R*1.5,3,g); air.position.z=-.5;
    const shell=(side,k)=>mesh(new THREE.SphereGeometry(R,72,48),mat(`uniform float uL,uA; varying vec3 vN,vP,vO; varying vec2 vU; ${NOISE} void main(){ vec3 n=normalize(vN)*${side}, e=normalize(-vP), r=reflect(-e,n); float c=clamp(dot(n,e),0.,1.), f=pow(1.-c,2.1), fine=pow(1.-c,6.);
          float w=fbm(vec2(n.x*1.6+uT*.02,n.y*1.6)+fbm(n.xy*1.3+4.)*1.6); vec3 hue=mix(vec3(.24,.40,1.45),vec3(.92,.46,1.35),smoothstep(.35,-.75,n.x*.8+n.y*.35+(w-.5)*.9));
          vec3 k=vec3(.020,.018,.10)+hue*(f*.78+fine*.75)+hue*smoothstep(.40,.95,w)*.20*(.15+f); float win=exp(-pow((c-.40)*13.,2.))*smoothstep(.55,.95,dot(normalize(n.xy+1e-4),normalize(vec2(-.62,.78)))); k+=vec3(.85,.88,1.35)*win*.34;
          gl_FragColor=vec4(k*(.35+.75*uL),(${k?'.18+.80*f+win*.22':'.62'})*uA*uO); }`,u,{ side:k?0:1 }),k?6:1,g); shell('-1.',0); shell('1.',1);
    const a=[]; const M=small?64:92; for(let i=0;i<=M;i++) for(let j=0;j<=M/2;j++){ const x=(i/M*2-1),z=(j/(M/2)*2-1); if(x*x+z*z<.965) a.push(x*R*.97,0,z*R*.97); }
    const wv=`float y0(vec2 p){ float e=1.-smoothstep(.55,1.,length(p)); return (.30*exp(-pow(p.x-.02,2.)*9.)*cos(p.y*1.4)+.085*sin(p.x*7.+uT*.9)+.05*sin(p.y*6.-uT*.7+p.x*3.))*e; }`;
    pts(a,mat(`uniform float uL,uA; varying float vH,vR; void main(){ float d=length(gl_PointCoord-.5)*2.; vec3 c=mix(vec3(.30,.42,1.1),vec3(.95,.88,1.35),smoothstep(0.,.26,vH)); gl_FragColor=vec4(c,smoothstep(1.,.2,d)*(.16+.42*smoothstep(0.,.3,vH)+.22*smoothstep(.9,1.,vR))*uL*uA*uO); }`,u,add,`uniform float uT,uL,uPx; varying float vH,vR; ${wv} void main(){ vec2 p=position.xz/${R.toFixed(3)}; vR=length(p); vH=y0(p); vec4 v=modelViewMatrix*vec4(position.x,(vH*uL)*${R.toFixed(3)},position.z,1.); gl_Position=projectionMatrix*v; gl_PointSize=uPx*.017/max(-v.z,.5)+.6; }`),4,g);
    const f=[]; for(let i=0;i<54;i++){ const y=1-2*(i+.5)/54,q=Math.sqrt(1-y*y),b=i*2.39996; f.push(new THREE.Vector3(cos(b)*q,y,sin(b)*q).multiplyScalar(R*.93)); } const net=[]; f.forEach((p,i)=>f.forEach((q,j)=>{ if(j>i&&p.distanceTo(q)<R*.50) net.push(p,q); }));
    const lines=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(net),mat(`uniform float uL,uA; varying vec3 vO; void main(){ gl_FragColor=vec4(.45,.48,1.,(.05+.13*smoothstep(-.6,.9,sin(vO.x*3.+vO.y*2.+uT*.5)))*uL*uA*uO); }`,u,add,`varying vec3 vO; void main(){ vO=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`)); lines.renderOrder=3; g.add(lines);
    scene.add(g); return { g,u,update(t){ lines.rotation.y=t*.05; const p=1+.06*sin(t*1.3); light(air,.50*u.uL.value*u.uA.value*p); light(heart,.42*u.uL.value*u.uA.value*p); } }; }

  /* ---------- small glass nodes, each joined to the core by its own trail ---------- */
  const tex=NODES.map(iconTexture), tileG=glassG(1,1,.24,.07,.03);
  function system(R){ const c=core(R), g=c.g, list=NODES.map((n,i)=>{ const k=new THREE.Group(), m=glassM(1,1,.24,.36), u=uni(); mesh(tileG,m,7,k);
        const ic=mesh(new THREE.PlaneGeometry(.80,.80),mat(`uniform sampler2D uM; uniform float uL,uA; varying vec2 vU; void main(){ float a=texture2D(uM,vU).a; gl_FragColor=vec4(mix(vec3(.50,.56,1.1),vec3(1.,.94,1.25),vU.y),a*(.22+.95*uL)*uA*uO); }`,{ ...u, uM:{value:tex[i]} },add),8,k); ic.position.z=.07;
        const aura=sprite(i%2?0x3a58ff:0x7a48f0,2.7,5,k); aura.position.z=-.2; g.add(k); const tr=mesh(new THREE.BufferGeometry(),mat(trailF,{ uL:{value:0},uF:{value:.16+.02*i} },add),4,g); return { k,m,u,aura,tr,p:new THREE.Vector3(),size:1 }; });
    const lay=(P,size)=>list.forEach((n,i)=>{ n.p.set(...P[i]); n.size=size; const d=n.p.clone().normalize(), a=d.clone().multiplyScalar(R*1.0), b=n.p.clone().addScaledVector(d,-size*.60), mid=a.clone().lerp(b,.5).add(new THREE.Vector3(-d.y,d.x,0).multiplyScalar((i%2?1:-1)*a.distanceTo(b)*.24)); mid.z+=.12; n.tr.geometry.dispose(); n.tr.geometry=new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a,mid,b),44,.0085,5); });
    return { ...c, list, lay, draw(t,vis,lit){ g.visible=vis>.004; if(!g.visible) return; c.u.uA.value=vis; c.u.uL.value=lit(-1); c.update(t);
        list.forEach((n,i)=>{ const l=lit(i); n.k.position.copy(n.p); n.k.position.y+=.035*sin(t*.7+i*1.9); n.k.rotation.set(.05*sin(t*.5+i),-.12*Math.sign(n.p.x)+.10*sin(t*.4+i*2.1),0); n.k.scale.setScalar(n.size*mix(.86,1,l)); n.m.uniforms.uL.value=l; n.m.uniforms.uA.value=vis*mix(.45,1,l); n.u.uL.value=l; n.u.uA.value=vis; light(n.aura,.38*l*vis); n.tr.material.uniforms.uL.value=l*1.14; }); } }; }
  const first=system(1.18), hub=system(1.22);

  /* ---------- rock, only as a dark foreground ---------- */
  const stones=makeRocks({ mat, small, url:grain }), rockM=stones.stone(10,26,.66), rocks=[]; const rock=(s,x,y,z,r,a,k)=>{ const m=mesh(stones.shape(rocks.length%7,k,true),rockM,-15); m.scale.set(r*1.3,r,r); m.rotation.set(a*.3,a,a*.2); m.userData={ s,x,y,z }; m.frustumCulled=true; rocks.push(m); };
  [[0,-4.7,-1.75,1.0,1.35,.4,0],[0,-2.9,-2.05,.2,.95,2.1,1],[0,-6.4,-1.5,-2.2,1.9,1.2,1],[0,5.8,-2.2,-3.6,1.5,3.2,0],[1,4.6,-1.95,1.2,1.15,.9,1],[1,6.0,-1.6,-1.2,1.7,2.6,0],[1,-5.8,-2.3,-3.2,1.5,.2,1],[2,-4.5,-1.95,1.2,1.2,1.7,0],[2,-6.1,-1.5,-1.5,1.8,.6,1],[2,5.7,-2.3,-3.4,1.4,2.2,0],[3,4.6,-1.95,1.2,1.2,2.9,0],[3,6.2,-1.6,-1.6,1.8,1.4,1],[3,-5.9,-2.2,-3.,1.5,.5,0],[4,-5.6,-2.15,1.0,1.4,1.1,1],[4,5.7,-2.1,.8,1.5,2.4,0]].forEach(a=>rock(...a));

  /* what should glow is drawn again for the bloom */
  scene.traverse(o=>{ if(o.material&&o!==back&&o.material!==rockM) o.layers.enable(1); });

  const center=makeCenter({ scene, mat, mesh, sprite, light, pts, add, uni, NOISE, trailF, stones, icon:iconTexture },{ small, ...parts }), before=[...scene.children].filter(o=>![back,...scene.children.filter(c=>c.isPoints)].includes(o)&&o!==center.root), seen=new Map();
  const v=new THREE.Vector3(), look=new THREE.Vector3(); let w=1,h=1,hx=4,key='',wide=[];
  const asp0=(a,b)=>a/b, floor=s=>clamp(Math.floor(s+1e-6),0,4);
  function fly(s,mx,my){ const i=floor(s), f=clamp(s-i), b=sin(PI*f)**2, sd=SIDE[i], e=mix(E,HUB,sm(3.15,4,s));
    cam.position.set(-sd*b*(narrow?.5:.95)+mx*.28,(narrow?1.5:1.42)+b*.42+my*.16+sm(3.3,4,s)*.15,-D*s+e); const n=SIDE[min(4,i+1)];
    look.set(cam.position.x*.45+(narrow?0:n*b*1.15)+mx*.06,mix(1.02,.72,b)+sm(3.3,4,s)*.16,-D*s); cam.up.set(sd*b*.045,1,0); cam.lookAt(look); cam.updateMatrixWorld(); }

  return { scene, cam, ready:Promise.all([center.ready,skyReady,stones.ready]),
    kit:{ mat, mesh, sprite, light, pts, uni, add, NOISE, glassG, glassM, stone:center.stone, stones, sky, SKY, O, T, PX },
    size(W2,H2,n,px){ w=W2; h=H2; narrow=n; wide=nodes.map(e=>e.offsetWidth); center.size(n,asp0(W2,H2)); const asp=w/h; cam.fov=n?44:38; cam.aspect=asp; cam.clearViewOffset(); cam.updateProjectionMatrix(); PX.value=px*tan(PI/12)/tan(cam.fov*PI/360); hx=tan(cam.fov*PI/360)*E*asp; back.material.uniforms.uK.value.set(min(1,asp/1.78)/1.12,min(1,1.78/asp)/1.12);
      const id=[n,asp.toFixed(2)].join(); if(id===key) return; key=id; amp=n?.62:clamp(hx*.56,1.7,2.75);
      for(let i=0;i<=NS;i++){ const s=ru[i*W*2]; for(let j=0;j<W;j++){ at(s,PROF[j][0]*(n?.62:.92),PROF[j][1],v).toArray(rp,(i*W+j)*3); } } ribbon.attributes.position.needsUpdate=true; ribbon.computeVertexNormals();
      rails.forEach(({m,v:o},i)=>{ const P=[]; for(let q=0;q<=90;q++){ const s=-1+q/90*5; P.push(at(s,o*(n?.6:1)+.16*sin(s*2.6+i*2),.16+.07*sin(s*3.4+i*1.4))); } m.geometry.dispose(); m.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),small?260:420,.009,5); });
      const ps=n?min(.62,hx*.54/1.0*.62):clamp(hx/4.04,.74,1.04); panels.forEach(p=>{ const sd=SIDE[p.n]; p.s=ps; p.g.position.set(n?sd*.16:sd*amp*.93,n?1.62:FLOOR+.10+PH*ps/2,-D*p.n); p.yaw=-sd*(n?.34:.50); p.g.scale.setScalar(ps); });
      if(n){ const k=min(1,hx/1.25); first.g.position.set(.10,1.72,0); first.g.scale.setScalar(.56*k); first.lay([[-1.62,1.02,.2],[1.48,1.18,-.2],[-1.72,-.62,.3],[1.62,-.55,.3],[.02,1.95,-.3]],.52); hub.g.position.set(0,1.12,-D*4); hub.g.scale.setScalar(.66*k); hub.lay([[-1.45,2.35,0],[1.45,2.35,0],[-1.50,-1.95,.2],[1.50,-1.95,.2],[0,3.45,-.2]],.74); }
      else{ const k=clamp(hx/4.04,.72,1.05); first.g.position.set(hx*.50,1.02,0); first.g.scale.setScalar(k*.86); first.lay([[-1.72,1.02,.3],[1.62,1.10,-.3],[-1.78,-.52,.5],[1.72,-.42,.4],[.02,1.86,-.4]],.46); hub.g.position.set(0,1.12,-D*4); hub.g.scale.setScalar(k*.88); hub.lay([[-2.75,1.02,.1],[2.75,1.02,.1],[-3.25,-.72,.5],[3.25,-.72,.5],[0,2.10,-.3]],.74); }
      rocks.forEach(m=>{ const u=m.userData; m.position.set(u.x*(n?.50:clamp(hx/4.04,.8,1.15)),u.y-(n?.25:0),-D*u.s+u.z); }); },

    /* u: how far past the ride we have travelled, 0 while still on it.
       q: raw place on the route. show: how present the section is. lift: pixels the pinned frame has already been scrolled away */
    draw(R,q,t,show,mouse,lift,bloom,calm,u=0,slide=0){ const s=q<=0?q:q>=4?4:warp(q); T.value=t; O.value=show; S.value=s; cam.clearViewOffset(); fly(s,mouse.x,mouse.y);
      back.material.uniforms.uA.value.set(clamp((s-2)*.014+mouse.x*.004,-.05,.05),mouse.y*.003-.01*sin(PI*clamp(s-floor(s)))**2);
      rails.forEach(({m})=>m.material.uniforms.uL.value=clamp((s+1.35)/5)+.05);
      const away=1-sm(.20,.44,u); first.draw(t,1-sm(narrow?.17:.26,narrow?.34:.50,s),i=>i<0?sm(-1.1,-.35,s):sm(-.62+i*.10,-.30+i*.10,s)); hub.draw(t,sm(2.75,3.5,s)*away,i=>i<0?sm(2.9,3.55,s):sm(3.36+i*.07,3.62+i*.07,s));
      panels.forEach(p=>{ const d=s-p.n, b=sin(PI*clamp(s-floor(s)))**2, ahead=d<0?max(sm(-.95,-.45,d),.62*b*sm(-3.2,-.8,d)):1, vis=ahead*(1-sm(narrow?.24:.40,narrow?.42:.60,d)), lit=sm(-.62,-.12,d); p.g.visible=vis>.004; if(!p.g.visible) return;
        p.m.uniforms.uA.value=vis; p.m.uniforms.uL.value=.25+.75*lit; p.o.u.uA.value=vis; p.o.u.uL.value=.22+.78*lit; p.g.rotation.set(0,p.yaw+d*-.16+.025*sin(t*.4+p.n)+mouse.x*.03,0); p.o.update(t,lit); light(p.aura,(.10+.34*lit)*vis); });
      const A=(e,o,dx,dy=0)=>{ e.style.opacity=o.toFixed(3); e.style.visibility=o>.01?'visible':'hidden'; e.style.transform=calm?'':`translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)`; };
      heads.forEach((e,i)=>{ const o=1-sm(.16,.40,s); A(e,o,-60*(1-o)*(i+1)*.6); });
      says.forEach((e,i)=>{ const d=s-(i+1), r=sm(-.40,-.12,d), l=sm(.14,.40,d), sd=-SIDE[i+1]; A(e,r*(1-l),narrow?0:sd*((1-r)*70-l*46),narrow?(1-r)*26-l*20:0); });
      DIM.value=narrow?.62*max(...[...heads,...says].map(e=>+e.style.opacity||0)):0;
      nodes.forEach((e,i)=>{ const n=hub.list[i], l=sm(3.46+i*.07,3.70+i*.07,s); if(l>.01){ hub.g.updateMatrixWorld(); v.copy(n.p); if(i<4) v.y-=n.size*.60; else v.x+=n.size*.62; v.applyMatrix4(hub.g.matrixWorld).project(cam); const x=(v.x*.5+.5)*w, p=wide[i]/2+4; e.style.left=(i<4?clamp(x,p,w-p):x).toFixed(1)+'px'; e.style.top=((.5-v.y*.5)*h+slide).toFixed(1)+'px'; } const l2=l*(1-sm(0,.20,u)); e.style.opacity=l2.toFixed(3); e.style.visibility=l2>.01?'visible':'hidden'; });
      /* past the last stop the same camera simply keeps going */
      const gone=u>1; if(gone!==seen.gone){ seen.gone=gone; before.forEach(o=>{ if(gone){ seen.set(o,o.visible); o.visible=false; } else if(seen.has(o)) o.visible=seen.get(o); }); } if(gone) before.forEach(o=>o.visible=false);
      if(u>0){ const turn=center.fly(cam,u,mouse); back.material.uniforms.uA.value.x+=turn*-.16; center.draw(cam,u,t,w,h,calm,show); } else center.hide();
      if(lift) cam.setViewOffset(w,h,0,lift,w,h); R.render(scene,cam); bloom.draw(R,scene,cam,.85*show); } };
}
