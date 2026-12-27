/* P0 — inputkänsla. Endast spelarens avsikt formas här.
   Hästens fysik, gångarter, kurvaturtak och bedömning ändras inte. */
"use strict";
const InputFeel = Object.freeze({
  WALK: Object.freeze({turn:3.0, accel:5.5, brake:9.0, tau:0.12, dead:0.12}),
  /* STYRNINGEN I SADELN (#479, Tobias beslut A 2026-12-27): samma känsla
     som Roblox. Ett enda filter för tangent och pekspak: utslaget går
     exponentiellt mot det spelaren ber om, snabbare in i svängen än ur
     den, och når alltid hela vägen. Talen är Config.MOVEMENT.SteerTauPress
     och SteerTauRelease; paritetsprovet i movement.spec kör båda kedjorna.

     Före beslutet låg här en egen nivå för korta tryck (42 % de första
     0,3 s, D3). Den gjorde att hästen svängde vidare och senare på webben.
     Ett kort tryck blir fortfarande en liten rättning, men för att det är
     kort och inte för att det dämpas. */
  RIDE: Object.freeze({press:0.11, release:0.17, noll:0.004}),
  axis(v,target,dt,tau){
    const t=Math.max(0,Number.isFinite(dt)?dt:0);
    const goal=Number.isFinite(target)?Math.max(-1,Math.min(1,target)):0;
    return v+(goal-v)*(1-Math.exp(-t/tau));
  },
  walk(x,y,dt,state,analog=false){
    let length=Math.hypot(x,y);
    if(analog){
      const dead=this.WALK.dead;
      const strength=length<=dead?0:Math.min(1,(length-dead)/(1-dead));
      if(length>0){x=x/length*strength;y=y/length*strength;}
      else{x=0;y=0;}
    }else if(length>1){x/=length;y/=length;}
    const moving=Math.hypot(x,y)>1e-4;
    // Släppet får aldrig ge en oönskad eftersväng. Farten bromsas separat.
    if(!moving){state.x=0;state.y=0;return {x:0,y:0,strength:0,moving:false};}
    state.x=this.axis(state.x||0,x,dt,this.WALK.tau);
    state.y=this.axis(state.y||0,y,dt,this.WALK.tau);
    return {x:state.x,y:state.y,strength:Math.min(1,Math.hypot(state.x,state.y)),moving:true};
  },
  /* Ett steg av styrfiltret. `raw` är −1…1, `state.v` det filtrerade
     utslaget. Växer utslaget gäller press, annars release — ett byte till
     andra hållet går alltså ur bågen i släppets takt, som i Roblox. */
  ride(raw,dt,state){
    const mal=Number.isFinite(raw)?Math.max(-1,Math.min(1,raw)):0, v=state.v||0;
    state.v=this.axis(v,mal,dt,Math.abs(mal)>Math.abs(v)?this.RIDE.press:this.RIDE.release);
    if(Math.abs(state.v)<this.RIDE.noll)state.v=0;
    return state.v;
  }
});
