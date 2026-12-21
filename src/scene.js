import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const C = { night:0x191626, skin:0x6945f0, pale:0xeeeaff, violet:0x8b6dff, blue:0x8265ff, ember:0xffa877 };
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
  s.background = new THREE.Color(0x17112c);
  panel(0xffffff, 9, 5, 2.2, [-3,6,3]);
  panel(0xa48cff, 7, 2.4, 7, [7,1,1]);
  panel(0x8c71ff, 8, 2, 7, [-7,-1,0]);
  panel(0xffffff, 5, 1, 6, [4,2,6]);
  panel(cosmic?0x673fff:0xffa877, 4, 5, 1.4, [1,-6,2]);
  panel(0x8b6cff, 3, 9, 9, [0,0,-8]);
  const g = new THREE.PMREMGenerator(renderer);
  const t = g.fromScene(s, .035).texture; g.dispose(); return t;
}

/* ---------- The Orbital Energy Core ----------
   Two thick shells of clear glass, a sphere of light between them, rings and small glass spheres around.
   shellPart: 0 is the hollow inside of a shell, 1 its outside with the broad rounded lip. They are drawn before and after the light between them. */
function shellPart(sign, part, seg=128){
  const RO=1, RI=.81, e=.045, prof=[];
  if(part){ for(let i=0;i<=52;i++){ const a=(PI/2-e)*i/52; prof.push([cos(a)*RO,sin(a)*RO,0]); }
    for(let i=1;i<=7;i++){ const a=i/7*PI/2; prof.push([e*(1-sin(a))+.004,RO-e*(1-cos(a))-.001,i/7*.25]); }
    for(let i=1;i<=6;i++) prof.push([.004-.012*sin(i/6*PI),RO-e-(RO-RI-2*e)*i/6,.25+.5*i/6]);
    for(let i=1;i<=7;i++){ const a=i/7*PI/2; prof.push([.004+e*(1-cos(a)),RI+e*(1-sin(a)),.75+.25*i/7]); } }
  else for(let i=0;i<=46;i++){ const a=(PI/2-e*1.2)*(1-i/46); prof.push([cos(a)*RI,sin(a)*RI,0]); }
  const pos=[],edge=[],idx=[],w=seg+1;
  prof.forEach(([x,r,k])=>{ for(let n=0;n<=seg;n++){ const a=n/seg*2*PI; pos.push(sign*x,r*cos(a),r*sin(a)); edge.push(k); } });
  for(let i=0;i<prof.length-1;i++) for(let n=0;n<seg;n++){ const a=i*w+n,b=a+1,d=a+w,f=d+1; sign>0?idx.push(a,d,b,b,d,f):idx.push(a,b,d,b,f,d); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('aE',new THREE.Float32BufferAttribute(edge,1)); g.setIndex(idx); g.computeVertexNormals();
  const nm=g.attributes.normal; for(let i=0;i<prof.length;i++){ const a=i*w,b=a+seg; V.set(nm.getX(a)+nm.getX(b),nm.getY(a)+nm.getY(b),nm.getZ(a)+nm.getZ(b)).normalize(); nm.setXYZ(a,V.x,V.y,V.z); nm.setXYZ(b,V.x,V.y,V.z); }
  const pole=part?0:prof.length-1; for(let n=0;n<w;n++) nm.setXYZ(pole*w+n,part?sign:-sign,0,0); return g;
}

const NOISE=`float H(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float N(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(H(i),H(i+vec3(1,0,0)),f.x),mix(H(i+vec3(0,1,0)),H(i+vec3(1,1,0)),f.x),f.y),mix(mix(H(i+vec3(0,0,1)),H(i+vec3(1,0,1)),f.x),mix(H(i+vec3(0,1,1)),H(i+vec3(1,1,1)),f.x),f.y),f.z); }
  /* threads of light, and dust caught in glass */
  float vein(vec3 p,float k){ float a=1.-abs(2.*N(p)-1.); return pow(a,k); }
  float spark(vec3 p,float k){ vec3 i=floor(p), f=fract(p)-.5; float h=H(i+3.); vec3 o=vec3(H(i+7.),H(i+11.),H(i+17.))-.5; float d=length(f-o*.6); return step(k,h)*exp(-d*d*90.)*(h-k)/(1.-k); }`;

/* Clear glass over deep blue: dark in the middle, light gathering at the edges, the core seen bent through the wall */
function glass(inner){
  return new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms:{ uC:{value:new THREE.Vector3()}, uS:{value:1}, uL:{value:1}, uK:{value:.2}, uQ:{value:0}, uB:{value:0} },
    vertexShader:`attribute float aE; varying vec3 vN,vP,vO; varying float vE; void main(){ vE=aE; vO=position; vec4 v=modelViewMatrix*vec4(position,1.); vP=v.xyz; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*v; }`,
    fragmentShader:`uniform vec3 uC; uniform float uS,uL,uK,uQ,uB; varying vec3 vN,vP,vO; varying float vE; ${NOISE}
      float win(vec3 r,vec3 d,float a,float b){ return smoothstep(a,b,dot(r,normalize(d))); }
      float ln(float d,float w){ float f=fwidth(d)+1e-5; return 1.-smoothstep(w*.3,w+f,abs(d)); }
      void main(){ vec3 n=normalize(vN), e=normalize(-vP), r=reflect(-e,n), to=(uC-vP)/uS; float c=clamp(dot(n,e),0.,1.), far=length(to), near=exp(-far*far*.9);
        float low=smoothstep(.45,-.75,n.y+n.x*.25);                                             /* edges turn from electric blue above to pink lavender below */
        vec3 edgeC=mix(vec3(0.868,0.612,1.900),vec3(0.711,0.420,1.700),low);
        float t=atan(length(vO.yz),abs(vO.x)), lip=smoothstep(.0,.12,vE);
        vec3 tr=refract(-e,n,.8), q=vO*1.5+tr*.55;
        float v1=vein(q*1.25+2.,16.), v2=vein(q*2.5+9.,20.), dust=spark(vO*9.+tr*1.5,.86)+spark(vO*17.+tr*3.,.9)*.7;
        /* deep body */
        vec3 col=mix(vec3(0.047,0.029,0.115),vec3(0.193,0.125,0.460),smoothstep(-.7,.9,vO.y*.7+n.x*.4+.25*sin(vO.z*3.)));
        float a=${inner?'.20':'.30'};
        /* the core, refracted: each colour bends a little differently */
        vec3 bent; for(int i=0;i<3;i++){ vec3 k=refract(-e,n,1./(1.2+.045*float(i))); float d=length(cross(to,k)); bent[i]=exp(-d*d*9.)+.22*exp(-d*d*1.5); }
        col+=bent*vec3(0.369,0.209,0.950)*uL*${inner?'.5':'.62'}; a+=dot(bent,vec3(.3))*uL*.3;
        /* light from the core washing over the near glass */
        float wash=${inner?'max(dot(n,normalize(to)),0.)':'max(dot(-n,normalize(to)),0.)'}*near; col+=vec3(0.569,0.384,1.250)*wash*uL*${inner?'.62':'.3'}; a+=wash*uL*${inner?'.26':'.12'};
        /* threads and dust inside */
        float th=(v1*.55+v2*.4)*(.25+1.2*near); col+=mix(vec3(0.693,0.491,1.500),vec3(0.735,0.500,1.500),near)*th*uL; a+=th*.32; col+=vec3(1.094,0.967,1.600)*dust*.9; a+=dust*.6;
        /* a long soft flare through the light, as in a lens */
        vec2 s=(vP.xy-uC.xy)/uS; s=mat2(.974,.225,-.225,.974)*s; float flare=exp(-s.y*s.y*260.)*exp(-abs(s.x)*2.1)+.35*exp(-s.y*s.y*40.)*exp(-abs(s.x)*3.); col+=vec3(0.811,0.620,1.250)*flare*uL*.42; a+=flare*.3;
        /* wide blue panes sliding over the outside */
        float pane=win(r,vec3(-.72,.62,.18),.60,.93)*(1.-win(r,vec3(-.5,.42,.62),.74,.95)), pane2=win(r,vec3(.80,.36,.30),.74,.95)*(1.-win(r,vec3(.62,.26,.68),.80,.965)), pane3=win(r,vec3(.62,-.66,.25),.78,.96);
        vec3 pc=vec3(0.647,0.451,1.450)*pane+vec3(0.601,0.418,1.350)*pane2+vec3(0.525,0.382,1.100)*pane3*.6; float hot=win(r,vec3(-.66,.70,.27),.90,.985)*(1.-win(r,vec3(-.56,.58,.47),.91,.985))*.62+win(r,vec3(.90,.30,.16),.91,.985)*(1.-win(r,vec3(.80,.25,.42),.91,.985))*.5;
        col+=(pc+vec3(0.874,0.784,1.250)*hot)*${inner?'.16':'1.'}; a+=(pane*.42+pane2*.4+pane3*.2+hot*.5)*${inner?'.2':'1.'};
        /* inner walls show as fine arcs */
        float arc=ln(t-1.12,.007)*.6+ln(t-1.36,.009); arc*=.35+.65*smoothstep(-.4,.9,sin(atan(vO.z,vO.y)*2.+1.)); col+=edgeC*arc*${inner?'.32':'.5'}; a+=arc*.28;
        /* edges */
        float f=pow(1.-c,2.6), fine=pow(1.-c,7.); col+=edgeC*(f*${inner?'.26':'.52'}+fine*${inner?'.3':'.8'})*(1.-lip*.5); a+=f*${inner?'.28':'.55'}+fine*.3;
        float ro=exp(-pow((vE-.14)*9.,2.)), ri=exp(-pow((vE-.86)*9.,2.)), face=lip*(1.-smoothstep(.97,1.,vE)); float turn=.55+.45*sin(atan(vO.z,vO.y)*2.-.6);
        col+=mix(vec3(0.636,0.483,1.250),vec3(0.753,0.590,1.350),turn)*(ro*.72+ri*.5)*(.45+.55*turn)*lip+vec3(0.382,0.260,0.850)*face*(.25+near*1.1); a+=(ro*.6+ri*.5)*lip+face*.14;
        /* where this glass stands between the eye and the core, it holds the light back: the rounded lip almost fully, the thin wall in part */
        float off=length(cross(to,e)), along=dot(to,-e)+uB, disc=smoothstep(uK+.008,uK-.008,off), lead=smoothstep(-.13,.0,along-sqrt(max(uK*uK-off*off,0.)));
        float over=mix(smoothstep(-.02,.10,along),lead,disc)*uQ*smoothstep(uK+.16,uK-.02,off), body=smoothstep(.02,.16,vE);
        vec3 rimC=vec3(0.147,0.097,0.340)+mix(vec3(0.577,0.433,1.150),vec3(0.542,0.361,1.200),turn)*(ro*.62+ri*.50)+vec3(0.634,0.460,0.950)*smoothstep(.62,1.,vE)*(1.-ri*.4)*.34*body, wallC=col*.42+vec3(0.110,0.072,0.260);
        col=mix(col,mix(wallC,rimC,body),over*.94); a=mix(a,mix(${inner?'.46':'.52'},.97,body),over); a*=1.-disc*(1.-lead);                    /* and where the core is nearer, it covers the glass */
        gl_FragColor=vec4(col,clamp(a,0.,.97));
      }` });
}

