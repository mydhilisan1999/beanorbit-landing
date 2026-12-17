/* "Find out more about our services": the ride goes on, in the same scene. The camera flies through the glowing core, reaches BeanOrbit
   itself and circles in towards it. w is the one number behind every pose: 0 is the last frame of the ride above, 1 the arrival, 2 to 4 the three answers, 5 the centre. */
import * as THREE from 'three';
const { sin, cos, PI, min, max, abs, tan } = Math, clamp=(v,a=0,b=1)=>min(b,max(a,v)), mix=(a,b,k)=>a+(b-a)*k, sm=(a,b,v)=>{ v=clamp((v-a)/(b-a)); return v*v*(3-2*v); };
const C=new THREE.Vector3(0,1.5,-66), ORBIT=2.60, R0=1.20;
/* distance, angle round the centre, height, then where the centre sits on screen (fractions of half the view) */
const WIDE=[[30.4,0,0,0,0],[11.0,.42,.10,.44,0],[10.3,1.30,.17,-.46,0],[9.6,2.25,.09,.46,0],[9.4,3.20,.20,-.42,.02],[8.4,4.15,.17,0,.13]],
      TALL=[[30.4,0,0,0,0],[11.6,.42,.15,0,.30],[10.4,1.30,.20,0,.34],[9.8,2.25,.12,0,.36],[9.6,3.20,.36,0,.36],[9.0,4.15,.34,0,.20]];
export const spline=(K,w,o)=>{ const i=clamp(Math.floor(w),0,K.length-2), f=w-i, a=K[max(0,i-1)], b=K[i], c=K[i+1], d=K[min(K.length-1,i+2)];
  for(let n=0;n<b.length;n++) o[n]=.5*(2*b[n]+(c[n]-a[n])*f+(2*a[n]-5*b[n]+4*c[n]-d[n])*f*f+(3*b[n]-a[n]-3*c[n]+d[n])*f*f*f); return o; };

