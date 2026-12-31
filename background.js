import OBR,{K,CH,url,PRESETS,tone,sound,buildLabel,buildCurve,buildShape,buildWall,buildLight,buildEffect} from "./common.js";
const ID="luz-e-sombra/tool";
const STYLE={parede:["#e5533d",false],mao:["#e58f3d",false],vidro:["#6fd3e8",true],porta:["#a8743f",true],janela:["#3f7fd9",true]};
const NAMES={parede:"Parede",mao:"Parede de mão única",vidro:"Vidro (bloqueia passagem, não visão)",porta:"Porta",janela:"Janela"};
const seen={},locks={};let walls=[],preview, role, start, last="", flick=[], queue=Promise.resolve();
const snap=p=>OBR.scene.grid.snapPosition(p,1,true,false);
const snapToken=p=>OBR.scene.grid.snapPosition(p,1,false,true);
const at=(i,t)=>{const a=world(i,i.points[0]),b=world(i,i.points.at(-1));return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}};
function badges(i){const d=i.metadata[K],out=[];
 if(d.locked&&!d.open)out.push(["lock",at(i,d.kind==="porta"?.5:.8),"🔒"]);
 if(d.kind==="porta"&&d.peep&&!d.open)out.push(["eye",at(i,.15),"👁️"]);
 if(d.kind==="janela")out.push(["curtain",at(i,.35),d.curtain?"▥ Abrir":"▥ Fechar"]);
 return out}
async function puff(p,color,size){const dpi=await OBR.scene.grid.getDpi();
 const bits=Array.from({length:10},(_,k)=>buildShape().shapeType("CIRCLE").width(dpi*size).height(dpi*size).position(p)
  .fillColor(color).fillOpacity(.7).strokeOpacity(0).layer("DRAWING").disableHit(true).metadata({["puff"]:k}).build());
 await OBR.scene.local.addItems(bits);
 for(let f=1;f<=12;f++){await OBR.scene.local.updateItems(bits.map(b=>b.id),items=>items.forEach((it,k)=>{
   const a=k*.628+.3,r=dpi*.6*(1-(1-f/12)**3);it.position={x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r};
   it.style.fillOpacity=.7*(1-f/12);it.width=it.height=dpi*size*(1+f/8)}));await new Promise(r=>setTimeout(r,35))}
 await OBR.scene.local.deleteItems(bits.map(b=>b.id))}
const world=(i,p)=>{const a=i.rotation*Math.PI/180,x=p.x*i.scale.x,y=p.y*i.scale.y;
 return{x:i.position.x+x*Math.cos(a)-y*Math.sin(a),y:i.position.y+x*Math.sin(a)+y*Math.cos(a)}};
function dist(p,a,b){const x=b.x-a.x,y=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)}
function leaves(i,o,c,t=1){const a=world(i,i.points[0]),b=world(i,i.points.at(-1)),g=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI,n=Math.hypot(b.x-a.x,b.y-a.y);
 const L=(p,rot,pts,color,w,op=1)=>({p,rot,pts,color,w,op});
 const line=(x,y)=>[{x,y:0},{x:Math.max(x+1,y),y:0}];
 if(i.metadata[K].kind==="porta"){const r=g-95*o,q=Math.max(0,95*o)*Math.PI/180;
  const arc=Array.from({length:13},(_,k)=>({x:n*Math.cos(-q*k/12),y:n*Math.sin(-q*k/12)}));
  const [dk,lt]={ferro:["#2d3139","#9aa1ad"],pedra:["#3f3c36","#8d897e"]}[i.metadata[K].tex]||["#4a2e18","#c08a4c"];
  return[L(a,g,arc,"#f3d9a4",3,Math.min(.6,Math.max(0,o))),L(a,r,line(0,n),dk,18),L(a,r,line(4,n-4),lt,10),L(a,r,line(n*.78,n*.9),"#ffe08a",22)]}
 const h=n/2,l=g-105*o,d=g+180+105*o;
 const fold=rot=>{const len=Math.max(1,h*c),amp=7+5*Math.sin(t*Math.PI);
  return Array.from({length:17},(_,k)=>({x:len*k/16,y:(k%2?amp:-amp)*(k?1:0)+Math.sin(k/3+t*9)*6*Math.sin(t*Math.PI)}))};
 return[L(a,l,line(0,h),"#5b4330",12),L(b,d,line(0,h),"#5b4330",12),L(a,l,line(5,h-5),"#bfe9ff",5),L(b,d,line(5,h-5),"#bfe9ff",5),
  L(a,g,fold(),"#a22c44",12,c>0?1:0),L(b,g+180,fold(),"#a22c44",12,c>0?1:0)]}