/* Soft light spilling past the edges: the core is drawn again very small, blurred at three widths and added over the page */
export function makeBloom(){
  const opt={ type:THREE.HalfFloatType, depthBuffer:true }, plain={ type:THREE.HalfFloatType, depthBuffer:false };
  const A=[4,8,16].map((d,i)=>({ d, a:new THREE.WebGLRenderTarget(4,4,i?plain:opt), b:new THREE.WebGLRenderTarget(4,4,plain) }));
  const tri=new THREE.BufferGeometry(); tri.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const quad=new THREE.Mesh(tri); quad.frustumCulled=false; const sc=new THREE.Scene(); sc.add(quad); const oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1), eye=new THREE.PerspectiveCamera(), size=new THREE.Vector2(), clear=new THREE.Color();
  const vs='varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', base={ vertexShader:vs, depthTest:false, depthWrite:false, toneMapped:false };
  const blur=new THREE.ShaderMaterial({ ...base, blending:THREE.NoBlending, uniforms:{ t:{value:null}, d:{value:new THREE.Vector2()}, k:{value:0} }, fragmentShader:`uniform sampler2D t; uniform vec2 d; uniform float k; varying vec2 u; void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-7;i<=7;i++){ float g=exp(-float(i*i)/18.); vec4 c=texture2D(t,u+d*float(i)); vec3 q=min(c.rgb,vec3(3.)); if(k>.5){ float m=max(q.r,max(q.g,q.b)); q*=smoothstep(.42,1.35,m); } s+=q*g; w+=g; } gl_FragColor=vec4(s/w,1.); }` });
  const sum=new THREE.ShaderMaterial({ ...base, transparent:true, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, blendSrcAlpha:THREE.ZeroFactor, blendDstAlpha:THREE.OneFactor, uniforms:{ a:{value:null}, b:{value:null}, c:{value:null}, k:{value:1} },
    fragmentShader:`uniform sampler2D a,b,c; uniform float k; varying vec2 u; void main(){ vec3 s=texture2D(a,u).rgb*.24+texture2D(b,u).rgb*.34+texture2D(c,u).rgb*.52; s=1.-exp(-s*k); float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; s=max(s+n/170.*step(.002,max(s.r,max(s.g,s.b))),0.); gl_FragColor=vec4(s,0.); }` });
  let W=0,HH=0; const pass=(R,m,to)=>{ quad.material=m; R.setRenderTarget(to); R.render(sc,oc); };
  return { draw(R,scene,cam,k){
    R.getDrawingBufferSize(size); if(size.x!==W||size.y!==HH){ W=size.x; HH=size.y; A.forEach(l=>{ const w=max(2,Math.round(W/l.d)),h=max(2,Math.round(HH/l.d)); l.a.setSize(w,h); l.b.setSize(w,h); }); }
    eye.copy(cam); eye.layers.set(1); const bg=scene.environment; R.setRenderTarget(A[0].a); R.clear(); R.render(scene,eye); scene.environment=bg;
    let src=A[0].a.texture; A.forEach((l,i)=>{ const w=l.b.width,h=l.b.height; blur.uniforms.k.value=i?0:1; blur.uniforms.t.value=src; blur.uniforms.d.value.set(1/w,0); pass(R,blur,l.b); blur.uniforms.k.value=0; blur.uniforms.t.value=l.b.texture; blur.uniforms.d.value.set(0,1/h); pass(R,blur,i?l.a:A[0].a); src=(i?l.a:A[0].a).texture; });
    sum.uniforms.a.value=A[0].a.texture; sum.uniforms.b.value=A[1].a.texture; sum.uniforms.c.value=A[2].a.texture; sum.uniforms.k.value=k; pass(R,sum,null);
  } };
}

