import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { makeAstronaut } from './astronaut.js';
import { glowTexture } from './scene.js';
const { sin, cos, PI, min, max, abs, exp, tan } = Math, clamp=(v,a=0,b=1)=>min(b,max(a,v)), mix=(a,b,k)=>a+(b-a)*k, sm=(a,b,v)=>{ v=clamp((v-a)/(b-a)); return v*v*(3-2*v); };
const NAVY=0x060a1c, FOV=42, DIST=11, DY=12.5, DZ=7, FOCUS=tan(FOV*PI/360)*DIST;
const TINT=[0x7b5cff,0x4a6cff,0x8d5cff,0x6a64ff,0x4f78ff,0x7f58ff];

/* s is the one number behind everything here: 0 is the first service, 5 the last. Every pose is a pure function of it, so scrolling back plays the journey in reverse. */
const sway=s=>cos(PI*s), mid=s=>sin(PI*s)**2;
export const warp=q=>q-.62*sin(2*PI*q)/(2*PI);          /* linger at each service, hurry between them */

function cloudTexture(seed){
  const n=256, g=[], R=(x,y)=>{ const v=sin((x*127.1+y*311.7+seed*74.7))*43758.5453; return v-Math.floor(v); };
  const noise=(x,y)=>{ const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,U=u*u*(3-2*u),V=v*v*(3-2*v); return mix(mix(R(a,b),R(a+1,b),U),mix(R(a,b+1),R(a+1,b+1),U),V); };
  const fbm=(x,y)=>{ let f=0,a=.5; for(let i=0;i<6;i++){ f+=a*noise(x,y); x=x*2.03+7.1; y=y*2.03+3.7; a*=.5; } return f; };
  const d=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const u=x/n*4.3,v=y/n*4.3, qx=fbm(u,v), qy=fbm(u+5.2,v+1.3), f=fbm(u+2.6*qx,v+2.6*qy); const r=Math.hypot(x/n-.5,y/n-.5)*2; const edge=1-sm(.22,1,r), grain=.5+.8*fbm(x*.21+9,y*.21+4), lane=sm(.34,.5,fbm(u*1.7+11,v*1.7+6)), spark=R(x*1.31,y*1.77)>.9965?1:0, body=clamp((f-.36)*2.2)*grain*(.35+.65*lane), core=clamp(sm(.56,.82,f)*grain*lane); const i=(y*n+x)*4, h=sm(.34,.62,qy); /* #243B91 to #4521A0, lifting to lavender in the brightest folds */ d[i]=mix(mix(36,84,h),126,core); d[i+1]=mix(mix(59,36,h),84,core); d[i+2]=mix(mix(190,196,h),255,core); d[i+3]=clamp(body*.8+core*.38+spark*.5*sm(.4,.56,f))*edge*255; }
  const t=new THREE.DataTexture(d,n,n); t.colorSpace=THREE.SRGBColorSpace; t.magFilter=t.minFilter=THREE.LinearFilter; t.needsUpdate=true; return t;
}

