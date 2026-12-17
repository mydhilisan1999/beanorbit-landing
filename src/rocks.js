/* Asteroids: seven different bodies, struck, cratered and weathered in real geometry, with a baked surface for the fine grain.
   Violet light reaches them from the lower left, electric blue from the right. */
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const { abs, cos, sin, sqrt, exp, floor, min, max, PI } = Math, mix=(a,b,k)=>a+(b-a)*k;

const hash=(x,y,z)=>{ let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647); h=Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967295; };
const noise=(x,y,z)=>{ const X=floor(x),Y=floor(y),Z=floor(z); let a=x-X,b=y-Y,c=z-Z; a=a*a*(3-2*a); b=b*b*(3-2*b); c=c*c*(3-2*c);
  return mix(mix(mix(hash(X,Y,Z),hash(X+1,Y,Z),a),mix(hash(X,Y+1,Z),hash(X+1,Y+1,Z),a),b),mix(mix(hash(X,Y,Z+1),hash(X+1,Y,Z+1),a),mix(hash(X,Y+1,Z+1),hash(X+1,Y+1,Z+1),a),b),c); };

/* the space each kind of rock has always taken up: the new shapes fill exactly the same boxes */
const BOX=[[-1.291,-.887,-1.103,1.148,.773,1.260],[-1.076,-.757,-1.245,1.199,.874,1.079],[-.725,-.666,-.698,1.035,.659,.697],[-.858,-.552,-.708,.792,.874,.933],[-.652,-.734,-1.055,.750,.677,.750]];

