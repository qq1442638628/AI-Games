// 玩法：输入、判定、大家的反应、指挥、结算
{
const $=id=>document.getElementById(id), T=THREE, M=Music, S=Stage;
const calmFx=matchMedia('(prefers-reduced-motion: reduce)').matches, touch=matchMedia('(pointer:coarse)').matches;
if (touch) document.body.classList.add('touch');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)), rnd=Math.random;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('orch.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('orch.'+k,JSON.stringify(v))}catch{}}};

// ---------- 场景 ----------
let R; try { R=new T.WebGLRenderer({canvas:$('view'),antialias:true}); } catch(e){ $('go').textContent='这个浏览器打不开 3D 画面，请换一个'; throw e; }
R.outputEncoding=T.sRGBEncoding; R.shadowMap.enabled=true; R.shadowMap.type=T.PCFSoftShadowMap; R.setPixelRatio(Math.min(devicePixelRatio||1,touch?1.5:2));
const scene=new T.Scene(); scene.background=new T.Color('#2a0a0f').convertSRGBToLinear();
const cam=new T.PerspectiveCamera(68,1,.03,60); cam.rotation.order='YXZ'; scene.add(cam);
const hall=S.build(scene), held=S.held(); cam.add(held.tb,held.vio,held.cym,held.baton);
const floorY=(x,z)=>{ if(z>4.6) return z<7?-1.1*(z-4.6)/2.4:-1.1+Math.max(0,z-8)*.11; const r=Math.hypot(x,z); if(r<.72) return .24; return z<.9&&r>7.5?.6:z<.7&&r>5.55?.3:0; };
const ORCH=[], stands=[], loose=[];
const rows=[[2.9,['vn','vn','vn','vc','vc','vc'],1.2],[4.6,['vn','vn','vn','vn','vn','vc','vc','vc'],1.22],[6.45,['fl','fl','fl','me','fl','hn','hn','hn'],1.05],[8.6,['timp','hn','hn','hn'],.5]];
let seat;
rows.forEach(([r,ks,sp],ri)=>ks.forEach((k,i)=>{
  const a=(i/(ks.length-1)*2-1)*sp, x=Math.sin(a)*r, z=-Math.cos(a)*r, y=floorY(x,z), yaw=Math.atan2(-x,-z);
  if (k!=='timp') { const s=S.sheet(); s.position.set(x+Math.sin(yaw)*.85,0,z+Math.cos(yaw)*.85); s.position.y=floorY(s.position.x,s.position.z); s.rotation.y=yaw; if(k==='me') s.scale.y=.82; scene.add(s); stands.push({g:s,x:s.position.x,z:s.position.z,yaw,down:false,fall:0,ax:0}); }
  if (k==='me') { seat={x,z,yaw}; return; }
  const n=ORCH.length, p=S.person({kind:k,skin:S.skins[n*3%5],hair:n*7%4,hc:S.cols[(n*5+ri)%6],stand:k==='timp'?.38:0});
  p.g.position.set(x,y,z); p.g.rotation.y=yaw; scene.add(p.g);
  if (k==='timp') hall.timp.position.set(x+Math.sin(yaw)*.72,y,z+Math.cos(yaw)*.72), hall.timp.rotation.y=yaw;
  ORCH.push(Object.assign(p,{x,z,y,yaw,a:0,uy:0,hy:0,hp:0,lag:.6+rnd()*.9,jump:0,vj:0,ph:rnd()*.12,bald:false}));
}));
const CO=Object.assign(S.person({kind:'cond',skin:S.skins[0],hair:3,hc:'#d9d4cc',stand:.42,cond:true}),{x:0,z:0,y:.24,yaw:Math.PI,a:0,uy:0,hy:0,hp:0,lag:1.6,jump:0,vj:0,bald:false,mode:'podium',t:0}); scene.add(CO.g);
const timp={x:hall.timp.position.x,z:hall.timp.position.z};

// ---------- 状态 ----------
const P={x:seat.x,z:seat.z,y:floorY(seat.x,seat.z),yaw:wrap(seat.yaw+Math.PI),pitch:-.02,sit:true,h:1.32,bob:0,speed:0,kick:0};
const G={mode:'menu',beat:0,from:0,ni:0,t:0,rage:0,stares:0,kind:store.get('kind','tb'),blast:false,note:0,good:0,wrong:0,noise:0,stands:0,tempo:1,baton:false,crowd:0,stolen:0,extra:0,hot:0};
const keys={}, joy={x:0,y:0};
const TASK=[['wrong','吹错一个音'],['pause','在全场静默时出声'],['stare','让全团停下来瞪你'],['fuel','被瞪着还继续捣乱'],['stand','撞翻 5 个谱架'],['wig','贴近吹飞一顶假发'],['timp','偷敲定音鼓'],['baton','抢走指挥棒'],['podium','站上指挥台'],['aisle','走进观众席']];
let done={}; const NAMES={tb:'长号',vio:'小提琴',cym:'大镲'};
const list=()=>$('list').querySelector('ul').innerHTML=TASK.map(([k,t])=>`<li class="${done[k]?'ok':''}">${t}</li>`).join('');
let sayT=0; const say=(t,d=1.8)=>{ $('say').textContent=t; $('say').style.opacity=1; sayT=d; };
const task=k=>{ if(done[k]||G.mode==='menu') return; done[k]=1; list(); M.fx.pop(); say('捣乱成功：'+TASK.find(x=>x[0]===k)[1]); };
const playing=()=>G.mode==='play', live=()=>['play','count','stare','free','walkoff'].includes(G.mode);
const secAt=b=>{ let s=M.sections[0]; for(const q of M.sections) if(b>=q.b) s=q; return s; };
let part=[]; const setPart=()=>{ part=(G.kind==='cym'?M.partCym:M.partMel).map(n=>({...n})); };

function pickKind(k){ G.kind=k; store.set('kind',k); M.off(); held.tb.visible=k==='tb'; held.vio.visible=k==='vio'; held.cym.visible=k==='cym'; setPart();
  $('pick').innerHTML=[['tb','长号','声音最大'],['vio','小提琴','锯木头专用'],['cym','大镲','一下全醒']].map(([i,n,d])=>`<button data-k="${i}" aria-pressed="${i===k}">${n}<small>${d}</small></button>`).join(''); }
pickKind(G.kind);

function begin(){ M.init(); M.hush(false); Object.assign(G,{mode:'count',cs:0,beat:0,from:0,ni:0,t:0,rage:0,stares:0,good:0,wrong:0,noise:0,stands:0,baton:false,extra:0,hot:0});
  done={}; list(); setPart(); held.baton.visible=false; CO.baton.visible=true; CO.g.visible=true; Object.assign(CO,{x:0,z:0,mode:'podium',a:0});
  Object.assign(P,{x:seat.x,z:seat.z,yaw:wrap(seat.yaw+Math.PI),pitch:-.02,sit:true});
  for(const s of stands){ s.down=false; s.fall=0; s.g.rotation.set(0,s.yaw,0); } loose.splice(0).forEach(l=>scene.remove(l.m));
  for(const m of [...ORCH,CO]){ m.a=0; m.bald=false; m.wig.visible=true; }
  $('menu').hidden=$('end').hidden=true; $('hud').hidden=false; resize(); lock(); hint('先听着，轮到你再出声'); }
const lock=()=>{ if(touch) return; try{ const p=$('view').requestPointerLock?.(); p?.catch?.(()=>{}); }catch{} };

function finish(kind){
  M.off(); G.blast=false; G.mode='end'; document.exitPointerLock?.();
  const n=Object.keys(done).length, tot=part.length, acc=G.good/tot;
  const [t,p]= kind==='walkoff' ? ['《指挥愤然离场，罪魁仍在台上》','三次停演之后，指挥摔门而去。观众表示：比音乐会好看。']
    : acc>=.7&&G.wrong<4&&G.noise<1 ? ['《教科书般的演出》','全场起立。你居然忍住了，这比捣乱难得多。']
    : n>=7 ? ['《贝多芬听了想再聋一次》','我们不确定这算音乐会还是事故现场，但门票已经加价。']
    : n>=3 ? [`《一把${NAMES[G.kind]}毁掉的夜晚》`,'乐团坚持演完了全曲，这是当晚唯一值得敬佩的事。']
    : G.noise+G.wrong>0 ? ['《大体上是欢乐颂》','似乎有人走神了几次。观众礼貌地假装没听见。']
    : ['《乐团里有一位沉默的人》','全场演完，他一个音也没出。没有人知道他是谁。'];
  $('eT').textContent=t; $('eP').textContent=p;
  $('stats').innerHTML=[[G.good+'/'+tot,'奏对的音'],[G.stares,'全团停演瞪你'],[n+'/'+TASK.length,'捣乱清单']].map(([a,b])=>`<div><b>${a}</b>${b}</div>`).join('');
  $('end').hidden=false; $('again').focus();
  if(kind==='walkoff'||n>=5) M.fx.boo(); else M.fx.clap();
}

// ---------- 出声与反应 ----------
const quiet=()=>playing()?secAt(G.beat).q:1.4;
function noise(s,x=P.x,z=P.z){ // s 是响度；离得近、音乐越轻，反应越大
  const q=quiet(); G.hot=2;
  for(const m of ORCH) m.a=Math.min(1.35,m.a+s*q*1.25/(1+((m.x-x)**2+(m.z-z)**2)/11));
  CO.a=Math.min(1.35,CO.a+s*q*.6); G.crowd=Math.min(1.1,G.crowd+s*q*.35);
  if(playing()) { G.rage+=s*q*.16; if(secAt(G.beat).q>=3){ task('pause'); for(const m of ORCH) m.a=Math.max(m.a,1); CO.a=1.2; G.rage+=s*.45; if(rnd()<.6) M.fx.gasp(); } }
  if(G.mode==='stare'&&s>.12) { task('fuel'); if(G.extra<4){ G.extra+=s*1.5; G.t+=s*1.5; } }
}
function press(n){
  if(!live()||(P.sit===false&&G.mode==='end')) return; G.note=n; P.kick=1;
  let want=null;
  if(playing()) want=part.find(p=>!p.hit&&Math.abs(p.b-G.beat)<.42&&(G.kind==='cym'||Math.abs(p.n)===n))||part.find(p=>!p.hit&&G.beat>=p.b&&G.beat<p.b+p.d-.2&&(G.kind==='cym'||Math.abs(p.n)===n));
  const m=M.midi(want?want.n||1:n); M.on(G.kind,G.kind==='vio'?m+12:m-12,false);
  if(want){ want.hit=1; G.good++; mark(true); return; }
  if(playing()){ G.wrong++; task('wrong'); mark(false); noise(.42); } else noise(.3);
}
const release=n=>{ if(G.note===n){ G.note=0; if(!G.blast) M.off(); } };
let crashT=0;
function blastOn(){ if(!live()||G.blast) return; G.blast=true; crashT=.24; P.kick=1; M.on(G.kind,G.kind==='vio'?84:40,true); if(playing()){G.noise++;} noise(.6); wigs(); }
function blastOff(){ if(!G.blast) return; G.blast=false; M.off(); }
const front=()=>[-Math.sin(P.yaw),-Math.cos(P.yaw)];
function wigs(){ const [fx,fz]=front(); for(const m of [...ORCH,CO]){ const dx=m.x-P.x,dz=m.z-P.z,d=Math.hypot(dx,dz); if(d<1.5&&m.g.visible&&(dx*fx+dz*fz)/d>.72){ m.vj=2.6; m.a=1.35; if(!m.bald){ m.bald=true; m.wig.visible=false; const w=m.wig.clone(); w.visible=true; m.wig.getWorldPosition(w.position); m.wig.getWorldQuaternion(w.quaternion); toss(w,fx*2.5,3.6,fz*2.5); task('wig'); } } } }
function toss(m,vx,vy,vz){ scene.add(m); loose.push({m,vx,vy,vz,s:[rnd()*8-4,rnd()*8-4,rnd()*8-4],rest:false}); if(loose.length>70) scene.remove(loose.shift().m); }
function knock(s){ if(s.down) return; s.down=true; s.ax=Math.atan2(s.x-P.x,s.z-P.z); G.stands++; M.fx.clatter(); noise(.4); for(let i=0;i<4;i++){ const p=S.paper(); p.position.set(s.x,floorY(s.x,s.z)+1,s.z); toss(p,rnd()*3-1.5,1.5+rnd()*2,rnd()*3-1.5); } if(G.stands>=5) task('stand'); }

// ---------- 互动 ----------
const near=(o,r)=>Math.hypot(o.x-P.x,o.z-P.z)<r;
function action(){
  if(!live()) return null;
  if(G.mode!=='walkoff'&&CO.g.visible&&near(CO,1.5)) { if(!G.baton&&CO.mode==='podium'&&G.mode!=='stare') return ['抢走指挥棒',steal]; if(G.baton) return ['把指挥棒还给指挥',()=>giveBack(false)]; }
  if(near(timp,1.75)) return ['敲定音鼓',()=>{ M.fx.drum(); P.kick=1; noise(.55); task('timp'); }];
  if(!P.sit&&near(seat,1.1)) return ['坐回座位',()=>{ P.sit=true; P.x=seat.x; P.z=seat.z; }];
  const s=stands.find(s=>!s.down&&near(s,1.25)); if(s&&!P.sit) return ['推倒谱架',()=>knock(s)];
  return null;
}
function steal(){ G.baton=true; G.stolen=0; held.baton.visible=true; CO.baton.visible=false; CO.mode='chase'; CO.t=0; CO.a=1.35; for(const m of ORCH) m.a=Math.max(m.a,.9); M.fx.gasp(); task('baton'); say('走得越快，音乐越快！',2.6); }
function giveBack(caught){ G.baton=false; held.baton.visible=false; CO.baton.visible=true; CO.mode='return'; say(caught?'指挥棒被抢回去了':'指挥一把夺了回去'); M.fx.tap(); }
const act=()=>{ const a=action(); a?.[1](); };
function stare(){ G.mode='stare'; G.stares++; G.t=3.6; G.extra=0; G.crowd=1.1; M.hush(true); if(!G.blast) M.off(); for(const m of ORCH) m.a=1.3; CO.a=1.35; task('stare'); setTimeout(M.fx.cough,1700); say(['……','…………','指挥受够了'][G.stares-1]||'……',3); if(G.baton) giveBack(true); }

// ---------- 输入 ----------
addEventListener('keydown',e=>{ if(e.repeat||!$('menu').hidden||!$('end').hidden) return; const c=e.code; keys[c]=1; const d=/^(Digit|Numpad)([1-7])$/.exec(c); if(d) press(+d[2]); if(c==='Space'){ e.preventDefault(); document.activeElement?.blur?.(); blastOn(); } if(c==='KeyE') act(); if(c==='KeyQ') swap(); });
addEventListener('keyup',e=>{ keys[e.code]=0; const d=/^(Digit|Numpad)([1-7])$/.exec(e.code); if(d) release(+d[2]); if(e.code==='Space') blastOff(); });
addEventListener('blur',()=>{ for(const k in keys) keys[k]=0; blastOff(); M.off(); });
const swap=()=>{ const o=['tb','vio','cym']; blastOff(); pickKind(o[(o.indexOf(G.kind)+1)%3]); hint('换成'+NAMES[G.kind]); };
const hint=t=>say(G.kind==='cym'?'大镲：看到 × 就按任意数字':t,1.8);
const look=(dx,dy,k)=>{ P.yaw=wrap(P.yaw-dx*k); P.pitch=clamp(P.pitch-dy*k,-1.2,1.1); };
const V=$('view'); let drag=null;
V.addEventListener('pointerdown',e=>{ if(!live()) return; if(e.pointerType==='mouse'){ if(document.pointerLockElement===V){ if(e.button===0) blastOn(); return; } lock(); } drag={id:e.pointerId,x:e.clientX,y:e.clientY}; });
addEventListener('pointermove',e=>{ if(document.pointerLockElement===V){ look(e.movementX,e.movementY,.0023); return; } if(drag&&drag.id===e.pointerId){ look(e.clientX-drag.x,e.clientY-drag.y,.0055); drag.x=e.clientX; drag.y=e.clientY; } });
const up=e=>{ if(drag?.id===e.pointerId) drag=null; if(e.pointerType==='mouse') blastOff(); }; addEventListener('pointerup',up); addEventListener('pointercancel',up);
V.addEventListener('contextmenu',e=>e.preventDefault());
$('keys').innerHTML=[1,2,3,4,5,6,7].map(n=>`<button data-n="${n}">${n}</button>`).join('');
$('keys').querySelectorAll('button').forEach(b=>{ const n=+b.dataset.n; b.addEventListener('pointerdown',e=>{ e.preventDefault(); b.setPointerCapture?.(e.pointerId); press(n); }); for(const k of['pointerup','pointercancel']) b.addEventListener(k,()=>release(n)); });
$('tBlast').addEventListener('pointerdown',e=>{ e.preventDefault(); $('tBlast').setPointerCapture?.(e.pointerId); blastOn(); }); for(const k of['pointerup','pointercancel']) $('tBlast').addEventListener(k,blastOff);
$('tAct').addEventListener('click',act); $('tSwap').addEventListener('click',()=>live()&&swap());
for(const n of['gesturestart','contextmenu']) document.addEventListener(n,e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ blastOff(); M.off(); } else if(G.mode!=='menu') M.init(); });
{ const J=$('joy'), k=J.firstElementChild, mv=e=>{ const r=J.getBoundingClientRect(); let x=(e.clientX-r.left-58)/46,y=(e.clientY-r.top-58)/46; const l=Math.max(1,Math.hypot(x,y)); joy.x=x/l; joy.y=y/l; k.style.transform=`translate(${joy.x*36}px,${joy.y*36}px)`; }; let on=false;
  J.addEventListener('pointerdown',e=>{ on=true; J.setPointerCapture(e.pointerId); mv(e); }); J.addEventListener('pointermove',e=>on&&mv(e)); for(const n of['pointerup','pointercancel']) J.addEventListener(n,()=>{ on=false; joy.x=joy.y=0; k.style.transform=''; }); }