const fib=(n,r)=>Array.from({length:n},(_,i)=>{ const y=1-2*(i+.5)/n, q=sqrt(1-y*y), a=i*2.39996; return new THREE.Vector3(cos(a)*q*r,y*r,sin(a)*q*r); });
const M=new THREE.Matrix4(), Q=new THREE.Quaternion(), V=new THREE.Vector3(), S=new THREE.Vector3(), E=new THREE.Euler();
const HF=new THREE.Quaternion(), HD=new THREE.Quaternion(), HC=new THREE.Quaternion(), HE=new THREE.Quaternion();
const inst=(geo,mat,n)=>{ const m=new THREE.InstancedMesh(geo,mat,n); m.frustumCulled=false; return m; };
const place=(m,i,x,y,z,s=1,rx=0,ry=0,rz=0,sy=s,sz=s)=>{ M.compose(V.set(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),S.set(s,sy,sz)); m.setMatrixAt(i,M); };

export function glowTexture(){
  const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d');
  const g=x.createRadialGradient(64,64,0,64,64,64); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,'rgba(255,255,255,.42)'); g.addColorStop(.6,'rgba(255,255,255,.09)'); g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g; x.fillRect(0,0,128,128); return new THREE.CanvasTexture(c);
}

const EYE=new THREE.Vector3(0,0,12), sm=(a,b,v)=>{ v=min(1,max(0,(v-a)/(b-a))); return v*v*(3-2*v); };
/* skin: another body for the same movement. Without one, the two shells of glass */
export function makeCore(skin=null){
  const root=new THREE.Group(), body=new THREE.Group(); root.add(body);
  const gi=glass(true), go=glass(false), add=THREE.AdditiveBlending, soft=glowTexture();
  const kernel=new THREE.Group(); kernel.userData={ k:.52, q:0, p:1, b:0 };
  /* tell the glass where the light is, and how strong: read from where the animation has put it */
  const see=(m,sign)=>(r,sc,cam)=>{ const u=m.uniforms; u.uC.value.setFromMatrixPosition(kernel.matrixWorld).applyMatrix4(cam.matrixWorldInverse); u.uS.value=V.setFromMatrixScale(body.matrixWorld).x; u.uL.value=.5+kernel.userData.k*.5; u.uK.value=.40*kernel.scale.x*kernel.userData.p; u.uQ.value=kernel.userData.q; u.uB.value=-kernel.userData.b; /* the core sits in the opening between the shells: true depth from the middle of the body, the same for both */ m.uniformsNeedUpdate=true; };
  const half=sign=>{ if(skin) return skin.half(sign); const h=new THREE.Group(); [[shellPart(sign,0),gi,1],[shellPart(sign,1),go,3]].forEach(([g,m,o])=>{ const k=new THREE.Mesh(g,m); k.renderOrder=o; k.onBeforeRender=see(m,sign); h.add(k); }); return h; };
  const R=half(1), L=half(-1); body.add(R,L,kernel);

  const pts=fib(72,.56);
  const nodes=inst(new THREE.SphereGeometry(.4,12,8), new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:.95, depthWrite:false, blending:add }), pts.length); nodes.renderOrder=2; pts.forEach((p,i)=>nodes.setColorAt(i,new THREE.Color([0xdacfff,0xb3a0ff,0xdfc9ff,0xae98ff][i%4])));
  /* sparks and threads stay out of the core's own disc, as before */
  const disc={ uC:{value:new THREE.Vector3()}, uR:{value:.2} }, clear=m=>{ m.onBeforeCompile=h=>{ Object.assign(h.uniforms,disc); h.vertexShader=h.vertexShader.replace('void main() {','varying vec3 vQ; void main() {').replace('#include <project_vertex>','#include <project_vertex>\n vQ=mvPosition.xyz;').replace('#include <fog_vertex>',h.vertexShader.includes('<project_vertex>')?'#include <fog_vertex>':'vQ=mvPosition.xyz;\n#include <fog_vertex>'); h.fragmentShader=h.fragmentShader.replace('void main() {','uniform vec3 uC; uniform float uR; varying vec3 vQ; void main() { if(length(cross(uC,normalize(vQ)))<uR) discard;'); }; return m; };
  const base=pts.map((p,i)=>({p,s:.016+((i*7)%5)*.007}));
  kernel.add(nodes);
  const seg=[]; pts.forEach((a,i)=>pts.forEach((b,j)=>{ if(j>i&&a.distanceTo(b)<.235) seg.push(a,b); }));
  const lines=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), new THREE.LineBasicMaterial({ color:0x2f2456, transparent:true, opacity:.5, depthWrite:false, blending:add })); lines.renderOrder=2;
  kernel.add(lines); clear(nodes.material); clear(lines.material);
  /* a sphere of energy: pink and lavender currents, dust like a galaxy, two white-hot places */
  const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.40,14), new THREE.ShaderMaterial({ transparent:true, depthWrite:false, vertexShader:`varying vec3 o,n,e; void main(){ o=normalize(position); vec4 v=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-v.xyz); gl_Position=projectionMatrix*v; }`,
    fragmentShader:`varying vec3 o,n,e; ${NOISE}
      void main(){ vec3 m=normalize(n), w=normalize(e); float c=clamp(dot(m,w),0.,1.), f=1.-c; vec3 q=o*2.2; q+=1.1*vec3(N(q+1.),N(q+5.),N(q+9.))-.55;
        float a1=vein(q*1.1,7.), a2=vein(q*2.3+4.,10.), cloud=N(q*1.6+2.), st=spark(o*11.,.62)+spark(o*19.+4.,.7)*.8+spark(o*7.+2.,.72);
        vec3 k=mix(vec3(0.265,0.172,0.620),vec3(0.506,0.376,0.980),cloud); k=mix(k,vec3(0.501,0.389,0.950),smoothstep(.35,.8,N(o*2.6+11.))*.6);
        k+=vec3(0.453,0.360,0.620)*(a1*.50+a2*.36); k+=vec3(0.951,0.897,1.150)*st*.95;
        float h1=pow(max(dot(m,normalize(vec3(0.517,0.460,0.650))),0.),26.), h2=pow(max(dot(m,normalize(vec3(-.74,-.30,.60))),0.),30.); k+=vec3(0.959,0.840,1.100)*(h1*.95+h2*.85);
        k+=mix(vec3(0.592,0.471,1.050),vec3(0.696,0.550,0.980),smoothstep(.5,-.7,m.y))*(pow(f,2.4)*.95)+vec3(0.439,0.380,0.620)*pow(c,3.)*.28;
        gl_FragColor=vec4(k,.93+.07*f);
      }` })); core.renderOrder=.9; kernel.add(core); core.onBeforeRender=(r,sc,cam)=>{ disc.uC.value.setFromMatrixPosition(kernel.matrixWorld).applyMatrix4(cam.matrixWorldInverse); disc.uR.value=.40*core.scale.x*V.setFromMatrixScale(kernel.matrixWorld).x; };
  /* two fine rings held close to the light */
  const arcs=(r,w,hue,phase)=>{ const g=new THREE.TorusGeometry(r,w,8,200), p=g.attributes.position, col=new Float32Array(p.count*3), A=new THREE.Color(hue[0]), B=new THREE.Color(hue[1]), c=new THREE.Color(); for(let i=0;i<p.count;i++){ const k=pow(.5+.5*cos(Math.atan2(p.getY(i),p.getX(i))*1.-phase),1.6); c.copy(A).lerp(B,k).multiplyScalar(.45+1.5*k); col.set([c.r,c.g,c.b],i*3); } g.setAttribute('color',new THREE.BufferAttribute(col,3)); return g; };
  [[.66,.0055,1.25,.35,.4],[.80,.0045,1.75,-.5,2.6]].forEach(([r,w,x,y,o])=>{ const m=new THREE.Mesh(arcs(r,w,[0x896cff,0xe3d2ff],o),new THREE.MeshBasicMaterial({ vertexColors:true, transparent:true, opacity:.9, depthWrite:false, depthTest:!!skin, blending:add })); m.rotation.set(x,y,0); m.renderOrder=2; kernel.add(m); });
  const light=new THREE.PointLight(0xbba8ff, 6, 5, 1.8); /* added to the scene, not the object: hiding a light makes every material recompile */
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({ map:soft, color:new THREE.Color(.42,.20,.80).multiplyScalar(.75), transparent:true, depthWrite:false, blending:add })); glow.renderOrder=1.5; kernel.add(glow); clear(glow.material);
  /* the air around it, faintly lit */
  const air=new THREE.Sprite(new THREE.SpriteMaterial({ map:soft, color:0x7552ff, transparent:true, opacity:.34, depthWrite:false, blending:add })); air.scale.setScalar(5.6); air.renderOrder=-2; if(skin) root.add(skin.root); else body.add(air);
  /* miniature spheres: dark clear glass, lit on the side that faces the core */
  const beadM=new THREE.ShaderMaterial({ transparent:true, uniforms:{ uC:{value:new THREE.Vector3()} }, vertexShader:'varying vec3 n,p; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); p=v.xyz; n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*v; }',
    fragmentShader:`uniform vec3 uC; varying vec3 n,p; void main(){ vec3 m=normalize(n), e=normalize(-p), l=normalize(uC-p); float c=max(dot(m,e),0.), f=pow(1.-c,2.3), s=max(dot(m,l),0.), b=max(dot(refract(-e,m,.75),l),0.);
      vec3 k=mix(vec3(0.068,0.044,0.160),vec3(0.248,0.172,0.550),m.y*.5+.5)+mix(vec3(0.822,0.605,1.700),vec3(0.803,0.550,1.600),s)*f*1.25+vec3(0.667,0.450,1.400)*pow(b,10.)*.8+vec3(1.236,1.141,1.600)*(pow(max(dot(m,normalize(vec3(-.45,.6,.66))),0.),60.)*1.2+pow(max(dot(m,normalize(l+vec3(0.,0.,.9))),0.),40.)*.7);
      gl_FragColor=vec4(k,.72+.28*f);
    }` }); const bead=()=>beadM; const beadSee=(r,sc,cam)=>{ beadM.uniforms.uC.value.setFromMatrixPosition(root.matrixWorld).applyMatrix4(cam.matrixWorldInverse); beadM.uniformsNeedUpdate=true; };

  /* Orbits echo the rings and dots in the BeanOrbit logo. */
  const orbits=new THREE.Group(); if(!skin) root.add(orbits);
  const rings=[[2.05,1.25,.25,0xa48cff],[2.45,1.45,-.5,0x9c86ff],[2.95,1.2,.8,0xc8b9ff]].map(([r,rx,ry,c],k)=>{
    const g=new THREE.Group(); g.rotation.set(rx,ry,0);
    const t=new THREE.Mesh(arcs(r,.0058,[0x8162ff,k==2?0xcbbdff:0xceb8ff],k*1.9+.6), new THREE.MeshBasicMaterial({ vertexColors:true, transparent:true, opacity:.6, depthWrite:false, blending:add })); t.renderOrder=-1; g.add(t);
    const sats=[0,1].map(i=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(i?.045:.1-k*.012,24,16), bead()); m.onBeforeRender=beadSee; g.add(m); return m; });
    orbits.add(g); return { g,t,sats,r,v:.32-.07*k,o:k*2.1 };
  });
  const N=420, dp=new Float32Array(N*3);
  for(let i=0;i<N;i++){ const r=2.3+pow(Math.random(),1.6)*5,a=Math.random()*2*PI; dp[i*3]=cos(a)*r; dp[i*3+1]=(Math.random()-.5)*5; dp[i*3+2]=sin(a)*r; }
  const dg=new THREE.BufferGeometry(); dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
  const dust=new THREE.Points(dg,new THREE.PointsMaterial({ color:0xbba9ff, size:.028, transparent:true, opacity:.8, depthWrite:false })); orbits.add(dust);
  /* a few more tiny spheres drift with the dust */
  [[1.75,.55,.9,.034],[-1.6,-.7,1.1,.05],[-1.95,.35,-.6,.026],[1.5,-.95,.8,.03],[.35,1.5,.7,.024],[2.2,.1,-.9,.042],[-.7,-1.45,.6,.022]].forEach(([x,y,z,q])=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(q,20,14),beadM); m.position.set(x,y,z); m.onBeforeRender=beadSee; dust.add(m); });
  root.traverse(o=>{ if(o!==dust&&o!==air) o.layers.enable(1); });

  return { root, light, update(t,s){
    const o=skin?max(0,(s.open-skin.rest)/(1-skin.rest)):s.open; if(skin) skin.update(t,o,s,root);
    if(R.userData.b){ R.quaternion.copy(R.userData.b); L.quaternion.copy(L.userData.b); } /* the halves' own turn, without the hold below */
    R.position.x=o*1.02; L.position.x=-o*1.02; R.rotation.y=o*.95; L.rotation.y=-o*.95; R.rotation.z=-o*.12; L.rotation.z=-o*.12; if(skin&&s.spin&&!o){ R.quaternion.setFromAxisAngle(skin.axis,-s.spin); L.quaternion.copy(R.quaternion); }
    /* hold: the sphere keeps the angle it had when it left the hero (hold.q), however the body turns; the ring is not held. shown: the angle it is drawn at */
    if(s.hold){ const h=s.hold, C=HC.identity(); R.userData.b=(R.userData.b||new THREE.Quaternion()).copy(R.quaternion); L.userData.b=(L.userData.b||new THREE.Quaternion()).copy(L.quaternion); C.copy(R.quaternion).multiply(HE.setFromEuler(E.set(0,o*.95,-o*.12)).invert()); /* the halves' common turn, without their parting */
      h.shown.slerpQuaternions(HF.copy(root.quaternion).multiply(C),h.q,h.w); /* one angle for the whole sphere; each half only parts or closes beneath it */
      if(h.w>0){ const G=HD.copy(root.quaternion).invert().multiply(h.shown); R.quaternion.copy(G).multiply(HE.setFromEuler(E.set(0,o*.95,-o*.12))); L.quaternion.copy(G).multiply(HE.setFromEuler(E.set(0,-o*.95,-o*.12))); } }
    const k=.52+o*.75, deep=skin?0:.5*(1.2*sm(.03,.49,o)-.30*max(0,o-.6)); kernel.userData.b=deep; kernel.userData.k=k; kernel.userData.q=min(1,max(0,(o-.06)/.22)); /* closed, it rests in the hollow; as the shells part it settles back between their inner rims. Straight back along the line of sight, so its place and size on screen hold */
    kernel.position.copy(root.position).sub(EYE); const far=kernel.position.length(); kernel.position.normalize().applyQuaternion(Q.copy(root.quaternion).invert()).multiplyScalar(deep); kernel.scale.setScalar(k*(1+deep*root.scale.x/far));
    kernel.rotation.set(.2*sin(t*.3),t*.35,0);
    base.forEach(({p,s:z},i)=>{ const w=1+.1*sin(t*1.6+i*1.7)*o; place(nodes,i,p.x*w,p.y*w,p.z*w,z*(1+.5*sin(t*2.2+i))); }); nodes.instanceMatrix.needsUpdate=true;
    lines.material.opacity=.15+.5*o;
    core.scale.setScalar(kernel.userData.p=1+.07*sin(t*2.1));
    light.intensity=(3+10*o)*s.glow; glow.scale.setScalar(1.5+2.1*o); glow.material.opacity=(.35+.4*o)*s.glow;
    orbits.visible=s.orbit>.01; const q=s.orbit;
    orbits.scale.setScalar(.6+.4*q);
    rings.forEach(({t:ring,sats,r,v,o:off})=>{ ring.material.opacity=.55*q; sats.forEach((m,i)=>{ const a=t*v*(i?1.35:1)+off+i*2.6; m.position.set(cos(a)*r,sin(a)*r,0); m.scale.setScalar(max(q,.001)); }); });
    dust.rotation.y=t*.03; dust.material.opacity=.75*q*s.glow;
  }};
}

