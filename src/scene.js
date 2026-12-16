import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const C = { night:0x101426, skin:0x4a2cf0, pale:0xe9e6ff, violet:0x7c5cff, blue:0x2f7bff, ember:0xffa877 };
const { PI, sin, cos, abs, sqrt, pow, min, max } = Math;
const phys = (o) => new THREE.MeshPhysicalMaterial({ roughness:.3, metalness:0, clearcoat:1, clearcoatRoughness:.18, ...o });
const glossy = (color, o={}) => phys({ color, ...o });

/* Soft studio: a few big coloured light panels baked into one environment map. */
export function studio(renderer, cosmic=false){
  const s = new THREE.Scene();
  const panel = (color, k, w, h, p) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({ color:new THREE.Color(color).multiplyScalar(k), side:2 }));
    m.position.set(...p); m.lookAt(0,0,0); s.add(m);
  };
  s.background = new THREE.Color(0x0d0b2c);
  panel(0xffffff, 9, 5, 2.2, [-3,6,3]);
  panel(0x8f7bff, 7, 2.4, 7, [7,1,1]);
  panel(0x3f86ff, 8, 2, 7, [-7,-1,0]);
  panel(0xffffff, 5, 1, 6, [4,2,6]);
  panel(cosmic?0x5a2cff:0xffa877, 4, 5, 1.4, [1,-6,2]);
  panel(0x6d55ff, 3, 9, 9, [0,0,-8]);
  const g = new THREE.PMREMGenerator(renderer);
  const t = g.fromScene(s, .035).texture; g.dispose(); return t;
}

/* ---------- The Orbital Energy Core ----------
   One shell half: a thick machined hemisphere turned about x. Stepped armour gives it a silhouette; seams, plates and light lines are cut per pixel in the shader. */
