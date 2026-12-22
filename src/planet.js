/* The planet in the hero. Whole at first: dark marbled ground under glass, violet light on its left, electric blue on its right, inside a ring of fine strands.
   It takes the place of the two glass shells and moves exactly as they did: the crust parts in two, and the light it was holding comes out. */
import * as THREE from 'three';
import { NOISE } from './ecosystem.js';
import { glowTexture } from './scene.js';
const { sin, cos, PI, min, max, sqrt, pow } = Math, sm=(a,b,v)=>{ v=min(1,max(0,(v-a)/(b-a))); return v*v*(3-2*v); };

export function makePlanet(small){
  const T={value:0}, O={value:0}, G={value:1}, F={value:0}, X={value:0}, soft=glowTexture(), add={ blending:THREE.AdditiveBlending, transparent:true, depthWrite:false };
  const VIEW=`varying vec3 vN,vP,vO; varying vec2 vU; void main(){ vU=uv; vO=position; vec4 v=modelViewMatrix*vec4(position,1.); vP=v.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*v; }`;
  const HEAD=`uniform float uT,uO,uG,uF,uX; varying vec3 vN,vP,vO; varying vec2 vU; vec3 hue(float x){ return mix(vec3(0.663,0.464,1.400),vec3(0.685,0.486,1.500),smoothstep(-.85,.85,x)); }`;
  const mat=(fs,o={},u={})=>new THREE.ShaderMaterial({ uniforms:{ uT:T,uO:O,uG:G,uF:F,uX:X,...u }, vertexShader:VIEW, fragmentShader:HEAD+NOISE+fs, ...o }), RI=.83, seg=small?72:112;

  /* the ground, seen from outside */
  const crust=mat(`void main(){ vec3 n=normalize(vN), e=normalize(-vP), o=normalize(vO); float c=clamp(dot(n,e),0.,1.), f=pow(1.-c,2.3), fine=pow(1.-c,7.); vec3 h=hue(n.x*1.25);
      vec2 p=o.xy*2.1+o.z*vec2(1.3,-.9); float a=fbm(p+fbm(p*1.7+3.)*1.3), b=1.-abs(2.*fbm(p*2.6+a*1.5+8.)-1.); b=pow(b,7.); float land=smoothstep(.46,.66,a);
      vec3 k=mix(vec3(0.024,0.018,0.046),vec3(0.062,0.046,0.125),land)+h*land*(.035+f*.38)+mix(h,vec3(0.898,0.819,1.200),.35)*b*(.05+f*.75);
      vec2 d=normalize(n.xy+1e-4); float pane=smoothstep(.17,.25,c)*(1.-smoothstep(.40,.60,c));
      float w1=pane*smoothstep(.70,.93,dot(d,normalize(vec2(-.80,.60)))), w2=pane*smoothstep(.74,.95,dot(d,normalize(vec2(.80,-.60)))), w3=pane*smoothstep(.93,.995,dot(d,normalize(vec2(.62,.78))))*.45;
      float streak=.55+.45*fbm(d*5.+c*7.); k+=vec3(0.784,0.659,1.250)*w1*streak*1.05+vec3(0.727,0.555,1.450)*w2*streak*1.05+vec3(1.02,.82,.56)*w3*.7; k+=h*(f*.62+fine*1.9);
      /* once it opens, light leaks along the broken edge and through the cracks near it */
      float edge=exp(-abs(o.x)*9.)*uF; k+=vec3(0.681,0.520,1.250)*edge*(.10+b*1.6+.35*exp(-abs(o.x)*40.)); gl_FragColor=vec4(k*1.1,1.); }`);
  /* its thickness: layers of strata, hot towards the inside */
  const strata=mat(`void main(){ float r=(length(vO.yz)-${RI})/${(1-RI).toFixed(2)}, a=atan(vO.z,vO.y); vec3 n=normalize(vN), h=hue(normalize(vP-vec3(uX,0.,0.)).x*.2+sin(a)*.0+(vP.x-uX)*.5); float s=n2(vec2(r*9.+fbm(vec2(a*3.,r*2.))*2.2,3.)), s2=n2(vec2(r*38.+fbm(vec2(a*4.,2.))*3.,9.)), g=fbm(vec2(a*7.,r*3.));
      vec3 k=mix(vec3(0.054,0.039,0.110),vec3(0.179,0.131,0.360),s)+h*(.10+.34*s2*s)+vec3(0.891,0.740,1.350)*exp(-r*5.5)*(.55+.6*g)+h*exp(-(1.-r)*16.)*.85+vec3(0.945,0.850,1.300)*exp(-(1.-r)*60.)*.5; gl_FragColor=vec4(k,1.); }`,{ side:2 });
  /* the hollow it leaves, lit from the middle */
  const hollow=mat(`void main(){ vec3 n=normalize(vN), o=normalize(vO); vec2 p=o.yz*2.4+o.x*vec2(1.1,-.7); float a=fbm(p+fbm(p*1.6)*1.4), b=1.-abs(2.*fbm(p*2.2+a*1.4+5.)-1.); b=pow(b,6.); float rim=1.-abs(o.x); vec3 h=hue((vP.x-uX)*.7);
      vec3 k=vec3(0.039,0.027,0.085)+mix(h,vec3(0.505,0.340,1.100),.5)*(.10+.22*a)*(.45+.75*rim)+vec3(0.668,0.500,1.250)*b*(.16+.42*rim)+vec3(0.704,0.550,1.200)*pow(rim,9.)*.30; gl_FragColor=vec4(k*(.35+.65*uF),1.); }`,{ side:1 });
  const half=sign=>{ const g=new THREE.Group(), put=(geo,m)=>{ const k=new THREE.Mesh(geo,m); g.add(k); return k; };
    /* a hemisphere about x: turned geometry, so the marbling runs on unbroken from one half to the other */
    const dome=(r)=>{ const d=new THREE.SphereGeometry(r,seg,seg/2,0,2*PI,0,PI/2); d.rotateZ(-sign*PI/2); return d; };
    put(dome(1),crust); put(dome(RI),hollow); const l=new THREE.RingGeometry(RI,1,seg*2,6); l.rotateY(sign>0?-PI/2:PI/2); put(l,strata); return g; };

  /* around it */
  const root=new THREE.Group(), sky=new THREE.Group(), tail=new THREE.Group(); root.add(sky); sky.add(tail);
  const mesh=(g,m,order,p)=>{ const k=new THREE.Mesh(g,m); k.renderOrder=order; k.frustumCulled=false; p.add(k); return k; };
  const sprite=(c,s,order,p)=>{ const k=new THREE.Sprite(new THREE.SpriteMaterial({ map:soft, color:c, ...add })); k.scale.setScalar(s); k.renderOrder=order; k.userData.c=new THREE.Color(c); p.add(k); return k; }, light=(k,v)=>{ k.material.color.copy(k.userData.c).multiplyScalar(v); k.visible=v>.004; };
  const disc=mesh(new THREE.RingGeometry(1.22,1.86,small?160:260,1),mat(`void main(){ float r=(length(vO.xy)-1.22)/.64, a=atan(vO.y,vO.x); float s=n2(vec2(r*34.,2.)), s2=n2(vec2(r*90.,7.)); float gap=smoothstep(.0,.05,r)*smoothstep(1.,.93,r)*(1.-.75*exp(-pow((r-.40)*22.,2.)));
      float run=.55+.45*sin(a*2.+uT*.05+1.2); vec3 h=hue((vP.x-uX)*.55); float edge=exp(-abs(r-.96)*38.)+exp(-abs(r-.06)*38.)*.7; gl_FragColor=vec4(mix(h,vec3(1.008,0.933,1.300),.22*s2+.35*edge)*(.50+.55*run),gap*(.10+.44*s*s+.30*s2*s2+.75*edge)*uO); }`,{ ...add, side:2 }),5,tail); disc.rotation.x=-PI/2;
  const line=dots=>mat(`uniform float uR; void main(){ float d=fract(vU.x-uR), t=d*d*d, e=exp(-pow((d-.5)*9.,2.)); vec3 h=hue((vP.x-uX)*.42); float a=${dots?'(.10+.55*smoothstep(.62,.9,sin(vU.x*6.2832*150.))*(.35+.65*t))':'(.42+.75*t+.45*e)'}; gl_FragColor=vec4(mix(h,vec3(1.029,0.958,1.300),.18+.55*t+.3*e),a*uO); }`,{ ...add },{ uR:{value:0} });
  const orbits=[[2.52,.0142,0,[.10,.02],.55],[2.60,.005,1,[.12,.03],-.4],[3.12,.005,1,[.34,-.16],.35]].map(([r,w,dt,o,v],i)=>{ const g=new THREE.Group(), m=line(dt), k=mesh(new THREE.TorusGeometry(r,w,8,small?200:340),m,i?4:6,g); g.rotation.set(o[0],0,o[1]); g.userData.q=g.quaternion.clone(); k.rotation.x=PI/2; const b=sprite(i?0xecc896:0xbdabff,i?.20:.52,8,g); tail.add(g); return { m,b,r,v,p:i*.37+.12 }; });
  const halo=mesh(new THREE.TorusGeometry(2.52,.062,10,small?160:260),mat(`void main(){ float c=abs(dot(normalize(vN),normalize(-vP))); gl_FragColor=vec4(hue((vP.x-uX)*.42),pow(c,2.5)*.20*uO); }`,{ ...add }),5,orbits[0].b.parent); halo.rotation.x=PI/2;
  { let z=911; const rnd=()=>{ z=(z*16807)%2147483647; return z/2147483647; }, a=[]; for(let i=0;i<(small?420:900);i++){ const r=2.1+pow(rnd(),1.5)*2.7, t=rnd()*2*PI; a.push(cos(t)*r,(rnd()+rnd()-1)*.2*(r-1.3),sin(t)*r); }
    const g=new THREE.BufferGeometry(), hues=[0xcabcff,0xf0d3a0].map(c=>new THREE.Color(c).toArray()); g.setAttribute('position',new THREE.Float32BufferAttribute(a,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(a.filter((_,i)=>i%3==0).flatMap((_,i)=>hues[i%6?0:1]),3)); /* one in six is champagne */ var dust=new THREE.Points(g,new THREE.PointsMaterial({ vertexColors:true, size:.021, opacity:.6, ...add })); dust.renderOrder=3; dust.frustumCulled=false; tail.add(dust); }
  /* trails that wind in to it */
  const trail=mat(`void main(){ float u=vU.x, w=fract(u-uT*.07), p=exp(-pow((w-.5)*11.,2.)), ends=smoothstep(0.,.16,u)*smoothstep(1.,.90,u); gl_FragColor=vec4(mix(vec3(0.638,0.518,1.100),vec3(0.877,0.788,1.200),u*.6+p*.4),(.40+.55*p)*ends*uO*(1.-uF)); }`,{ ...add });
  const trails=[[[-3.5,-.93,1.3],[-2.4,-.98,1.1],[-1.5,-.95,.7],[-.6,-.83,-.3],[.3,-.5,-1.3],[.9,.1,-1.25]],[[.2,.2,-1.25],[-.9,.42,-.85],[-1.35,.57,-.4],[-1.75,.58,.1],[-2.0,.38,.5],[-1.75,.10,.9],[-1.15,-.10,1.0],[-.6,-.22,.8]],[[.5,.45,-1.2],[1.02,.0,-.7],[1.24,-.45,-.1],[1.2,-.95,.5],[.82,-1.6,1.0],[.05,-2.15,1.3]]].map(P=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p=>new THREE.Vector3(...p))),small?110:180,.0095,6),trail,4,sky));
  const lamps=[[-.80,.21,0x5e3be0],[.88,-.25,0x7959ff]].map(([x,y,c])=>{ const k=sprite(c,3.85,-3,root); k.userData.p=[x,y]; return k; });

  const E=new THREE.Euler(), rest=new THREE.Quaternion().setFromEuler(E.set(.12,-.42,-.42)).invert(), pose=new THREE.Quaternion().setFromEuler(E.set(.27,0,.17)), q=new THREE.Quaternion(), inv=new THREE.Quaternion(), v=new THREE.Vector3(), axis=new THREE.Vector3(0,1,0), UP=new THREE.Vector3(0,1,0);
  return { half, root, axis, rest:.05, update(t,o,s,body,glow){ /* o: how far it has opened, 0 to 1 */
    T.value=t; O.value=min(1,s.orbit*1.15)*(1-.25*sm(.2,1,o)); F.value=sm(.0,.16,o); X.value=v.setFromMatrixPosition(body.matrixWorld).x;
    /* the ring and its orbits keep the tilt they rest at, and follow the turning body only in part */
    inv.copy(body.quaternion).invert(); q.copy(body.quaternion).multiply(rest).multiply(pose); sky.quaternion.copy(inv).multiply(q.slerp(pose,.62));
    axis.set(0,1,0).applyQuaternion(sky.quaternion); if(s.spin) sky.quaternion.multiply(q.setFromAxisAngle(UP,-s.spin)); /* a turn about the ring's own axis: its tilt holds */
    const wide=1+.90*o; disc.scale.setScalar(wide); orbits.forEach(({m,b,r,v:k,p},i)=>{ const h=(s.rt??t)*.045*k+p+(s.spin||0)/(2*PI), g=b.parent; g.quaternion.copy(g.userData.q); if(s.spin) g.quaternion.premultiply(q.setFromAxisAngle(UP,s.spin)); /* outlines hold, their light goes round */ g.scale.setScalar(1+.30*o); m.uniforms.uR.value=h; const a=(h%1)*2*PI; b.position.set(cos(a)*r,0,sin(a)*r); light(b,.85*O.value); });
    dust.rotation.y=t*.02; dust.material.opacity=.6*O.value; trails.forEach(m=>m.visible=o<.16&&O.value>.01);
    lamps.forEach((l,i)=>{ const [x,y]=l.userData.p; l.position.set(x*(1+.5*o),y,-.6-2.2*sm(0,.3,o)).applyQuaternion(inv); l.scale.setScalar(3.85*(1+.25*o)); light(l,(.40-.10*o)*s.glow*(1+.05*sin(t*.9+i*2))); }); } };
}
