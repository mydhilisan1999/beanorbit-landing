/* The orbit in "Transform your business with AI", alive but calm: the wave speaks, light travels the lines, and the five services turn a little way round the sphere and back.
   It has its own small canvas inside the section, so it always scrolls with its labels. Without WebGL, or with reduced motion, the still picture stays */
import * as THREE from 'three';
import { glowTexture, makeBloom } from './scene.js';
import { NOISE, iconTexture } from './ecosystem.js';
const { sin, cos, PI, min, max, abs, tan } = Math, clamp=(v,a=0,b=1)=>min(b,max(a,v)), mix=(a,b,k)=>a+(b-a)*k;
const VIEW=`varying vec3 vN,vP,vO; varying vec2 vU; void main(){ vU=uv; vO=position; vec4 v=modelViewMatrix*vec4(position,1.); vP=v.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*v; }`;

const roundRect=(w,h,r)=>{ const s=new THREE.Shape(),x=-w/2,y=-h/2; s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.absarc(x+w-r,y+r,r,-PI/2,0); s.lineTo(x+w,y+h-r); s.absarc(x+w-r,y+h-r,r,0,PI/2); s.lineTo(x+r,y+h); s.absarc(x+r,y+h-r,r,PI/2,PI); s.lineTo(x,y+r); s.absarc(x+r,y+r,r,PI,1.5*PI); return s; };

const NODES=['chat','loop','code','web','ops'], Z=new THREE.Vector3(0,0,1);
/* phrases, and syllables within them: 0 at rest, 1 at the loudest, always easing */
const speech=t=>{ const phrase=.5+.5*sin(t*.50+.4), syl=.5+.28*sin(t*3.1)+.22*sin(t*4.7+1.3); return clamp(.16+phrase*phrase*(3-2*phrase)*syl*.95); };
const sway=(t,i)=>.036*sin(t*.26)+.010*sin(t*.41+i*1.3);
/* the same two framings as the still pictures: half height, centre, then where each service sits */
const WIDE={ v:2.396, y:.405, size:.70, at:[[-2.45,1.10,.1],[2.45,1.10,.1],[-2.70,-.92,.3],[2.70,-.92,.3],[0,2.22,-.2]] }, TALL={ v:2.73, y:.11, size:.66, at:[[-1.65,1.62,.1],[1.65,1.62,.1],[-1.42,-1.80,.3],[1.42,-1.80,.3],[0,2.36,-.2]] };

