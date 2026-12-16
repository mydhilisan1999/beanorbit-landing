import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const { sin, cos, PI } = Math, mix=(a,b,k)=>a+(b-a)*k;

/* A jointed suit, built from simple solids so it can dive, bank, climb and point. Faces +z, about 3.4 units tall. */
export function makeAstronaut(glowMap){
  const P=o=>new THREE.MeshPhysicalMaterial({ roughness:.46, clearcoat:.5, clearcoatRoughness:.35, ...o });
  const suit=P({ color:0xeceaf8, sheen:.6, sheenRoughness:.5, sheenColor:new THREE.Color(0x7a55ff) }), fold=P({ color:0xbcb5de, roughness:.7, clearcoat:.1 }),
    dark=P({ color:0x4b4580, roughness:.5 }), violet=P({ color:0x8a7fc4, roughness:.45 }), warm=P({ color:0xb3a6ea, roughness:.4, emissive:0x5a35e0, emissiveIntensity:.3 }),
    visorM=P({ color:0x180a44, roughness:.07, metalness:.6, clearcoat:1, clearcoatRoughness:.03, iridescence:.55, iridescenceIOR:1.3, envMapIntensity:2.2, emissive:0x1c0850, emissiveIntensity:.5 }), lamp=new THREE.MeshBasicMaterial({ color:0xa79bff });
  const root=new THREE.Group(), body=new THREE.Group(); root.add(body); root.rotation.order='YXZ';
  const add=(p,g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,s)=>{ const o=new THREE.Mesh(g,m); o.position.set(x,y,z); o.rotation.set(rx,ry,rz); if(s) o.scale.set(...s); p.add(o); return o; };
  const grp=(p,x,y,z)=>{ const g=new THREE.Group(); g.position.set(x,y,z); p.add(g); return g; };
  const ring=(p,r,t,m,y,sz=1)=>add(p,new THREE.TorusGeometry(r,t,12,40),m,0,y,0,PI/2,0,0,[1,sz,1]);

  /* torso */
  const prof=[[0,-.74],[.3,-.74],[.47,-.66],[.52,-.5],[.475,-.26],[.5,0],[.57,.26],[.565,.45],[.46,.61],[.3,.68],[0,.68]].map(p=>new THREE.Vector2(...p));
  add(body,new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(54),48),suit,0,0,0,0,0,0,[1,1,.8]);
  ring(body,.495,.05,violet,-.3,.8); ring(body,.515,.025,fold,-.43,.8); ring(body,.505,.022,fold,-.14,.8); ring(body,.4,.085,dark,.66,.9);
  add(body,new RoundedBoxGeometry(.54,.36,.16,4,.06),dark,0,.17,.43,-.1); add(body,new RoundedBoxGeometry(.2,.14,.06,3,.025),lamp,-.12,.21,.51,-.1);
  add(body,new THREE.SphereGeometry(.045,16,12),warm,.08,.24,.515); add(body,new THREE.SphereGeometry(.045,16,12),violet,.19,.24,.51); add(body,new THREE.CapsuleGeometry(.022,.13,4,10),fold,.135,.12,.525,0,0,PI/2);
  /* backpack and thrusters */
  add(body,new RoundedBoxGeometry(.92,1.16,.44,6,.14),suit,0,.1,-.56); add(body,new RoundedBoxGeometry(.62,.5,.1,4,.04),violet,0,.26,-.79); add(body,new RoundedBoxGeometry(.62,.08,.1,3,.03),warm,0,-.14,-.79);
  const flames=[-1,1].map(s=>{ add(body,new THREE.CapsuleGeometry(.13,.74,8,20),dark,s*.52,.1,-.6); add(body,new THREE.CylinderGeometry(.09,.15,.17,24),fold,s*.3,-.54,-.58);
    const f=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowMap, color:0x8a6bff, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false })); f.position.set(s*.3,-.8,-.58); body.add(f); return f; });
  /* helmet */
  const head=grp(body,0,.72,0); add(head,new THREE.SphereGeometry(.6,56,40),suit,0,.46,0); 
  add(head,new THREE.SphereGeometry(.5,56,40),visorM,0,.47,.2,0,0,0,[1,.82,.94]);
  add(head,new THREE.TorusGeometry(.485,.05,14,64),violet,0,.47,.29,0,0,0,[1,.82,1]);
  [-1,1].forEach(s=>{ add(head,new THREE.CylinderGeometry(.19,.19,.12,32),dark,s*.6,.46,0,0,0,PI/2); add(head,new THREE.CylinderGeometry(.1,.1,.16,24),warm,s*.62,.46,0,0,0,PI/2); });
  add(head,new THREE.CapsuleGeometry(.018,.26,4,8),fold,.5,.98,-.12,0,0,-.35); add(head,new THREE.SphereGeometry(.045,14,10),warm,.56,1.14,-.12);

  const arm=s=>{ const a=grp(body,s*.6,.42,0); add(a,new THREE.SphereGeometry(.235,28,20),suit); add(a,new THREE.CapsuleGeometry(.175,.34,10,28),suit,0,-.3,0); ring(a,.178,.024,fold,-.2); ring(a,.178,.024,fold,-.33); ring(a,.185,.034,violet,-.08);
    const e=grp(a,0,-.56,0); add(e,new THREE.SphereGeometry(.18,24,18),fold); add(e,new THREE.CapsuleGeometry(.162,.28,10,28),suit,0,-.26,0); ring(e,.164,.022,fold,-.19); ring(e,.165,.045,warm,-.45);
    const h=grp(e,0,-.6,0); add(h,new THREE.SphereGeometry(.165,28,20),dark,0,-.02,0,0,0,0,[1,1.05,.72]); [-.085,0,.085].forEach((x,i)=>add(h,new THREE.CapsuleGeometry(.05,.13,6,14),dark,x,-.19+(i==1?-.02:0),0)); add(h,new THREE.CapsuleGeometry(.052,.1,6,14),dark,-s*.17,-.05,.04,0,0,-s*.8); return { a,e,h }; };
  const leg=s=>{ const a=grp(body,s*.26,-.64,0); add(a,new THREE.SphereGeometry(.25,28,20),suit); add(a,new THREE.CapsuleGeometry(.215,.4,10,28),suit,0,-.34,0); ring(a,.218,.026,fold,-.26); ring(a,.216,.026,fold,-.42);
    const k=grp(a,0,-.7,0); add(k,new THREE.SphereGeometry(.215,24,18),fold); add(k,new RoundedBoxGeometry(.24,.24,.12,4,.05),violet,0,.02,.17); add(k,new THREE.CapsuleGeometry(.19,.34,10,28),suit,0,-.32,0); ring(k,.192,.024,fold,-.24); ring(k,.2,.05,dark,-.54);
    const f=grp(k,0,-.66,0); add(f,new RoundedBoxGeometry(.36,.28,.58,6,.12),suit,0,-.04,.1); add(f,new RoundedBoxGeometry(.38,.1,.62,4,.045),warm,0,-.17,.1); return { a,k,f }; };
  const A=[arm(-1),arm(1)], L=[leg(-1),leg(1)];

  return { root, /* dive 0..1, climb 0..1, side: which way the service lies, look 0..1, power 0..1 */
    pose(t,{ dive,climb,side,look,power,bank }){
      const rest=1-Math.max(dive,climb), w=sin(t*.9), w2=sin(t*1.25+1);
      root.rotation.set(dive*1.02-climb*.42+rest*.1+.035*w, side*(look*.62+.12)+.05*w2, bank+.05*w2+side*-.1*look);
      head.rotation.set(-dive*.72+climb*-.12+rest*.02, side*look*.42, .04*w);
      A.forEach(({a,e,h},i)=>{ const s=i?1:-1, point=look*(s===side?1:0);
        const out=mix(mix(.55,2.05,dive),.34,climb)+.1*(i?w:w2), fwd=mix(mix(-.3,-.25,dive),.35,climb);
        a.rotation.set(mix(fwd,-.75,point),0,s*mix(out,1.32,point)); e.rotation.set(mix(mix(-.75,-.5,dive),-.2,Math.max(climb,point)),0,s*mix(.1,.35,dive)*(1-point)); h.rotation.x=.15*w2; });
      L.forEach(({a,k,f},i)=>{ const s=i?1:-1, q=i?w:w2, kick=i?.35:-.12;
        a.rotation.set(mix(mix(i?-.95:.22,.42+kick*.4,dive),.18+kick*.3,climb)+.07*q,0,s*mix(.2,.32,dive)); k.rotation.x=mix(mix(i?1.25:.7,1.05,dive),.3,climb)+.09*q; f.rotation.x=mix(.2,.6,Math.max(dive,climb)); });
      flames.forEach((f,i)=>{ const z=power*(1+.14*sin(t*31+i*2)); f.scale.set(.32+.3*z,.4+1.25*z,1); f.material.opacity=.25+.75*Math.min(1,power); f.position.y=-.72-.3*z; });
    } };
}