$('pick').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) pickKind(b.dataset.k); });
$('go').addEventListener('click',begin); $('again').addEventListener('click',begin);
$('free').addEventListener('click',()=>{ $('end').hidden=true; G.mode='free'; M.hush(true); lock(); say('音乐停了，你还在台上'); });
$('btnList').addEventListener('click',()=>$('list').classList.toggle('shut'));

// ---------- 乐谱条 ----------
const sc=$('strip'), sx=sc.getContext('2d'); let flash=0, flashOk=true; const mark=ok=>{ flash=1; flashOk=ok; };
function strip(dt){
  const w=sc.clientWidth,h=58,r=Math.min(2,devicePixelRatio||1); if(sc.width!==(w*r|0)){ sc.width=w*r|0; sc.height=h*r; } sx.setTransform(r,0,0,r,0,0); sx.clearRect(0,0,w,h);
  const k=clamp(w/13,42,64), px=Math.min(w*.24,190), X=b=>px+(b-G.beat)*k; sx.textAlign='center'; sx.textBaseline='middle';
  for(const s of M.sections){ if(s.q>=3){ sx.fillStyle='#a3182b'; sx.fillRect(X(s.b),6,s.len*k,h-12); sx.fillStyle='#fff6df'; sx.font='700 16px "Noto Sans SC",sans-serif'; sx.fillText('全场静默，别动',X(s.b+s.len/2),h/2); } }
  let p=0; const gap=(a,b)=>{ if(b-a<1.9) return; for(const s of M.sections){ const x0=Math.max(a,s.b),x1=Math.min(b,s.b+s.len); if(x1-x0<1.9||s.q>=3) continue; const L=Math.max(0,X(x0)+4),Q=Math.min(w,X(x1)-4); if(Q-L<30) continue; sx.fillStyle='#ecdcb6'; sx.fillRect(L,16,Q-L,h-32); if(Q-L>110){ sx.fillStyle='#6b4a3a'; sx.font='14px "Noto Sans SC",sans-serif'; sx.fillText(playing()||G.mode==='count'?'休止，听别人演':'',(L+Q)/2,h/2); } } };
  for(const n of part){ gap(p,n.b); p=n.b+n.d; const x=X(n.b); if(x<-60||x>w+40) continue;
    sx.fillStyle=n.hit?'#e0b23c':'#2a0d10'; sx.globalAlpha=!n.hit&&n.b+n.d<G.beat?.25:1; if(n.d>1) sx.fillRect(x,h/2-2,(n.d-.45)*k,4);
    sx.beginPath(); sx.arc(x,h/2,n.d<1?14:17,0,7); sx.fill(); sx.fillStyle=n.hit?'#2a0d10':'#fff6df'; sx.font='700 20px "Noto Sans SC",sans-serif'; sx.fillText(G.kind==='cym'?'×':Math.abs(n.n),x,h/2+1); if(n.n<0){ sx.beginPath(); sx.arc(x,h/2+13,2,0,7); sx.fill(); } sx.globalAlpha=1; }
  gap(p,M.total);
  flash=Math.max(0,flash-dt*4); sx.strokeStyle='#a3182b'; sx.lineWidth=3; sx.beginPath(); sx.moveTo(px,0); sx.lineTo(px,h); sx.stroke();
  if(flash){ sx.strokeStyle=flashOk?'#e0b23c':'#a3182b'; sx.lineWidth=5; sx.globalAlpha=flash; sx.beginPath(); sx.arc(px,h/2,20+(1-flash)*14,0,7); sx.stroke(); sx.globalAlpha=1; }
}

