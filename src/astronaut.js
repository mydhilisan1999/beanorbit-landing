import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const { sin, cos, PI } = Math, mix=(a,b,k)=>a+(b-a)*k;

/* A detailed spacesuit on a 24-bone skeleton. pose() moves a light set of joints; the suit's own bones are then turned to match them,
   so the choreography lives in one place and the body can be replaced without touching it. Faces +z, about 3.9 units tall.
   Model: "Astronaut in Spacesuit", Grab3D, CC0. Recoloured, visor rebuilt and simplified for this site: see assets/astronaut/CREDITS.md */
export function makeAstronaut(glowMap,small){
  const root=new THREE.Group(), body=new THREE.Group(); root.add(body); root.rotation.order='YXZ';
  const grp=(p,x,y,z)=>{ const g=new THREE.Group(); g.position.set(x,y,z); p.add(g); return g; };
  const flames=[-1,1].map(s=>{ const f=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowMap, color:0x9579ff, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false })); f.position.set(s*.3,-.8,-.58); body.add(f); return f; });
  const head=grp(body,0,.72,0);
  const A=[-1,1].map(s=>{ const a=grp(body,s*.6,.42,0), e=grp(a,0,-.56,0), h=grp(e,0,-.6,0); return { a,e,h }; });
  const L=[-1,1].map(s=>{ const a=grp(body,s*.26,-.64,0), k=grp(a,0,-.7,0), f=grp(k,0,-.66,0); return { a,k,f }; });

  /* ---- the suit ---- */
  const SIZE=2.04, fig=grp(body,0,-.64-.945*SIZE,.02); fig.scale.setScalar(SIZE);
  const dir=new URL('assets/astronaut/',document.baseURI).href, v=small?'lo':'hi', tex=(n,srgb)=>new Promise((ok,no)=>new THREE.TextureLoader().load(`${dir}${n}-${v}.webp`,t=>{ t.flipY=false; t.anisotropy=small?2:8; if(srgb) t.colorSpace=THREE.SRGBColorSpace; ok(t); },undefined,no));
  let rig=null, skin=null, veil=null, lamp=null, seen=1;
  /* Opacity for the whole figure. While he is part see-through, an unseen copy fills the depth first, so only his outer surface shows and never what is inside it */
  const fade=a=>{ seen=a; root.visible=a>.004; if(!skin) return; const part=a<.996; if(skin.material.transparent!==part) for(const m of [skin.material,lamp?.material]) if(m){ m.transparent=part; m.needsUpdate=true; }
    skin.material.opacity=a; skin.renderOrder=part?9:0; veil.visible=part; if(lamp){ lamp.material.opacity=a; lamp.renderOrder=part?10:0; lamp.children[0].material.opacity=.55*a; lamp.children[0].renderOrder=part?10:0; } };
  /* hosts that do not serve .glb can carry the same model as text in body-*.json */
  const model=()=>new GLTFLoader().loadAsync(`${dir}body-${v}.glb`).catch(async()=>{ const r=await fetch(`${dir}body-${v}.json`); if(!r.ok) throw new Error('model '+r.status); return new GLTFLoader().parseAsync(Uint8Array.from(atob((await r.json()).glb),c=>c.charCodeAt(0)).buffer,dir); });
  const ready=Promise.all([model(),tex('color',1),tex('normal'),tex('orm')]).then(([g,map,normalMap,orm])=>{
    const suit=new THREE.MeshPhysicalMaterial({ map,normalMap,roughnessMap:orm,metalnessMap:orm,clearcoatMap:orm,roughness:1,metalness:1,clearcoat:1,clearcoatRoughness:.03,normalScale:new THREE.Vector2(1.15,1.15),
      sheen:.35,sheenRoughness:.6,sheenColor:new THREE.Color(0x8c6eff),envMapIntensity:1.05 });
    /* light from the nebula wraps the outline: violet from one side, electric blue from the other */
    suit.onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      { vec3 rv=normalize(vViewPosition); float fr=1.-saturate(dot(normal,rv)); float edge=pow(fr,3.2); float s=smoothstep(-.35,.45,normal.x); vec3 rc=mix(vec3(0.363,0.189,1.000),vec3(0.464,0.334,1.000),s);
        float glass=texture2D(clearcoatMap,vClearcoatMapUv).x; totalEmissiveRadiance+=rc*(edge*1.5+.16*fr*fr)*(.5+.75*abs(normal.x)+.4*max(normal.y,0.))*mix(1.25,.75,glass); }`); };
    let mesh; g.scene.traverse(o=>{ if(o.isMesh){ o.material=suit; o.frustumCulled=false; o.castShadow=o.receiveShadow=true; mesh=o; } });
    skin=mesh; veil=mesh.clone(); veil.material=new THREE.MeshBasicMaterial({ colorWrite:false, transparent:true, fog:false, polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:2 }); veil.renderOrder=8; veil.frustumCulled=veil.castShadow=veil.receiveShadow=veil.visible=false; mesh.parent.add(veil);
    fig.add(g.scene); fig.updateMatrixWorld(true);
    const inv=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(fig.matrixWorld)).invert(), B={}, order=[];
    g.scene.traverse(o=>{ if(!o.isBone) return; const b={ o, rest:o.quaternion.clone(), w0:inv.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion())), p:fig.worldToLocal(o.getWorldPosition(new THREE.Vector3())), w:new THREE.Quaternion(), up:null, pw:null }; B[o.name]=b; order.push(b); });
    order.forEach(b=>{ b.up=B[b.o.parent.name]||null; if(!b.up) b.pw=inv.clone().multiply(b.o.parent.getWorldQuaternion(new THREE.Quaternion())); });
    const down=new THREE.Vector3(0,-1,0), align=(a,b)=>new THREE.Quaternion().setFromUnitVectors(B[b].p.clone().sub(B[a].p).normalize(),down);
    const sides=['Right','Left'].map(n=>{ const up=align(n+'Arm',n+'ForeArm'), lo=align(n+'ForeArm',n+'Hand'), th=align(n+'UpLeg',n+'Leg'), sh=align(n+'Leg',n+'Foot'); return { n,up,lo,th,sh }; });
    /* gently rounder proportions */
    B.Head.o.scale.setScalar(1.24); for(const n of ['Right','Left']){ B[n+'Hand'].o.scale.setScalar(1.18); B[n+'Foot'].o.scale.setScalar(1.1); }
    /* the lit strip on the chest unit */
    const ray=new THREE.Raycaster(fig.localToWorld(new THREE.Vector3(0,1.4,2)),new THREE.Vector3(0,0,-1).transformDirection(fig.matrixWorld)), hit=ray.intersectObject(mesh)[0];
    if(hit){ const bar=new THREE.Mesh(new RoundedBoxGeometry(.1,.0135,.014,3,.006),new THREE.MeshBasicMaterial({ color:new THREE.Color(1.5,1.45,2.6), fog:false })); const aura=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowMap, color:0x9c83ff, transparent:true, opacity:.55, depthWrite:false, blending:THREE.AdditiveBlending, fog:false }));
      aura.scale.set(.2,.085,1); aura.position.z=.02; bar.add(aura); fig.add(bar); bar.position.copy(fig.worldToLocal(hit.point)); bar.updateMatrixWorld(true); B.Spine.o.attach(bar); lamp=bar; }
    rig={ B,order,sides,t:{} }; follow(); return g;
  });

  const q=new THREE.Quaternion(), J=new THREE.Quaternion(), I=new THREE.Quaternion();
  function follow(){
    const { B,order,sides,t }=rig, set=(name,delta)=>{ (t[name]||=new THREE.Quaternion()).copy(delta).multiply(B[name].w0); };
    sides.forEach(({ n,up,lo,th,sh },i)=>{ const { a,e,h }=A[i], l=L[i];
      J.copy(a.quaternion); q.copy(J).multiply(up); set(n+'Arm',q); set(n+'Shoulder',q.slerp(I,.76));
      J.multiply(e.quaternion); set(n+'ForeArm',q.copy(J).multiply(lo)); J.multiply(h.quaternion); set(n+'Hand',q.copy(J).multiply(lo));
      J.copy(l.a.quaternion); set(n+'UpLeg',q.copy(J).multiply(th)); J.multiply(l.k.quaternion); set(n+'Leg',q.copy(J).multiply(sh)); J.multiply(l.f.quaternion); set(n+'Foot',q.copy(J).multiply(sh)); });
    set('neck',q.copy(head.quaternion).slerp(I,.6)); set('Head',head.quaternion);
    order.forEach(b=>{ const p=b.up?b.up.w:b.pw; if(t[b.o.name]){ b.w.copy(t[b.o.name]); b.o.quaternion.copy(p).invert().multiply(b.w); } else b.w.copy(p).multiply(b.rest); });
  }

  return { root, fig, ready, fade, /* dive 0..1, climb 0..1, side: which way the service lies, look 0..1, power 0..1 */
    pose(t,{ dive,climb,side,look,power,bank }){
      const rest=1-Math.max(dive,climb), w=sin(t*.9), w2=sin(t*1.25+1);
      root.rotation.set(dive*1.02-climb*.42+rest*.1+.035*w, side*(look*.62+.12)+.05*w2, bank+.05*w2+side*-.1*look);
      head.rotation.set(-dive*.72+climb*-.12+rest*.02, side*look*.42, .04*w);
      A.forEach(({a,e,h},i)=>{ const s=i?1:-1, point=look*(s===side?1:0);
        const out=mix(mix(.55,2.05,dive),.34,climb)+.1*(i?w:w2), fwd=mix(mix(-.3,-.25,dive),.35,climb);
        a.rotation.set(mix(fwd,-.75,point),0,s*mix(out,1.32,point)); e.rotation.set(mix(mix(-.75,-.5,dive),-.2,Math.max(climb,point)),0,s*mix(.1,.35,dive)*(1-point)); h.rotation.x=.15*w2; });
      L.forEach(({a,k,f},i)=>{ const s=i?1:-1, q=i?w:w2, kick=i?.35:-.12;
        a.rotation.set(mix(mix(i?-.95:.22,.42+kick*.4,dive),.18+kick*.3,climb)+.07*q,0,s*mix(.2,.32,dive)); k.rotation.x=mix(mix(i?1.25:.7,1.05,dive),.3,climb)+.09*q; f.rotation.x=mix(.2,.6,Math.max(dive,climb)); });
      if(rig) follow();
      flames.forEach((f,i)=>{ const z=power*(1+.14*sin(t*31+i*2)); f.scale.set(.32+.3*z,.4+1.25*z,1); f.material.opacity=(.25+.75*Math.min(1,power))*seen; f.position.y=-.72-.3*z; });
    } };
}
