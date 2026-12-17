/* "Higher efficiency, lower operational costs": from complexity to clarity. The same 27 glass cubes, four panels and a knot of light drift in disorder,
   then rebuild themselves for each offering and finally lock into one crystal. w is the one number behind every pose: 0 disorder, 1 to 4 the offerings, 5 the whole. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { spline } from './center.js';
import { ICON, iconTexture } from './ecosystem.js';
const { sin, cos, PI, min, max, abs, tan, floor } = Math, clamp=(v,a=0,b=1)=>min(b,max(a,v)), mix=(a,b,k)=>a+(b-a)*k, sm=(a,b,v)=>{ v=clamp((v-a)/(b-a)); return v*v*(3-2*v); };
/* distance, angle, height, then where the subject sits on screen */
const WIDE=[[10.8,-.34,.10,.44,0],[9.5,.16,.08,-.43,0],[9.7,.62,.28,.44,.02],[9.5,.98,.32,-.43,0],[9.3,1.36,.14,.44,0],[9.0,2.36,.27,0,.22]],
      TALL=[[12.4,-.34,.10,0,.30],[10.8,.16,.08,0,.34],[11.0,.62,.30,0,.34],[11.0,.98,.36,0,.36],[10.8,1.36,.18,0,.36],[11.4,2.36,.27,0,.26]];

ICON.layers=c=>{ [[46,1],[64,.8],[82,.6]].forEach(([y])=>{ c.beginPath(); c.moveTo(64,y-19); c.lineTo(103,y); c.lineTo(64,y+19); c.lineTo(25,y); c.closePath(); c.stroke(); }); };
const sheet=k=>{ const c=document.createElement('canvas'); c.width=c.height=256; const x=c.getContext('2d'); x.fillStyle='#fff'; let s=31*k+7; const r=()=>{ s=(s*16807)%2147483647; return s/2147483647; };
  if(k===2){ [.35,.55,.42,.78,1].forEach((h,i)=>{ x.globalAlpha=.55+.09*i; x.fillRect(48+i*34,214-h*120,24,h*120); }); x.globalAlpha=.5; x.fillRect(44,40,90,7); x.globalAlpha=.3; x.fillRect(44,56,60,6); x.fillRect(40,218,176,3); }
  else for(let i=0;i<13;i++){ let q=38+floor(r()*4)*13; const y=36+i*15; for(let j=0;j<1+floor(r()*3);j++){ const w=14+r()*46; x.globalAlpha=.28+r()*.6; if(q+w<222) x.fillRect(q,y,w,5); q+=w+8; } } return new THREE.CanvasTexture(c); };