// ---------- 每帧 ----------
function bound(o,stage){ if(o.z>4.6){ if(stage<=4.6&&Math.abs(o.x)>1.2) o.z=4.6; else { o.x=clamp(o.x,-1.2,1.2); o.z=Math.min(o.z,22.5); } } if(o.z<=4.6){ o.x=clamp(o.x,-9,9); const r=Math.hypot(o.x,o.z); if(o.z<0&&r>9.9){ o.x*=9.9/r; o.z*=9.9/r; } } }
function walk(dt){
  let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y, s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x; const l=Math.hypot(f,s);
  if(l>.15&&P.sit){ P.sit=false; noise(.1); }
  let v=0; if(l>.15&&!P.sit){ v=(keys.ShiftLeft||keys.ShiftRight||Math.hypot(joy.x,joy.y)>.95?4.4:2.5)*Math.min(1,l); f/=l; s/=l; const [fx,fz]=front(), oz=P.z; P.x+=(fx*f-fz*s)*v*dt; P.z+=(fz*f+fx*s)*v*dt;
    for(const m of [...ORCH,CO]){ if(!m.g.visible) continue; const dx=P.x-m.x,dz=P.z-m.z,d=Math.hypot(dx,dz)||.01; if(d<.5){ P.x=m.x+dx/d*.5; P.z=m.z+dz/d*.5; if(m.a<.8){ m.a=1; m.vj=1.2; } } }
    { const dx=P.x-timp.x,dz=P.z-timp.z,d=Math.hypot(dx,dz)||.01; if(d<.85){ P.x=timp.x+dx/d*.85; P.z=timp.z+dz/d*.85; } }
    for(const q of stands) if(!q.down&&near(q,.42)) knock(q);
    bound(P,oz); P.bob+=v*dt*3.1; }
  P.speed+=(v-P.speed)*Math.min(1,dt*6); P.y+=(floorY(P.x,P.z)-P.y)*Math.min(1,dt*10); P.h+=((P.sit?1.32:1.66)-P.h)*Math.min(1,dt*7);
  if(!P.sit){ for(const m of ORCH) if(near(m,2.6)) m.a=Math.max(m.a,Math.min(.5,m.a+dt*.9)); if(playing()){ CO.a=Math.max(CO.a,Math.min(.6,CO.a+dt*.6)); G.rage+=dt*.008; }
    if(P.z>7){ task('aisle'); G.crowd=Math.max(G.crowd,.8); } if(near({x:0,z:0},.75)&&CO.mode!=='podium') task('podium'); }
}
function conductor(dt){
  const o=CO; o.t+=dt;
  if(o.mode==='chase'||o.mode==='return'||o.mode==='leave'){
    let tx=P.x,tz=P.z,sp=2.15+Math.min(1.2,o.t*.05); if(o.mode==='return'){tx=0;tz=0;sp=3;} if(o.mode==='leave'){tx=9.3;tz=2.6;sp=2;}
    if(o.z>4.65&&tz<4.6) { tx=0; tz=4.4; } else if(o.z<=4.65&&tz>4.6&&Math.abs(o.x)>.9) { tx=0; tz=4.5; }
    const dx=tx-o.x,dz=tz-o.z,d=Math.hypot(dx,dz)||.01,oz=o.z; if(d>.05){ const k=Math.min(d,sp*dt); o.x+=dx/d*k; o.z+=dz/d*k; o.yaw+=wrap(Math.atan2(dx,dz)-o.yaw)*Math.min(1,dt*8); }
    if(o.mode==='chase'){ o.a=1.35; for(const m of ORCH){ const ex=o.x-m.x,ez=o.z-m.z,e=Math.hypot(ex,ez)||.01; if(e<.55){ o.x=m.x+ex/e*.55-ez/e*dt*1.6; o.z=m.z+ez/e*.55+ex/e*dt*1.6; } } bound(o,oz); if(near(o,.85)&&o.t>1.2) giveBack(true); }
    if(o.mode==='return'&&d<.12){ o.mode='podium'; o.x=o.z=0; }
    if(o.mode==='leave'&&d<.3) o.g.visible=false;
  } else o.yaw+=wrap(Math.PI-o.yaw)*Math.min(1,dt*6);
  o.y+=(floorY(o.x,o.z)-o.y)*Math.min(1,dt*10);
}
const eye=new T.Vector3();
function people(dt){
  cam.getWorldPosition(eye); const menu=G.mode==='menu', staring=G.mode==='stare'||menu, s=secAt(G.beat), cnt={}, on={};
  for(const m of [...ORCH,CO]){
    if(!G.blast) m.a=Math.max(0,m.a-dt*(m===CO?.16:.14));
    const lookAt=staring||m.a>.28||G.mode==='walkoff', mad=lookAt&&(menu?(m.ph>.07):m.a>.42), isC=m===CO; m.mad.visible=mad; m.calm.visible=!mad;
    let yw=0,pt=0; if(lookAt){ yw=wrap(Math.atan2(eye.x-m.x,eye.z-m.z)-m.yaw); const hy=m.y+m.up.position.y+1.29; pt=-Math.atan2(eye.y-hy,Math.hypot(eye.x-m.x,eye.z-m.z)); }
    const uy=clamp(yw*.5,-1.6,1.6), k=Math.min(1,dt*(lookAt?5.5*m.lag:3)); m.uy+=(uy-m.uy)*k; m.hy+=(yw-uy-m.hy)*k; m.hp+=(clamp(pt,-.7,.7)-m.hp)*k;
    if(m.vj||m.jump){ m.vj-=dt*11; m.jump+=m.vj*dt; if(m.jump<=0){m.jump=0;m.vj=0;} }
    m.up.rotation.y=m.uy; m.head.rotation.set(m.hp,m.hy,0,'YXZ');
    if(isC) continue;
    const act=playing()&&s.active.includes(m.kind)&&m.a<.78, b=G.beat+m.ph; cnt[m.kind]=(cnt[m.kind]||0)+1; if(act) on[m.kind]=(on[m.kind]||0)+1;
    const w=act?Math.sin(b*Math.PI*(s.q<1?1:.5)):0, amp=s.q<1?1:.65; m.up.rotation.z=act?Math.sin(b*Math.PI/2)*.05*amp:0;
    m.g.position.set(m.x,m.y+m.jump,m.z);
    const r=m.R.rotation; if(m.kind==='vn'||m.kind==='vc'){ r.z+=((act?w*.2*amp:-.25)-r.z)*Math.min(1,dt*14); r.y+=((act?w*.22*amp:-.3)-r.y)*Math.min(1,dt*14); }
    else if(m.kind==='timp'){ r.x=act?-Math.max(0,Math.cos(b*Math.PI))*.7:0; m.L.rotation.x=act?-Math.max(0,-Math.cos(b*Math.PI))*.7:0; }
    else m.up.rotation.x=act?-.05+Math.sin(b*Math.PI)*.04*amp:.03;
  }
  if(playing()) for(const k in cnt) M.mix(k,.12+.88*(on[k]||0)/cnt[k]);
  const c=CO; c.g.position.set(c.x,c.y+c.jump,c.z); c.g.rotation.y=c.yaw;
  let rx=0,rz=0,lx=0,lz=0; const b=G.beat*Math.PI, moving=c.mode!=='podium';
  if(moving){ rx=-1.1+Math.sin(c.t*14)*.4; lx=-1.1-Math.sin(c.t*14)*.4; c.jump=Math.abs(Math.sin(c.t*9))*.05; }
  else if(G.mode==='stare'){ rx=-.15; lx=1.1; lz=.5; }
  else if(G.mode==='count'){ rx=.25+Math.max(0,Math.sin(G.t*9))*.2; }
  else if(playing()){ const A=s.q>=3?0:s.q<1?.75:s.q>1.3?.28:.45; rx=-A*Math.abs(Math.cos(b/2))*1.3+.1; rz=Math.sin(b/2)*A*.6; lx=c.a>.42?-.1:rx*.8; lz=-rz; if(s.q>=3){ rx=lx=-1.2; } }
  else if(menu){ rx=-.1; lx=1; }
  const k=Math.min(1,dt*13); c.R.rotation.x+=(rx-c.R.rotation.x)*k; c.R.rotation.z+=(rz-c.R.rotation.z)*k; c.L.rotation.x+=(lx-c.L.rotation.x)*k; c.L.rotation.z+=(lz-c.L.rotation.z)*k;
  c.up.rotation.x+=((c.a>.6&&!moving?.16:0)-c.up.rotation.x)*k;
}
function things(dt){
  for(const s of stands) if(s.down&&s.fall<1){ s.fall=Math.min(1,s.fall+dt*(1+s.fall*5)); const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(Math.cos(s.ax),0,-Math.sin(s.ax)),s.fall*1.5); s.g.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),s.yaw)); }
  for(const l of loose) if(!l.rest){ l.vy-=dt*7; l.vx*=1-dt*.8; l.vz*=1-dt*.8; const p=l.m.position; p.x+=l.vx*dt; p.y+=l.vy*dt; p.z+=l.vz*dt; l.m.rotation.x+=l.s[0]*dt; l.m.rotation.y+=l.s[1]*dt; l.m.rotation.z+=l.s[2]*dt; const y=floorY(p.x,p.z)+.05; if(p.y<y&&l.vy<0){ p.y=y; l.rest=true; l.m.rotation.x=l.m.rotation.z=0; } }
}
function hands(dt){
  P.kick=Math.max(0,P.kick-dt*5); const b=G.blast,t=performance.now()/1000, w=calmFx?0:1, bobx=Math.sin(P.bob)*.012*P.speed/2.5*w, boby=Math.abs(Math.cos(P.bob))*.014*P.speed/2.5*w;
  const pos={0:0,1:.25,2:.12,3:.05,4:.2,5:0,6:.12,7:.05}[G.note]||0; const slide=b?.2+Math.sin(t*9)*.2:pos; held.sl.position.z+=(-slide-held.sl.position.z)*Math.min(1,dt*22);
  held.tb.position.set(.24+bobx,-.2+boby+(b?Math.sin(t*40)*.004*w:0),-.28); held.tb.rotation.x=.04+(b?.1:0)+(G.note?.05:0);
  held.bow.position.x=b?Math.sin(t*26)*.2:G.note?Math.sin(t*5)*.18:.05; held.vio.position.set(-.1+bobx,-.2+boby,-.42);
  const g=.05+(1-P.kick)*.16; held.cL.position.x=-g; held.cR.position.x=g; held.cL.rotation.y=-.3*(1-P.kick); held.cR.rotation.y=.3*(1-P.kick); held.cym.position.set(bobx,-.2+boby,-.55);
  held.baton.rotation.x=Math.sin(P.bob)*.4;
  cam.position.set(P.x,P.y+P.h+boby*1.5,P.z); cam.rotation.set(P.pitch,P.yaw,0);
}
let last=performance.now(), actTxt='', taps=0, partTxt='';
function tick(dt){
  if(G.mode==='menu'){ const t=performance.now()/1000, por=innerHeight>innerWidth; cam.position.set(Math.sin(t*.25)*.5*(calmFx?0:1),por?2.1:1.75,por?3.6:2.7); cam.lookAt(0,por?.1:.15,-3); CO.x=1.35; CO.z=-.1; CO.yaw=.3; held.tb.visible=held.vio.visible=held.cym.visible=false; people(dt); hall.crowd(P,0,dt); return; }
  held[G.kind].visible=true;
  G.t-=dt; G.hot=Math.max(0,G.hot-dt); G.rage=clamp(G.rage-dt*.022,0,1); G.crowd=Math.max(0,G.crowd-dt*.22);
  if(live()) walk(dt);
  if(G.blast){ M.wobble(); noise(dt*.95); if(G.kind==='cym'&&(crashT-=dt)<0){ crashT=.24; P.kick=1; M.on('cym',0,true); } }
  if(G.baton) G.stolen+=dt;
  if(G.mode==='count'){ if(G.t<=0&&!G.cs){ G.cs=1; G.t=2.6; taps=0; } if(G.cs&&taps<3&&G.t<2.1-taps*.45){ taps++; M.fx.tap(); } if(G.cs&&G.t<.35){ G.cs=0; G.mode='play'; M.hush(false); } }
  else if(playing()){
    const want=G.baton?.55+P.speed*.32:1; G.tempo+=(want-G.tempo)*Math.min(1,dt*3); const bps=116/60*G.tempo; G.beat+=dt*bps;
    let mean=0; for(const m of ORCH) mean+=Math.min(1,m.a); mean/=ORCH.length;
    for(;G.ni<M.notes.length&&M.notes[G.ni].b<G.beat+.12*bps;G.ni++){ const n=M.notes[G.ni]; if(n.b>=G.from-.01) M.play(n,M.now()+Math.max(.005,(n.b-G.beat)/bps),n.d/bps*.96,mean); }
    if(G.rage>=1) stare(); else if(G.beat>=M.total-1) finish('end');
  }
  else if(G.mode==='stare'&&G.blast&&G.t<3&&G.extra<4){ task('fuel'); G.extra+=dt; G.t+=dt; } // 被瞪时按住不放也算
  else if(G.mode==='stare'&&G.t<=0){ if(G.stares>=3){ G.mode='walkoff'; G.t=6; CO.mode='leave'; CO.t=0; say('指挥走了……',3); }
    else { G.mode='count'; G.t=0; G.cs=0; G.rage=.12; const s=secAt(G.beat); G.from=G.beat=s.q>=3?M.sections[M.sections.indexOf(s)+1].b:s.b; G.ni=M.notes.findIndex(n=>n.b>=G.from-.01); part.forEach(p=>{ if(p.b>=G.from&&p.hit){ p.hit=0; G.good--; } }); for(const m of ORCH) m.a=.2; CO.a=.35; say('指挥敲敲谱台，从这一段重来'); } }
  else if(G.mode==='walkoff'&&G.t<=0) finish('walkoff');
  conductor(dt); people(dt); things(dt); hands(dt); hall.crowd(P,G.crowd,dt);
  if(sayT>0&&(sayT-=dt)<=0) $('say').style.opacity=0;
  strip(dt); $('rage').querySelector('b').style.width=G.rage*100+'%';
  const pt={count:'指挥准备起拍',stare:'所有人都在看你',free:'自由捣乱，没有音乐了',walkoff:'指挥离场'}[G.mode]||secAt(G.beat).name; if(pt!==partTxt) $('part').textContent=partTxt=pt;
  const a=action(), tx=a?(touch?'':'E　')+a[0]:''; if(tx!==actTxt){ actTxt=tx; $('act').hidden=!tx; $('act').textContent=tx; }
}
function resize(){ const w=innerWidth,h=innerHeight; R.setSize(w,h,false); cam.aspect=w/h; cam.fov=w<h?84:68; cam.updateProjectionMatrix(); }
addEventListener('resize',resize); resize(); list();
// 手机跟不上时自动降画质：先降分辨率，再关阴影
let ft=16, warm=0, level=0;
function adapt(ms){ if(ms>250) return; ft+=(ms-ft)*.04; if(++warm<90||ft<30||level>2) return; warm=0; ft=16; level++;
  if(level===1) R.setPixelRatio(Math.min(devicePixelRatio||1,1)); else if(level===2){ R.shadowMap.enabled=false; scene.traverse(o=>{ if(o.isLight) o.castShadow=false; if(o.material) o.material.needsUpdate=true; }); } else R.setPixelRatio(.7);
  resize(); }
function frame(now){ requestAnimationFrame(frame); adapt(now-last); const dt=clamp((now-last)/1000,0,.1); last=now; if(dt) tick(dt); R.render(scene,cam); }
$('go').disabled=false; $('go').textContent='上台';
window.__orch={adapt,level:()=>level,G,P,CO,ORCH,stands,seat,tick,press,release,blastOn,blastOff,act,begin,keys,done:()=>done,render:()=>R.render(scene,cam)};
requestAnimationFrame(frame);
}