/* ---------- Six service sculptures ---------- */
const P={ skin:0x46309a, pale:0xd0c7f2, violet:0x7858f0, blue:0x765ddc, ember:0xac96ff }; /* indigo surfaces, lavender highlights */
const roundRect=(w,h,r)=>{ const s=new THREE.Shape(),x=-w/2,y=-h/2; s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.absarc(x+w-r,y+r,r,-PI/2,0); s.lineTo(x+w,y+h-r); s.absarc(x+w-r,y+h-r,r,0,PI/2); s.lineTo(x+r,y+h); s.absarc(x+r,y+h-r,r,PI/2,PI); s.lineTo(x,y+r); s.absarc(x+r,y+r,r,PI,1.5*PI); return s; };
const slab=(w,h,r,d,mat,b=.03)=>new THREE.Mesh(new THREE.ExtrudeGeometry(roundRect(w,h,r),{ depth:d, bevelSize:b, bevelThickness:b, bevelSegments:4, curveSegments:14 }),mat);

function software(){
  const g=new THREE.Group(), geo=new RoundedBoxGeometry(.62,.62,.62,4,.09);
  const m=inst(geo,glossy(0xffffff),27), cols=[P.pale,P.violet,P.blue,P.pale,0xa290e6], cells=[];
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
  [.42,.18].forEach((y,i)=>{ const l=new THREE.Mesh(new THREE.CapsuleGeometry(.055,i?.6:1,6,14),glossy(0x2c1d66)); l.rotation.z=PI/2; l.position.set(i?-.2:0,.3-y,.31); b.add(l); });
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
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(2.25,2.35,.14,80),glossy(0x3a2978)); disc.position.y=-1.05; disc.scale.z=.62; g.add(disc);
  return { g, yaw:.25, pitch:.3, update(t,w){ const k=(t*.28)%1, drop=k<.35?1-pow(1-k/.35,3):k>.9?1-(k-.9)/.1:1; ps[2].position.y=-.95+(1-drop)*1.3+(1-w)*2; ps[2].rotation.y=t; ps.forEach((p,i)=>{ if(i!=2) p.rotation.z=.05*sin(t*1.2+i); }); } };
}
function web(){
  const g=new THREE.Group();
  const win=(w,h,c,bar,blocks)=>{ const k=new THREE.Group(); k.add(slab(w,h,.12,.06,glossy(c)));
    const b=slab(w-.02,.2,.09,.03,glossy(bar),.015); b.position.set(0,h/2-.1,.08); k.add(b);
    [P.ember,0xffffff,0xc5b8ff].forEach((q,i)=>{ const d=new THREE.Mesh(new THREE.SphereGeometry(.04,16,12),glossy(q)); d.position.set(-w/2+.16+i*.13,h/2-.1,.14); k.add(d); });
    blocks.forEach(([x,y,bw,bh,q])=>{ const s=slab(bw,bh,min(bw,bh)*.22,.05,glossy(q),.02); s.position.set(x,y,.1); k.add(s); }); g.add(k); return k; };
  const a=win(2.9,1.95,P.pale,P.skin,[[-.8,.1,1,.85,P.blue],[.55,.36,1.3,.14,P.violet],[.4,.08,1,.14,0xa290e6],[.3,-.18,.8,.14,0xa290e6],[0,-.66,2.5,.3,0xd8cdff]]);
  const b=win(1.6,1.15,0xffffff,P.blue,[[-.42,-.25,.2,.35,P.violet],[-.12,-.15,.2,.55,P.blue],[.18,-.07,.2,.7,P.skin],[.48,-.2,.2,.45,P.ember]]);
  const c=win(.78,1.45,P.skin,P.ember,[[0,.2,.5,.42,P.pale],[0,-.22,.5,.14,0xa290e6],[0,-.48,.5,.14,0xa290e6]]);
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
export const makeServices=()=>[software(),chatbot(),automation(),hiring(),web(),devops()].map((o,i)=>(o.tint=[0x8c6dff,0x9379ff,0x8462ff,0x9c82ff,0x967dff,0x8665ff][i],o));

/* ---------- Voice: three crowns of bars that take on the caller's mood ---------- */
export function makeVoice(){
  const g=new THREE.Group(), N=64, R=3, m=inst(new THREE.CapsuleGeometry(.034,1,5,10),glossy(0xffffff,{ roughness:.25 }),N*R), col=new THREE.Color(), from=new THREE.Color(0x8265ff), to=new THREE.Color(0xeeeaff);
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
      vec3 c=mix(vec3(0.570,0.467,1.000),vec3(0.833,0.789,1.000),smoothstep(.1,.75,vR)); c=mix(c,vec3(1.,.66,.46),step(.9,vR)); c*=.72+.4*smoothstep(-.4,.4,vZ);
      gl_FragColor=vec4(c,uO*smoothstep(.5,.36,d)); }` });
  const pts=new THREE.Points(g,m); pts.frustumCulled=false; let now=0;
  return { g:pts, u, go(i){ if(i===now) return; const k=u.uM.value; const a=A.array,b=B.array; if(k>.5) a.set(b); b.set(targets[i]); A.needsUpdate=B.needsUpdate=true; u.uM.value=0; now=i; } };
}