async function ring(p,color){const dpi=await OBR.scene.grid.getDpi();
 const c=[0,1,2].map(()=>buildShape().shapeType("CIRCLE").width(1).height(1).position(p).fillOpacity(0).strokeColor(color).strokeWidth(8)
  .layer("DRAWING").disableHit(true).metadata({fx:1}).build());
 await OBR.scene.local.addItems(c);
 for(let f=1;f<=20;f++){await OBR.scene.local.updateItems(c.map(x=>x.id),items=>items.forEach((it,k)=>{const t=Math.max(0,f/20-k*.15)/.7,u=Math.min(1,t);
   it.width=it.height=1+dpi*1.6*(1-(1-u)**3);it.style.strokeOpacity=1-u;it.style.strokeWidth=10*(1-u)+1}));await new Promise(r=>setTimeout(r,30))}
 await OBR.scene.local.deleteItems(c.map(x=>x.id))}
const back=x=>1+2.2*(x-1)**3+1.2*(x-1)**2, smooth=x=>x*x*(3-2*x),
 slam=x=>x<.75?(x/.75)**2:1-Math.sin((x-.75)/.25*Math.PI)*.06;
function shadow(p,r,segs){const f=v=>v.toFixed(1);
 return segs.filter(([a,b])=>dist(p,a,b)<r).slice(0,40).map(([a,b])=>`if(hit(q,vec2(${f(a.x-p.x)},${f(a.y-p.y)}),vec2(${f(b.x-p.x)},${f(b.y-p.y)})))a=0.0;`).join("")}
const SKSL=sh=>`float cr(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
bool hit(vec2 p,vec2 a,vec2 b){return cr(p,a)*cr(p,b)<0.0&&cr(b-a,-a)*cr(b-a,p-a)<0.0;}
uniform vec2 size;uniform float time;uniform vec3 cor;uniform float fx;
half4 main(float2 c){float d=length(c/size-0.5)*2.0;float t=mod(time,1000.0);float k=1.0;
if(fx==1.0)k=0.85+0.1*sin(t*11.0)+0.05*sin(t*27.0);
if(fx==2.0)k=step(-0.7,sin(t*7.0)+sin(t*13.0));
if(fx==3.0)k=0.75+0.25*sin(t*2.0);
float a=pow(max(0.0,1.0-d),1.6)*0.35*k;vec2 q=c-size*0.5;${sh}return half4(cor*a,a);}`;