const ball=d=>{ const g=new THREE.IcosahedronGeometry(1,d); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return mergeVertices(g,1e-4); };
/* seed, stretch, how many faces are struck off, how many craters, how rough */
const KIND=[[11,[1.25,.92,1],11,17,1],[47,[1,1,1.05],15,12,1],[83,[1.5,.86,.95],10,15,1.1],[131,[1.05,1,1],8,20,.8],[197,[1.65,.80,.9],12,13,1.1],[263,[1,.95,1.15],17,10,1.2],[331,[1.2,1.05,.95],9,18,.9]];
const body=(base,kind,box)=>{ const [seed,st,cuts,holes,rough]=KIND[kind], g=base.clone(), p=g.attributes.position, n=p.count, ao=new Float32Array(n); let z=seed*7919; const r=()=>{ z=(z*16807)%2147483647; return z/2147483647; };
  const dir=()=>{ const y=2*r()-1,h=sqrt(1-y*y),a=r()*2*PI; return [cos(a)*h,y,sin(a)*h]; };
  const F=Array.from({length:cuts},()=>[...dir(),.64+.22*r()]), C=Array.from({length:holes+34},(_,i)=>{ const a=i<2?.32+.14*r():i<holes?.11+.13*r()*r():.04+.05*r(); return [...dir(),a,a*(.36+.16*r())]; });
  const lo=[9,9,9],hi=[-9,-9,-9];
  for(let i=0;i<n;i++){ const x=p.getX(i),y=p.getY(i),q=p.getZ(i); let m=1+(noise(x*1.5+seed,y*1.5,q*1.5)-.5)*.62;
    /* struck faces, with a soft break at each edge */
    for(const f of F){ const d=(x*f[0]+y*f[1]+q*f[2])*m-f[3]; if(d>0) m-=d*.90/max(.25,x*f[0]+y*f[1]+q*f[2]); }
    /* ridges and broken ground */
    let w=.17,s=2.1,e=0; for(let o=0;o<5;o++){ e+=w*(1-abs(2*noise(x*s+o*9+seed,y*s,q*s+o*5)-1)-.5); w*=.46; s*=2.15; } m+=e*rough*.60;
    let sh=0; for(const c of C){ const t=x*c[0]+y*c[1]+q*c[2]; if(t<.6) continue; const a=sqrt(max(0,2-2*t))/c[3]*(1+(noise(x*7+c[3]*90,y*7,q*7)-.5)*.34); if(a>1.8) continue; if(a<1){ const k=1-a*a; m-=c[4]*k*(.75+.25*k); sh+=k*.85; } m+=c[4]*.24*exp(-((a-1.05)*(a-1.05))/.045); }
    ao[i]=max(.12,1-sh)*(.62+.38*min(1,max(0,e*5+.6))); const P=[x*m*st[0],y*m*st[1],q*m*st[2]]; for(let k=0;k<3;k++){ if(P[k]<lo[k]) lo[k]=P[k]; if(P[k]>hi[k]) hi[k]=P[k]; } p.setXYZ(i,...P); }
  for(let i=0;i<n;i++){ const P=[p.getX(i),p.getY(i),p.getZ(i)]; for(let k=0;k<3;k++) P[k]=box[k]+(P[k]-lo[k])/(hi[k]-lo[k])*(box[k+3]-box[k]); p.setXYZ(i,...P); }
  g.setAttribute('aO',new THREE.BufferAttribute(ao,1)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; };

export function makeRocks({ mat, small, url }){
  let done; const ready=new Promise(r=>done=r), tex=url?new THREE.TextureLoader().load(url,done,undefined,done):null; if(tex){ tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.anisotropy=4; } else done();
  const big=ball(small?26:46), little=ball(small?10:16), made=new Map();
  const stone=(near,farther,gain=1)=>mat(`varying vec3 vN,vP,vO; varying float vA,vH; uniform sampler2D uM; uniform mat3 normalMatrix;
    void main(){ vec3 g=normalize(vN), a=pow(abs(g),vec3(4.)); a/=a.x+a.y+a.z; vec3 o=vO+vH*7.;
      vec3 tx=texture2D(uM,o.zy*.42).rgb, ty=texture2D(uM,o.xz*.42+.3).rgb, tz=texture2D(uM,o.xy*.42+.6).rgb, sx=texture2D(uM,o.zy*1.45+.2).rgb, sy=texture2D(uM,o.xz*1.45+.5).rgb, sz=texture2D(uM,o.xy*1.45+.8).rgb;
      vec2 nx=(tx.rg-.5)*.95+(sx.rg-.5)*.95, ny=(ty.rg-.5)*.95+(sy.rg-.5)*.95, nz=(tz.rg-.5)*.95+(sz.rg-.5)*.95; float cav=dot(vec3(tx.b,ty.b,tz.b),a)*.55+dot(vec3(sx.b,sy.b,sz.b),a)*.45;
      vec3 n=normalize(normalMatrix*(g+vec3(0.,nx.y,nx.x)*a.x+vec3(ny.x,0.,ny.y)*a.y+vec3(nz.x,nz.y,0.)*a.z)), N=normalize(normalMatrix*g), e=normalize(-vP);
      float c=clamp(dot(N,e),0.,1.), pit=smoothstep(.16,.74,cav), shade=vA*mix(.48,1.,pit), rim=pow(1.-c,1.5), j=(vH-.5)*.5;
      vec3 Lv=normalize(vec3(-.80,-.42+j,.16)), Lb=normalize(vec3(.84,.36-j,.12)), Lt=normalize(vec3(-.12,.84,.42)); float v=max(dot(n,Lv),0.), b=max(dot(n,Lb),0.), t=max(dot(n,Lt),0.);
      /* dark stone under a cool sky, then the two coloured lights, then their glint along sharp edges */
      vec3 alb=mix(vec3(0.524,0.499,0.620),vec3(0.998,0.976,1.080),pit); vec3 k=vec3(0.020,0.017,0.034)*(.5+shade)+alb*vec3(0.388,0.364,0.480)*pow(t,2.6)*shade*(.35+.65*smoothstep(.95,.35,c));
      k+=alb*(vec3(0.383,0.240,0.840)*(v*v*v*.62+v*rim*1.40)+vec3(0.449,0.349,0.860)*(b*b*b*.24+b*rim*1.25))*shade;
      float gv=pow(max(dot(n,normalize(Lv+e)),0.),16.), gb=pow(max(dot(n,normalize(Lb+e)),0.),16.); k+=(vec3(0.560,0.420,1.000)*gv+vec3(0.713,0.617,1.120)*gb)*shade*shade*.85;
      float far=smoothstep(${farther.toFixed(1)},${near.toFixed(1)},-vP.z); gl_FragColor=vec4(k*${gain.toFixed(2)},far*uO); }`,{ uM:{value:tex} },{ depthWrite:true },
    `attribute float aO; varying vec3 vN,vP,vO; varying float vA,vH; void main(){ vO=position; vN=normal; vA=aO; vec3 w=modelMatrix[3].xyz; vH=fract(sin(length(modelMatrix[0].xyz)*91.7)*437.5); vec4 v=modelViewMatrix*vec4(position,1.); vP=v.xyz; gl_Position=projectionMatrix*v; }`);
  /* shape: which of the seven. as: which of the old rocks it stands in for. large: close enough to need every crater */
  return { ready, stone, shape(kind,as,large){ const id=[kind,as,large].join(); if(!made.has(id)) made.set(id,body(large?big:little,kind%7,BOX[as])); return made.get(id); } };
}
