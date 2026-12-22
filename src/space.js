import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { makeAstronaut } from './astronaut.js';
import { glowTexture } from './scene.js';
const { sin, cos, PI, min, max, abs, exp, tan } = Math, clamp=(v,a=0,b=1)=>min(b,max(a,v)), mix=(a,b,k)=>a+(b-a)*k, sm=(a,b,v)=>{ v=clamp((v-a)/(b-a)); return v*v*(3-2*v); };
const NAVY=0x0f0c1c, FOV=42, DIST=11, DY=12.5, DZ=7, FOCUS=tan(FOV*PI/360)*DIST;

/* s is the one number behind everything here: 0 is the first service, LAST the last. Every pose is a pure function of it, so scrolling back plays the journey in reverse. */
const sway=s=>cos(PI*s), mid=s=>sin(PI*s)**2;
export const warp=q=>q-.62*sin(2*PI*q)/(2*PI);          /* linger at each service, hurry between them */

export function makeSpace({ env, sculptures, title, articles, layer, small, sky }){
  const LAST=sculptures.length-1, LEN=LAST+3.4;
  const scene=new THREE.Scene(), words=new THREE.Scene(), cam=new THREE.PerspectiveCamera(FOV,1,.1,140);
  scene.environment=env; scene.environmentIntensity=.34; scene.fog=new THREE.Fog(NAVY,13,33);
  const key=new THREE.DirectionalLight(0xdfd7ff,1.75), rim=new THREE.DirectionalLight(0x7853ff,6.2), under=new THREE.DirectionalLight(0x8263ff,1.5); key.castShadow=true; key.shadow.mapSize.setScalar(small?1024:2048); key.shadow.bias=-.0006; key.shadow.normalBias=.02; key.shadow.radius=3; Object.assign(key.shadow.camera,{ left:-3.2,right:3.2,top:3.2,bottom:-3.2,near:1,far:22 }); scene.add(key,key.target,rim,rim.target,under,under.target);
  const glow=glowTexture(), rnd=(i=>()=>{ i=(i*16807)%2147483647; return i/2147483647; })(4217);
  const basic=o=>({ transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false, dithering:true, ...o });

  /* backdrop: one picture, always filling the screen at its own proportions. uv shifts a little by depth, so the near planet, the far one and the sky part slightly as you travel */
  const AR=1280/631, back=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ uniforms:{ uM:{value:null}, uO:{value:0}, uK:{value:new THREE.Vector2(1,1)}, uA:{value:new THREE.Vector2(.5,.5)}, uP:{value:new THREE.Vector2()}, uD:{value:new THREE.Vector4()} }, transparent:true, depthWrite:false, fog:false,
    vertexShader:`varying vec2 q; void main(){ q=position.xy*.5+.5; gl_Position=vec4(position.xy,.99999,1.); }`,
    fragmentShader:`uniform sampler2D uM; uniform float uO; uniform vec2 uK,uA,uP; uniform vec4 uD; varying vec2 q;
      void main(){ vec2 u=uA+(q-.5)*uK;
        
        vec3 c=texture2D(uM,u+uP*.6).rgb;
        vec2 d=(q-uD.xy)/vec2(uD.z,.40); float e=dot(d,d); c*=mix(vec3(1.),vec3(0.118,0.082,0.260),uD.w*exp(-e*e*.8)); /* a soft shade where the words sit */ c*=1.-.45*smoothstep(.16,.0,q.y);
        gl_FragColor=vec4(c,uO);
        #include <colorspace_fragment>
      }` })); back.frustumCulled=false; back.renderOrder=-10; back.visible=false; scene.add(back);
  const pic=new THREE.TextureLoader().loadAsync(sky).then(t=>{ t.colorSpace=THREE.SRGBColorSpace; t.generateMipmaps=false; t.minFilter=THREE.LinearFilter; back.material.uniforms.uM.value=t; },()=>console.warn('The space backdrop could not be loaded'));

  /* stars and dust wrap around the camera in the shader, so the field never ends in either direction */
  const N=small?1300:2600, BOX=[46,34,52], sp=new Float32Array(N*3), sr=new Float32Array(N); for(let i=0;i<N;i++){ for(let k=0;k<3;k++) sp[i*3+k]=rnd()*BOX[k]; sr[i]=rnd(); }
  const U={ uC:{value:new THREE.Vector3()}, uT:{value:0}, uO:{value:0}, uPx:{value:1}, uV:{value:new THREE.Vector3()} }, wrap=`uniform vec3 uC; const vec3 B=vec3(${BOX.map(b=>b.toFixed(1))}); vec3 w(vec3 p){ return uC+vec3(0.,0.,-16.)+mod(p-uC-vec3(0.,0.,-16.),B)-B*.5; }`;
  const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.BufferAttribute(sp,3)); sg.setAttribute('aR',new THREE.BufferAttribute(sr,1));
  const stars=new THREE.Points(sg,new THREE.ShaderMaterial({ uniforms:U, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, vertexShader:`${wrap} attribute float aR; uniform float uT,uPx; varying float vA,vB; varying vec3 vC;
    void main(){ vec3 q=w(position+vec3(sin(uT*.11+aR*50.),cos(uT*.09+aR*70.),0.)*.35); vec4 v=viewMatrix*vec4(q,1.); float d=-v.z; float big=step(.965,aR);
      gl_PointSize=min(uPx*mix(.026+.06*fract(aR*37.),.62,big)/max(d,.4),uPx*.075); vB=big; vA=smoothstep(1.2,4.,d)*(1.-smoothstep(26.,40.,d))*mix(.8+.35*sin(uT*1.4+aR*90.),.95,big);
      vC=aR>.9?vec3(0.732,0.659,1.000):aR>.55?vec3(0.969,0.961,1.000):vec3(0.797,0.748,1.000); gl_Position=projectionMatrix*v; }`,
    fragmentShader:`uniform float uO; varying float vA,vB; varying vec3 vC; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float d=length(p), a=smoothstep(1.,0.,d); float dotA=a*a; vec2 c=abs(p); float flare=exp(-d*d*260.)*1.6+exp(-d*9.)*.42+(exp(-c.x*70.)*exp(-c.y*7.)+exp(-c.y*70.)*exp(-c.x*7.))*.42; flare*=smoothstep(1.,.5,d); float k=mix(dotA,flare,vB); gl_FragColor=vec4(mix(vC,vec3(1.),vB*exp(-d*14.)),k*vA*uO); }` })); stars.frustumCulled=false; scene.add(stars);

  /* dust that stretches with speed: still when you stop, streaks when you move */
  const M=small?110:240, lp=new Float32Array(M*6), le=new Float32Array(M*2); for(let i=0;i<M;i++){ const p=[rnd()*BOX[0],rnd()*BOX[1],rnd()*BOX[2]]; lp.set(p,i*6); lp.set(p,i*6+3); le[i*2+1]=1; }
  const lg=new THREE.BufferGeometry(); lg.setAttribute('position',new THREE.BufferAttribute(lp,3)); lg.setAttribute('aE',new THREE.BufferAttribute(le,1));
  const streaks=new THREE.LineSegments(lg,new THREE.ShaderMaterial({ uniforms:U, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, vertexShader:`${wrap} attribute float aE; uniform vec3 uV; varying float vA; void main(){ vec4 v=viewMatrix*vec4(w(position)+uV*aE,1.); vA=(1.-aE)*min(1.,length(uV)*.9)*smoothstep(2.,6.,-v.z)*(1.-smoothstep(16.,30.,-v.z)); gl_Position=projectionMatrix*v; }`,
    fragmentShader:`uniform float uO; varying float vA; void main(){ gl_FragColor=vec4(.60,.54,1.,vA*.7*uO); }` })); streaks.frustumCulled=false; scene.add(streaks);

  /* drifting rock, for scale and parallax */
  const K=small?34:70, rockG=new THREE.IcosahedronGeometry(1,2), rp=rockG.attributes.position; for(let i=0;i<rp.count;i++){ const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),f=.82+.2*sin(x*3.1+y*2.3)+.14*sin(z*5.2-x*3.7); rp.setXYZ(i,x*f,y*f*.8,z*f); } rockG.computeVertexNormals();
  const rocks=new THREE.InstancedMesh(rockG,new THREE.MeshStandardMaterial({ color:0x584d84, roughness:.9, flatShading:true }),K), rock=[]; rocks.frustumCulled=false;
  for(let i=0;i<K;i++){ const s=-1.2+rnd()*7.8, side=rnd()<.5?-1:1; rock.push({ p:new THREE.Vector3(side*(5+rnd()*11),-DY*s+(rnd()-.5)*9,-DZ*s-rnd()*17-5),z:.07+rnd()**3*.75,v:(rnd()-.5)*.5,a:rnd()*6 }); } scene.add(rocks);

  /* the line the astronaut is travelling along */
  const home=s=>new THREE.Vector3(sway(s),-DY*s,-DZ*s); let spread=1.9;
  const path=new THREE.CatmullRomCurve3(Array.from({length:60},(_,i)=>home(-1.6+i/59*LEN).add(new THREE.Vector3(0,0,-2.6))));
  const thread=new THREE.Mesh(new THREE.TubeGeometry(path,420,.02,6),new THREE.ShaderMaterial({ uniforms:{ uS:{value:0},uO:U.uO,uT:U.uT }, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, vertexShader:`varying float u; void main(){ u=uv.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform float uS,uO,uT; varying float u; void main(){ float s=-1.6+u*${LEN.toFixed(2)}, d=uS-s; float done=exp(-max(d,0.)*1.7)*step(0.,d); float next=step(d,0.)*exp(d*1.3)*(.25+.5*smoothstep(.75,1.,sin(s*90.-uT*5.))); vec3 c=mix(vec3(0.579,0.475,1.000),vec3(0.661,0.569,1.000),done); gl_FragColor=vec4(c,(done*.85+next*.6)*uO); }` })); scene.add(thread);

  const hero=makeAstronaut(glow,small); scene.add(hero.root);

  /* stations: each sculpture, its gate of light and its words share one place in the world */
  const gateG=new THREE.TorusGeometry(2.15,.022,10,140), gate2=new THREE.TorusGeometry(2.5,.009,8,140);
  const st=sculptures.map((o,i)=>{ const side=i%2?1:-1, g=new THREE.Group(), h=new THREE.Group(), ringA=new THREE.Mesh(gateG,new THREE.MeshBasicMaterial(basic({ color:o.tint }))), ringB=new THREE.Mesh(gate2,new THREE.MeshBasicMaterial(basic({ color:0xbcb4d8 })));
    const aura=new THREE.Sprite(new THREE.SpriteMaterial(basic({ map:glow, color:o.tint }))); aura.position.z=-1.6; const bead=new THREE.Sprite(new THREE.SpriteMaterial(basic({ map:glow, color:0xcbbdff }))); bead.scale.setScalar(.5);
    if(o.around) ringB.renderOrder=2; /* drawn after the cubes, so its near side passes in front of them and its far side behind */
    h.add(o.g); g.add(h,ringA,ringB,aura,bead); scene.add(g); const w=new CSS3DObject(articles[i]); words.add(w); return { o,side,g,h,ringA,ringB,aura,bead,w,parts:[...articles[i].querySelectorAll('[data-z]')] }; });
  const T0=new CSS3DObject(title); words.add(T0);
  const css=new CSS3DRenderer({ element:layer });

  /* headings come up in their own time, never faster than this however quickly the place is reached */
  const fade=(o,on,dt,up,down)=>{ o.f=dt?clamp((o.f||0)+(on?dt/up:-dt/down)):on?1:0; return o.f*o.f*(3-2*o.f); };
  /* his entrance has its own weight: he floats down beside the heading a little behind it, and slower than the camera */
  /* Coming in from above, he starts right at the top edge, at the speed he used to have there, so he shows as soon as the section does.
     Until the camera has come to rest by the heading he keeps his place in the picture, as if it already had */
  const HEAD=-.54, home0=new THREE.Vector3(), q0=new THREE.Quaternion(), q1=new THREE.Quaternion(), h0=new THREE.Vector3(); let entry=false, last=null, pose=0, shown=1;
  const way=[null,0], drift=(x,dt,tau=.75)=>{ if(!dt||way[0]==null) way[0]=way[1]=x; const k=1-Math.exp(-dt/tau); way[0]+=(x-way[0])*k; way[1]+=(way[0]-way[1])*k; return way[1]; };
  const look=new THREE.Vector3(), v=new THREE.Vector3(), q=new THREE.Quaternion(), E=new THREE.Euler(), m4=new THREE.Matrix4(), sc=new THREE.Vector3(); let narrow=false, asp=1, ppu=96, lastS=null;
  const fly=(c,s,mx=0,my=0)=>{ const m=mid(s), a=sin(PI*s), far=narrow?0:.0;
    c.position.set(a*(narrow?2.2:4.6)+mx*.55, -DY*s+.35+m*4.6+my*.4, -DZ*s+DIST-m*1.6+far);
    look.set(a*-.5+mx*.12, -DY*s-m*5.6, -DZ*s-m*4.4); c.up.set(sin(.13*a*cos(PI*s*.5)),1,0); c.lookAt(look); c.updateMatrixWorld(); };

  const place=(p,s,ent,out,m,half,t)=>p.set(sway(s)*spread+sin(t*.5)*.08+(narrow?0:sm(-.1,-.5,s)*half*.34), -DY*s+sin(t*.8)*.1+ent*16-out*9+(narrow?FOCUS*.2:FOCUS*-.02)*(1-m*.5)-(narrow?.2:.75)*m, -DZ*s+(narrow?-.4:.5)-out*3), TOP=()=>narrow?[.10,.225]:[.10,.255];

  const api={ scene, cam, ready:Promise.all([hero.ready,pic]),
    /* He arrived after the page opened: get him ready out of sight and in small pieces, so the scroll never has to wait for it */
    async prepare(R,busy){ const calm=async()=>{ do await new Promise(r=>setTimeout(r,60)); while(busy()); }, maps=new Set([back.material.uniforms.uM.value]); hero.fig.visible=false;
      try{ hero.fig.traverse(o=>{ const m=o.material; if(m) ['map','normalMap','roughnessMap'].forEach(k=>m[k]&&maps.add(m[k])); });
        R.shadowMap.enabled=true; hero.fade(1); await R.compileAsync(scene,cam); hero.fade(.5); await R.compileAsync(scene,cam); hero.fade(1); for(const t of maps) if(t){ await calm(); R.initTexture(t); } await calm(); }
      finally{ hero.fig.visible=true; } },
    size(w,h,n,px){ narrow=n; asp=w/h; cam.aspect=asp; cam.updateProjectionMatrix(); css.setSize(w,h); ppu=h/(2*FOCUS); U.uPx.value=px*(tan(PI/12)/tan(FOV*PI/360));
      const half=FOCUS*asp; spread=narrow?min(1.5,half*.4):min(2.75,half*.38);
      const Z=1.14; back.material.uniforms.uK.value.set(min(1,asp/AR)/Z,min(1,AR/asp)/Z);
      const X=narrow?0:min(3.75,half*.5), k=1/ppu*(narrow?clamp(w/560,1,1.35):clamp(h/780,.8,1.25)), tw=narrow?min(w-56,460):min(500,(half-.5)*ppu*.86/clamp(h/780,.8,1.25));
      st.forEach((p,i)=>{ articles[i].style.width=tw+'px'; p.x=X; p.g.position.set(p.side*(narrow?half*.3:X+.1),-DY*i+(narrow?FOCUS*.57:FOCUS*.4),-DZ*i); p.size=narrow?min(.42,half*.23):min(.74,half*.11);
        p.home=new THREE.Vector3(p.side*X,-DY*i-FOCUS*(narrow?.4:.4),-DZ*i+.2); p.k=k; });
      fly(cam,-.46); cam.getWorldDirection(v); T0.quaternion.copy(cam.quaternion); T0.position.copy(cam.position).addScaledVector(v,DIST).add(look.set(narrow?0:-half*.42,narrow?FOCUS*.42:.5,0).applyQuaternion(cam.quaternion)); T0.scale.setScalar(k); title.style.width=(narrow?w-40:min(640,half*ppu))+'px'; },

    draw(R,s,vel,t,dt,o,mouse,sky=o,top=1){ const here=o>0; /* vel: stations per second, smoothed */
      U.uT.value=t; U.uO.value=sky; thread.material.uniforms.uS.value=s; fly(cam,s,mouse.x,mouse.y); U.uC.value.copy(cam.position);
      R.shadowMap.enabled=true; const sp=clamp(vel,-1.6,1.6); U.uV.value.set(0,DY*sp*.16,DZ*sp*.16);
      [key,rim,under].forEach((l,i)=>{ l.target.position.copy(cam.position); l.position.copy(cam.position).add(v.set(...[[-5,7,7],[6,3,-7],[1,-7,3]][i])); l.target.updateMatrixWorld(); });
      { const u=back.material.uniforms, k=u.uK.value, j=clamp((s+1)/(LAST+1.6)), m=mid(s), n=clamp(Math.round(s),0,LAST), rest=1-sm(.2,.6,abs(s-n)), spare=.5-k.x/2;
        back.visible=!!u.uM.value; u.uO.value=sky; /* the crop glides across whatever the screen cannot show, and never past the edge */
        u.uA.value.set(.5+(narrow?mix(-.62,.1,j):mix(-.45,.45,j))*spare,.5); u.uP.value.set(mouse.x*.008+(narrow?0:sin(PI*s)*.012),mouse.y*.006+mix(.02,-.02,j)-m*.018);
        u.uD.value.set(narrow?.5:n%2?.74:.24,narrow?.3:.31,narrow?.9:.33,(narrow?.85:.9)*rest); }
      rock.forEach((r,i)=>{ m4.compose(r.p,q.setFromEuler(E.set(t*r.v+r.a,t*r.v*.7,r.a)),sc.setScalar(r.z*sky*(1-sm(17,27,cam.position.distanceTo(r.p)))+1e-4)); rocks.setMatrixAt(i,m4); }); rocks.instanceMatrix.needsUpdate=true;

      /* astronaut: leans into the dive, climbs head-up on the way back, turns to each service on arrival */
      const n=clamp(Math.round(s),0,LAST), near=1-sm(.12,.46,abs(s-n)), down=clamp(sp*1.5), up=clamp(-sp*1.5), m=mid(s), above=dt&&s<HEAD-.005, begins=above&&s<-.8&&(way[0]==null||o<=.02), came=begins?(way[0]=TOP()[0],way[1]=TOP()[1],entry=true,pose=1,shown=0):0,
        /* top: how far in the section is at its upper edge, 0 to 1. He comes in as it opens; scrolled back, he rises and thins out as it closes, along the same line */
        turn=last==null||!dt?0:top-last, goes=turn<-1e-5?entry=false:turn>1e-5?entry=above:0, held=above?1-sm(-.60,HEAD-.005,s):0, like=pose=dt?pose+((entry?1:0)-pose)*(1-Math.exp(-dt/.3)):0,
        ent=drift(above&&!entry?(1-top)*(narrow?.12:.2):dt?0:max(0,-.55-s),dt,above&&!entry?.16:.75), out=max(0,s-LAST-.42), half=FOCUS*asp;
      const tip=(a,b)=>mix(a,b,held*like), /* while he comes in he holds the pose he has by the heading */ dive=tip(clamp(max(m*.85*(1-up),down*.9)*(1-near*.5)+near*.12),.85*mid(HEAD)), climb=tip(clamp(up*(1-near*.3)),0); place(hero.root.position,s,ent,out,m,half,t); if(held){ fly(cam,HEAD,mouse.x,mouse.y); place(h0,HEAD,ent,0,mid(HEAD),half,t); home0.copy(h0); cam.worldToLocal(home0); q0.copy(cam.quaternion).invert(); fly(cam,s,mouse.x,mouse.y); cam.localToWorld(home0); q0.premultiply(cam.quaternion); hero.root.position.lerp(home0,held); }
      hero.root.scale.setScalar(narrow?min(.62,half*.34):min(1.22,half*.165)); last=top;
      /* he is never switched on or off: at either end he thins out while still on the move, and is gone before the sky is */
      shown=hero.fig.visible?(dt?min(1,shown+dt/.85):1):0; hero.fade(sm(0,1,shown)*sm(.12,.95,top)*(1-sm(.42,.86,s-LAST))*sm(0,.6,sky));
      /* same light direction, centred on him so his shadows stay sharp */
      key.target.position.copy(hero.root.position); key.position.copy(hero.root.position).add(v.set(-5,7,7)); key.target.updateMatrixWorld();
      hero.pose(t,{ dive,climb,side:n%2?1:-1,look:near*(s>-.5&&s<LAST+.5?1:0),power:clamp(.16+abs(sp)*1.1),bank:tip(sin(PI*s)*-.34*(1-near)-sp*.06*sway(s)+near*(n%2?-.2:.2),sin(PI*HEAD)*-.34) }); if(held) hero.root.quaternion.premultiply(q1.identity().slerp(q0,held));

      st.forEach((p,i)=>{ const d=s-i, on=here&&abs(d)<1.25; p.g.visible=on; const e=sm(-.82,-.1,d), gone=sm(.16,.75,d);
        if(on){ p.h.scale.setScalar(p.size*mix(.55,1,e)); p.h.rotation.set(p.o.pitch*.8+d*.5,p.o.yaw+d*2.5+sin(t*.3)*.16,0); p.h.position.y=sin(t*.7+i)*.07; p.o.update(t,e,v.copy(p.g.position).sub(cam.position).normalize().applyQuaternion(q.copy(p.h.quaternion).invert()));
          const k=p.size*(.3+.7*sm(-.7,-.16,d)), L=o*sm(-1.1,-.3,d)*(1-gone*.7); p.ringA.scale.setScalar(k*1.12); p.ringB.scale.setScalar(k*1.18); p.ringA.rotation.set(.35+d*1.1,p.side*-.35+d*.8,0); p.ringB.rotation.set(1.2-d,.4+t*.12,0);
          p.ringA.material.opacity=L*.95; p.ringB.material.opacity=L*.45; p.aura.scale.setScalar(p.size*11); p.aura.material.opacity=L*.3; const a=t*.7+d*5; p.bead.position.set(cos(a)*2.15*k*1.12,sin(a)*2.15*k*1.12,0).applyEuler(p.ringA.rotation); p.bead.material.opacity=L; if(p.o.own) p.ringA.visible=p.ringB.visible=p.bead.visible=false; /* the robot brings its own orbit */ }
        /* the words hang in the same space: they swing round to face the camera as it arrives, each line from its own depth */
        const r=sm(-.46,-.1,d), l=sm(.1,.42,d), a=r*(1-l)*fade(p,r>.06&&l<.6,dt,1.7,.6)*here; p.w.visible=a>.01; if(p.w.visible){ p.w.position.copy(p.home); p.w.position.x+=p.side*((1-r)*2.6+l*1.2); p.w.position.z+=(1-r)*-5+l*2.2; p.w.position.y-=(1-r)*1.1; p.w.rotation.set(0,p.side*((1-r)*.95-l*.5)-p.side*(narrow?0:.08),0); p.w.scale.setScalar(p.k);
          p.parts.forEach(c=>{ c.style.opacity=a; const z=+c.dataset.z; c.style.transform=`translate3d(${(p.side*(1-r)*z*.8).toFixed(1)}px,0,${((r-1)*z*3+l*z*2).toFixed(1)}px)`; }); } });
      const ta=sm(-1.16,-1.02,s)*(1-sm(-.36,-.16,s))*fade(T0.userData,s>-1.2&&s<-.2,dt,2.0,.7); T0.visible=ta>.01; title.style.opacity=ta;
      R.render(scene,cam); css.render(words,cam);
    },
    hide(){ st.forEach(p=>{ p.w.visible=false; p.f=0; }); T0.visible=false; T0.userData.f=0; way[0]=null; last=null; entry=false; css.render(words,cam); } };
  return api;
}
