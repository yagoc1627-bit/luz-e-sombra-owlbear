import OBR from "https://cdn.jsdelivr.net/npm/@owlbear-rodeo/sdk@3.1.0/+esm";
export * from "https://cdn.jsdelivr.net/npm/@owlbear-rodeo/sdk@3.1.0/+esm";
export default OBR;
export const K="luz-e-sombra/data", CH="luz-e-sombra/msg";
export const url=p=>new URL(p,location.href).href;
export const PRESETS={
 tocha:{nome:"Tocha",r:8,angle:360,color:"#ff8a2a",fx:"tremer"},
 lanterna:{nome:"Lanterna lateral",r:12,angle:60,color:"#fff1c4",fx:"fixa"},
 vela:{nome:"Vela",r:3,angle:360,color:"#ffb347",fx:"tremer"},
 defeito:{nome:"Lâmpada com defeito",r:7,angle:360,color:"#cfe8ff",fx:"piscar"},
 magia:{nome:"Luz mágica",r:6,angle:360,color:"#8b6cff",fx:"pulsar"},
 escuro:{nome:"Visão no escuro",r:12,angle:360,color:"#8fa3b8",fx:"fixa",own:true}
};
let ac;
export function tone(type,f1,f2,at,dur,vol){try{ac??=new AudioContext();ac.resume();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;
 o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur)}catch{}}
export function sound(open){if(open){tone("square",900,300,0,.06,.05);tone("sawtooth",70,170,.3,1.1,.05)}
 else{tone("sawtooth",160,80,0,.9,.04);tone("sine",110,35,1.05,.35,.4)}}
