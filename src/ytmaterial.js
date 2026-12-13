/* Egna sömlösa spelmaterial till den fristående webbversionen.
   Källor och gränser i docs/ACTIVE-GATE.md. Färger från byggnadskorten via
   V3D_FOTO. Skarvar, struktur och slitage är illustration [ASSUMPTION].
   Ingen avläsning av foton, inga externa bildanrop eller slump i spelet. */
function egenYta(fil){
  if(typeof V3D_FOTO==="undefined"||typeof document==="undefined")return null;
  const id=Object.keys(V3D_FOTO).find(k=>V3D_FOTO[k].fil===fil);
  if(!id)return null;
  const F=V3D_FOTO[id], c=document.createElement("canvas");
  const w=c.width=id==="ridsand"||id==="sockel"?512:256;
  const h=c.height=id==="sockel"?64:id==="panel"?128:256;
  const k=c.getContext("2d"), bild=k.createImageData(w,h);
  const bas=[1,3,5].map(i=>parseInt(F.kort.slice(i,i+2),16));
  // Samma värde vid samma texel även när ett rum byts eller GL startar om.
  function brus(x,y){
    let a=Math.imul(x+711,1597334677)^Math.imul(y+57,3812015801);
    a=Math.imul(a^(a>>>16),0x7feb352d);
    a=Math.imul(a^(a>>>15),0x846ca68b);
    return ((a^(a>>>16))>>>0)/4294967296-.5;
  }
  const frak=a=>a-Math.floor(a), mjuk=a=>a*a*(3-2*a);
  const kant=a=>Math.min(frak(a),1-frak(a));
  const mix=(a,b,t)=>a+(b-a)*t;
  function falt(u,v,n,m){
    const x=Math.floor(u*n), y=Math.floor(v*m);
    const hamta=(i,j)=>brus((x+i+n)%n,(y+j+m)%m);
    const t=mjuk(frak(u*n));
    return mix(mix(hamta(0,0),hamta(1,0),t),mix(hamta(0,1),hamta(1,1),t),mjuk(frak(v*m)));
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h,i=(x+w*y)*4;
    const g=brus(x,y), grov=falt(u,v,8,8), fin=falt(u,v,56,48);
    let ljus=g*8+grov*5+fin*3, varm=0;
    if(id==="ridsand"){
      // Packad jord med både finkornigt och grövre strö.
      ljus=56*g+32*fin+15*grov+14*falt(u,v,123,91);
      if(g>.477)ljus+=44;
      varm=fin*11+grov*6;
    }else if(id==="marksten"){
      const rad=Math.floor(v*4), a=u*4+(rad%2)*.5;
      const d=Math.min(kant(a)*2,kant(v*4));
      // Kompensera mörka fogar så stenens medelton följer kortet.
      ljus=8+21*g+13*fin+7*grov+brus(Math.floor(a)%4,rad)*18;
      if(d<.035)ljus-=32;
      else if(d<.08)ljus+=frak(v*4)<.5?11:-8;
    }else if(id==="galv"){
      ljus=14*g+17*fin+30*falt(u,v,26,10)+11*Math.cos(2*Math.PI*u);
    }else if(id==="takplat"||id==="ridhusfasad"){
      const a=frak((id==="takplat"?v:u)*12);
      ljus+=a<.2?14:a<.28?-20:a<.41?-9:0;
    }else if(id==="sockel"){
      const nott=falt(u,v,45,12)+.52*fin+.18*g;
      ljus+=12*falt(u,v,6,40);
      if(nott>.52-.16*Math.pow(v,3)){ljus+=75;varm=23;}
    }else if(id==="inneBetong"||id==="innePlast"){
      ljus+=id==="innePlast"?g*12:grov*8;
    }else{
      const lod=id==="boxpanel"||id==="parlspont";
      const a=lod?v:u, b=lod?u:v;
      const j=b*(id==="panel"?2:id==="sarg"?6:7);
      const fibrer=falt(a,b+grov*.009,6,96);
      ljus+=12*fibrer+8*falt(a,b,11,45)+brus(Math.floor(j),7)*8;
      if(id!=="limtra"){
        if(kant(j)<.02)ljus-=id==="sarg"?19:32;
        else if(frak(j)<.05)ljus+=10;
      }
    }
    bild.data[i]=bas[0]+ljus+varm;
    bild.data[i+1]=bas[1]+ljus;
    bild.data[i+2]=bas[2]+ljus-varm;
    bild.data[i+3]=255;
  }
  k.putImageData(bild,0,0);
  return c;
}
