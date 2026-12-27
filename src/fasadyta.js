/* Stallets träpanel ute (#496): en sömlös ruta med åtta bräder.

   Rutan är neutral och medelvärdet är exakt fasadskalens #EDEDED, så väggens
   färg står kvar som hörnfärg. Brädbredden kommer ur site.js. Ådring, kvistar
   och skuggfogens styrka är illustration [antagande] efter IMG_0250 — inget
   foto läses och inga bilder hämtas. Fast hash: samma ruta varje gång. */
"use strict";
const FASADBRADOR=8;
function fasadYta(staende){
  const N=512, B=N/FASADBRADOR, n=N*N, V=new Float32Array(n);
  const c=document.createElement("canvas"); c.width=c.height=N;
  const k=c.getContext("2d"), bild=k.createImageData(N,N);
  const slump=(x,y)=>{
    let a=Math.imul(x+1,1597334677)^Math.imul(y+(staende?977:31),3812015801);
    a=Math.imul(a^(a>>>16),0x7feb352d); a=Math.imul(a^(a>>>15),0x846ca68b);
    return ((a^(a>>>16))>>>0)/2147483648-1;
  };
  const mjuk=t=>t*t*(3-2*t);
  /* a löper längs brädan, b tvärs. Ådringen är lång: 8 knutar på 512. */
  const adring=(a,rad)=>{const u=a/64,i=Math.floor(u),t=mjuk(u-i);
    return slump(i%8,rad)*(1-t)+slump((i+1)%8,rad)*t;};
  let summa=0;
  for(let b=0;b<N;b++){
    const brada=Math.floor(b/B), d=b-brada*B, ton=slump(brada,9001)*5;
    /* Fogen: smal skugga, och en ljusare kant där brädan tar ljus. */
    const fog=d<3?-92:d<5?-34:d<8?10:0;
    for(let a=0;a<N;a++){
      const v=ton+fog+7*adring(a,b>>1)+3*slump(a,b+4000);
      /* Liggande: b räknas uppifrån, så skuggan hamnar under brädan ovanför. */
      V[staende?a*N+b:b*N+a]=v; summa+=v;
    }
  }
  for(let i=0;i<n;i++){
    bild.data[4*i]=bild.data[4*i+1]=bild.data[4*i+2]=V[i]; bild.data[4*i+3]=255;
  }
  /* Ljusa värden når taket 255, så medelvärdet ställs in efter klippningen. */
  let bas=237-summa/n;
  for(let varv=0;varv<6;varv++){
    let s=0; for(let i=0;i<n;i++)s+=Math.min(255,Math.max(0,bas+V[i]));
    bas+=237-s/n;
  }
  for(let i=0;i<n;i++)bild.data[4*i]=bild.data[4*i+1]=bild.data[4*i+2]=bas+V[i];
  k.putImageData(bild,0,0);
  return c;
}