export function makeOrbit(box,small){
  const labels=[...box.children].slice(0,5), canvas=document.createElement('canvas'); canvas.setAttribute('aria-hidden','true');
  const R=new THREE.WebGLRenderer({ canvas, alpha:true, antialias:true }); R.toneMapping=THREE.NeutralToneMapping; R.toneMappingExposure=1.08; R.autoClear=false;
  const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(20,1,.1,90), T={value:0}, O={value:1}, S={value:4}, PX={value:1}, soft=glowTexture(), bloom=makeBloom(), K=tan(PI/18);
  const mat=(fs,u={},o={},vs=VIEW)=>new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ uO:O,uT:T,uS:S,uPx:PX, ...u }, vertexShader:vs, fragmentShader:`uniform float uO,uT,uS; ${fs}`, ...o });
  const add={ blending:THREE.AdditiveBlending }, mesh=(g,m,order=0,p=scene)=>{ const k=new THREE.Mesh(g,m); k.renderOrder=order; k.frustumCulled=false; p.add(k); return k; };
  const sprite=(color,size,order,p=scene)=>{ const k=new THREE.Sprite(new THREE.SpriteMaterial({ map:soft, color, transparent:true, depthWrite:false, ...add })); k.scale.setScalar(size); k.renderOrder=order; k.userData.c=new THREE.Color(color); p.add(k); return k; };
  const light=(k,v)=>{ k.material.color.copy(k.userData.c).multiplyScalar(v); k.material.opacity=O.value; k.visible=v*O.value>.004; };

  const pts=(a,m,order,p=scene)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(a,3)); const k=new THREE.Points(g,m); k.frustumCulled=false; k.renderOrder=order; p.add(k); return k; };
  const trailF=`uniform float uL,uF; varying vec2 vU; void main(){ float u=vU.x, on=smoothstep(uL+.02,uL-.10,u), p=0.; for(int i=0;i<2;i++){ float w=fract(u-uT*uF+float(i)*.5+uF*31.); p+=exp(-pow((w-.5)*15.,2.)); }
      float ends=smoothstep(0.,.10,u)*smoothstep(1.,.93,u); gl_FragColor=vec4(mix(vec3(0.621,0.526,1.000),vec3(0.737,0.660,1.000),u),(.10+on*(.42+1.25*p))*ends*uO); }`;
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
      float edge=exp(-d*${(26/k).toFixed(1)}), halo=exp(-d*${(5.5/k).toFixed(1)}); vec3 ec=mix(vec3(${eA}),vec3(${eB}),smoothstep(-1.,1.,p.x*.6-p.y*.8));${vio?` ec=mix(ec,vec3(0.532,0.412,0.980),smoothstep(.35,1.5,-p.x*.9-p.y*.8)*${vio.toFixed(2)});`:''}
      c+=ec*(edge*.55+halo*.13)*(.4+.8*uL); a+=edge*.35+halo*.08; float spark=pow(.5+.5*sin(p.x*2.2-p.y*2.9+1.2),6.); c=mix(c,ec*(.42+.95*spark)*(.45+.75*uL),side); a=mix(a,.92,side); gl_FragColor=vec4(c,clamp(a,0.,1.)*uA*uO); }`,{ uL:{value:0},uA:{value:1} });
  const uni=()=>({ uL:{value:0},uA:{value:1} });
  function core(R){ const g=new THREE.Group(), u={ ...uni(), uV:{value:.5} }, air=sprite(0x6342e0,R*5.2,0,g), heart=sprite(0xa48cff,R*1.5,3,g); air.position.z=-.5;
    const shell=(side,k)=>mesh(new THREE.SphereGeometry(R,72,48),mat(`uniform float uL,uA; varying vec3 vN,vP,vO; varying vec2 vU; ${NOISE} void main(){ vec3 n=normalize(vN)*${side}, e=normalize(-vP), r=reflect(-e,n); float c=clamp(dot(n,e),0.,1.), f=pow(1.-c,2.1), fine=pow(1.-c,6.);
          float w=fbm(vec2(n.x*1.6+uT*.02,n.y*1.6)+fbm(n.xy*1.3+4.)*1.6); vec3 hue=mix(vec3(0.731,0.555,1.450),vec3(0.682,0.460,1.350),smoothstep(.35,-.75,n.x*.8+n.y*.35+(w-.5)*.9));
          vec3 k=vec3(0.048,0.035,0.100)+hue*(f*.78+fine*.75)+hue*smoothstep(.40,.95,w)*.20*(.15+f); float win=exp(-pow((c-.40)*13.,2.))*smoothstep(.55,.95,dot(normalize(n.xy+1e-4),normalize(vec2(-.62,.78)))); k+=vec3(1.052,0.978,1.350)*win*.34;
          gl_FragColor=vec4(k*(.35+.75*uL),(${k?'.18+.80*f+win*.22':'.62'})*uA*uO); }`,u,{ side:k?0:1 }),k?6:1,g); shell('-1.',0); shell('1.',1);
    const a=[]; const M=small?64:92; for(let i=0;i<=M;i++) for(let j=0;j<=M/2;j++){ const x=(i/M*2-1),z=(j/(M/2)*2-1); if(x*x+z*z<.965) a.push(x*R*.97,0,z*R*.97); }
    const wv=`float y0(vec2 p){ float e=1.-smoothstep(.55,1.,length(p)); float n=exp(-pow(p.x-.02,2.)*5.); return (.30*(.62+.62*uV)*exp(-pow(p.x-.02,2.)*9.)*cos(p.y*1.4)+n*uV*(.034*sin(p.x*17.-uT*3.1)+.022*sin(p.x*29.+uT*4.3))+.085*sin(p.x*7.+uT*.9)+.05*sin(p.y*6.-uT*.7+p.x*3.))*e; }`;
    pts(a,mat(`uniform float uL,uA; varying float vH,vR; void main(){ float d=length(gl_PointCoord-.5)*2.; vec3 c=mix(vec3(0.624,0.508,1.100),vec3(1.026,0.941,1.350),smoothstep(0.,.26,vH)); gl_FragColor=vec4(c,smoothstep(1.,.2,d)*(.16+.42*smoothstep(0.,.3,vH)+.22*smoothstep(.9,1.,vR))*uL*uA*uO); }`,u,add,`uniform float uT,uL,uPx,uV; varying float vH,vR; ${wv} void main(){ vec2 p=position.xz/${R.toFixed(3)}; vR=length(p); vH=y0(p); vec4 v=modelViewMatrix*vec4(position.x,(vH*uL)*${R.toFixed(3)},position.z,1.); gl_Position=projectionMatrix*v; gl_PointSize=uPx*.017/max(-v.z,.5)+.6; }`),4,g);
    const f=[]; for(let i=0;i<54;i++){ const y=1-2*(i+.5)/54,q=Math.sqrt(1-y*y),b=i*2.39996; f.push(new THREE.Vector3(cos(b)*q,y,sin(b)*q).multiplyScalar(R*.93)); } const net=[]; f.forEach((p,i)=>f.forEach((q,j)=>{ if(j>i&&p.distanceTo(q)<R*.50) net.push(p,q); }));
    const lines=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(net),mat(`uniform float uL,uA; varying vec3 vO; void main(){ gl_FragColor=vec4(.45,.48,1.,(.05+.13*smoothstep(-.6,.9,sin(vO.x*3.+vO.y*2.+uT*.5)))*uL*uA*uO); }`,u,add,`varying vec3 vO; void main(){ vO=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`)); lines.renderOrder=3; g.add(lines);
    scene.add(g); return { g,u,update(t){ lines.rotation.y=t*.05; const v=speech(t), p=1+.10*sin(t*.55); u.uV.value=v; light(air,.50*p); light(heart,.42*(.80+.36*v)); } }; }

  const tex=NODES.map(iconTexture), tileG=glassG(1,1,.24,.07,.03);
  function system(R){ const c=core(R), g=c.g, list=NODES.map((n,i)=>{ const k=new THREE.Group(), m=glassM(1,1,.24,.36), u=uni(); mesh(tileG,m,7,k);
        const ic=mesh(new THREE.PlaneGeometry(.80,.80),mat(`uniform sampler2D uM; uniform float uL,uA; varying vec2 vU; void main(){ float a=texture2D(uM,vU).a; gl_FragColor=vec4(mix(vec3(0.744,0.656,1.100),vec3(1.031,0.972,1.250),vU.y),a*(.22+.95*uL)*uA*uO); }`,{ ...u, uM:{value:tex[i]} },add),8,k); ic.position.z=.07;
        const aura=sprite(i%2?0x8a6dff:0x714ff0,2.7,5,k); aura.position.z=-.2; g.add(k); const tr=mesh(new THREE.BufferGeometry(),mat(trailF,{ uL:{value:0},uF:{value:.11+.012*i} },add),4,g); return { k,m,u,aura,tr,p:new THREE.Vector3(),size:1 }; });
    const lay=(P,size)=>list.forEach((n,i)=>{ n.p.set(...P[i]); n.size=size; const d=n.p.clone().normalize(), a=d.clone().multiplyScalar(R*1.0), b=n.p.clone().addScaledVector(d,-size*.60), mid=a.clone().lerp(b,.5).add(new THREE.Vector3(-d.y,d.x,0).multiplyScalar((i%2?1:-1)*a.distanceTo(b)*.24)); mid.z+=.12; n.tr.geometry.dispose(); n.tr.geometry=new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a,mid,b),44,.0085,5); });
    return { ...c, list, lay, draw(t,vis,lit){ g.visible=vis>.004; if(!g.visible) return; c.u.uA.value=vis; c.u.uL.value=lit(-1); c.update(t);
        list.forEach((n,i)=>{ const l=lit(i); const a=sway(t,i); n.k.position.copy(n.p).applyAxisAngle(Z,a); n.tr.rotation.z=a; n.k.rotation.set(.05*sin(t*.5+i),-.12*Math.sign(n.p.x)+.10*sin(t*.4+i*2.1),0); n.k.scale.setScalar(n.size*mix(.86,1,l)); n.m.uniforms.uL.value=l; n.m.uniforms.uA.value=vis*mix(.45,1,l); n.u.uL.value=l; n.u.uA.value=vis; light(n.aura,.38*l*vis); n.tr.material.uniforms.uL.value=l*1.14; }); } }; }
  const hub=system(1.22); scene.traverse(o=>{ if(o.material) o.layers.enable(1); });
  let F=WIDE, w=0, h=0, unit=1; box.append(canvas); box.classList.add('alive');
  return { canvas,
    size(dpr){ const a=box.clientWidth, b=box.clientHeight; if(!a||!b||(a===w&&b===h&&dpr===this.d)) return; w=a; h=b; this.d=dpr; F=w/h<1.2?TALL:WIDE; R.setPixelRatio(dpr); R.setSize(w,h,false); cam.aspect=w/h; cam.position.set(0,F.y,F.v/K); cam.updateProjectionMatrix(); PX.value=h*dpr/(2*K); unit=h/(2*F.v); hub.lay(F.at,F.size); },
    draw(t){ T.value=t; hub.draw(t,1,()=>1); R.clear(); R.render(scene,cam); bloom.draw(R,scene,cam,.85);
      labels.forEach((e,i)=>{ const [x,y]=F.at[i], a=sway(t,i); e.style.transform=`translate(${((x*cos(a)-y*sin(a)-x)*unit).toFixed(2)}px,${(-(x*sin(a)+y*cos(a)-y)*unit).toFixed(2)}px)`; }); },
    end(){ R.dispose(); R.forceContextLoss(); } };
}
