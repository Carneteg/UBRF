/* Markens ytor ute (#493): sömlösa rutor målade ur MARKYTOR (src/site.js).

   Färgen är tabellens; medelfärgen över rutan är exakt den. Kornen, spåren
   och tuvorna är illustration [antagande] efter fotona som tabellen anger —
   inget foto läses och inga bilder hämtas. Allt räknas ur en fast hash, så
   samma ruta blir lika varje gång. */
"use strict";
function markYta(typ){
  const Y=MARKYTOR[typ], N=typ==="aker"||typ==="asfalt"||typ==="betong"?256:512;
  const c=document.createElement("canvas"); c.width=c.height=N;
  const k=c.getContext("2d"), bild=k.createImageData(N,N), n=N*N;
  let fro=0;
  /* Mjukt brus med gx × gy knutar över rutan, −1..1. Periodiskt: höger
     kant möter vänster och övre möter nedre. */
  function falt(gx,gy){
    fro++;
    const g=new Float32Array(gx*gy), ut=new Float32Array(n);
    for(let i=0;i<g.length;i++){
      let a=Math.imul(i+1,1597334677)^Math.imul(fro+typ.length*31,3812015801);
      a=Math.imul(a^(a>>>16),0x7feb352d); a=Math.imul(a^(a>>>15),0x846ca68b);
      g[i]=((a^(a>>>16))>>>0)/2147483648-1;
    }
    const mjuk=t=>t*t*(3-2*t);
    const x0=new Int32Array(N),x1=new Int32Array(N),tx=new Float32Array(N);
    for(let x=0;x<N;x++){const u=x*gx/N,f=Math.floor(u);x0[x]=f;x1[x]=(f+1)%gx;tx[x]=mjuk(u-f);}
    for(let y=0;y<N;y++){
      const v=y*gy/N,f=Math.floor(v),r0=f*gx,r1=((f+1)%gy)*gx,ty=mjuk(v-f);
      for(let x=0;x<N;x++){
        const a=g[r0+x0[x]]*(1-tx[x])+g[r0+x1[x]]*tx[x], b=g[r1+x0[x]]*(1-tx[x])+g[r1+x1[x]]*tx[x];
        ut[y*N+x]=a*(1-ty)+b*ty;
      }
    }
    return ut;
  }
  /* Släpljus över ett höjdfält: sluttningen mot ljuset blir ljusare. */
  const slap=(h,i)=>h[i]-h[(i%N===N-1)?i-N+1:i+1]+h[i]-h[(i+N)%n];
  const R=new Float32Array(n), G=new Float32Array(n), B=new Float32Array(n);
  const satt=(i,l,varm,gron)=>{R[i]=l+varm;G[i]=l+varm*.35+gron;B[i]=l-varm;};
  const korn=falt(N,N), stor=falt(5,5);
  if(typ==="sand"){
    /* Grovt korn och trampade gropar, ungefär 20 cm, efter hovar. */
    const grop=falt(20,20), fin=falt(74,74);
    for(let i=0;i<n;i++){
      const h=grop[i]<-.28?-30*(-.28-grop[i]):0;
      satt(i,9*korn[i]+7*fin[i]+5*stor[i]+h+52*slap(grop,i)+16*slap(fin,i),2+2*fin[i],0);
    }
  }else if(typ==="grus"){
    /* Krossten på packad botten, med stenfattiga stråk. */
    const sten=falt(150,150), fin=falt(260,260), flack=falt(11,11);
    for(let i=0;i<n;i++){
      const tat=.12+.30*flack[i], s=sten[i]>tat?22+34*(sten[i]-tat):0;
      satt(i,9*korn[i]+10*fin[i]+9*stor[i]-10*flack[i]+s+20*slap(sten,i),1.5*flack[i],0);
    }
  }else if(typ==="gras"){
    /* Torra strån åt två håll och gröna tuvor emellan. */
    const a=falt(170,46), b=falt(52,190), tuva=falt(17,17), fin=falt(230,230);
    for(let i=0;i<n;i++){
      const g=tuva[i]+.5*stor[i]+.35*fin[i], gron=Math.max(-1,Math.min(1,g*1.6));
      const stra=Math.max(a[i],b[i]);
      satt(i,30*stra+12*fin[i]+8*korn[i]-5*gron,0,0);
      R[i]-=10*gron; G[i]-=gron; B[i]-=2*gron;   // tuvan grönare, strået gulare
    }
  }else if(typ==="aker"){
    /* Stubbrader i en riktning. */
    const rad=falt(3,64), strek=falt(20,128);
    for(let i=0;i<n;i++)satt(i,16*rad[i]+12*strek[i]+8*korn[i]+6*stor[i],5*rad[i],0);
  }else{
    const fin=falt(96,96), s=typ==="asfalt"?1:.55;
    for(let i=0;i<n;i++)satt(i,s*(13*korn[i]+7*fin[i]+7*stor[i]),0,0);
  }
  /* Medelfärgen ska vara tabellens, oavsett vad strukturen gör. */
  [R,G,B].forEach((kanal,j)=>{
    let summa=0; for(let i=0;i<n;i++)summa+=kanal[i];
    const bas=parseInt(Y.farg.slice(1+2*j,3+2*j),16)-summa/n;
    for(let i=0;i<n;i++)bild.data[4*i+j]=bas+kanal[i];
  });
  for(let i=0;i<n;i++)bild.data[4*i+3]=255;
  k.putImageData(bild,0,0);
  return c;
}