async function sync(){
 if(!(await OBR.scene.isReady()))return;
 const [all,dpi,me]=[await OBR.scene.items.getItems(),await OBR.scene.grid.getDpi(),await OBR.player.getId()];
 const data=all.filter(i=>i.metadata[K]);
 const sig=JSON.stringify(data.map(i=>[i.id,i.metadata[K],[i.position,i.rotation,i.scale,i.points]]));
 if(sig===last)return; last=sig;
 const old=await OBR.scene.local.getItems(i=>i.metadata[K]);
 const add=[],segs=[],moves=[];walls=segs;flick=[];
 for(const i of data){const d=i.metadata[K];if(!d.kind||!i.points)continue;
  if(d.kind==="parede"||d.kind==="mao"||(d.kind==="porta"&&!d.open)||(d.kind==="janela"&&d.curtain))
   for(let n=1;n<i.points.length;n++)segs.push([world(i,i.points[n-1]),world(i,i.points[n])]);
  if(d.kind!=="porta"&&d.kind!=="janela")continue;
  if(locks[i.id]&&!d.locked)ring(at(i,.5),"#8dff9a").catch(console.error);locks[i.id]=!!d.locked;
  const to=[+!!d.open,+!!d.curtain],from=seen[i.id]||to;seen[i.id]=to;
  const items=leaves(i,...from).map(l=>buildCurve().points(l.pts).position(l.p).rotation(l.rot).strokeColor(l.color)
   .strokeWidth(l.w).strokeOpacity(l.op).tension(0).fillOpacity(0).layer("DRAWING").disableHit(true).metadata({[K]:1}).build());
  add.push(...items); if(String(from)!==String(to))moves.push({i,from,to,ids:items.map(x=>x.id)});
 }
 for(const i of data){const d=i.metadata[K];
  if(d.kind){
   const blocks=d.kind==="parede"||d.kind==="mao"||(d.kind==="porta"&&!d.open)||(d.kind==="janela"&&d.curtain);
   if(blocks&&i.points)add.push(buildWall().points(i.points.map(p=>world(i,p))).doubleSided(d.kind!=="mao").blocking(true).metadata({[K]:1}).build());
  }
  const l=d.light; if(!l||l.off||(l.own&&role!=="GM"&&i.createdUserId!==me))continue;
  const r=l.r*dpi, half=l.angle>=360?360:l.angle;
  const light=buildLight().disableAttachmentBehavior(["VISIBLE"]).position(i.position).rotation(i.rotation).attachedTo(i.id).attenuationRadius(r)
   .sourceRadius(dpi/6).falloff(0.6).innerAngle(half).outerAngle(Math.min(360,half+10))
   .lightType(i.type==="IMAGE"||l.reveal?"PRIMARY":"SECONDARY").metadata({[K]:1}).build();
  add.push(light); if(l.fx==="tremer"||l.fx==="piscar")flick.push({id:light.id,r,fx:l.fx});
  if(!l.own&&l.angle>=360){
   const n=parseInt(l.color.slice(1),16);
   add.push(buildEffect().effectType("STANDALONE").width(r*2).height(r*2).position({x:i.position.x-r,y:i.position.y-r})
    .attachedTo(i.id).layer("DRAWING").disableHit(true).blendMode("SCREEN").sksl(SKSL(shadow(i.position,r,segs))).disableAttachmentBehavior(["ROTATION","SCALE","VISIBLE"])
    .uniforms([{name:"cor",value:{x:(n>>16)/255,y:((n>>8)&255)/255,z:(n&255)/255}},{name:"fx",value:{fixa:0,tremer:1,piscar:2,pulsar:3}[l.fx]}])
    .metadata({[K]:{r}}).build());
  }
 }
 for(const i of data)if(["porta","janela"].includes(i.metadata[K].kind))for(const [,p,icon] of badges(i))
  add.push(buildLabel().plainText(icon).position(p).pointerHeight(0).disableHit(true).metadata({[K]:1}).build());
 if(add.length)await OBR.scene.local.addItems(add);
 if(old.length)await OBR.scene.local.deleteItems(old.map(i=>i.id));
 for(const m of moves)if(m.from[0]!==m.to[0])puff(at(m.i,m.to[0]?.5:.95),m.to[0]?"#ffd27a":"#b7a999",m.to[0]?.14:.1).catch(console.error);
 if(moves.length&&Date.now()-(+localStorage.getItem(K+"modal")||0)>1200)for(const m of moves)
  m.from[0]!==m.to[0]?sound(!!m.to[0]):tone("triangle",300,120,0,.5,.03);
 for(let f=1;f<=30&&moves.length;f++){const t=f/30;
  for(const m of moves){const ease=[m.to[0]>m.from[0]?x=>x<.18?-.06*Math.sin(x/.18*Math.PI):back((x-.18)/.82):slam,smooth];
   const now=leaves(m.i,...m.from.map((v,n)=>v+(m.to[n]-v)*ease[n](t)),m.from[1]!==m.to[1]?t:1);
   await OBR.scene.local.updateItems(m.ids,items=>items.forEach(it=>{const l=now[m.ids.indexOf(it.id)];
    it.rotation=l.rot;it.points=l.pts;it.style.strokeOpacity=l.op}))}
  await new Promise(r=>setTimeout(r,30));}
}
const run=()=>queue=queue.then(sync).catch(e=>{last="";console.error(e)});