export function makeClarity({ kit, small, head, says, end }){
  const { mat, mesh, sprite, light, pts, uni, add, NOISE, glassG, glassM, stone, stones, sky, SKY, O, T, PX }=kit, scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(38,1,.1,90), G=new THREE.Group(), face=new THREE.Group(); scene.add(G,face);
  let seed=4021; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; }, HUE=`vec3 hue(float x){ return mix(vec3(.62,.38,1.36),vec3(.15,.36,1.48),smoothstep(-.9,.9,x)); }`, X={value:0}, sc=new THREE.PlaneGeometry(2,2);

  /* sky, with the edge of a world low on the left */
  const back=mesh(sc,mat(`${SKY} uniform vec2 uA,uK; uniform float uS2,uR; varying vec2 q; void main(){ vec3 c=sky(.5+(q-.5)*uK+uA);
      vec2 p=vec2((q.x-.5)*uR,q.y-.5)-vec2(-.62*uR*.62,-1.86-uS2); float d=length(p)-1.52, sun=exp(-pow((p.x+.34)*2.1,2.)); float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
      c=mix(c,vec3(.010,.010,.040)+vec3(.035,.028,.16)*exp(d*12.),smoothstep(.003,-.003,d)); c+=(vec3(.30,.24,1.)*exp(-max(d,0.)*16.)*exp(min(d,0.)*30.)*.55+vec3(.70,.62,1.2)*exp(-abs(d)*150.)*.8)*(.22+.95*sun)+vec3(.45,.22,.95)*exp(-max(d,0.)*5.)*exp(min(d,0.)*24.)*sun*.30; gl_FragColor=vec4(c+n/220.,uO); }`,
      { uM:sky, uA:{value:new THREE.Vector2()}, uK:{value:new THREE.Vector2(1,1)}, uS2:{value:0}, uR:{value:1.78} },{},`varying vec2 q; void main(){ q=position.xy*.5+.5; gl_Position=vec4(position.xy,.99999,1.); }`),-50,scene);
  const spot=`varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(.74,.70,1.,vA*pow(max(0.,1.-d),1.8)*uO); }`;
  { const a=[]; for(let i=0;i<(small?240:420);i++){ const y=2*rnd()-1,q=Math.sqrt(1-y*y),t=rnd()*2*PI,r=16+rnd()*20; a.push(cos(t)*q*r,y*r*.8,sin(t)*q*r); } pts(a,mat(spot,{},add,`uniform float uPx; varying float vA; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); float r=fract(position.x*3.1+position.y*7.7); gl_PointSize=uPx*(.05+.10*r*r)/max(-v.z,1.)+.8; vA=.22+.6*r; gl_Position=projectionMatrix*v; }`),-40,scene); }
  const belt=new THREE.Group(); scene.add(belt);
  const rocks=[[-5.6,-2.9,2.2,1.5],[5.5,-3.0,2.0,1.35],[-3.0,-3.1,.4,.50],[3.4,-2.8,-.6,.40],[6.4,2.6,-5,.45],[-6.6,1.4,-5,.34],[.8,-3.2,-2,.2],[-1.4,3.4,-5,.2],[4.4,.4,-5,.16],[-4.4,-.8,-4,.18],[2.2,3.3,-4,.15],[7.2,-.9,-6,.4]].filter((_,i)=>!small||i<9).map(([x,y,z,r],i)=>{ const m=mesh(stones.shape(i*3+2,2+i%3,r>.42),stone,-15,belt); m.frustumCulled=true; m.userData={ x,y,z,r,a:i*1.9 }; return m; });

  /* ---------- 27 cubes ---------- */
  const N=27, side=.42, cubes=new THREE.InstancedMesh(new RoundedBoxGeometry(1,1,1,3,.07),mat(`uniform float uX,uF; varying vec3 vN,vP,vL; varying float vG; ${NOISE} ${HUE} void main(){ vec3 n=normalize(vN), e=normalize(-vP); if(dot(n,e)<0.) n=-n; vec3 q=abs(vL)*2.; float hi=max(q.x,max(q.y,q.z)), lo=min(q.x,min(q.y,q.z)), md=q.x+q.y+q.z-hi-lo; float edge=smoothstep(.78,.96,md), f=pow(1.-clamp(dot(n,e),0.,1.),2.2);
      vec3 r=refract(-e,n,.78), p=vL*1.7+r*.8; float facet=abs(fract(dot(p,vec3(.9,1.3,.6)))-.5)*2., facet2=abs(fract(dot(p,vec3(-1.1,.7,1.2))+.3)-.5)*2.; vec3 h=hue((vP.x-uX)*.45);
      float gloss=pow(max(dot(n,normalize(vec3(-.35,.75,.55))),0.),9.); vec3 c=vec3(.030,.026,.125)+h*(.10+.22*smoothstep(.55,1.,facet)+.18*smoothstep(.7,1.,facet2)+.42*f)+mix(h,vec3(.85,.82,1.3),.45)*edge*(.50+.55*vG)+vec3(.55,.55,1.1)*gloss*.35+mix(h,vec3(.9,.82,1.3),.5)*vG*.62;
      gl_FragColor=vec4(c,(.34+.40*f+.50*edge+.20*gloss+.30*vG)*uF*uO); }`,{ uX:X, uF:{value:1} },{},`attribute float aG; varying vec3 vN,vP,vL; varying float vG; void main(){ vL=position; vG=aG; vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.); vP=v.xyz; vN=normalize(normalMatrix*mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*v; }`),N);
  cubes.frustumCulled=false; cubes.renderOrder=3; const gl=new THREE.InstancedBufferAttribute(new Float32Array(N),1); cubes.geometry.setAttribute('aG',gl); G.add(cubes);
  /* each state gives every cube a place, a size and a glow */
  const S=[[],[],[],[],[],[]], one=side, put=(k,x,y,z,s=[one,one,one],r=[0,0,0],g=0)=>S[k].push({ p:new THREE.Vector3(x,y,z), s:new THREE.Vector3(...s), q:new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), g });
  for(let i=0;i<N;i++){ const t=rnd()*2*PI, r=.7+Math.pow(rnd(),.7)*2.7, s=one*(.50+rnd()*1.05); put(0,cos(t)*r*1.12,(rnd()-.5)*3.5,sin(t)*r*.85,[s,s,s],[rnd()*6,rnd()*6,rnd()*6],rnd()<.2?.45:0); }
  for(let y=3;y>=0;y--) for(let x=-3;x<4;x++) if(!((y===0||y===3)&&abs(x)===3)) put(1,x*.40,y*.40-.36,0,[.365,.365,.30],[0,0,0],(y===1||y===2)&&abs(x)%2===0?1:0);          /* a message, with its three dots */
  [[-2,-1],[-1,-1],[-2,-2]].forEach(([x,y])=>put(1,x*.40,y*.40-.36,0,[.365,.365,.30]));
  for(let x=0;x<3;x++) for(let z=0;z<3;z++){ const n=x+(2-z)+1; for(let y=0;y<n;y++) put(2,(x-1)*.60,y*.50-1.25,(z-1)*.60,[.5,.44,.5],[0,0,0],y===n-1?.75:0); }                             /* storeys added as it grows */
  for(let y=0;y<3;y++) for(let x=-1;x<2;x++) for(let z=-1;z<2;z++) put(3,x*.68,(y-1)*.98,z*.68,[.62,.15,.62],[0,0,0],y===2?.55:y===1?.22:0);                                                  /* one base, many layers */
  for(let i=0;i<N;i++){ const a=i/N*2*PI; put(4,cos(a)*1.36,sin(a)*1.36,0,[.24,.30,.34],[0,0,a],i%9===0?1:0); }                                                                                /* a loop that keeps turning */
  for(let y=-1;y<2;y++) for(let x=-1;x<2;x++) for(let z=-1;z<2;z++) put(5,x*.43,y*.43+.36,z*.43,[.425,.425,.425]);
  const order=Array.from({length:N},(_,i)=>(i*11)%N/N), turn=[0,.10,.78,.92,1.22,1.58].map(a=>a);

  /* the crystal they become */
  const cu=uni(), crystal=mesh(new RoundedBoxGeometry(1.36,1.36,1.36,4,.045),mat(`uniform float uL,uA; varying vec3 vN,vP,vO; ${NOISE} ${HUE} void main(){ vec3 n=normalize(vN), e=normalize(-vP); float f=pow(1.-clamp(dot(n,e),0.,1.),2.); vec3 q=abs(vO)/.68; float hi=max(q.x,max(q.y,q.z)), lo=min(q.x,min(q.y,q.z)), md=q.x+q.y+q.z-hi-lo, edge=smoothstep(.90,.99,md);
      vec3 p=vO+refract(-e,n,.72)*.75; float a=0., b=0.; for(int i=0;i<4;i++){ vec3 d=normalize(vec3(sin(float(i)*2.4+.6),cos(float(i)*1.7),sin(float(i)*3.9+1.))); float k=fract(dot(p,d)*1.15+float(i)*.31); a+=smoothstep(.0,.9,k)*.25; b+=exp(-abs(k-.5)*70.); }
      vec3 h=hue(n.x*.9+vO.x*.5); vec3 c=vec3(.028,.026,.14)+h*(a*a*.95+f*.55)+mix(h,vec3(.9,.9,1.3),.5)*(b*.16+edge*.95)+vec3(.5,.6,1.3)*pow(max(dot(n,normalize(vec3(-.2,.9,.3))),0.),6.)*.40; gl_FragColor=vec4(c*(.6+.5*uL),(.62+.3*edge+.2*f)*uA*uO); }`,cu),5,G); crystal.position.y=.36;
  const heart=sprite(0x5a5cff,2.6,2,G), star=sprite(0xbfc6ff,.9,9,G); heart.position.y=.36; star.position.y=1.06;

  /* ---------- platform and floor, only for the last scene ---------- */
  const stand=new THREE.Group(), su=uni(), tier=(r,h,y,k,g0)=>{ const m=mesh(g0||new THREE.CylinderGeometry(r,r*1.015,h,small?72:120,1,!!k),mat(`uniform float uL,uA; varying vec3 vN,vP,vO; ${HUE} void main(){ vec3 n=normalize(vN), e=normalize(-vP); float ndv=abs(dot(n,e)), f=pow(1.-ndv,2.), top=smoothstep(.5,.9,normalize(cross(dFdx(vO),dFdy(vO))).y*sign(1.)), y=vO.y/${h.toFixed(3)}+.5, r=length(vO.xz)/${r.toFixed(3)}; vec3 h=hue(vP.x*.5);
        float rim=exp(-abs(y-.94)*26.)+exp(-abs(y-.08)*26.)*.6, ring=exp(-abs(r-.97)*60.)+exp(-abs(r-.80)*70.)*.4, flat_=step(.985,abs(vO.y)/${(h/2).toFixed(3)}); float lit=mix(rim,ring,flat_);
        ${k?'gl_FragColor=vec4(h*(.10+f*.5)+vec3(.45,.6,1.4)*rim*.75,(.06+.28*f+.75*rim)*uL*uA*uO);':'vec3 c=vec3(.012,.012,.050)+h*(f*.22+.05)+vec3(.16,.24,.95)*flat_*exp(-r*r*2.2)*.55+mix(h,vec3(.7,.78,1.4),.4)*lit*.95; gl_FragColor=vec4(c,.97*uA*uO);'} }`,su,{ depthWrite:!k, side:k?2:0 }),k?6:1,stand); m.position.y=y; return m; };
  tier(1.95,.30,-1.66); tier(1.60,.16,-1.43); tier(1.10,.12,-1.29); tier(1.10,.46,-1.00,1); tier(.66,.12,-1.17); G.add(stand);
  const pool=mesh(new THREE.CircleGeometry(7.5,96),mat(`uniform float uL,uA; varying vec3 vO; void main(){ float r=length(vO.xy), w=0.; for(int i=0;i<4;i++) w+=exp(-abs(r-(2.25+float(i)*.62))*38.)*(.55-.11*float(i)); gl_FragColor=vec4(mix(vec3(.24,.34,1.2),vec3(.42,.22,1.05),smoothstep(1.5,5.,r)),(exp(-r*r*.10)*.34+w*.5)*smoothstep(7.4,3.,r)*uL*uA*uO); }`,su,add),0,stand); pool.rotation.x=-PI/2; pool.position.y=-1.82;

  /* ---------- lines of light: a knot that opens into clean orbits ---------- */
  const LN=small?5:6, wires=Array.from({length:LN},(_,i)=>{ const A=[],B=[],m=small?90:140, p=[1+i%3,2+i%2,1+(i*2)%3], o=[rnd()*6,rnd()*6,rnd()*6], R=2.05+(i%4)*.42, y=[1.02,-.55,.36,-1.70][i%4], tx=(i<4?.05:-.12)*(i%2?1:-1), tz=i<4?.03:.16;
      for(let j=0;j<m;j++){ const t=j/m*2*PI; A.push(new THREE.Vector3(2.75*sin(p[0]*t+o[0])*(.6+.4*cos(t*2+o[1])),1.5*sin(p[1]*t+o[1]),1.9*cos(p[2]*t+o[2]))); B.push(new THREE.Vector3(cos(t)*R,y+sin(t)*R*tx+cos(t)*R*tz,sin(t)*R)); }
      const tube=P=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P,true),m*2,.0085,5,true), g=tube(A), b=tube(B); g.setAttribute('aB',b.attributes.position);
      const u={ uMx:{value:0}, uV:{value:0}, uX:X, uE:{value:1} }; return { u, i, k:mesh(g,mat(`uniform float uV,uX,uE; varying vec2 vU; varying vec3 vP; ${HUE} void main(){ float p=0.; for(int i=0;i<2;i++){ float d=fract(vU.x-uV+float(i)*.5); p+=d*d*d*d*d; } vec3 h=hue((vP.x-uX)*.42); gl_FragColor=vec4(mix(h,vec3(.95,.90,1.3),.12+.6*p),(.13+.72*p)*uE*uO); }`,u,add,`attribute vec3 aB; uniform float uMx; varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vec4 v=modelViewMatrix*vec4(mix(position,aB,uMx),1.); vP=v.xyz; gl_Position=projectionMatrix*v; }`),4,G) }; });
  /* broken threads between stray points, gone once there is order */
  const web=(()=>{ const P=Array.from({length:small?60:96},()=>{ const r=Math.pow(rnd(),.6)*1.9,t=rnd()*2*PI,y=(rnd()-.5)*2; return new THREE.Vector3(cos(t)*r*1.3,y*(1.5-r*.45),sin(t)*r); }), L=[]; P.forEach((a,i)=>P.forEach((b,j)=>{ if(j>i&&a.distanceTo(b)<.58) L.push(a,b); })); const u={ uE:{value:1}, uX:X }; const k=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(L),mat(`uniform float uE,uX; varying vec3 vP; ${HUE} void main(){ gl_FragColor=vec4(hue((vP.x-uX)*.6)*1.05,.42*uE*uO); }`,u,add,`varying vec3 vP; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); vP=v.xyz; gl_Position=projectionMatrix*v; }`)); k.renderOrder=2; k.frustumCulled=false; G.add(k); return { k,u }; })();
  const du={ uMx:{value:0} }; { const a=[],b=[]; for(let i=0;i<(small?420:900);i++){ const r=Math.pow(rnd(),.8)*3.6,t=rnd()*2*PI; a.push(cos(t)*r*1.2,(rnd()+rnd()-1)*2.3,sin(t)*r); const R=1.95+Math.pow(rnd(),1.4)*2.4,q=rnd()*2*PI; b.push(cos(q)*R,[1.02,-.55,.36,-1.70][i%4]+(rnd()-.5)*.10,sin(q)*R); }
    const k=pts(a,mat(spot,du,add,`attribute vec3 aB; uniform float uPx,uMx,uT; varying float vA; void main(){ float r=fract(position.x*9.7+position.z*5.3), m=smoothstep(r*.45,r*.45+.55,uMx); vec3 p=mix(position,aB,m); p.y+=.05*sin(uT*.6+r*40.); vec4 v=modelViewMatrix*vec4(p,1.); gl_PointSize=uPx*(.014+.028*r*r)/max(-v.z,.8)+.6; vA=(.16+.5*r)*smoothstep(1.2,3.,-v.z); gl_Position=projectionMatrix*v; }`),2,G); k.geometry.setAttribute('aB',new THREE.Float32BufferAttribute(b,3)); }

  /* ---------- four glass panels: loose screens that become the four offerings ---------- */
  const PG=glassG(1,1.06,.17,.075,.026), FROM=[[-2.5,1.15,.9,-.5,.6,.28],[-1.0,1.75,-.7,.3,-.5,-.22],[1.7,-.35,1.1,-.15,-.35,.10],[2.5,1.45,-.9,.35,-.7,-.35]], SLOT=[[-1.92,1.22],[1.92,1.22],[-1.92,-.78],[1.92,-.78]], IC=['chat','code','layers','loop'];
  const tiles=IC.map((n,i)=>{ const g=new THREE.Group(), m=glassM(1,1.06,.17,.40), u=uni(), x={ uX2:{value:0} }; mesh(PG,m,7,g); const p=mesh(new THREE.PlaneGeometry(.84,.84),mat(`uniform sampler2D uM,uN; uniform float uL,uA,uX2; varying vec2 vU; void main(){ vec2 s=(vU-.5)*1.0+.5; float a=mix(texture2D(uM,s).a*.8,texture2D(uN,vU).a,uX2); gl_FragColor=vec4(mix(vec3(.52,.50,1.15),vec3(.92,.76,1.3),vU.y),a*(.30+.85*uL)*uA*uO); }`,{ ...u, ...x, uM:{value:sheet(i)}, uN:{value:iconTexture(n)} },add),8,g); p.position.z=.07; const au=sprite(i%2?0x2c4dff:0x6f3cf2,2.6,5,g); au.position.z=-.25; face.add(g); return { g,m,u,x,au,i,a:new THREE.Euler(...FROM[i].slice(3)) }; });

  scene.traverse(o=>{ if(o.material&&o!==back&&o.material!==stone) o.layers.enable(1); });
  const k=[], v=new THREE.Vector3(), q=new THREE.Quaternion(), E=new THREE.Euler(), M=new THREE.Matrix4(), s3=new THREE.Vector3(), aim=new THREE.Vector3(), right=new THREE.Vector3(), up=new THREE.Vector3(), Z=new THREE.Vector3(0,0,1); let narrow=false, w1=1, h1=1, size=1;
  return { scene, cam,
    size(W,H,n){ w1=W; h1=H; narrow=n; const a=W/H; cam.fov=n?44:38; cam.aspect=a; cam.clearViewOffset(); cam.updateProjectionMatrix(); size=n?clamp(a/.462*.60,.52,.84):clamp(a/1.78,.74,1.05); G.scale.setScalar(size); face.scale.setScalar(size); const b=back.material.uniforms; b.uK.value.set(min(1,a/1.78)/1.14,min(1,1.78/a)/1.14); b.uR.value=a; },
    hide(){ [...head,...says,end].forEach(e=>e.style.visibility='hidden'); },
    draw(R,raw,w,t,show,mouse,lift,bloom,calm){ O.value=show; T.value=t; cam.clearViewOffset(); spline(narrow?TALL:WIDE,w,k); const [r0,a,e,ox,oy]=k, r=r0+max(0,-raw)*2.2, hh=tan(cam.fov*PI/360)*r, hw=hh*cam.aspect; right.set(cos(a),0,-sin(a)); up.set(-sin(a)*sin(e),cos(e),-cos(a)*sin(e));
      cam.position.set(sin(a)*cos(e)*r,sin(e)*r,cos(a)*cos(e)*r).addScaledVector(right,-ox*hw*.55+mouse.x*.30).addScaledVector(up,-oy*hh*.55+mouse.y*.18); aim.set(0,0,0).addScaledVector(right,-ox*hw).addScaledVector(up,-oy*hh); cam.up.set(0,1,0); cam.lookAt(aim); cam.updateMatrixWorld(); X.value=v.set(0,0,0).applyMatrix4(cam.matrixWorldInverse).x;
      const b=back.material.uniforms; b.uA.value.set(a*-.15+.10+mouse.x*.004,mouse.y*.003); b.uS2.value=(narrow?.12:0)+sm(.5,2.2,w)*.5*(1-sm(3.9,5,w)*.72);
      belt.rotation.y=a*.92; rocks.forEach(m=>{ const u=m.userData; m.position.set(u.x*(narrow?.42:1),u.y*(narrow?1.3:1)+.06*sin(t*.3+u.a),u.z); m.rotation.set(u.a+t*.02,u.a*2+w*.3+t*.014,u.a*.5); m.scale.setScalar(u.r*1.35*(narrow?(u.r>.7?.28:.6):1)); });

      /* cubes: each leaves and lands in its own time, on a curve */
      const i0=clamp(floor(w),0,4), f=clamp(w-i0), A=S[i0], B=S[i0+1], yaw=n=>n===1?.16:n===2?.10:n===3?.62:n===4?1.36:n===5?2.36+.785:-.2;
      for(let i=0;i<N;i++){ const d=order[i]*.42, m=sm(d,d+.58,f), x=A[i], y=B[i], arc=sin(PI*m); E.set(0,yaw(i0),0); v.copy(x.p); const spin=n=>n===4?w*1.1+t*.06:0;
        const P=(st,n,out)=>{ out.copy(st.p); if(n===0){ out.x+=.10*sin(t*.5+i*1.3); out.y+=.12*sin(t*.6+i*2.1); } if(n===4) out.applyAxisAngle(Z,spin(4)); if(n===2) out.y+=.0; return out.applyAxisAngle(THREE.Object3D.DEFAULT_UP,yaw(n)); }, Qn=(st,n,out)=>{ out.copy(st.q); if(n===0){ E.set(t*.10+i,t*.13+i*2,0); q0.setFromEuler(E); out.multiply(q0); } if(n===4){ q0.setFromAxisAngle(Z,spin(4)); out.premultiply(q0); } q0.setFromAxisAngle(THREE.Object3D.DEFAULT_UP,yaw(n)); return out.premultiply(q0); };
        P(x,i0,v); P(y,i0+1,v2); v.lerp(v2,m); v.x+=arc*.55*sin(i*2.4); v.y+=arc*.65*cos(i*1.7); v.z+=arc*.55*cos(i*3.1); Qn(x,i0,q1); Qn(y,i0+1,q2); q.copy(q1).slerp(q2,m); s3.copy(x.s).lerp(y.s,m).multiplyScalar(1-.18*arc); M.compose(v,q,s3); cubes.setMatrixAt(i,M);
        let g=mix(x.g,y.g,m)+arc*.28; if(w>.6&&w<1.6&&S[1][i].g) g*=.55+.45*max(0,sin(t*2.2-S[1][i].p.x*2.2)); gl.setX(i,g); }
      cubes.instanceMatrix.needsUpdate=true; gl.needsUpdate=true;
      const whole=sm(4.62,4.95,w); cubes.material.uniforms.uF.value=1-.80*whole; crystal.visible=whole>.004; cu.uA.value=whole; cu.uL.value=whole; crystal.rotation.y=2.36+.785; light(heart,.16*sm(.4,1.2,w)+.42*whole); heart.scale.setScalar(2.6+1.4*whole); light(star,.75*whole*(1+.12*sin(t*1.4)));
      const st=sm(4.05,4.75,w); stand.visible=st>.004; stand.position.y=(1-st)*-1.3; su.uA.value=st; su.uL.value=st;
      wires.forEach(({u,i,k:m})=>{ const c=sm(.04+i*.04,.72+i*.05,w); u.uMx.value=c; u.uV.value=w*(i%2?-.35:.45)+t*(i%2?-.014:.018)+i*.17; u.uE.value=(i>3?1-.55*sm(3.6,4.8,w):1)*mix(.85,1,c); m.rotation.y=(1-c)*(t*.02+w*.4); });
      web.u.uE.value=1-sm(.25,1.1,w); web.k.visible=web.u.uE.value>.004; web.k.rotation.y=w*.6+t*.02; web.k.scale.setScalar(1+.35*sm(.2,1.1,w)); du.uMx.value=sm(.3,4.4,w);

      face.rotation.y=a; tiles.forEach(o=>{ const n=o.i+1, m=sm(n-.80,n-.14,w), on=sm(n-.5,n-.1,w)*(1-.45*sm(n+.15,n+.6,w)*(1-sm(4.4,5,w))), F=FROM[o.i], Q=SLOT[o.i], sx=narrow?.84:1; o.g.position.set(mix(F[0]*sx,Q[0]*sx,m)+.05*sin(t*.5+o.i),mix(F[1],Q[1],m)+.06*sin(t*.6+o.i*1.9),mix(F[2],.55,m)+sin(PI*m)*.9); o.g.rotation.set(o.a.x*(1-m)+.03*sin(t*.4+o.i),o.a.y*(1-m)-Math.sign(Q[0])*.20*m+sin(PI*m)*1.2,o.a.z*(1-m)+.02*sin(t*.5+o.i)); o.g.scale.setScalar(mix(.92,.80,m)*(1+.14*sm(n-.5,n-.1,w)*(1-sm(n+.1,n+.5,w))));
        o.x.uX2.value=sm(n-.62,n-.30,w); o.m.uniforms.uL.value=.22+.78*on; o.m.uniforms.uA.value=mix(.62,1,m); o.u.uL.value=.35+.65*on; o.u.uA.value=mix(.75,1,m); light(o.au,.05+.36*on); });

      const put=(el,o,x,y)=>{ el.style.opacity=o.toFixed(3); el.style.visibility=o>.01?'visible':'hidden'; el.style.transform=calm?'':`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; };
      const ho=1-sm(.16,.42,w); head.forEach((el,i)=>put(el,ho,narrow?0:-(1-ho)*(40+i*18),narrow?-(1-ho)*18:0));
      says.forEach((el,i)=>{ const d=w-(i+1), rr=sm(-.42,-.12,d), l=sm(.14,.42,d), sd=i%2?-1:1; put(el,rr*(1-l),narrow?0:sd*((1-rr)*64-l*44),narrow?(1-rr)*26-l*20:0); }); const fo=sm(4.55,4.9,w); put(end,fo,0,(1-fo)*26);
      if(lift) cam.setViewOffset(w1,h1,0,lift,w1,h1); R.render(scene,cam); bloom.draw(R,scene,cam,.85*show); } };
}
const v2=new THREE.Vector3(), q0=new THREE.Quaternion(), q1=new THREE.Quaternion(), q2=new THREE.Quaternion();