export function makeCenter(kit,{ small, title, says, names, end }){
  const { scene, mat, mesh, sprite, light, pts, add, uni, NOISE, icon, trailF, stones }=kit, root=new THREE.Group(); root.position.copy(C); root.visible=false; scene.add(root);
  const u=uni(), G=new THREE.Group(); root.add(G); const SHELL=`uniform float uL,uA; varying vec3 vN,vP,vO; varying vec2 vU; ${NOISE}`;

  /* the planet: dark glass with weathered ground beneath it. Violet light falls on its left, electric blue on its right, whichever way the camera turns */
  const X={value:0}, HUE=`vec3 hue(float x){ return mix(vec3(.66,.40,1.40),vec3(.13,.36,1.50),smoothstep(-.85,.85,x)); }`, side=`uniform float uX; ${HUE}`;
  const planet=mesh(new THREE.SphereGeometry(R0,112,80),mat(`${SHELL} ${HUE} void main(){ vec3 n=normalize(vN), e=normalize(-vP), o=normalize(vO); float c=clamp(dot(n,e),0.,1.), f=pow(1.-c,2.3), fine=pow(1.-c,7.); vec3 h=hue(n.x*1.25);
      vec2 p=o.xy*2.1+o.z*vec2(1.3,-.9); float a=fbm(p+fbm(p*1.7+3.)*1.3), b=1.-abs(2.*fbm(p*2.6+a*1.5+8.)-1.); b=pow(b,7.); float land=smoothstep(.46,.66,a);
      vec3 k=mix(vec3(.010,.010,.046),vec3(.034,.028,.125),land)+h*land*(.035+f*.38)+mix(h,vec3(.8,.75,1.2),.35)*b*(.05+f*.75);
      vec2 d=normalize(n.xy+1e-4); float pane=smoothstep(.17,.25,c)*(1.-smoothstep(.40,.60,c));                                   /* broad window reflections, as on a glass ball */
      float w1=pane*smoothstep(.70,.93,dot(d,normalize(vec2(-.80,.60)))), w2=pane*smoothstep(.74,.95,dot(d,normalize(vec2(.80,-.60)))), w3=pane*smoothstep(.93,.995,dot(d,normalize(vec2(.62,.78))))*.45;
      float streak=.55+.45*fbm(d*5.+c*7.); k+=vec3(.74,.60,1.25)*w1*streak*1.05+vec3(.24,.54,1.45)*w2*streak*1.05+vec3(.40,.46,1.2)*w3*.7; k+=h*(f*.62+fine*1.9); gl_FragColor=vec4(k*(.4+.7*uL),.965*uA*uO); }`,u,{ depthWrite:true }),3,G);
  const tail=new THREE.Group(); G.add(tail); tail.rotation.set(.13,0,.20);


  /* its ring: many fine strands of light lying in one thin disc */
  const disc=mesh(new THREE.RingGeometry(R0*1.22,R0*1.86,small?160:260,1),mat(`${SHELL} ${side} varying float vK; void main(){ float r=(length(vO.xy)/${R0.toFixed(3)}-1.22)/.64, a=atan(vO.y,vO.x); float s=n2(vec2(r*34.,2.)), s2=n2(vec2(r*90.,7.)); float gap=smoothstep(.0,.05,r)*smoothstep(1.,.93,r)*(1.-.75*exp(-pow((r-.40)*22.,2.)));
      float run=.55+.45*sin(a*2.+uT*.05+1.2); vec3 h=hue((vP.x-uX)*.55); float edge=exp(-abs(r-.96)*38.)+exp(-abs(r-.06)*38.)*.7; gl_FragColor=vec4(mix(h,vec3(.9,.86,1.3),.22*s2+.35*edge)*(.50+.55*run),gap*(.10+.44*s*s+.30*s2*s2+.75*edge)*uL*uA*uO); }`,{ ...u, uX:X },{ ...add, side:2 }),5,tail); disc.rotation.x=-PI/2;

  /* one bright orbit swings wide of it, with finer dotted ones around */
  const lineM=(dots)=>mat(`uniform float uL,uA,uR; varying vec2 vU; varying vec3 vP; ${side} void main(){ float d=fract(vU.x-uR), t=d*d*d, e=exp(-pow((d-.5)*9.,2.)); vec3 h=hue((vP.x-uX)*.42); float a=${dots?'(.10+.55*smoothstep(.62,.9,sin(vU.x*6.2832*150.))*(.35+.65*t))':'(.42+.75*t+.45*e)'}; gl_FragColor=vec4(mix(h,vec3(.95,.90,1.3),.18+.55*t+.3*e),a*uL*uA*uO); }`,{ ...u, uX:X, uR:{value:0} },add);
  const orbits=[[3.02,.017,0,[.10,.02],.55],[3.12,.006,1,[.12,.03],-.4],[3.75,.006,1,[.34,-.16],.35]].map(([r,w,dt,o,v],i)=>{ const g=new THREE.Group(), m=lineM(dt); g.rotation.set(o[0],0,o[1]); const k=mesh(new THREE.TorusGeometry(r,w,8,small?200:340),m,i?4:6,g); k.rotation.x=PI/2; const b=sprite(i?0x8f9cff:0xb9a4ff,i?.24:.62,8,g); tail.add(g); return { g,m,b,r,v,p:i*.37+.12 }; });
  const halo=mesh(new THREE.TorusGeometry(3.02,.075,10,small?160:260),mat(`uniform float uL,uA; varying vec3 vP,vN; ${side} void main(){ float c=abs(dot(normalize(vN),normalize(-vP))); gl_FragColor=vec4(hue((vP.x-uX)*.42),pow(c,2.5)*.20*uL*uA*uO); }`,{ ...u, uX:X },add),5,orbits[0].g); halo.rotation.x=PI/2;

  /* a thin disc of dust, and stars on every side now that the camera turns */
  let seed=911; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; }, dots=`varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(.74,.70,1.,vA*pow(max(0.,1.-d),1.8)*uO); }`;
  { const a=[]; for(let i=0;i<(small?520:1100);i++){ const r=2.5+Math.pow(rnd(),1.5)*3.4, t=rnd()*2*PI; a.push(cos(t)*r,(rnd()+rnd()-1)*.22*(r-1.6),sin(t)*r); }
    pts(a,mat(dots,u,add,`uniform float uPx,uT,uL,uA; varying float vA; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); float r=fract(position.x*9.7+position.z*5.3); gl_PointSize=uPx*(.012+.026*r*r)/max(-v.z,.8)+.6; vA=(.14+.46*r)*uL*uA*smoothstep(1.2,3.4,-v.z); gl_Position=projectionMatrix*v; }`),3,G); }
  { const a=[]; for(let i=0;i<(small?260:480);i++){ const y=2*rnd()-1,q=Math.sqrt(1-y*y),t=rnd()*2*PI,r=17+rnd()*20; a.push(cos(t)*q*r,y*r*.8,sin(t)*q*r); }
    pts(a,mat(dots,u,add,`uniform float uPx,uA; varying float vA; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); float r=fract(position.x*3.1+position.y*7.7); gl_PointSize=uPx*(.05+.10*r*r)/max(-v.z,1.)+.8; vA=(.25+.6*r)*uA; gl_Position=projectionMatrix*v; }`),-39,root); }
  const air=sprite(0x2c1d9c,10,0,root), lamps=[[-.95,.25,0x6a35e0],[1.05,-.30,0x1f55ff]].map(([x,y,c])=>{ const k=sprite(c,4.6,1,G); k.position.set(x,y,-.7); return k; });

  /* asteroids frame the view. They drift past more slowly than the planet turns, so near and far come apart */
  const stone=stones.stone(13,30);
  const belt=new THREE.Group(); root.add(belt); const rocks=[[5.0,-2.9,1.6,1.45],[-6.4,-2.5,.6,.80],[4.6,3.5,-1.5,.95],[-3.6,-3.3,-2.5,.34],[2.9,-2.5,.6,.30],[-4.7,2.1,-3,.30],[-2.4,3.1,-5,.22],[6.6,.6,-4,.34],[-6.4,3.4,-6,.5],[1.2,-3.2,-3,.17],[-1.5,-2.6,.8,.12],[3.6,-1.5,-5,.2],[7.6,-1.0,-7,.36],[-7.6,-3.1,-6,.5],[.6,3.6,-6,.18],[-3.2,-1.7,2,.07],[3.9,-2.0,2,.06],[2.2,2.6,-4,.11]].filter((_,i)=>!small||i<11).map(([x,y,z,r],i)=>{ const m=mesh(stones.shape(i*3,2+i%3,r>.45),stone,-15,belt); m.frustumCulled=true; m.position.set(x,y,z); m.scale.set(r*1.2,r,r); m.userData={ x,y,r,a:i*1.7 }; return m; });

  /* streams of light run from the core we flew through, and wind in to the centre */
  const streams=[0,1,2].map(i=>{ const P=[], a0=i*2.094+.5; for(let n=0;n<=40;n++){ const f=n/40, z=mix(21.4,0,f), r=mix(.35,1.9,sm(0,.45,f))*mix(1,.62,sm(.7,1,f)), a=a0+f*f*5.2; P.push(new THREE.Vector3(cos(a)*r*1.25,sin(a)*r*mix(.75,.45,f)-.2*(1-f),z)); }
    return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),small?160:260,.011,5),mat(trailF.replace('uniform float uL','varying vec3 vP; uniform float uA,uL').replace('*uO)','*uO*uA*smoothstep(2.,7.,-vP.z))'),{ uL:{value:0},uA:{value:1},uF:{value:.07+.015*i} },add),1,root); });

  /* the services: small lit glass spheres sharing one orbit */
  const lean=new THREE.Group(), ring=new THREE.Group(), ringM=lineM(1); ringM.uniforms.uA={value:0}; ringM.uniforms.uL={value:1}; G.add(lean); lean.add(ring); lean.rotation.set(.52,0,.05); const path=mesh(new THREE.TorusGeometry(ORBIT,.0065,6,220),ringM,4,ring); path.rotation.x=PI/2;
  const ballG=new THREE.SphereGeometry(.30,40,28), iconG=new THREE.PlaneGeometry(.36,.36), ICONS=['code','chat','loop','team','web','ops'];
  const balls=names.map((n,i)=>{ const g=new THREE.Group(), b=uni(); const gl=mesh(ballG,mat(`uniform float uL,uA; varying vec3 vN,vP; void main(){ vec3 n=normalize(vN), e=normalize(-vP); float c=clamp(dot(n,e),0.,1.), f=pow(1.-c,2.); vec3 h=mix(vec3(.28,.44,1.45),vec3(.92,.56,1.4),smoothstep(.5,-.7,n.y+n.x*.5)); vec2 d=normalize(n.xy+1e-4); float pane=smoothstep(.20,.30,c)*(1.-smoothstep(.42,.62,c)), w=pane*(smoothstep(.72,.97,dot(d,normalize(vec2(-.6,.8))))+.6*smoothstep(.80,.98,dot(d,normalize(vec2(.7,-.7))))); gl_FragColor=vec4(vec3(.030,.026,.13)+h*(f*.75+pow(1.-c,6.)*.85)+vec3(.55,.55,1.2)*w*.60,(.42+.50*f+.3*w)*uA*uO); }`,b),9,g);
    const ic=mesh(iconG,mat(`uniform sampler2D uM; uniform float uL,uA; varying vec2 vU; void main(){ gl_FragColor=vec4(vec3(.80,.68,1.30),texture2D(uM,vU).a*(.15+.95*uL)*uA*uO); }`,{ ...b, uM:{value:icon(ICONS[i])} },add),10,g);
    const au=sprite(i%2?0x2f52ff:0x6c3cf0,1.15,7,g); ring.add(g); return { g,gl,ic,au,b }; });

  root.traverse(o=>{ if(o.material&&o.material!==stone) o.layers.enable(1); });
  const k=[], pos=new THREE.Vector3(), aim=new THREE.Vector3(), p0=new THREE.Vector3(), a0=new THREE.Vector3(), right=new THREE.Vector3(), up=new THREE.Vector3(), v=new THREE.Vector3(), Y=new THREE.Vector3(0,1,0);
  let wide=[], scale=1, narrow=false;
  return { root, ready:Promise.resolve(), stone,
    size(n,asp){ narrow=n; wide=names.map(e=>e.offsetWidth); scale=n?clamp(asp/.462*.50,.44,.74):clamp(asp/1.78,.76,1.06); G.scale.setScalar(scale); },
    /* the camera starts exactly where the ride above left it */
    fly(cam,w,mouse){ spline(narrow?TALL:WIDE,w,k); const [r,a,e,ox,oy]=k; p0.copy(cam.position); cam.getWorldDirection(a0).multiplyScalar(r).add(cam.position);
      pos.set(sin(a)*cos(e)*r,sin(e)*r,cos(a)*cos(e)*r).add(C); const hh=tan(cam.fov*PI/360)*r, hw=hh*cam.aspect; right.set(cos(a),0,-sin(a)); up.set(-sin(a)*sin(e),cos(e),-cos(a)*sin(e));
      aim.copy(C).addScaledVector(right,-ox*hw).addScaledVector(up,-oy*hh); pos.addScaledVector(right,-ox*hw*.55+mouse.x*.30).addScaledVector(up,-oy*hh*.55+mouse.y*.18);
      /* straight through the heart of the core first, then out towards the new centre */
      const b=sm(.34,1,w); cam.position.set(mix(p0.x,pos.x,b),mix(p0.y,pos.y,b)-.40*sm(0,.34,w)*(1-sm(.42,.80,w)),pos.z); aim.lerpVectors(a0,aim,b); cam.up.copy(Y); cam.lookAt(aim); cam.updateMatrixWorld(); return a; },
    hide(){ root.visible=false; end.style.visibility='hidden'; },
    draw(cam,w,t,W,H,calm,show=1){ root.visible=true; const on=sm(.02,.75,w); u.uA.value=sm(0,.35,w); u.uL.value=.25+.75*on; light(air,.34*on); lamps.forEach((l,i)=>{ light(l,.42*on*(1+.05*sin(t*.9+i*2))); l.scale.setScalar(4.6*scale); }); X.value=v.copy(C).applyMatrix4(cam.matrixWorldInverse).x;
      G.rotation.y=k[1]+.10*sin(w*1.3); planet.rotation.y=w*.55+t*.012; tail.rotation.set(.13+.05*sin(w*1.1),0,.20+.04*sin(w*1.7));
      orbits.forEach(({m,b,r,v:q,p})=>{ const h=w*q*.22+t*.010*q+p; m.uniforms.uR.value=h; const a=(h%1)*2*PI; b.position.set(cos(a)*r,0,sin(a)*r); light(b,.85*u.uL.value*u.uA.value); });
      belt.rotation.y=k[1]*.90+.20; belt.visible=w>.12; rocks.forEach(m=>{ const q=m.userData, g=sm(.2,.9,w); m.position.y=q.y*(narrow?1.25:1)+.06*sin(t*.3+q.a); m.position.x=q.x*(narrow?.40:1); m.rotation.set(q.a+t*.02,q.a*2+w*.25+t*.015,q.a*.5); m.scale.setScalar(1.45*q.r*g*(narrow?(q.r>.7?.26:.62):1)+1e-4); });
      streams.forEach((m,i)=>m.material.uniforms.uL.value=clamp((w-.02-i*.05)/.95)*1.15); streams.forEach(m=>{ m.material.uniforms.uA.value=1-sm(.75,1.35,w); m.visible=w<1.36; });
      /* services arrive one after another, and keep turning with the scroll so that they face you at each rest */
      ring.rotation.y=(5-w)*-.5236; const open=sm(2.95,3.6,w); ringM.uniforms.uA.value=open; ringM.uniforms.uR.value=w*.2; path.visible=open>.004; root.updateMatrixWorld();
      balls.forEach((o,i)=>{ const l=sm(3.02+i*.10,3.38+i*.10,w), a=i/6*2*PI, r=ORBIT*mix(.42,1,l); o.g.visible=l>.004; o.g.position.set(cos(a)*r,.03*sin(t*.7+i*1.7),sin(a)*r); o.g.scale.setScalar(mix(.3,1,l)*(narrow?1.5:1)); o.b.uA.value=l; o.b.uL.value=l; light(o.au,.45*l);
        o.g.quaternion.copy(ring.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(cam.quaternion); o.ic.position.z=0;
        const e=names[i], f=sm(3.16+i*.10,3.46+i*.10,w)*show*show; if(f>.01){ o.g.updateMatrixWorld(true); v.setFromMatrixPosition(o.g.matrixWorld); const s=(narrow?.54:.36)*scale; v.y-=s; v.project(cam); const x=(v.x*.5+.5)*W, p=wide[i]/2+6; e.style.left=clamp(x,p,W-p).toFixed(1)+'px'; e.style.top=((.5-v.y*.5)*H).toFixed(1)+'px'; } e.style.opacity=f.toFixed(3); e.style.visibility=f>.01?'visible':'hidden'; });
      const A=(e,o,x,y)=>{ e.style.opacity=o.toFixed(3); e.style.visibility=o>.01?'visible':'hidden'; e.style.transform=calm?'':`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; }, pass=(e,n,side)=>{ const d=w-n, r=sm(-.42,-.12,d), l=sm(.14,.42,d); A(e,r*(1-l),narrow?0:side*((1-r)*64-l*44),narrow?(1-r)*26-l*20:0); };
      pass(title,1,-1); says.forEach((e,i)=>pass(e,i+2,i%2?-1:1)); const f=sm(4.55,4.9,w); A(end,f,0,(1-f)*26); } };
}