async function onAction({data:m,connectionId}){
 if(m.t!=="act"||role!=="GM")return;
 const [item]=await OBR.scene.items.getItems([m.id]); if(!item)return;
 const d=item.metadata[K];if(!d)return;
 const all=[...await OBR.party.getPlayers(),{id:await OBR.player.getId(),connectionId:await OBR.player.getConnectionId(),gm:true}];
 const who=all.find(p=>p.connectionId===connectionId); if(!who)return;
 if(m.op==="pegar"){if(!d.key||!item.visible)return;
  await OBR.scene.items.updateItems([item.id],x=>{x[0].metadata[K].owner=who.id;x[0].visible=false});
  await OBR.broadcast.sendMessage(CH,{t:"res",to:connectionId,msg:"Você pegou: "+d.key,note:true},{destination:"ALL"});
  OBR.notification.show(who.name+" pegou: "+d.key);return}
 const hasKey=d.keyName&&(await OBR.scene.items.getItems(x=>x.metadata[K]?.key===d.keyName&&x.metadata[K].owner===who.id)).length;
 let msg="", patch={};
 if(m.op==="bater"){const t="Toc, toc! Alguém bate na "+(d.kind==="porta"?"porta":"janela")+".";
  await OBR.broadcast.sendMessage(CH,{t:"knock",text:t,p:at(item,.5)},{destination:"ALL"});return}
 if(d.near&&!who.gm){const dpi=await OBR.scene.grid.getDpi(),pts=[world(item,item.points[0]),world(item,item.points.at(-1))];
  const mine=await OBR.scene.items.getItems(x=>x.layer==="CHARACTER"&&x.createdUserId===who.id);
  if(!mine.some(x=>dist(x.position,...pts)<dpi*2))msg="Seu personagem está longe demais."}
 if(!msg&&m.op==="abrir"){
  if(!d.open&&d.locked&&!who.gm){
   if(d.lock==="code"&&m.code===localStorage.getItem(K+item.id))patch={locked:false,open:true};
   else if(d.lock==="key"&&((d.keys||[]).includes(who.id)||hasKey))patch={locked:false,open:true};
   else msg=d.lock==="code"?(OBR.notification.show(who.name+" errou a combinação."),"Combinação errada."):"Você não tem a chave.";
  }else patch={open:!d.open};
 }else if(!msg&&m.op==="cortina")patch={curtain:!d.curtain};
 if(msg&&item.points)await OBR.broadcast.sendMessage(CH,{t:"fx",p:at(item,.5),color:"#ff5a4a"},{destination:"ALL"});
 if(!msg)await OBR.scene.items.updateItems([item.id],x=>{Object.assign(x[0].metadata[K],patch)});
 await OBR.broadcast.sendMessage(CH,{t:"res",to:connectionId,msg,note:!!(m.quick&&msg)},{destination:"ALL"});
}

