/* HÄSTMODELL UR GLB — riggad och animerad (2026-12-06, bara med ?realism=1).

   Spelets egna hästar byggs av svepta delar (scen3d.js). Den här filen
   läser i stället en färdig modell: en GLB med ett skelett och en
   animation, inbakad av tools/build.py i window.MODELL_DATA (base64).
   Första modellen är Blackrock Jack, gjord med Tripo3D (se
   assets/modeller/KALLOR.tsv); inget i den är verifierat mot Jack.

   Skinningen görs på processorn: varje bildruta räknas skelettets
   matriser ur animationen, och varje hörn flyttas med sina (högst fyra)
   ben. Resultatet laddas upp i samma slags nät som GL.rita redan ritar —
   skuggaren, ljuset och ljuskartan är alltså oförändrade. 7 000 hörn
   gånger fyra ben är litet arbete; görs det ofta blir det en uppgift för
   skuggaren (planens Batch 4.4), inte nu.

   Läsaren är medvetet smal: bara det modellen använder (en mesh, en
   primitiv med index, en skin, linjär interpolation av translation och
   rotation, buffertar utan glesa accessorer). Allt annat ger ett fel i
   stället för en tyst felritning. */

const GLB_KOMP={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array};
const GLB_ANTAL={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const GLB_CACHE={};

/* Base64 → {json, bin}. */
function glbAvkoda(b64){
  const s=atob(b64), u=new Uint8Array(s.length);
  for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  const dv=new DataView(u.buffer);
  if(dv.getUint32(0,true)!==0x46546C67||dv.getUint32(4,true)!==2)throw new Error("GLB: fel huvud");
  const n=dv.getUint32(12,true);
  const json=JSON.parse(new TextDecoder().decode(u.subarray(20,20+n)));
  const p=20+n, bn=dv.getUint32(p,true);
  return {json, bin:u.subarray(p+8,p+8+bn)};
}

/* En accessor som typad array (kopierad, så att stride och justering inte
   spelar roll). Normaliserade heltal blir 0..1. */
function glbAccessor(g,i){
  const a=g.json.accessors[i];
  if(a.sparse)throw new Error("GLB: glesa accessorer stöds inte");
  const bv=g.json.bufferViews[a.bufferView], T=GLB_KOMP[a.componentType], k=GLB_ANTAL[a.type];
  const el=T.BYTES_PER_ELEMENT, steg=bv.byteStride||k*el;
  const start=g.bin.byteOffset+(bv.byteOffset||0)+(a.byteOffset||0);
  const ut=new T(a.count*k), dv=new DataView(g.bin.buffer);
  const las={1:(o)=>T===Int8Array?dv.getInt8(o):dv.getUint8(o),
    2:(o)=>T===Int16Array?dv.getInt16(o,true):dv.getUint16(o,true),
    4:(o)=>T===Float32Array?dv.getFloat32(o,true):dv.getUint32(o,true)}[el];
  for(let n=0;n<a.count;n++)for(let c=0;c<k;c++)ut[n*k+c]=las(start+n*steg+c*el);
  if(a.normalized&&T!==Float32Array){
    const max=T===Uint8Array?255:T===Uint16Array?65535:T===Int8Array?127:32767, f=new Float32Array(ut.length);
    for(let n=0;n<ut.length;n++)f[n]=Math.max(ut[n]/max,-1);
    return f;
  }
  return ut;
}

/* ── Matriser, kolumnordning som M4 ────────────────────────────── */
function glbTRS(t,r,s,ut){
  const [x,y,z,w]=r, m=ut||new Float32Array(16);
  m[0]=(1-2*(y*y+z*z))*s[0]; m[1]=2*(x*y+z*w)*s[0];     m[2]=2*(x*z-y*w)*s[0];     m[3]=0;
  m[4]=2*(x*y-z*w)*s[1];     m[5]=(1-2*(x*x+z*z))*s[1]; m[6]=2*(y*z+x*w)*s[1];     m[7]=0;
  m[8]=2*(x*z+y*w)*s[2];     m[9]=2*(y*z-x*w)*s[2];     m[10]=(1-2*(x*x+y*y))*s[2]; m[11]=0;
  m[12]=t[0]; m[13]=t[1]; m[14]=t[2]; m[15]=1;
  return m;
}
function glbMul(a,b,ut){
  const m=ut||new Float32Array(16);
  for(let c=0;c<4;c++)for(let r=0;r<4;r++)
    m[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];
  return m;
}

/* Modellen, läst en gång och cachad. null om den inte finns i bygget. */
function glbLas(namn){
  if(GLB_CACHE[namn]!==undefined)return GLB_CACHE[namn];
  const data=typeof window!=="undefined"&&window.MODELL_DATA;
  if(!data||!data[namn]){GLB_CACHE[namn]=null;return null;}
  const g=glbAvkoda(data[namn]), J=g.json;
  if(J.meshes.length!==1||J.meshes[0].primitives.length!==1||!J.skins||J.skins.length!==1)
    throw new Error("GLB: läsaren tar en mesh med en primitiv och en skin");
  const pr=J.meshes[0].primitives[0], at=pr.attributes;
  const uv=glbAccessor(g,at.TEXCOORD_0);
  /* glTF har v = 0 överst i bilden; motorn laddar upp bilderna rättvända
     (UNPACK_FLIP_Y), där v = 0 är nederkanten. */
  for(let i=1;i<uv.length;i+=2)uv[i]=1-uv[i];
  const skin=J.skins[0];
  const m={namn,
    pos:glbAccessor(g,at.POSITION), nor:glbAccessor(g,at.NORMAL), uv,
    led:glbAccessor(g,at.JOINTS_0), vikt:glbAccessor(g,at.WEIGHTS_0),
    idx:glbAccessor(g,pr.indices),
    ibm:glbAccessor(g,skin.inverseBindMatrices), leder:skin.joints,
    noder:J.nodes.map(n=>({t:n.translation||[0,0,0], r:n.rotation||[0,0,0,1], s:n.scale||[1,1,1], barn:n.children||[]})),
    anim:[], langd:0, textur:(J.extras&&J.extras.ubrf&&J.extras.ubrf.textur)||null};
  m.antal=m.pos.length/3;
  const forald=new Int32Array(J.nodes.length).fill(-1);
  m.noder.forEach((n,i)=>n.barn.forEach(b=>{forald[b]=i;}));
  /* Ordning där en förälder alltid räknas före sina barn. */
  const ordning=[], besok=i=>{ordning.push(i); m.noder[i].barn.forEach(besok);};
  forald.forEach((f,i)=>{if(f<0)besok(i);});
  m.forald=forald; m.ordning=ordning;
  for(const an of (J.animations||[])){
    const kan=an.channels.map(c=>{
      const s=an.samplers[c.sampler];
      if((s.interpolation||"LINEAR")!=="LINEAR")throw new Error("GLB: bara linjär interpolation");
      if(c.target.path!=="translation"&&c.target.path!=="rotation"&&c.target.path!=="scale")throw new Error("GLB: okänd kanal "+c.target.path);
      const tider=glbAccessor(g,s.input);
      m.langd=Math.max(m.langd,tider[tider.length-1]);
      return {nod:c.target.node, vag:c.target.path, tider, varden:glbAccessor(g,s.output)};
    });
    m.anim.push({namn:an.name, kan});
  }
  m.ut={p:new Float32Array(m.pos.length), n:new Float32Array(m.nor.length)};
  m.varld=m.noder.map(()=>new Float32Array(16));
  m.ledM=m.leder.map(()=>new Float32Array(16));
  GLB_CACHE[namn]=m;
  return m;
}

/* Ett värde ur en kanal vid tiden t (linjärt; rotation normaliserad nlerp,
   som räcker för de täta nycklarna i en färdig animation). */
function glbProv(k,t){
  const T=k.tider, n=T.length, d=k.vag==="rotation"?4:3;
  if(t<=T[0]||n===1)return Array.from(k.varden.subarray(0,d));
  if(t>=T[n-1])return Array.from(k.varden.subarray((n-1)*d,n*d));
  let i=1; while(T[i]<t)i++;
  const a=(t-T[i-1])/(T[i]-T[i-1]), A=(i-1)*d, B=i*d, ut=[];
  let tecken=1;
  if(d===4){let dot=0;for(let c=0;c<4;c++)dot+=k.varden[A+c]*k.varden[B+c]; if(dot<0)tecken=-1;}
  for(let c=0;c<d;c++)ut.push(k.varden[A+c]*(1-a)+tecken*k.varden[B+c]*a);
  if(d===4){const l=Math.hypot(...ut)||1;for(let c=0;c<4;c++)ut[c]/=l;}
  return ut;
}

/* Blandning a→b med vikten w (rotation: nlerp på kortaste vägen). */
function glbBlanda(a,b,w){
  if(w>=1)return b; if(w<=0)return a;
  let tecken=1;
  if(a.length===4&&a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0)tecken=-1;
  const ut=a.map((v,c)=>v*(1-w)+tecken*b[c]*w);
  if(a.length===4){const l=Math.hypot(...ut)||1;for(let c=0;c<4;c++)ut[c]/=l;}
  return ut;
}
/* Skelettets världsmatriser vid tiden t i animation nr `ai` (null = vila,
   alltså nodernas egna värden — bindningsposen för den här modellen).
   `w` (0..1, standard 1) blandar från vilan till animationen, så att en
   häst kan gå över från att stå till att gå utan hopp i benen. */
function glbPose(m,t,ai,w){
  if(w===undefined)w=1;
  const trs=m.noder.map(n=>({t:n.t,r:n.r,s:n.s}));
  const an=ai==null?null:m.anim[ai];
  if(an&&w>0){
    const tt=m.langd>0?((t%m.langd)+m.langd)%m.langd:0;
    for(const k of an.kan){
      const n=trs[k.nod], v=glbProv(k,tt);
      if(k.vag==="translation")n.t=glbBlanda(n.t,v,w);
      else if(k.vag==="rotation")n.r=glbBlanda(n.r,v,w);
      else n.s=glbBlanda(n.s,v,w);
    }
  }
  const lok=new Float32Array(16);
  for(const i of m.ordning){
    glbTRS(trs[i].t,trs[i].r,trs[i].s,lok);
    if(m.forald[i]<0)m.varld[i].set(lok); else glbMul(m.varld[m.forald[i]],lok,m.varld[i]);
  }
  for(let j=0;j<m.leder.length;j++)glbMul(m.varld[m.leder[j]],m.ibm.subarray(j*16,j*16+16),m.ledM[j]);
  return m.ledM;
}

/* Skinnar alla hörn till m.ut.p / m.ut.n. */
function glbSkinna(m,t,ai,w){
  if(w===undefined)w=1;
  const L=glbPose(m,t,ai,w), P=m.pos, N=m.nor, J=m.led, W=m.vikt, op=m.ut.p, on=m.ut.n;
  const M=new Float32Array(16);
  let minY=Infinity;
  for(let v=0;v<m.antal;v++){
    M.fill(0);
    for(let k=0;k<4;k++){
      const w=W[v*4+k]; if(!w)continue;
      const l=L[J[v*4+k]];
      for(let c=0;c<16;c++)M[c]+=w*l[c];
    }
    const x=P[v*3],y=P[v*3+1],z=P[v*3+2];
    op[v*3]  =M[0]*x+M[4]*y+M[8]*z+M[12];
    op[v*3+1]=M[1]*x+M[5]*y+M[9]*z+M[13];
    op[v*3+2]=M[2]*x+M[6]*y+M[10]*z+M[14];
    if(op[v*3+1]<minY)minY=op[v*3+1];
    const a=N[v*3],b=N[v*3+1],c=N[v*3+2];
    const nx=M[0]*a+M[4]*b+M[8]*c, ny=M[1]*a+M[5]*b+M[9]*c, nz=M[2]*a+M[6]*b+M[10]*c;
    const l=Math.hypot(nx,ny,nz)||1;
    on[v*3]=nx/l; on[v*3+1]=ny/l; on[v*3+2]=nz/l;
  }
  /* Lägsta punkten i posen. I skritt står alltid minst en hov i marken,
     så den som ritar lyfter posen med -minY (animationen sjunker annars
     upp till 6 cm genom golvet). */
  m.minY=minY; m.skinT=t; m.skinA=ai; m.skinW=w;
  return m.ut;
}

/* Ritar modellen i pose t med matrisen `modell`. Nätet skapas första
   gången; posen skinnas bara om den inte redan är skinnad för t, och
   laddas upp bara när den ändrats sedan förra uppladdningen. */
function glbRita(m,t,ai,modell,opt,w){
  const gl=GL.gl;
  if(w===undefined)w=1;
  if(m.skinT!==t||m.skinA!==ai||m.skinW!==w)glbSkinna(m,t,ai,w);
  if(!m.nat){
    const buf=(data,dyn)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
      gl.bufferData(gl.ARRAY_BUFFER,data,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);return b;};
    const stor=m.antal>65535, ib=gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,stor?new Uint32Array(m.idx):new Uint16Array(m.idx),gl.STATIC_DRAW);
    m.nat={p:buf(m.ut.p,true), n:buf(m.ut.n,true), c:buf(new Float32Array(m.antal*3).fill(1),false),
      u:buf(m.uv,false), i:ib, antal:m.idx.length, stor};
    m.uppT=t; m.uppA=ai; m.uppW=w;
  }else if(m.uppT!==t||m.uppA!==ai||m.uppW!==w){
    gl.bindBuffer(gl.ARRAY_BUFFER,m.nat.p); gl.bufferSubData(gl.ARRAY_BUFFER,0,m.ut.p);
    gl.bindBuffer(gl.ARRAY_BUFFER,m.nat.n); gl.bufferSubData(gl.ARRAY_BUFFER,0,m.ut.n);
    m.uppT=t; m.uppA=ai; m.uppW=w;
  }
  GL.rita(m.nat,modell,opt);
}
