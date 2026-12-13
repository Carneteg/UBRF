import assert from "node:assert/strict";
import {pos,sulor,vektor,stod} from "./jack-rorelse.mjs";
const fel=[];
for(const rad of ["skritt","trav","galopp_hoger","galopp_vanster","fyrsprang_hoger","fyrsprang_vanster"]){
  for(const lut of [0,.068,-.068]){
    let max=0, skillnad=0, lyft=Infinity;
    for(let k=0;k<128;k++){
      const fas=k/128, {horn,M}=pos(rad,fas,undefined,lut,true);
      for(const [i,hov] of sulor.entries()){
        const {bar,fri}=stod(rad,fas,i);
        const y=hov.map(j=>vektor(M,...horn.subarray(j*3,j*3+3))[1]);
        if(bar){
          max=Math.max(max,...y.map(Math.abs));
          skillnad=Math.max(skillnad,Math.max(...y)-Math.min(...y));
        }
        if(fri)lyft=Math.min(lyft,...y);
      }
    }
    const radtext=[rad,lut,...[max,skillnad,lyft].map(m=>(1000*m).toFixed(2)+" mm")].join(" · ");
    console.log(radtext);
    if(!(max<.03&&skillnad<.001&&lyft>.02))fel.push(radtext);
  }
}
assert.deepEqual(fel,[],"Höjdfel <30 mm, höjdskillnad över sulan <1 mm, fri hov >20 mm");