OBR.onReady(async()=>{
 role=await OBR.player.getRole();
 await OBR.tool.create({id:ID,icons:[{icon:url("icon.svg"),label:"Luz e Sombra"}],defaultMode:ID+"/usar"});
 let timer,held,drag;
 const dragger={
  async onToolDragStart(_,e){clearTimeout(timer);const t=e.target;if(!t||t.layer!=="CHARACTER"||t.locked)return;
   const d=drag={id:t.id,step:t.position,fx:0,off:{x:t.position.x-e.pointerPosition.x,y:t.position.y-e.pointerPosition.y},pos:t.position};
   d.ready=(async()=>{d.io=await OBR.interaction.startItemInteraction(t);
    d.local=(await OBR.scene.local.getItems(i=>i.attachedTo===t.id&&i.metadata[K])).map(i=>({id:i.id,off:{x:i.position.x-t.position.x,y:i.position.y-t.position.y}}))})()},
  async onToolDragMove(_,e){const d=drag;if(!d)return;d.pos={x:e.pointerPosition.x+d.off.x,y:e.pointerPosition.y+d.off.y};await d.ready;
   if(d!==drag)return;d.io[0](x=>{x.position=d.pos});
   if(d.local.length)await OBR.scene.local.updateItems(d.local.map(l=>l.id),items=>items.forEach(it=>{
    const o=d.local.find(l=>l.id===it.id).off;it.position={x:d.pos.x+o.x,y:d.pos.y+o.y}}));
   const dpi=await OBR.scene.grid.getDpi();
   if(Math.hypot(d.pos.x-d.step.x,d.pos.y-d.step.y)>dpi*.7){puff(d.step,"#b7a999",.06).catch(console.error);d.step=d.pos}
   if(Date.now()-d.fx>110){d.fx=Date.now();const glow=d.local.length?await OBR.scene.local.getItems(i=>i.type==="EFFECT"||i.effectType):[];
    const ids=glow.filter(g=>g.attachedTo===d.id).map(g=>g.id);
    if(ids.length)await OBR.scene.local.updateItems(ids,items=>items.forEach(g=>{const r=g.metadata[K].r;g.sksl=SKSL(shadow(d.pos,r,walls))}))}},
  async onToolDragEnd(){const d=drag;drag=null;if(!d)return;await d.ready;const end=await snapToken(d.pos);
   d.io[1]();await OBR.scene.items.updateItems([d.id],x=>{x[0].position=end})},
  async onToolDragCancel(){const d=drag;drag=null;if(d){await d.ready;d.io[1]()}}};
 const stop=()=>clearTimeout(timer);
 const openUI=async(id,view,p)=>{const s=await OBR.viewport.transformPoint(p);
  await OBR.popover.open({id:"luz-porta",url:url("door.html?id="+id+"&view="+view),width:280,height:view==="menu"?400:360,
   anchorReference:"POSITION",anchorPosition:{left:s.x+30,top:s.y},transformOrigin:{horizontal:"LEFT",vertical:"CENTER"}})};
 const find=async p=>{const dpi=await OBR.scene.grid.getDpi();
  const list=await OBR.scene.items.getItems(i=>["porta","janela"].includes(i.metadata[K]?.kind));
  for(const item of list)for(const [part,q] of badges(item))if(Math.hypot(q.x-p.x,q.y-p.y)<dpi/4)return{item,part};
  const near=list.map(i=>[dist(p,at(i,0),at(i,1)),i]).sort((a,b)=>a[0]-b[0])[0];
  if(near&&near[0]<dpi/3)return{item:near[1],part:"body"}};
 const act=(id,op)=>OBR.broadcast.sendMessage(CH,{t:"act",id,op,quick:true},{destination:"ALL"});
 await OBR.tool.createMode({id:ID+"/usar",icons:[{icon:url("i-usar.svg"),label:"Usar e mover",filter:{activeTools:[ID]}}],
  preventDrag:{target:[{key:"layer",value:"CHARACTER"}]},
  onToolDown(_,e){stop();held=false;const p=e.pointerPosition;
   timer=setTimeout(async()=>{const h=await find(p);if(h){held=true;await openUI(h.item.id,"menu",p)}},450)},
  onToolUp:stop,
  async onToolClick(_,e){stop();if(held)return;const p=e.pointerPosition,dpi=await OBR.scene.grid.getDpi();
   const [chave]=await OBR.scene.items.getItems(i=>i.visible&&i.metadata[K]?.key&&Math.hypot(i.position.x-p.x,i.position.y-p.y)<dpi/2);
   if(chave)return void await act(chave.id,"pegar");
   const h=await find(p);if(!h)return;
   if(h.part==="lock")await openUI(h.item.id,"lock",p);
   else if(h.part==="eye")await openUI(h.item.id,"peek",p);
   else if(h.part==="curtain")await act(h.item.id,"cortina")},
  async onToolDoubleClick(_,e){stop();const h=await find(e.pointerPosition);if(!h||h.part!=="body")return;
   const d=h.item.metadata[K];
   if(!d.open&&d.locked&&role!=="GM")await openUI(h.item.id,"lock",e.pointerPosition);else await act(h.item.id,"abrir")},
  ...dragger});
 const MOVE="rodeo.owlbear.tool/move";
 await OBR.tool.createMode({id:ID+"/andar",icons:[{icon:url("i-mover.svg"),label:"Mover com visão ao vivo",filter:{activeTools:[MOVE]}}],
  preventDrag:{target:[{key:"layer",value:"CHARACTER"}]},...dragger});
 const auto=t=>{if(t===MOVE)OBR.tool.activateMode(MOVE,ID+"/andar").catch(console.error)};
 OBR.tool.onToolChange(auto);OBR.tool.getActiveTool().then(auto);
 for(const kind of Object.keys(STYLE))await OBR.tool.createMode({id:ID+"/"+kind,
  icons:[{icon:url("i-"+kind+".svg"),label:NAMES[kind],filter:{activeTools:[ID],roles:["GM"]}}],
  async onToolDragStart(_,e){start=await snap(e.pointerPosition);
   preview=buildCurve().points([start,start]).tension(0).strokeColor(STYLE[kind][0]).strokeWidth(10).strokeDash([20,15]).fillOpacity(0).disableHit(true).build();
   await OBR.scene.local.addItems([preview])},
  async onToolDragMove(_,e){if(preview)await OBR.scene.local.updateItems([preview.id],x=>{x[0].points=[start,e.pointerPosition]})},
  async onToolDragEnd(_,e){
   if(preview)await OBR.scene.local.deleteItems([preview.id]);preview=null;
   const end=await snap(e.pointerPosition); if(!start||Math.hypot(end.x-start.x,end.y-start.y)<5)return;
   const [color,visible]=STYLE[kind];
   await OBR.scene.items.addItems([buildCurve().points([start,end]).tension(0).strokeColor(color).strokeWidth(10).strokeOpacity(kind==="porta"||kind==="janela"?0.2:1).fillOpacity(0)
    .layer("DRAWING").visible(visible).name(NAMES[kind]).metadata({[K]:{kind,open:false,curtain:false,lock:"none",locked:false}}).build()]);
  }});
 const gmMode=(id,label,h)=>OBR.tool.createMode({id:ID+"/"+id,icons:[{icon:url("i-"+id+".svg"),label,filter:{activeTools:[ID],roles:["GM"]}}],...h});
 const wall=(a,b)=>buildCurve().points([a,b]).tension(0).strokeColor(STYLE.parede[0]).strokeWidth(10).fillOpacity(0).layer("DRAWING")
  .visible(false).name("Parede").metadata({[K]:{kind:"parede"}}).build();
 const nearest=async p=>{const dpi=await OBR.scene.grid.getDpi();const list=await OBR.scene.items.getItems(i=>i.metadata[K]?.kind);
  let best,bd=dpi/4;for(const i of list){const d=dist(p,world(i,i.points[0]),world(i,i.points.at(-1)));if(d<bd){bd=d;best=i}}return best};
 let last_,grab;
 await gmMode("seq","Paredes em sequência (duplo clique termina)",{
  async onToolClick(_,e){const p=await snap(e.pointerPosition);
   if(last_&&Math.hypot(p.x-last_.x,p.y-last_.y)>5)await OBR.scene.items.addItems([wall(last_,p)]);last_=p},
  onToolDoubleClick(){last_=null},onDeactivate(){last_=null}});
 await gmMode("sala","Sala retangular",{
  async onToolDragStart(_,e){start=await snap(e.pointerPosition)},
  async onToolDragEnd(_,e){const c=await snap(e.pointerPosition);if(!start||c.x===start.x||c.y===start.y)return;
   const q=[start,{x:c.x,y:start.y},c,{x:start.x,y:c.y}];await OBR.scene.items.addItems(q.map((p,n)=>wall(p,q[(n+1)%4])))}});
 await gmMode("mover","Mover ponta de parede",{
  async onToolDragStart(_,e){const p=e.pointerPosition,dpi=await OBR.scene.grid.getDpi();grab={p,list:(await OBR.scene.items.getItems(i=>i.metadata[K]?.kind))
   .filter(i=>i.points.some(v=>{const w=world(i,v);return Math.hypot(w.x-p.x,w.y-p.y)<dpi/4}))}},
  async onToolDragEnd(_,e){if(!grab?.list.length)return;const to=await snap(e.pointerPosition),dpi=await OBR.scene.grid.getDpi(),from=grab.p;
   await OBR.scene.items.updateItems(grab.list.map(i=>i.id),items=>items.forEach(i=>{
    i.points=i.points.map(v=>{const w=world(i,v);return Math.hypot(w.x-from.x,w.y-from.y)<dpi/4?to:w});
    i.position={x:0,y:0};i.rotation=0;i.scale={x:1,y:1}}));grab=null}});
 await gmMode("borracha","Apagar parede, porta ou janela",{async onToolClick(_,e){const i=await nearest(e.pointerPosition);
  if(i)await OBR.scene.items.deleteItems([i.id])}});
 await OBR.tool.createMode({id:ID+"/luz",icons:[{icon:url("i-luz.svg"),label:"Colocar luz",filter:{activeTools:[ID],roles:["GM"]}}],
  async onToolClick(_,e){
   let l=PRESETS.tocha; try{l=JSON.parse(localStorage.getItem(K))||l}catch{}
   await OBR.scene.items.addItems([buildShape().shapeType("CIRCLE").width(40).height(40).position(e.pointerPosition)
    .fillColor(l.color).layer("PROP").visible(false).name("Luz: "+l.nome).metadata({[K]:{light:l}}).build()]);
  }});
 OBR.broadcast.onMessage(CH,e=>{const m=e.data;if(m.t==="fx")ring(m.p,m.color).catch(console.error);
  else if(m.t==="knock"){ring(m.p,"#ffe08a").catch(console.error);tone("sine",180,70,0,.15,.5);tone("sine",180,70,.25,.15,.5);OBR.notification.show(m.text)}
  else if(m.t==="res"){if(m.note)OBR.player.getConnectionId().then(c=>{if(c===m.to)OBR.notification.show(m.msg)})}else onAction(e)});
 OBR.scene.items.onChange(run);
 OBR.scene.onReadyChange(()=>{last="";run()}); run();
 setInterval(()=>{if(!flick.length)return;
  OBR.scene.local.updateItems(flick.map(f=>f.id),items=>{for(const it of items){const f=flick.find(f=>f.id===it.id);
   const t=Date.now()/1000,n=f.r%7;it.attenuationRadius=f.r*(f.fx==="piscar"?(Math.sin(t*7+n)+Math.sin(t*13)<-.7?.15:1):1+.035*Math.sin(t*9+n)+.02*Math.sin(t*23))}}).catch(()=>{})},100);
});