export function makeSpace({ env, sculptures, title, articles, layer, small }){
  const scene=new THREE.Scene(), words=new THREE.Scene(), cam=new THREE.PerspectiveCamera(FOV,1,.1,140);
  scene.environment=env; scene.environmentIntensity=.34; scene.fog=new THREE.Fog(NAVY,13,33);
  const key=new THREE.DirectionalLight(0xd3cfff,1.75), rim=new THREE.DirectionalLight(0x7446ff,6.2), under=new THREE.DirectionalLight(0x2c4cff,1.5); key.castShadow=true; key.shadow.mapSize.setScalar(small?1024:2048); key.shadow.bias=-.0006; key.shadow.normalBias=.02; key.shadow.radius=3; Object.assign(key.shadow.camera,{ left:-3.2,right:3.2,top:3.2,bottom:-3.2,near:1,far:22 }); scene.add(key,key.target,rim,rim.target,under,under.target);
  const glow=glowTexture(), rnd=(i=>()=>{ i=(i*16807)%2147483647; return i/2147483647; })(4217);
  const basic=o=>({ transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false, dithering:true, ...o });

  /* nebula: soft clouds hung at many depths along the whole route, so they slide past one another */
  const tex=[cloudTexture(1),cloudTexture(8)], clouds=[];
  for(let i=0;i<(small?11:17);i++){ const s=-1.6+i*(small?.82:.53), z=-9-rnd()*20, m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial(basic({ map:tex[i%2], opacity:0 })));
    m.position.set((i%2?1:-1)*(4+rnd()*13),-DY*s-4+(rnd()-.5)*8,-DZ*s+z); m.scale.setScalar(24+rnd()*22); m.userData={ r:rnd()*6.3, o:.2+rnd()*.18, v:(rnd()-.5)*.03 }; scene.add(m); clouds.push(m); }

  /* stars and dust wrap around the camera in the shader, so the field never ends in either direction */
  const N=small?1300:2600, BOX=[46,34,52], sp=new Float32Array(N*3), sr=new Float32Array(N); for(let i=0;i<N;i++){ for(let k=0;k<3;k++) sp[i*3+k]=rnd()*BOX[k]; sr[i]=rnd(); }
  const U={ uC:{value:new THREE.Vector3()}, uT:{value:0}, uO:{value:0}, uPx:{value:1}, uV:{value:new THREE.Vector3()} }, wrap=`uniform vec3 uC; const vec3 B=vec3(${BOX.map(b=>b.toFixed(1))}); vec3 w(vec3 p){ return uC+vec3(0.,0.,-16.)+mod(p-uC-vec3(0.,0.,-16.),B)-B*.5; }`;
  const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.BufferAttribute(sp,3)); sg.setAttribute('aR',new THREE.BufferAttribute(sr,1));
  const stars=new THREE.Points(sg,new THREE.ShaderMaterial({ uniforms:U, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, vertexShader:`${wrap} attribute float aR; uniform float uT,uPx; varying float vA,vB; varying vec3 vC;
    void main(){ vec3 q=w(position+vec3(sin(uT*.11+aR*50.),cos(uT*.09+aR*70.),0.)*.35); vec4 v=viewMatrix*vec4(q,1.); float d=-v.z; float big=step(.965,aR);
      gl_PointSize=min(uPx*mix(.026+.06*fract(aR*37.),.62,big)/max(d,.4),uPx*.075); vB=big; vA=smoothstep(1.2,4.,d)*(1.-smoothstep(26.,40.,d))*mix(.8+.35*sin(uT*1.4+aR*90.),.95,big);
      vC=aR>.9?vec3(.74,.64,1.):aR>.55?vec3(.95,.95,1.):vec3(.66,.74,1.); gl_Position=projectionMatrix*v; }`,
    fragmentShader:`uniform float uO; varying float vA,vB; varying vec3 vC; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float d=length(p), a=smoothstep(1.,0.,d); float dotA=a*a; vec2 c=abs(p); float flare=exp(-d*d*260.)*1.6+exp(-d*9.)*.42+(exp(-c.x*70.)*exp(-c.y*7.)+exp(-c.y*70.)*exp(-c.x*7.))*.42; flare*=smoothstep(1.,.5,d); float k=mix(dotA,flare,vB); gl_FragColor=vec4(mix(vC,vec3(1.),vB*exp(-d*14.)),k*vA*uO); }` })); stars.frustumCulled=false; scene.add(stars);

  /* dust that stretches with speed: still when you stop, streaks when you move */
  const M=small?110:240, lp=new Float32Array(M*6), le=new Float32Array(M*2); for(let i=0;i<M;i++){ const p=[rnd()*BOX[0],rnd()*BOX[1],rnd()*BOX[2]]; lp.set(p,i*6); lp.set(p,i*6+3); le[i*2+1]=1; }
  const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.BufferAttribute(lp,3)); lg.setAttribute('aE',new THREE.BufferAttribute(le,1));
  const streaks=new THREE.LineSegments(lg,new THREE.ShaderMaterial({ uniforms:U, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, vertexShader:`${wrap} attribute float aE; uniform vec3 uV; varying float vA; void main(){ vec4 v=viewMatrix*vec4(w(position)+uV*aE,1.); vA=(1.-aE)*min(1.,length(uV)*.9)*smoothstep(2.,6.,-v.z)*(1.-smoothstep(16.,30.,-v.z)); gl_Position=projectionMatrix*v; }`,
    fragmentShader:`uniform float uO; varying float vA; void main(){ gl_FragColor=vec4(.60,.54,1.,vA*.7*uO); }` })); streaks.frustumCulled=false; scene.add(streaks);

  /* drifting rock, for scale and parallax */
  const K=small?34:70, rockG=new THREE.IcosahedronGeometry(1,2), rp=rockG.attributes.position; for(let i=0;i<rp.count;i++){ const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),f=.82+.2*sin(x*3.1+y*2.3)+.14*sin(z*5.2-x*3.7); rp.setXYZ(i,x*f,y*f*.8,z*f); } rockG.computeVertexNormals();
  const rocks=new THREE.InstancedMesh(rockG,new THREE.MeshStandardMaterial({ color:0x4a4384, roughness:.9, flatShading:true }),K), rock=[]; rocks.frustumCulled=false;
  for(let i=0;i<K;i++){ const s=-1.2+rnd()*7.8, side=rnd()<.5?-1:1; rock.push({ p:new THREE.Vector3(side*(5+rnd()*11),-DY*s+(rnd()-.5)*9,-DZ*s-rnd()*17-5),z:.07+rnd()**3*.75,v:(rnd()-.5)*.5,a:rnd()*6 }); } scene.add(rocks);

  /* two worlds to fall past */
  const planet=(r,x,y,z,a,b)=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(r,72,48),new THREE.ShaderMaterial({ uniforms:{ uO:{value:0},a:{value:new THREE.Color(a)},b:{value:new THREE.Color(b)} }, transparent:true, vertexShader:`varying vec3 n,e,l; void main(){ l=normal; vec4 v=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-v.xyz); gl_Position=projectionMatrix*v; }`,
      fragmentShader:`uniform vec3 a,b; uniform float uO; varying vec3 n,e,l; float H(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
        float N(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(H(i),H(i+vec3(1,0,0)),f.x),mix(H(i+vec3(0,1,0)),H(i+vec3(1,1,0)),f.x),f.y),mix(mix(H(i+vec3(0,0,1)),H(i+vec3(1,0,1)),f.x),mix(H(i+vec3(0,1,1)),H(i+vec3(1,1,1)),f.x),f.y),f.z); }
        void main(){ vec3 m=normalize(n); float f=1.-max(dot(m,normalize(e)),0.); float lit=smoothstep(-.1,1.,dot(m,normalize(vec3(.5,.82,-.1)))); vec3 p=l*vec3(5.,8.,5.); float c0=N(p)*.5+N(p*2.1+3.)*.27+N(p*4.3+7.)*.15+N(p*8.7)*.08; float cloud=smoothstep(.42,.72,c0);
        vec3 c=vec3(.006,.009,.028)+a*lit*(.10+.34*cloud); c+=b*pow(f,2.8)*(.05+.34*lit)+mix(b,vec3(.8,.78,1.),.4)*pow(f,8.)*(.1+.95*lit); gl_FragColor=vec4(c,uO);
        #include <colorspace_fragment>
      }` })); m.position.set(x,y,z); m.renderOrder=-2; scene.add(m); return m; };
  const p1=planet(9,-20,-DY*1.5,-DZ*1.75-34,0x3a2f96,0x7f78ff), p2=planet(20,-15,-DY*5.5-21,-DZ*5.5-30,0x3d2494,0x9468ff);
  const halo=new THREE.Mesh(new THREE.RingGeometry(11.5,16.5,120),new THREE.MeshBasicMaterial(basic({ color:0x6a58d8, opacity:.11, side:2 }))); halo.rotation.set(1.28,.22,0); p1.add(halo);

  /* the line the astronaut is travelling along */
  const home=s=>new THREE.Vector3(sway(s),-DY*s,-DZ*s); let spread=1.9;
  const path=new THREE.CatmullRomCurve3(Array.from({length:60},(_,i)=>home(-1.6+i/59*8.4).add(new THREE.Vector3(0,0,-2.6))));
  const thread=new THREE.Mesh(new THREE.TubeGeometry(path,420,.02,6),new THREE.ShaderMaterial({ uniforms:{ uS:{value:0},uO:U.uO,uT:U.uT }, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, vertexShader:`varying float u; void main(){ u=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform float uS,uO,uT; varying float u; void main(){ float s=-1.6+u*8.4, d=uS-s; float done=exp(-max(d,0.)*1.7)*step(0.,d); float next=step(d,0.)*exp(d*1.3)*(.25+.5*smoothstep(.75,1.,sin(s*90.-uT*5.))); vec3 c=mix(vec3(.29,.36,1.),vec3(.66,.54,1.),done); gl_FragColor=vec4(c,(done*.85+next*.6)*uO); }` })); scene.add(thread);

  const hero=makeAstronaut(glow,small); scene.add(hero.root);

  /* stations: each sculpture, its gate of light and its words share one place in the world */
  const gateG=new THREE.TorusGeometry(2.15,.022,10,140), gate2=new THREE.TorusGeometry(2.5,.009,8,140);
  const st=sculptures.map((o,i)=>{ const side=i%2?1:-1, g=new THREE.Group(), h=new THREE.Group(), ringA=new THREE.Mesh(gateG,new THREE.MeshBasicMaterial(basic({ color:TINT[i] }))), ringB=new THREE.Mesh(gate2,new THREE.MeshBasicMaterial(basic({ color:0xb8b0d8 })));
    const aura=new THREE.Sprite(new THREE.SpriteMaterial(basic({ map:glow, color:TINT[i] }))); aura.position.z=-1.6; const bead=new THREE.Sprite(new THREE.SpriteMaterial(basic({ map:glow, color:0xc9b8ff }))); bead.scale.setScalar(.5);
    h.add(o.g); g.add(h,ringA,ringB,aura,bead); scene.add(g); const w=new CSS3DObject(articles[i]); words.add(w); return { o,side,g,h,ringA,ringB,aura,bead,w,parts:[...articles[i].querySelectorAll('[data-z]')] }; });
  const T0=new CSS3DObject(title); words.add(T0);
  const css=new CSS3DRenderer({ element:layer });

  const look=new THREE.Vector3(), v=new THREE.Vector3(), q=new THREE.Quaternion(), E=new THREE.Euler(), m4=new THREE.Matrix4(), sc=new THREE.Vector3(); let narrow=false, asp=1, ppu=96, lastS=null;
  const fly=(c,s,mx=0,my=0)=>{ const m=mid(s), a=sin(PI*s), far=narrow?0:.0;
    c.position.set(a*(narrow?2.2:4.6)+mx*.55, -DY*s+.35+m*4.6+my*.4, -DZ*s+DIST-m*1.6+far);
    look.set(a*-.5+mx*.12, -DY*s-m*5.6, -DZ*s-m*4.4); c.up.set(sin(.13*a*cos(PI*s*.5)),1,0); c.lookAt(look); c.updateMatrixWorld(); };

  const api={ scene, cam, ready:hero.ready,
    size(w,h,n,px){ narrow=n; asp=w/h; cam.aspect=asp; cam.updateProjectionMatrix(); css.setSize(w,h); ppu=h/(2*FOCUS); U.uPx.value=px*(tan(PI/12)/tan(FOV*PI/360));
      const half=FOCUS*asp; spread=narrow?min(1.5,half*.4):min(2.75,half*.38);
      const X=narrow?0:min(3.75,half*.5), k=1/ppu*(narrow?clamp(w/560,1,1.35):clamp(h/780,.8,1.25)), tw=narrow?min(w-56,460):min(500,(half-.5)*ppu*.86/clamp(h/780,.8,1.25));
      st.forEach((p,i)=>{ articles[i].style.width=tw+'px'; p.x=X; p.g.position.set(p.side*(narrow?half*.3:X+.1),-DY*i+(narrow?FOCUS*.57:FOCUS*.4),-DZ*i); p.size=narrow?min(.42,half*.23):min(.74,half*.11);
        p.home=new THREE.Vector3(p.side*X,-DY*i-FOCUS*(narrow?.4:.4),-DZ*i+.2); p.k=k; });
      fly(cam,-.46); cam.getWorldDirection(v); T0.quaternion.copy(cam.quaternion); T0.position.copy(cam.position).addScaledVector(v,DIST).add(look.set(narrow?0:-half*.42,narrow?FOCUS*.42:.5,0).applyQuaternion(cam.quaternion)); T0.scale.setScalar(k); title.style.width=(narrow?w-40:min(640,half*ppu))+'px'; },

    draw(R,s,vel,t,dt,o,mouse){ /* vel: stations per second, smoothed */
      U.uT.value=t; U.uO.value=o; thread.material.uniforms.uS.value=s; fly(cam,s,mouse.x,mouse.y); U.uC.value.copy(cam.position);
      R.shadowMap.enabled=true; const sp=clamp(vel,-1.6,1.6); U.uV.value.set(0,DY*sp*.16,DZ*sp*.16);
      [key,rim,under].forEach((l,i)=>{ l.target.position.copy(cam.position); l.position.copy(cam.position).add(v.set(...[[-5,7,7],[6,3,-7],[1,-7,3]][i])); l.target.updateMatrixWorld(); });
      clouds.forEach(m=>{ const u=m.userData, d=cam.position.z-m.position.z; m.material.opacity=1.55*u.o*o*sm(3,14,d)*(1-sm(44,60,d)); m.visible=m.material.opacity>.004; if(m.visible){ m.quaternion.copy(cam.quaternion); m.rotateZ(u.r+t*u.v); } });
      rock.forEach((r,i)=>{ m4.compose(r.p,q.setFromEuler(E.set(t*r.v+r.a,t*r.v*.7,r.a)),sc.setScalar(r.z*o*(1-sm(17,27,cam.position.distanceTo(r.p)))+1e-4)); rocks.setMatrixAt(i,m4); }); rocks.instanceMatrix.needsUpdate=true;
      p1.rotation.y=t*.02; p2.rotation.y=t*.012; p1.material.uniforms.uO.value=o*sm(.3,.85,s)*(1-sm(3.4,4.2,s)); halo.material.opacity=p1.material.uniforms.uO.value*.11; p1.visible=s>.3&&s<4.2; p2.material.uniforms.uO.value=o*sm(2.4,3,s); p2.visible=s>2.4;

      /* astronaut: leans into the dive, climbs head-up on the way back, turns to each service on arrival */
      const n=clamp(Math.round(s),0,5), near=1-sm(.12,.46,abs(s-n)), down=clamp(sp*1.5), up=clamp(-sp*1.5), m=mid(s), ent=max(0,-.55-s), out=max(0,s-5.42), half=FOCUS*asp;
      const dive=clamp(max(m*.85*(1-up),down*.9)*(1-near*.5)+near*.12), climb=clamp(up*(1-near*.3)); hero.root.position.set(sway(s)*spread+sin(t*.5)*.08+(narrow?0:sm(-.1,-.5,s)*half*.34), -DY*s+sin(t*.8)*.1+ent*13-out*9+(narrow?FOCUS*.2:FOCUS*-.02)*(1-m*.5)-(narrow?.2:.75)*m, -DZ*s+(narrow?-.4:.5)-out*3);
      hero.root.scale.setScalar(narrow?min(.62,half*.34):min(1.22,half*.165)); hero.root.visible=o>.02;
      /* same light direction, centred on him so his shadows stay sharp */
      key.target.position.copy(hero.root.position); key.position.copy(hero.root.position).add(v.set(-5,7,7)); key.target.updateMatrixWorld();
      hero.pose(t,{ dive,climb,side:n%2?1:-1,look:near*(s>-.5&&s<5.5?1:0),power:clamp(.16+abs(sp)*1.1),bank:sin(PI*s)*-.34*(1-near)-sp*.06*sway(s)+near*(n%2?-.2:.2) });

      st.forEach((p,i)=>{ const d=s-i, on=abs(d)<1.25; p.g.visible=on; const e=sm(-.82,-.1,d), gone=sm(.16,.75,d);
        if(on){ p.h.scale.setScalar(p.size*mix(.55,1,e)); p.h.rotation.set(p.o.pitch*.8+d*.5,p.o.yaw+d*2.5+sin(t*.3)*.16,0); p.h.position.y=sin(t*.7+i)*.07; p.o.update(t,e);
          const k=p.size*(.3+.7*sm(-.7,-.16,d)), L=o*sm(-1.1,-.3,d)*(1-gone*.7); p.ringA.scale.setScalar(k*1.12); p.ringB.scale.setScalar(k*1.18); p.ringA.rotation.set(.35+d*1.1,p.side*-.35+d*.8,0); p.ringB.rotation.set(1.2-d,.4+t*.12,0);
          p.ringA.material.opacity=L*.95; p.ringB.material.opacity=L*.45; p.aura.scale.setScalar(p.size*11); p.aura.material.opacity=L*.3; const a=t*.7+d*5; p.bead.position.set(cos(a)*2.15*k*1.12,sin(a)*2.15*k*1.12,0).applyEuler(p.ringA.rotation); p.bead.material.opacity=L; }
        /* the words hang in the same space: they swing round to face the camera as it arrives, each line from its own depth */
        const r=sm(-.46,-.1,d), l=sm(.1,.42,d), a=r*(1-l); p.w.visible=a>.01; if(p.w.visible){ p.w.position.copy(p.home); p.w.position.x+=p.side*((1-r)*2.6+l*1.2); p.w.position.z+=(1-r)*-5+l*2.2; p.w.position.y-=(1-r)*1.1; p.w.rotation.set(0,p.side*((1-r)*.95-l*.5)-p.side*(narrow?0:.08),0); p.w.scale.setScalar(p.k);
          p.parts.forEach(c=>{ c.style.opacity=a; const z=+c.dataset.z; c.style.transform=`translate3d(${(p.side*(1-r)*z*.8).toFixed(1)}px,0,${((r-1)*z*3+l*z*2).toFixed(1)}px)`; }); } });
      const ta=sm(-1.02,-.66,s)*(1-sm(-.36,-.16,s)); T0.visible=ta>.01; title.style.opacity=ta;
      R.render(scene,cam); css.render(words,cam);
    },
    hide(){ st.forEach(p=>p.w.visible=false); T0.visible=false; css.render(words,cam); } };
  return api;
}