const RO=.99, RI=.8;
function shellHalf(sign, seg=132){
  const sm=(a,b,v)=>{ v=max(0,min(1,(v-a)/(b-a))); return v*v*(3-2*v); }, prof=[];
  const outer=a=>RO-.045*(1-sm(.285,.325,a))+.034*sm(1.265,1.3,a)-.022*sm(.5,.53,a)*(1-sm(1.265,1.3,a));
  for(let i=0;i<=84;i++){ const a=.15+(PI/2-.035-.15)*i/84, r=outer(a); prof.push([cos(a)*r,sin(a)*r,0]); }
  const [xe,re]=prof[prof.length-1], ri=RI+.02;
  for(let i=1;i<=8;i++){ const a=i/8*PI/2; prof.push([.004+(xe-.004)*(1-sin(a)),re-(.03)*(1-cos(a)),i/16]); }
  for(let i=1;i<=5;i++) prof.push([.004,re-.03+(ri+.02-re+.03)*i/5,.5]);
  for(let i=1;i<=6;i++){ const a=i/6*PI/2; prof.push([.004+.02*(1-cos(a)),ri+.02-.02*sin(a),.5+i/12]); }
  for(let i=1;i<=26;i++){ const a=PI/2-.03-(PI/2-.18)*i/26; prof.push([cos(a)*RI,sin(a)*RI,1]); }
  const pos=[],inn=[],idx=[];
  prof.forEach(([x,r,k])=>{ for(let n=0;n<=seg;n++){ const a=n/seg*2*PI; pos.push(sign*x,r*cos(a),r*sin(a)); inn.push(k); } });
  const w=seg+1; for(let i=0;i<prof.length-1;i++) for(let n=0;n<seg;n++){ const a=i*w+n,b=a+1,d=a+w,e=d+1; sign>0?idx.push(a,d,b,b,d,e):idx.push(a,b,d,b,e,d); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('aIn',new THREE.Float32BufferAttribute(inn,1)); g.setIndex(idx); g.computeVertexNormals();
  const nm=g.attributes.normal; for(let i=0;i<prof.length;i++){ const a=i*w,b=a+seg; V.set(nm.getX(a)+nm.getX(b),nm.getY(a)+nm.getY(b),nm.getZ(a)+nm.getZ(b)).normalize(); nm.setXYZ(a,V.x,V.y,V.z); nm.setXYZ(b,V.x,V.y,V.z); } /* no seam where the turn closes */
  return g;
}

/* Violet-blue metal with engraved plates and electric light running in the joints */
function shellMetal(env){
  const m=phys({ color:0xffffff, metalness:1, roughness:.24, clearcoat:.7, clearcoatRoughness:.08, envMap:env, envMapIntensity:1.25 });
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aIn; varying float vIn; varying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvIn=aIn; vO=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying float vIn; varying vec3 vO;
      float gF; float ln(float d,float w){ return (1.-smoothstep(max(w-gF,0.),w+gF,abs(d)))*min(1.,w*1.6/gF+.25); }
      float rep(float a,float n){ return (fract(a/6.2831853*n+.5)-.5)/n*6.2831853; }
      /* x: depth of the engraving, y: light in it, z: which plate */
      vec3 plates(vec3 p){ float t=atan(length(p.yz),abs(p.x)), v=atan(p.z,p.y), r=sin(t);
        float sw=v+.95*(t-.9), in1=step(.515,t)*step(t,1.28), in2=step(.31,t)*step(t,.515);
        float s1=rep(sw,6.)*r, s2=rep(sw+.5236,6.)*r, n3=rep(v,36.)*r, n4=rep(v+.13,12.)*r;
        float deep=ln(s1,.011)*in1, slit=ln(s2,.02)*smoothstep(.68,.68+gF,t)*(1.-smoothstep(1.06-gF,1.06,t)), ring=ln(t-.515,.009)+ln(t-1.28,.011)+ln(t-.31,.008);
        float teeth=ln(n3,.013)*smoothstep(1.345,1.345+gF,t)*(1.-smoothstep(1.45-gF,1.45,t)), bolts=1.-smoothstep(.016-gF,.016+gF,length(vec2(n4,t-.415)));
        float band=ln(t-1.17,.004)*in1*(1.-slit);
        return vec3(max(max(max(deep,slit),ring),max(teeth,max(bolts*.8,band*.6))), max(ln(s1,.0035)*in1, max(slit*smoothstep(.02,.0,abs(s2)), max(ln(t-1.28,.0035),teeth*.55))), mod(floor(sw/6.2831853*6.),2.)*in1+in2*.5); }
      vec3 ribs(vec3 p){ float t=atan(length(p.yz),abs(p.x)), v=atan(p.z,p.y); float a=ln(rep(v,24.)*sin(t),.007)*step(.42,t)*step(t,1.4), b=max(ln(t-1.4,.01),max(ln(t-.95,.008),ln(t-.42,.01))); return vec3(max(a,b),b*.8+a*.16,0.); }
      vec3 cut(vec3 p){ if(vIn>.75) return ribs(p); if(vIn>.01) return vec3(0.); return plates(p); }
      vec3 gCut;`)
    .replace('#include <color_fragment>',`#include <color_fragment>
      { gF=max(length(dFdx(vO)),length(dFdy(vO)))*.75+1e-4; float ins=step(.75,vIn), rim=step(.01,vIn)*(1.-ins); gCut=cut(vO);
        float t=atan(length(vO.yz),abs(vO.x)); vec3 metal=mix(vec3(.115,.085,.80),vec3(.30,.13,.92),smoothstep(.25,1.45,t)); metal=mix(metal,vec3(.13,.23,.98),gCut.z*.55); metal=mix(metal,vec3(.34,.27,.88),max(rim*.55,step(1.285,t)*(1.-ins)*.6)); metal=mix(metal,vec3(.34,.30,.86),ins);
        diffuseColor.rgb=metal*(1.-.78*gCut.x); }`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor+gCut.z*.07,.6,gCut.x*.8);')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      { vec3 q=-vViewPosition, sx=dFdx(q), sy=dFdy(q); float hx=-.011*(cut(vO+dFdx(vO)).x-gCut.x), hy=-.011*(cut(vO+dFdy(vO)).x-gCut.x); vec3 r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1)*faceDirection; vec3 gr=sign(det)*(hx*r1+hy*r2); normal=normalize(abs(det)*normal-gr); }`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      { float f=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); totalEmissiveRadiance+=gCut.y*mix(vec3(.28,.7,3.),vec3(.6,.4,2.),vIn)+f*vec3(.16,.12,.55)*(1.-step(.75,vIn)); }`);
  };
  return m;
}

const fib=(n,r)=>Array.from({length:n},(_,i)=>{ const y=1-2*(i+.5)/n, q=sqrt(1-y*y), a=i*2.39996; return new THREE.Vector3(cos(a)*q*r,y*r,sin(a)*q*r); });
const M=new THREE.Matrix4(), Q=new THREE.Quaternion(), V=new THREE.Vector3(), S=new THREE.Vector3(), E=new THREE.Euler();
const inst=(geo,mat,n)=>{ const m=new THREE.InstancedMesh(geo,mat,n); m.frustumCulled=false; return m; };
const place=(m,i,x,y,z,s=1,rx=0,ry=0,rz=0,sy=s,sz=s)=>{ M.compose(V.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S.set(s,sy,sz)); m.setMatrixAt(i,M); };

export function glowTexture(){
  const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d');
  const g=x.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,'rgba(255,255,255,.42)'); g.addColorStop(.6,'rgba(255,255,255,.09)'); g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g; x.fillRect(0,0,128,128); return new THREE.CanvasTexture(c);
}

export function makeCore(env){
  const root=new THREE.Group(), body=new THREE.Group(); root.add(body);
  const mat=shellMetal(env), steel=phys({ color:0x8f86f0, metalness:1, roughness:.2, envMap:env, envMapIntensity:1.3 }), dark=phys({ color:0x2a1fa0, metalness:1, roughness:.32, envMap:env }), lit=new THREE.MeshBasicMaterial({ color:new THREE.Color(.45,.75,2.2) }), lav=new THREE.MeshBasicMaterial({ color:new THREE.Color(1.25,1.0,2.4) });
  /* each half carries its own machinery: a polar turbine, a light channel in the rim and six locking lugs that mesh with the other side */
  const half=sign=>{ const h=new THREE.Mesh(shellHalf(sign),mat), hub=new THREE.Group(); hub.rotation.z=-sign*PI/2; h.add(hub);
    const add=(geo,m,y,p=hub)=>{ const o=new THREE.Mesh(geo,m); o.position.y=y; p.add(o); return o; }, turn=q=>new THREE.LatheGeometry(q.map(([r,y])=>new THREE.Vector2(r,y)),72);
    add(turn([[.0,.985],[.052,.985],[.062,.975],[.066,.94],[.1,.93],[.108,.955],[.128,.958],[.138,.945],[.15,.9],[.15,.7]]),steel,0); add(turn([[.16,.72],[.152,.765],[.05,.74],[0,.735]]),dark,0);
    const t1=add(new THREE.TorusGeometry(.083,.0065,8,64),lit,.938); t1.rotation.x=PI/2; const eye=add(new THREE.SphereGeometry(.026,20,14),lav,.982); eye.scale.y=.5;
    const fins=inst(new RoundedBoxGeometry(.018,.05,.075,2,.006),steel,18); for(let i=0;i<18;i++){ const a=i/18*2*PI; place(fins,i,sin(a)*.205,.927,cos(a)*.205,1,0,a+.5,0); } hub.add(fins);
    const ch=new THREE.Mesh(new THREE.TorusGeometry(.905,.0085,8,200),lit); ch.rotation.y=PI/2; ch.position.x=sign*.004; h.add(ch);
    const lugs=inst(new RoundedBoxGeometry(.075,.07,.15,3,.016),steel,6), cells=inst(new THREE.BoxGeometry(.012,.018,.085),lav,6); for(let i=0;i<6;i++){ const a=(i+(sign>0?.25:.75))/6*2*PI; place(lugs,i,sign*.006,cos(a)*.905,sin(a)*.905,1,a,0,0); place(cells,i,sign*-.034,cos(a)*.905,sin(a)*.905,1,a,0,0); } h.add(lugs,cells);
    return h; };
  const R=half(1), L=half(-1); body.add(R,L);

  const kernel=new THREE.Group(); body.add(kernel);
  const pts=fib(72,.56);
  const nodes=inst(new THREE.OctahedronGeometry(.95,0), phys({ color:0x8fa0ff, metalness:.9, roughness:.16, envMap:env, emissive:0x2f5bff, emissiveIntensity:.75, flatShading:true }), pts.length);
  const base=pts.map((p,i)=>({p,s:.016+((i*7)%5)*.007}));
  kernel.add(nodes);
  const seg=[]; pts.forEach((a,i)=>pts.forEach((b,j)=>{ if(j>i&&a.distanceTo(b)<.235) seg.push(a,b); }));
  const lines=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), new THREE.LineBasicMaterial({ color:0x9db4ff, transparent:true, opacity:.5 }));
  kernel.add(lines);
  /* the energy itself: white-hot filaments over violet, in a thin electric halo. Its swirl turns with the kernel */
  const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.27,6), new THREE.ShaderMaterial({ vertexShader:`varying vec3 o,n,e; void main(){ o=normalize(position); vec4 v=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-v.xyz); gl_Position=projectionMatrix*v; }`,
    fragmentShader:`varying vec3 o,n,e; float H(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
      float N(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(H(i),H(i+vec3(1,0,0)),f.x),mix(H(i+vec3(0,1,0)),H(i+vec3(1,1,0)),f.x),f.y),mix(mix(H(i+vec3(0,0,1)),H(i+vec3(1,0,1)),f.x),mix(H(i+vec3(0,1,1)),H(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ float c=max(dot(normalize(n),normalize(e)),0.); vec3 q=o*3.4+vec3(N(o*2.3),N(o*2.3+5.),N(o*2.3+9.))*2.2; float a=1.-abs(N(q)*2.-1.), b=1.-abs(N(q*2.1+3.)*2.-1.); float f=pow(a,5.)*.9+pow(b,7.)*.5;
        vec3 k=mix(vec3(.22,.10,1.),vec3(.42,.38,1.),c); k=mix(k,vec3(.78,.84,1.),clamp(f,0.,1.)); k=mix(k,vec3(1.),pow(c,2.8)*.6); k+=vec3(.20,.42,1.)*pow(1.-c,2.5)*.9; gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
      }` })); kernel.add(core);
  const cage=[[.375,.011,PI/2,0,steel],[.405,.0045,.5,.5,lit],[.445,.009,1.1,-.75,steel]].map(([r,w,x,y,m])=>{ const c=new THREE.Mesh(new THREE.TorusGeometry(r,w,10,120),m); c.rotation.set(x,y,0); kernel.add(c); return c; });
  const light=new THREE.PointLight(0x9a86ff, 6, 5, 1.8); /* added to the scene, not the object: hiding a light makes every material recompile */
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(), color:new THREE.Color(0x8a78ff).multiplyScalar(1.7), transparent:true, depthWrite:false, blending:THREE.AdditiveBlending })); kernel.add(glow);

  /* Orbits echo the rings and dots in the BeanOrbit logo. */
  const orbits=new THREE.Group(); root.add(orbits);
  const rings=[[2.05,1.25,.25,0x8f7bff],[2.45,1.45,-.5,0x5b9bff],[2.95,1.2,.8,0xb9aeff]].map(([r,rx,ry,c],k)=>{
    const g=new THREE.Group(); g.rotation.set(rx,ry,0);
    const t=new THREE.Mesh(new THREE.TorusGeometry(r,.006,6,180), new THREE.MeshBasicMaterial({ color:c, transparent:true, opacity:.6 })); g.add(t);
    const sats=[0,1].map(i=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(i?.045:.1-k*.012,24,16), i?lav:(k==1?steel:glossy(C.blue,{ metalness:.6, envMap:env }))); g.add(m); return m; });
    orbits.add(g); return { g,t,sats,r,v:.32-.07*k,o:k*2.1 };
  });
  const N=420, dp=new Float32Array(N*3);
  for(let i=0;i<N;i++){ const r=2.3+pow(Math.random(),1.6)*5,a=Math.random()*2*PI; dp[i*3]=cos(a)*r; dp[i*3+1]=(Math.random()-.5)*5; dp[i*3+2]=sin(a)*r; }
  const dg=new THREE.BufferGeometry(); dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
  const dust=new THREE.Points(dg,new THREE.PointsMaterial({ color:0xa99bff, size:.028, transparent:true, opacity:.8, depthWrite:false })); orbits.add(dust);

  return { root, light, update(t,s){
    const o=s.open;
    R.position.x=o*1.02; L.position.x=-o*1.02; R.rotation.y=o*.95; L.rotation.y=-o*.95; R.rotation.z=-o*.12; L.rotation.z=-o*.12;
    const k=.52+o*.75; kernel.scale.setScalar(k);
    kernel.rotation.set(.2*sin(t*.3),t*.35,0);
    base.forEach(({p,s:z},i)=>{ const w=1+.1*sin(t*1.6+i*1.7)*o; place(nodes,i,p.x*w,p.y*w,p.z*w,z*(1+.5*sin(t*2.2+i))); }); nodes.instanceMatrix.needsUpdate=true;
    lines.material.opacity=.15+.5*o;
    core.scale.setScalar(1+.07*sin(t*2.1));
    light.intensity=(3+10*o)*s.glow; glow.scale.setScalar(1.5+2.1*o); glow.material.opacity=(.35+.4*o)*s.glow;
    orbits.visible=s.orbit>.01; const q=s.orbit;
    orbits.scale.setScalar(.6+.4*q);
    rings.forEach(({t:ring,sats,r,v,o:off})=>{ ring.material.opacity=.55*q; sats.forEach((m,i)=>{ const a=t*v*(i?1.35:1)+off+i*2.6; m.position.set(cos(a)*r,sin(a)*r,0); m.scale.setScalar(max(q,.001)); }); });
    dust.rotation.y=t*.03; dust.material.opacity=.75*q*s.glow;
  }};
}

/* ---------- Six service sculptures ---------- */
const P={ skin:0x32209a, pale:0xc9c1f2, violet:0x6746f0, blue:0x3158dc, ember:0xa68cff }; /* indigo surfaces, lavender highlights */
const roundRect=(w,h,r)=>{ const s=new THREE.Shape(),x=-w/2,y=-h/2; s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.absarc(x+w-r,y+r,r,-PI/2,0); s.lineTo(x+w,y+h-r); s.absarc(x+w-r,y+h-r,r,0,PI/2); s.lineTo(x+r,y+h); s.absarc(x+r,y+h-r,r,PI/2,PI); s.lineTo(x,y+r); s.absarc(x+r,y+r,r,PI,1.5*PI); return s; };
const slab=(w,h,r,d,mat,b=.03)=>new THREE.Mesh(new THREE.ExtrudeGeometry(roundRect(w,h,r),{ depth:d, bevelSize:b, bevelThickness:b, bevelSegments:4, curveSegments:14 }),mat);

function software(){
  const g=new THREE.Group(), geo=new RoundedBoxGeometry(.62,.62,.62,4,.09);
  const m=inst(geo,glossy(0xffffff),27), cols=[P.pale,P.violet,P.blue,P.pale,0x9484e6], cells=[];
  for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++){ const i=cells.length; cells.push([x,y,z]); m.setColorAt(i,new THREE.Color(i==25?P.ember:cols[(i*7+x+y)%5&&(i*3)%5])); }
  g.add(m);
  return { g, yaw:.6, pitch:.5, update(t,w){
    cells.forEach(([x,y,z],i)=>{ const pulse=max(0,sin(t*.7+i*2.4))**6, d=.67+(1-w)*1.6+pulse*.1; const out=1+pulse*.55;
      place(m,i,x*d*(abs(x)>=abs(y)?out:1),y*d*(abs(y)>abs(x)?out:1),z*d, 1, (1-w)*x*2,(1-w)*y*2,(1-w)*z); });
    m.instanceMatrix.needsUpdate=true; } };
}
function chatbot(){
  const g=new THREE.Group();
  const bubble=(w,h,mat,dir)=>{ const s=roundRect(w,h,h*.36), k=new THREE.Group();
    const b=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.34,bevelSize:.1,bevelThickness:.1,bevelSegments:7,curveSegments:20}),mat); b.position.z=-.17;
    const tail=new THREE.Mesh(new THREE.ConeGeometry(.26,.62,28),mat); tail.position.set(dir*w*.3,-h/2-.16,0); tail.rotation.z=PI+dir*.45; tail.scale.z=.75; k.add(b,tail); return k; };
  const a=bubble(2.3,1.3,glossy(P.pale),-1), b=bubble(1.75,.98,glossy(P.ember),1); a.position.set(-.4,.45,0); b.position.set(.85,-.95,.7); g.add(a,b);
  const dots=[-1,0,1].map(i=>{ const d=new THREE.Mesh(new THREE.SphereGeometry(.15,28,20),glossy(P.skin)); d.position.set(i*.5,0,.32); a.add(d); return d; });
  [.42,.18].forEach((y,i)=>{ const l=new THREE.Mesh(new THREE.CapsuleGeometry(.055,i?.6:1,6,14),glossy(0x2a1766)); l.rotation.z=PI/2; l.position.set(i?-.2:0,.3-y,.31); b.add(l); });
  return { g, yaw:-.35, pitch:.1, update(t,w){ dots.forEach((d,i)=>d.position.y=.16*max(0,sin(t*4-i*.8))); a.position.y=.45+.07*sin(t*1.1); b.position.y=-.95+.09*sin(t*1.1+1.6); b.scale.setScalar(.6+.4*w); a.rotation.z=.04*sin(t*.8); } };
}
function gear(teeth,r,mat,depth=.36){
  const s=new THREE.Shape(), ri=r*.84; const n=teeth*4;
  for(let i=0;i<=n;i++){ const a=(i+.5)/n*2*PI, q=(i%4<2)?r*1.06:ri; i?s.lineTo(cos(a)*q,sin(a)*q):s.moveTo(cos(a)*q,sin(a)*q); }
  const h=new THREE.Path(); h.absarc(0,0,r*.42,0,2*PI,true); s.holes.push(h);
  const m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth,bevelSize:.05,bevelThickness:.05,bevelSegments:4,curveSegments:40}),mat); m.position.z=-depth/2; const g=new THREE.Group(); g.add(m); return g;
}
function automation(){
  const g=new THREE.Group(), a=gear(16,1.12,glossy(P.pale)), b=gear(10,.7,glossy(P.ember)), c=gear(8,.56,glossy(P.blue));
  a.position.set(-.55,.2,0); b.position.set(1.13,-.55,0); c.position.set(.62,1.32,.0); g.add(a,b,c);
  const hub=new THREE.Mesh(new THREE.SphereGeometry(.27,32,24),glossy(P.skin)); a.add(hub);
  return { g, yaw:.55, pitch:.25, update(t){ a.rotation.z=t*.32; b.rotation.z=-t*.32*1.6+.2; c.rotation.z=-t*.32*2+.1; hub.position.z=.1+.16*sin(t*1.5); } };
}
function hiring(){
  const g=new THREE.Group(), pts=[[0,0],[.42,0],[.45,.08],[.4,.16],[.28,.26],[.2,.5],[.17,.74],[.27,.82],[.27,.88],[.15,.93],[0,.93]].map(p=>new THREE.Vector2(...p));
  const body=new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(60),44), head=new THREE.SphereGeometry(.3,32,24);
  const pawn=m=>{ const k=new THREE.Group(), b=new THREE.Mesh(body,m), h=new THREE.Mesh(head,m); h.position.y=1.14; k.add(b,h); return k; };
  const pos=[[-1.5,.3],[-.75,-.15],[0,-.35],[.75,-.15],[1.5,.3]], mats=[P.pale,P.violet,P.ember,P.pale,P.blue].map(c=>glossy(c));
  const ps=pos.map(([x,z],i)=>{ const p=pawn(mats[i]); p.position.set(x,-.95,-z*1.6); p.scale.setScalar(i==2?1.22:1); g.add(p); return p; });
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(2.25,2.35,.14,80),glossy(0x2a1d78)); disc.position.y=-1.05; disc.scale.z=.62; g.add(disc);
  return { g, yaw:.25, pitch:.3, update(t,w){ const k=(t*.28)%1, drop=k<.35?1-pow(1-k/.35,3):k>.9?1-(k-.9)/.1:1; ps[2].position.y=-.95+(1-drop)*1.3+(1-w)*2; ps[2].rotation.y=t; ps.forEach((p,i)=>{ if(i!=2) p.rotation.z=.05*sin(t*1.2+i); }); } };
}
function web(){
  const g=new THREE.Group();
  const win=(w,h,c,bar,blocks)=>{ const k=new THREE.Group(); k.add(slab(w,h,.12,.06,glossy(c)));
    const b=slab(w-.02,.2,.09,.03,glossy(bar),.015); b.position.set(0,h/2-.1,.08); k.add(b);
    [P.ember,0xffffff,0x9fc4ff].forEach((q,i)=>{ const d=new THREE.Mesh(new THREE.SphereGeometry(.04,16,12),glossy(q)); d.position.set(-w/2+.16+i*.13,h/2-.1,.14); k.add(d); });
    blocks.forEach(([x,y,bw,bh,q])=>{ const s=slab(bw,bh,min(bw,bh)*.22,.05,glossy(q),.02); s.position.set(x,y,.1); k.add(s); }); g.add(k); return k; };
  const a=win(2.9,1.95,P.pale,P.skin,[[-.8,.1,1,.85,P.blue],[.55,.36,1.3,.14,P.violet],[.4,.08,1,.14,0x9484e6],[.3,-.18,.8,.14,0x9484e6],[0,-.66,2.5,.3,0xcfc6ff]]);
  const b=win(1.6,1.15,0xffffff,P.blue,[[-.42,-.25,.2,.35,P.violet],[-.12,-.15,.2,.55,P.blue],[.18,-.07,.2,.7,P.skin],[.48,-.2,.2,.45,P.ember]]);
  const c=win(.78,1.45,P.skin,P.ember,[[0,.2,.5,.42,P.pale],[0,-.22,.5,.14,0x9484e6],[0,-.48,.5,.14,0x9484e6]]);
  return { g, yaw:-.5, pitch:.16, update(t,w){ const s=.5+w*.5; a.position.set(-.3,.25,-.5*s); b.position.set(1.15,-.62+.06*sin(t*1.2),.55*s+.1); c.position.set(-1.6,-.5+.07*sin(t+2),.75*s+.15); } };
}
function devops(){
  const g=new THREE.Group();
  class Inf extends THREE.Curve{ getPoint(u,v=new THREE.Vector3()){ const a=u*2*PI, d=1+sin(a)**2; return v.set(2.15*cos(a)/d,2.5*sin(a)*cos(a)/d,.42*sin(a)); } }
  const c=new Inf();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(c,220,.2,24,true),phys({ color:P.pale, transparent:true, opacity:.34, roughness:.08, depthWrite:false, side:2 })));
  const n=18, m=inst(new THREE.CapsuleGeometry(.105,.2,8,18),glossy(0xffffff),n); for(let i=0;i<n;i++) m.setColorAt(i,new THREE.Color([P.ember,P.pale,P.blue,P.violet,P.pale,P.blue][i%6])); g.add(m);
  const up=new THREE.Vector3(0,1,0), p=new THREE.Vector3();
  return { g, yaw:.3, pitch:.1, update(t){ for(let i=0;i<n;i++){ const u=(i/n+t*.045)%1; c.getPoint(u,p); Q.setFromUnitVectors(up,c.getTangent(u)); M.compose(p,Q,S.set(1,1,1)); m.setMatrixAt(i,M); } m.instanceMatrix.needsUpdate=true; } };
}
export const makeServices=()=>[software(),chatbot(),automation(),hiring(),web(),devops()];

/* ---------- Voice: three crowns of bars that take on the caller's mood ---------- */
export function makeVoice(){
  const g=new THREE.Group(), N=64, R=3, m=inst(new THREE.CapsuleGeometry(.034,1,5,10),glossy(0xffffff,{ roughness:.25 }),N*R), col=new THREE.Color(), from=new THREE.Color(0x2f7bff), to=new THREE.Color(0xe9e6ff);
  g.add(m); const cur={ amp:.5,f:3,v:1.4,j:0 }, a1=from.clone(), a2=to.clone();
  const core=new THREE.Mesh(new THREE.SphereGeometry(.52,48,32),phys({ color:C.skin, iridescence:.8 })); g.add(core);
  let ph=0;
  return { g, set(c1,c2){ from.set(c1); to.set(c2); }, mood:{ amp:.5,f:3,v:1.4,j:0 }, update(t,dt){
    const k=1-Math.exp(-dt*3.5); for(const i in cur) cur[i]+=(this.mood[i]-cur[i])*k; a1.lerp(from,k); a2.lerp(to,k); ph+=dt*cur.v;
    for(let r=0;r<R;r++) for(let i=0;i<N;i++){ const a=(i+r*.33)/N*2*PI, rad=.98+r*.42;
      const env=.5+.5*sin(a*cur.f+ph*(1+r*.25)+r), n=sin(a*13+ph*7+r*2)*sin(a*7-ph*5);
      const h=.1+cur.amp*(env*env)*(1-r*.22)+cur.j*abs(n)*.6;
      place(m,r*N+i,cos(a)*rad,0,sin(a)*rad,1,0,0,0,h*1.5,1); col.copy(a1).lerp(a2,min(1,h*1.1)); m.setColorAt(r*N+i,col); }
    m.instanceMatrix.needsUpdate=true; m.instanceColor.needsUpdate=true; core.scale.setScalar(1+.12*cur.amp*sin(ph*3)); core.material.color.copy(a1).multiplyScalar(.8); } };
}

/* ---------- Industries: one cloud of grains that regroups into each trade ---------- */
const draw={
  health(x){ x.fillRect(76,30,48,140); x.fillRect(30,76,140,48); },
  estate(x){ x.beginPath(); x.moveTo(100,24); x.lineTo(182,96); x.lineTo(158,96); x.lineTo(158,172); x.lineTo(118,172); x.lineTo(118,122); x.lineTo(82,122); x.lineTo(82,172); x.lineTo(42,172); x.lineTo(42,96); x.lineTo(18,96); x.fill(); },
  shop(x){ x.beginPath(); x.moveTo(44,70); x.lineTo(156,70); x.lineTo(168,178); x.lineTo(32,178); x.fill(); x.lineWidth=11; x.beginPath(); x.arc(100,68,32,PI,0); x.stroke(); x.globalCompositeOperation='destination-out'; x.beginPath(); x.arc(100,98,30,.2,PI-.2); x.lineWidth=9; x.stroke(); },
  school(x){ x.beginPath(); x.moveTo(100,40); x.lineTo(188,82); x.lineTo(100,124); x.lineTo(12,82); x.fill(); x.beginPath(); x.moveTo(48,108); x.lineTo(100,133); x.lineTo(152,108); x.lineTo(152,146); x.quadraticCurveTo(100,178,48,146); x.fill(); x.fillRect(172,86,7,56); x.beginPath(); x.arc(175,148,10,0,7); x.fill(); },
  truck(x){ x.fillRect(12,52,104,88); x.beginPath(); x.moveTo(122,78); x.lineTo(160,78); x.lineTo(188,108); x.lineTo(188,140); x.lineTo(122,140); x.fill(); x.globalCompositeOperation='destination-out'; [48,152].forEach(q=>{ x.beginPath(); x.arc(q,142,24,0,7); x.fill(); }); x.globalCompositeOperation='source-over'; [48,152].forEach(q=>{ x.beginPath(); x.arc(q,142,17,0,7); x.fill(); }); },
  bell(x){ x.beginPath(); x.arc(100,130,72,PI,0); x.fill(); x.fillRect(18,140,164,16); x.fillRect(94,44,12,16); x.beginPath(); x.arc(100,40,11,0,7); x.fill(); },
  car(x){ x.beginPath(); x.moveTo(12,112); x.quadraticCurveTo(16,98,44,94); x.lineTo(68,64); x.quadraticCurveTo(74,56,86,56); x.lineTo(126,56); x.quadraticCurveTo(138,56,146,66); x.lineTo(164,92); x.quadraticCurveTo(188,96,188,116); x.lineTo(188,138); x.lineTo(12,138); x.fill(); x.globalCompositeOperation='destination-out'; x.beginPath(); x.moveTo(66,92); x.lineTo(82,68); x.lineTo(101,68); x.lineTo(101,92); x.fill(); x.beginPath(); x.moveTo(108,92); x.lineTo(108,68); x.lineTo(128,68); x.lineTo(146,92); x.fill(); [52,148].forEach(q=>{ x.beginPath(); x.arc(q,138,24,0,7); x.fill(); }); x.globalCompositeOperation='source-over'; [52,148].forEach(q=>{ x.beginPath(); x.arc(q,138,17,0,7); x.fill(); }); },
};
export function makeGrains(N){
  const order=['health','estate','shop','school','truck','bell','car'], targets=order.map(k=>{
    const c=document.createElement('canvas'); c.width=c.height=200; const x=c.getContext('2d',{willReadFrequently:true}); x.fillStyle=x.strokeStyle='#fff'; draw[k](x);
    const d=x.getImageData(0,0,200,200).data, on=(a,b)=>a>=0&&b>=0&&a<200&&b<200&&d[((b|0)*200+(a|0))*4+3]>100, o=new Float32Array(N*3);
    for(let i=0;i<N;){ const a=Math.random()*200,b=Math.random()*200; if(!on(a,b)) continue; const edge=!on(a-4,b)||!on(a+4,b)||!on(a,b-4)||!on(a,b+4); if(!edge&&Math.random()<.45) continue;
      const side=edge?Math.random()*2-1:(Math.random()<.5?-1:1); o[i*3]=(a-100)/42; o[i*3+1]=(100-b)/42; o[i*3+2]=side*.36; i++; }
    return o; });
  const g=new THREE.BufferGeometry(), A=new THREE.BufferAttribute(targets[0].slice(),3), B=new THREE.BufferAttribute(targets[0].slice(),3), rnd=new Float32Array(N).map(()=>Math.random());
  g.setAttribute('position',A); g.setAttribute('aTo',B); g.setAttribute('aR',new THREE.BufferAttribute(rnd,1));
  const u={ uM:{value:1},uT:{value:0},uS:{value:1},uO:{value:0},uPx:{value:1} };
  const m=new THREE.ShaderMaterial({ uniforms:u, transparent:true, depthWrite:false, vertexShader:`
    attribute vec3 aTo; attribute float aR; uniform float uM,uT,uS,uO,uPx; varying float vR; varying float vZ;
    void main(){ float k=clamp(uM*1.5-aR*.5,0.,1.); k=k*k*(3.-2.*k); vec3 p=mix(position,aTo,k); float burst=sin(k*3.14159);
      float a=aR*40.+uT*.6; p+=vec3(cos(a),sin(a*1.3),sin(a))*burst*(.35+aR*.9); p+=.018*vec3(sin(uT+aR*90.),cos(uT*1.2+aR*70.),0.);
      p=mix(p*(2.2+aR*2.)+vec3(0.,0.,-2.),p,uO);
      vec4 mv=modelViewMatrix*vec4(p,1.); vR=aR; vZ=p.z; gl_PointSize=uPx*(.026+.03*aR*aR)/-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader:`uniform float uO; varying float vR; varying float vZ; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard;
      vec3 c=mix(vec3(.28,.45,1.),vec3(.80,.76,1.),smoothstep(.1,.75,vR)); c=mix(c,vec3(1.,.66,.46),step(.9,vR)); c*=.72+.4*smoothstep(-.4,.4,vZ);
      gl_FragColor=vec4(c,uO*smoothstep(.5,.36,d)); }` });
  const pts=new THREE.Points(g,m); pts.frustumCulled=false; let now=0;
  return { g:pts, u, go(i){ if(i===now) return; const k=u.uM.value; const a=A.array,b=B.array; if(k>.5) a.set(b); b.set(targets[i]); A.needsUpdate=B.needsUpdate=true; u.uM.value=0; now=i; } };
}
