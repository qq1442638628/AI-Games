// 玩法：输入、判定、大家的反应、指挥、结算
{
const $=id=>document.getElementById(id), T=THREE, M=Music, S=Stage, K=Kit;
const calmFx=matchMedia('(prefers-reduced-motion: reduce)').matches, touch=matchMedia('(pointer:coarse)').matches;
if (touch) document.body.classList.add('touch');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)), rnd=Math.random;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('orch.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('orch.'+k,JSON.stringify(v))}catch{}}};

// ---------- 场景 ----------
let R; try { R=new T.WebGLRenderer({canvas:$('view'),antialias:true}); } catch(e){ $('go').textContent='这个浏览器打不开 3D 画面，请换一个'; throw e; }
R.outputEncoding=T.sRGBEncoding; R.toneMapping=T.ACESFilmicToneMapping; R.toneMappingExposure=1.0; R.shadowMap.enabled=true; R.shadowMap.type=T.PCFSoftShadowMap; R.setPixelRatio(Math.min(devicePixelRatio||1,touch?1.5:2));
const scene=new T.Scene(); scene.background=new T.Color('#160507').convertSRGBToLinear();
Light.env(R,scene);
const cam=new T.PerspectiveCamera(68,1,.03,60); cam.rotation.order='YXZ'; scene.add(cam);
const hall=S.build(scene), held=S.held(); cam.add(held.tb,held.vio,held.cym,held.baton);
const floorY=(x,z)=>{ if(z>4.6) return z<7?-1.1*(z-4.6)/2.4:-1.1+Math.max(0,z-8)*.11; const r=Math.hypot(x,z); if(r<.72) return .24; return z<.9&&r>7.5?.6:z<.7&&r>5.55?.3:0; };
const ORCH=[], stands=[], loose=[], seats=[], fx=[];
const rows=[[2.9,['vn','vn','vn','vc','vc','vc'],1.2],[4.6,['vn','vn','vn','vn','vn','vc','vc','vc'],1.22],[6.45,['fl','fl','fl','me','fl','hn','hn','hn'],1.05],[8.6,['timp','hn','hn','hn'],.5]];
let seat;
rows.forEach(([r,ks,sp],ri)=>ks.forEach((k,i)=>{
  const a=(i/(ks.length-1)*2-1)*sp, x=Math.sin(a)*r, z=-Math.cos(a)*r, y=floorY(x,z), yaw=Math.atan2(-x,-z);
  if (k!=='timp') { const s=S.sheet(); s.position.set(x+Math.sin(yaw)*.85,0,z+Math.cos(yaw)*.85); s.position.y=floorY(s.position.x,s.position.z); s.rotation.y=yaw; if(k==='me') s.scale.y=.82; scene.add(s); stands.push({g:s,x:s.position.x,z:s.position.z,yaw,down:false,fall:0,ax:0}); }
  const ci=k==='timp'?-1:seats.push({x,y,z,yaw,fall:0})-1;
  if (k==='me') { seat={x,z,yaw,ci}; return; }
  const n=ORCH.length, fem=[1,3,6].includes(n%7), p=K.person({kind:k,skin:S.skins[n*3%5],hair:[0,2,5,1,4,0,2][n%7],hc:S.cols[(n*5+ri)%6],fem,glass:n%5===2,must:n%7===5||n%11===4&&!fem,beard:n%7===4,seed:n+1});
  p.sitk=k==='timp'?0:1; p.g.position.set(x,y,z); p.g.rotation.y=yaw; scene.add(p.g);
  if (k==='timp') hall.timp.position.set(x+Math.sin(yaw)*.72,y,z+Math.cos(yaw)*.72), hall.timp.rotation.y=yaw;
  ORCH.push(Object.assign(p,{x,z,y,yaw,hx:x,hz:z,hyaw:yaw,ci,st:'sit',a:0,uy:0,hy:0,hp:0,lag:.6+rnd()*.9,jump:0,vj:0,ph:rnd()*.12,bald:false,wait:0,tm:0,spd:0,pose:'play',vx:0,vz:0}));
}));
const chairs=S.chairs(scene,seats);
const CO=Object.assign(K.person({kind:'cond',cond:true,skin:S.skins[0],hair:3,hc:'#ece7dd',glass:true,seed:5}),{x:0,z:0,y:.24,yaw:Math.PI,a:0,uy:0,hy:0,hp:0,lag:1.6,jump:0,vj:0,bald:false,mode:'podium',t:0,spd:0,pose:'idle',vx:0,vz:0,life:100,f:{st:'in',t:0}}); scene.add(CO.g);
const bookM=S.book(); bookM.visible=false; CO.hR.add(bookM);
scene.traverse(o=>{ if(o.material&&o.material.isMeshStandardMaterial) o.material.envMapIntensity=.5; });
const timp={x:hall.timp.position.x,z:hall.timp.position.z};

// ---------- 状态 ----------
const P={x:seat.x,z:seat.z,y:floorY(seat.x,seat.z),yaw:wrap(seat.yaw+Math.PI),pitch:-.02,sit:true,h:1.32,bob:0,speed:0,kick:0,hp:100,inv:0,dash:0,dx:0,dz:0,sw:0,cool:0,hitAt:0,roll:0,vx:0,vz:0,rollT:0};
const G={mode:'menu',beat:0,from:0,ni:0,t:0,rage:0,stares:0,kind:store.get('kind','tb'),blast:false,note:0,good:0,wrong:0,noise:0,stands:0,tempo:1,baton:false,crowd:0,stolen:0,extra:0,hot:0,boss:false,losses:0,stop:0,fb:0,fi:0,fled:0,wild:0,note2:''};
const keys={}, joy={x:0,y:0};
const TASK=[['wrong','吹错一个音'],['pause','在全场静默时出声'],['stare','让全团停下来瞪你'],['fuel','被瞪着还继续捣乱'],['stand','撞翻 5 个谱架'],['wig','贴近吹飞一顶假发'],['timp','偷敲定音鼓'],['baton','抢走指挥棒'],['podium','站上指挥台'],['aisle','走进观众席'],['run','吓跑 5 位乐手'],['bonk','敲晕一位乐手'],['fight','和指挥打起来'],['win','打赢指挥']];
let done={}; const NAMES={tb:'长号',vio:'小提琴',cym:'大镲'};
const list=()=>$('list').querySelector('ul').innerHTML=TASK.map(([k,t])=>`<li class="${done[k]?'ok':''}">${t}</li>`).join('');
let sayT=0; const say=(t,d=1.8)=>{ $('say').textContent=t; $('say').style.opacity=1; sayT=d; };
const task=k=>{ if(done[k]||G.mode==='menu'||inC()) return; done[k]=1; list(); M.fx.pop(); say('捣乱成功：'+TASK.find(x=>x[0]===k)[1]); };
const playing=()=>G.mode==='play', fighting=()=>G.mode==='fight', live=()=>['play','count','stare','free','walkoff','fight'].includes(G.mode);
const secAt=b=>{ let s=M.sections[0]; for(const q of M.sections) if(b>=q.b) s=q; return s; };
let part=[]; const setPart=()=>{ part=(G.kind==='cym'?M.partCym:M.partMel).map(n=>({...n})); };

function pickKind(k){ G.kind=k; store.set('kind',k); M.off(); held.tb.visible=k==='tb'; held.vio.visible=k==='vio'; held.cym.visible=k==='cym'; setPart();
  $('pick').innerHTML=[['tb','长号','声音最大'],['vio','小提琴','锯木头专用'],['cym','大镲','一下全醒']].map(([i,n,d])=>`<button data-k="${i}" aria-pressed="${i===k}">${n}<small>${d}</small></button>`).join(''); }
pickKind(G.kind);

function begin(quick){ M.init(); M.hush(false); Object.assign(G,{mode:'count',cs:0,beat:0,from:0,ni:0,t:0,rage:0,stares:0,good:0,wrong:0,noise:0,stands:0,baton:false,extra:0,hot:0});
  G.boss=false; G.losses=G.fled=G.wild=0; clearFx(); mode('');
  Object.assign(P,{hp:100,inv:0,dash:0,sw:0,cool:0,hitAt:0,roll:0,rollT:0,vx:0,vz:0,h:1.32}); done={}; list(); setPart(); held.baton.visible=false; CO.baton.visible=true; CO.g.visible=true; Object.assign(CO,{x:0,z:0,mode:'podium',a:0,life:100,vx:0,vz:0,jump:0,vj:0}); K.face(CO,'calm');
  Object.assign(P,{x:seat.x,z:seat.z,yaw:wrap(seat.yaw+Math.PI),pitch:-.02,sit:true});
  for(const s of stands){ s.down=false; s.fall=0; s.g.rotation.set(0,s.yaw,0); } loose.splice(0).forEach(l=>scene.remove(l.m));
  for(const m of [...ORCH,CO]){ m.a=0; m.bald=false; m.wig.visible=true; } for(const m of ORCH) sitDown(m); chairUp(seat.ci);
  $('menu').hidden=$('end').hidden=true; $('hud').hidden=false; resize(); lock(); if(quick===true){ P.sit=false; P.x=1.1; P.z=-1.9; P.yaw=Math.atan2(P.x,P.z); startFight('指挥早就看你不顺眼了'); } else hint('先听着，轮到你再出声'); }
const mode=c=>{ document.body.classList.toggle('fight',c==='fight'); $('tBlast').textContent=c==='fight'?'打':'捣乱'; $('tAct').textContent=c==='fight'?'闪开':'互动'; };
const lock=()=>{ if(touch) return; try{ const p=$('view').requestPointerLock?.(); p?.catch?.(()=>{}); }catch{} };

function finish(kind){ endBtns(false);
  mode('');   M.off(); G.blast=false; G.mode='end'; document.exitPointerLock?.();
  const n=Object.keys(done).length, tot=part.length, acc=G.good/tot;
  const [t,p]= kind==='lose' ? ['《指挥完胜》',`你和你的${NAMES[G.kind]}被一起请出了音乐厅。指挥理了理领结，继续演出。`]
    : kind==='walkoff' ? ['《全场都走了，罪魁仍在台上》','你抢来了指挥台，却没有留住一位乐手。']
    : G.boss ? ['《罪魁上台指挥》','你打赢了指挥，还把全曲演完了。乐评人不知道该写音乐版还是体育版。']
    : acc>=.7&&G.wrong<4&&G.noise<1 ? ['《教科书般的演出》','全场起立。你居然忍住了，这比捣乱难得多。']
    : n>=9 ? ['《贝多芬听了想再聋一次》','我们不确定这算音乐会还是事故现场，但门票已经加价。']
    : n>=4 ? [`《一把${NAMES[G.kind]}毁掉的夜晚》`,'乐团坚持演完了全曲，这是当晚唯一值得敬佩的事。']
    : G.noise+G.wrong>0 ? ['《大体上是欢乐颂》','似乎有人走神了几次。观众礼貌地假装没听见。']
    : ['《乐团里有一位沉默的人》','全场演完，他一个音也没出。没有人知道他是谁。'];
  $('eT').textContent=t; $('eP').textContent=p;
  $('stats').innerHTML=[[G.good+'/'+tot,'奏对的音'],[G.stares,'全团停演瞪你'],[n+'/'+TASK.length,'捣乱清单']].map(([a,b])=>`<div><b>${a}</b>${b}</div>`).join('');
  $('end').hidden=false; $('again').focus();
  if(kind==='walkoff'||n>=9) M.fx.boo(); else M.fx.clap();
}

// ---------- 出声与反应 ----------
const quiet=()=>playing()?secAt(G.beat).q:1.4;
function noise(s,x=P.x,z=P.z){ if(fighting()) return; // s 是响度；离得近、音乐越轻，反应越大
  const q=quiet(); G.hot=2;
  for(const m of ORCH) m.a=Math.min(1.35,m.a+s*q*1.25/(1+((m.x-x)**2+(m.z-z)**2)/11));
  CO.a=Math.min(1.35,CO.a+s*q*.6); G.crowd=Math.min(1.1,G.crowd+s*q*.35);
  if(playing()) { G.rage+=s*q*.16; if(secAt(G.beat).q>=3){ task('pause'); for(const m of ORCH) m.a=Math.max(m.a,1); CO.a=1.2; G.rage+=s*.45; if(rnd()<.6) M.fx.gasp(); } }
  if(G.mode==='stare'&&s>.12) { task('fuel'); if(G.extra<4){ G.extra+=s*1.5; G.t+=s*1.5; } }
}
function press(n){
  if(!live()||fighting()) return; G.note=n; P.kick=1;
  let want=null;
  if(playing()) want=part.find(p=>!p.hit&&Math.abs(p.b-G.beat)<.42&&(G.kind==='cym'||Math.abs(p.n)===n))||part.find(p=>!p.hit&&G.beat>=p.b&&G.beat<p.b+p.d-.2&&(G.kind==='cym'||Math.abs(p.n)===n));
  const m=M.midi(want?want.n||1:n); M.on(G.kind,G.kind==='vio'?m+12:m-12,false);
  if(want){ want.hit=1; G.good++; mark(true); return; }
  if(playing()){ G.wrong++; task('wrong'); mark(false); noise(.42); } else noise(.3);
}
const release=n=>{ if(G.note===n){ G.note=0; if(!G.blast) M.off(); } };
let crashT=0;
function blastOn(){ if(!live()||G.blast) return; G.blast=true; if(fighting()){ swing(); return; } crashT=.24; P.kick=1; M.on(G.kind,G.kind==='vio'?84:40,true); if(playing()){G.noise++;} noise(.6); wigs(); scare(); }
function blastOff(){ if(!G.blast) return; G.blast=false; M.off(); }
const front=()=>[-Math.sin(P.yaw),-Math.cos(P.yaw)];
function wigs(){ const [fx,fz]=front(); for(const m of [...ORCH,CO]){ const dx=m.x-P.x,dz=m.z-P.z,d=Math.hypot(dx,dz); if(d<1.5&&m.g.visible&&(dx*fx+dz*fz)/d>.72){ m.vj=2.6; m.a=1.35; if(!m.bald){ m.bald=true; m.wig.visible=false; const w=m.wig.clone(); w.visible=true; m.wig.getWorldPosition(w.position); m.wig.getWorldQuaternion(w.quaternion); toss(w,fx*2.5,3.6,fz*2.5); task('wig'); } } } }
function toss(m,vx,vy,vz){ scene.add(m); loose.push({m,vx,vy,vz,s:[rnd()*8-4,rnd()*8-4,rnd()*8-4],rest:false}); if(loose.length>70) scene.remove(loose.shift().m); }
function knock(s,x=P.x,z=P.z,mine=true){ if(s.down) return; s.down=true; s.ax=Math.atan2(s.x-x,s.z-z); M.fx.clatter(); for(let i=0;i<(mine?4:2);i++){ const p=S.paper(); p.position.set(s.x,floorY(s.x,s.z)+1,s.z); toss(p,rnd()*3-1.5,1.5+rnd()*2,rnd()*3-1.5); } if(!mine) return; G.stands++; noise(.4); if(G.stands>=5) task('stand'); }

// ---------- 乐手满场跑 ----------
const chairUp=i=>{ if(i>=0){ seats[i].fall=0; chairs.put(i); } };
function sitDown(m){ Object.assign(m,{st:'sit',dir:1,x:m.hx,z:m.hz,yaw:m.hyaw,y:floorY(m.hx,m.hz),sitk:m.kind==='timp'?0:1,spd:0,vx:0,vz:0,jump:0,vj:0,wait:0}); if(m.kind==='timp') m.y=.6; m.g.visible=true; K.club(m,false); K.face(m,'calm'); if(m.prop){ scene.remove(m.prop); m.prop=null; } if(m.stars){ scene.remove(m.stars); m.stars=null; } chairUp(m.ci); }
function rise(m,st,tm=6){ if(m.st==='gone') return; const was=m.st; m.st=st; m.tm=tm; if(was!=='sit') return; K.club(m,true); if(m.kind==='vc'&&!m.prop){ const c=m.ins.clone(); c.visible=true; m.ins.getWorldPosition(c.position); m.ins.getWorldQuaternion(c.quaternion); toss(c,rnd()-.5,1.2,rnd()-.5); m.prop=c; } if(m.ci>=0&&rnd()<.7&&st!=='cheer') m.tip=.01; m.dir=rnd()<.5?1:-1; m.fast=3.1+rnd()*1.5; m.rad=2.9+rnd()*2.0; if((st==='circle'||st==='flee')&&!inC()){ M.fx.yelp(); G.fled++; if(G.fled>=5) task('run'); } }
// 对着谁使劲吹，谁就抱头跑
function scare(){ if(!live()) return; const [fx,fz]=front(); let n=0; for(const m of ORCH){ if(m.st!=='sit') continue; const dx=m.x-P.x,dz=m.z-P.z,d=Math.hypot(dx,dz); if(d<(P.sit?2.2:2.4)&&(dx*fx+dz*fz)/d>.55&&n<3){ n++; rise(m,'circle',5+rnd()*4); G.rage+=.05; } } if(CO.mode==='chase'&&near(CO,1.9)) startFight(); }
function hitMan(m,dx,dz){ if(m.st==='sit'&&m.ci>=0) m.tip=.01; if(m.st==='sit') rise(m,'down'); m.st='down'; m.tm=2.6+rnd()*1.6; m.vx=dx*3.6; m.vz=dz*3.6; m.vj=2.2; M.fx.bonk(); word(m.x,m.y+1.7,m.z); if(!m.stars){ m.stars=ringStars(); scene.add(m.stars); } task('bonk'); }
function go(m,tx,tz,sp,dt){ const oz=m.z; let dx=tx-m.x,dz=tz-m.z; const d=Math.hypot(dx,dz)||.01; let ux=dx/d,uz=dz/d;
  for(const q of ORCH) if(q!==m&&q.g.visible){ const ex=m.x-q.x,ez=m.z-q.z,e=Math.hypot(ex,ez)||.01; if(e<.8){ const w=(.8-e)*1.9; ux+=(ex/e-ez/e*.7)*w; uz+=(ez/e+ex/e*.7)*w; } }
  { const ex=m.x-timp.x,ez=m.z-timp.z,e=Math.hypot(ex,ez)||.01; if(e<1.1){ ux+=ex/e*1.5; uz+=ez/e*1.5; } } { const ex=m.x-P.x,ez=m.z-P.z,e=Math.hypot(ex,ez)||.01; if(e<1.3&&m.st!=='chase'){ const w=(1.3-e)*2.4; ux+=(ex/e-ez/e*m.dir)*w; uz+=(ez/e+ex/e*m.dir)*w; } } const l=Math.hypot(ux,uz)||1, k=Math.min(d,sp*dt); m.x+=ux/l*k; m.z+=uz/l*k; bound(m,oz); m.yaw+=wrap(Math.atan2(ux,uz)-m.yaw)*Math.min(1,dt*9); m.spd+=(sp-m.spd)*Math.min(1,dt*8);
  for(const s of stands) if(!s.down&&Math.hypot(s.x-m.x,s.z-m.z)<.36&&m.st!=='back') knock(s,m.x,m.z,false); return d; }
const free=m=>m.st==='sit'||m.st==='gone'||m.st==='down';
function crew(dt){
  let atk=0; for(const m of ORCH) if(m.st==='chase'&&m.cs==='wind') atk++;
  for(const m of ORCH){
    if(m.tip&&m.ci>=0){ m.tip=Math.min(1,m.tip+dt*3.4); seats[m.ci].fall=m.tip; chairs.put(m.ci); if(m.tip>=1) m.tip=0; }
    if(m.wait>0&&(m.wait-=dt)<=0) rise(m,m.next,m.next==='circle'?99:99);
    if(m.st==='gone') continue;
    if(m.st!=='sit'){ m.x+=m.vx*dt; m.z+=m.vz*dt; m.vx*=Math.max(0,1-dt*5); m.vz*=Math.max(0,1-dt*5); if(m.kind!=='timp') m.sitk=Math.max(0,m.sitk-dt*4.5); m.tm-=dt; let still=true;
      if(m.st==='circle'){ still=false; const a=Math.atan2(m.x,-(m.z+3.4))+m.dir*.55; go(m,Math.sin(a)*m.rad*1.25,-3.4-Math.cos(a)*m.rad*.95,m.fast,dt); m.pose='panic';
        if(rnd()<dt*.12) M.fx.yelp(); for(const q of ORCH) if(q!==m&&q.st==='circle'&&q.dir!==m.dir&&Math.hypot(q.x-m.x,q.z-m.z)<.5&&rnd()<dt*6){ for(const w of [m,q]){ w.st='down'; w.tm=1.6+rnd(); w.vj=1.6; w.after='circle'; } M.fx.bonk(); word(m.x,m.y+1.8,m.z,'咚！'); }
        if(m.tm<0&&!fighting()&&G.mode!=='walkoff') m.st='back'; }
      else if(m.st==='flee'){ still=false; const s=m.hx<0?-1:1; if(go(m,s*9.5,2.2,m.fast,dt)<.5){ m.st='gone'; m.g.visible=false; } m.pose='panic'; }
      else if(m.st==='chase'){ const d=Math.hypot(P.x-m.x,P.z-m.z); m.cool=(m.cool||0)-dt; still=false;
        if(m.cs==='wind'){ m.ct-=dt; m.pose='wind'; m.spd=0; m.yaw+=wrap(Math.atan2(P.x-m.x,P.z-m.z)-m.yaw)*Math.min(1,dt*8); if(m.ct<0){ m.cs='hit'; m.ct=.35; M.fx.whoosh(); if(d<1.75) hurt(6,m.x,m.z); } }
        else if(m.cs==='hit'){ m.pose='hit'; m.spd=0; if((m.ct-=dt)<0){ m.cs=''; m.cool=1.6+rnd()*1.8; } }
        else if(d<1.45&&m.cool<0&&atk<1){ m.cs='wind'; m.ct=.62; atk++; word(m.x,m.y+2.2,m.z,'！',.5); }
        else if(d>(m.cool<0&&atk<1?1.3:2.5)){ go(m,P.x,P.z,m.fast*.86,dt); m.pose='chase'; } else { still=true; m.pose=d<2?'chase':'cheer'; m.yaw+=wrap(Math.atan2(P.x-m.x,P.z-m.z)-m.yaw)*Math.min(1,dt*6); } }
      else if(m.st==='down'){ m.pose='down'; if(m.tm<0){ if(m.stars){ scene.remove(m.stars); m.stars=null; } m.st=fighting()?(m.after||(rnd()<.5?'flee':'circle')):'back'; m.after=null; m.tm=6; m.fast=m.fast||3.4; m.dir=m.dir||1; m.rad=m.rad||4; } }
      else if(m.st==='back'){ still=false; const d=go(m,m.hx,m.hz,2.7,dt); m.pose='run'; if(d<.16){ sitDown(m); m.sitk=m.kind==='timp'?0:.3; } }
      else { m.pose=m.st; m.yaw+=wrap(Math.atan2(P.x-m.x,P.z-m.z)-m.yaw)*Math.min(1,dt*5); }
      if(m.st!=='down'){ const ex=m.x-P.x,ez=m.z-P.z,e=Math.hypot(ex,ez)||.01; if(e<1.0){ m.x+=ex/e*Math.min(1.0-e,dt*3); m.z+=ez/e*Math.min(1.0-e,dt*3); } }
      if(still) m.spd*=Math.max(0,1-dt*8);
    } else if(m.kind!=='timp') m.sitk=clamp(m.sitk+dt*(m.stand||m.wv>0&&m.wt<0&&m.kind!=='vc'?-4:3.5),0,1);
    m.y+=(floorY(m.x,m.z)-m.y)*Math.min(1,dt*10); if(m.stars){ m.stars.position.set(m.x-Math.sin(m.yaw)*1.45*m.fall,m.y+.42+1.55*(1-m.fall),m.z-Math.cos(m.yaw)*1.45*m.fall); m.stars.rotation.y+=dt*4; }
  }
}

// ---------- 和指挥打架 ----------
const REACH={tb:2.05,vio:1.75,cym:1.65}, DMG={tb:6.5,vio:4.6,cym:9.5}, COOL={tb:.44,vio:.30,cym:.62}, SFX={tb:['砰！','咣！'],vio:['啪！','嘎！'],cym:['锵！','咣！']};
const books=[];
function clearFx(){ for(const f of fx.splice(0)) scene.remove(f.o); for(const b of books.splice(0)) scene.remove(b.o); if(CO.stars){ scene.remove(CO.stars); CO.stars=null; } bookM.visible=false; }
const wc={}; function word(x,y,z,t=SFX[G.kind][rnd()*2|0],s=1.25){ if(!wc[t]){ const c=document.createElement('canvas'); c.width=256; c.height=160; const q=c.getContext('2d'); q.translate(128,82); q.rotate(-.12); q.font='900 92px "PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif'; q.textAlign='center'; q.textBaseline='middle'; q.lineJoin='round'; q.lineWidth=20; q.strokeStyle='#2a0d10'; q.strokeText(t,0,0); q.lineWidth=9; q.strokeStyle='#fff6df'; q.strokeText(t,0,0); q.fillStyle=t==='！'?'#e0202f':'#f6a91c'; q.fillText(t,0,0); wc[t]=new T.CanvasTexture(c); wc[t].encoding=T.sRGBEncoding; }
  const o=new T.Sprite(new T.SpriteMaterial({map:wc[t],transparent:true,depthTest:false,toneMapped:false})); o.position.set(x+rnd()*.3-.15,y,z); scene.add(o); fx.push({o,t:0,s,life:t==='！'?.5:.65}); }
function ringStars(){ const g=new T.Group(); for(let i=0;i<5;i++){ const s=S.star(),a=i/5*6.283; s.position.set(Math.sin(a)*.27,Math.sin(i*2.4)*.04,Math.cos(a)*.27); s.rotation.y=a; g.add(s); } return g; }
function sparks(x,y,z,n=5){ for(let i=0;i<n;i++){ const s=S.star(); s.position.set(x,y,z); scene.add(s); fx.push({o:s,t:0,star:1,life:.7,vx:rnd()*5-2.5,vy:1.5+rnd()*3,vz:rnd()*5-2.5}); } }
function startFight(why){ if(fighting()||G.boss) return; if(G.baton){ G.baton=false; held.baton.visible=false; CO.baton.visible=true; } blastOff(); M.off(); G.mode='fight'; G.t=0; G.fb=0; G.fi=0; G.rage=1; G.crowd=1.1; P.hp=100; P.sit=false; P.inv=1.5; mode('fight'); M.hush(true); setTimeout(()=>fighting()&&M.hush(false),500); for(const k of ['vn','vc','fl','hn','timp']) M.mix(k,1); M.fx.gasp(); M.fx.tap();
  Object.assign(CO,{mode:'fight',t:0,life:100,a:1.35,f:{st:'in',t:1.5,thr:2.5,n:0,seen:0}}); say(why||'指挥撸起了袖子！',2.2); task('fight'); $('help').hidden=true;
  // 有人跑，有人围攻，有人看热闹
  const L=ORCH.filter(m=>m.st!=='gone').sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z)); L.forEach((m,i)=>{ const u=rnd(), st=m.kind==='timp'?'cheer':i<4?(u<.7?'circle':'flee'):i%7===5?'chase':u<.42?'circle':u<.60?'flee':u<.82?'cheer':'cower'; if(m.st==='sit'){ m.wait=i<4?.1+rnd()*.5:.5+rnd()*2.2; m.next=st; } else m.st=st; m.cs=''; m.cool=2.5+rnd()*3; }); for(const q of stands) if(near(q,2.2)) knock(q,P.x,P.z,false); }
function swing(){ if(P.cool>0||G.mode!=='fight') return; const k=G.kind; P.cool=COOL[k]; P.sw=1; P.side=-(P.side||1); P.hitAt=.10; M.fx.whoosh(); if(k==='cym') M.on('cym',0,true); else { M.on(k,k==='vio'?80+rnd()*8|0:38+rnd()*10|0,true); setTimeout(M.off,150); } }
function land(){ const [fx0,fz0]=front(), rch=REACH[G.kind]; let best=null,bd=9;
  for(const b of books) if(!b.back&&Math.hypot(b.o.position.x-P.x,b.o.position.z-P.z)<2.4){ b.back=true; const dx=CO.x-b.o.position.x,dz=CO.z-b.o.position.z,d=Math.hypot(dx,dz)||1; b.vx=dx/d*13; b.vz=dz/d*13; b.vy=1.2; b.t=0; M.fx.bonk(); word(b.o.position.x,b.o.position.y+.3,b.o.position.z,'打回去！',1.2); return; }
  for(const m of [CO,...ORCH]){ if(!m.g.visible||m.st==='down'||m===CO&&CO.mode!=='fight') continue; const dx=m.x-P.x,dz=m.z-P.z,d=Math.hypot(dx,dz)||.01; if(d<rch+(m===CO?.15:0)&&(dx*fx0+dz*fz0)/d>(d<.9?.2:.5)&&d-(m===CO?.5:0)<bd){ bd=d-(m===CO?.5:0); best=m; } }
  if(!best) return; const dx=best.x-P.x,dz=best.z-P.z,d=Math.hypot(dx,dz)||1; G.stop=calmFx?0:.07; if(best===CO) hitCO(DMG[G.kind]*(CO.f.st==='rest'?1.4:1),dx/d,dz/d); else hitMan(best,dx/d,dz/d); }
function hitCO(dm,ux,uz){ const f=CO.f; if(f.st==='hop'||f.st==='in') return; CO.life-=dm; CO.vx=ux*4.2; CO.vz=uz*4.2; M.fx.bonk(); word(CO.x,CO.y+1.95,CO.z); sparks(CO.x,CO.y+1.6,CO.z); f.n++; f.seen=1.6; bookM.visible=false;
  if(CO.life<=0){ win(); return; } if(CO.life<50&&!f.wild){ f.wild=true; f.st='hop'; f.t=.8; CO.vj=3.4; say('指挥动真格了！'); if(!CO.bald){ CO.bald=true; const w=CO.wig.clone(); CO.wig.getWorldPosition(w.position); toss(w,ux*2,4,uz*2); CO.wig.visible=false; } return; }
  if(f.n>=3){ f.n=0; f.st='hop'; f.t=.55; CO.vj=2.4; } else { f.st='stag'; f.t=.42; } }
function hurt(d,x,z){ if(P.inv>0||!fighting()) return; P.hp-=d; P.inv=.55; const dx=P.x-x,dz=P.z-z,l=Math.hypot(dx,dz)||1; P.vx=dx/l*(2+d*.3); P.vz=dz/l*(2+d*.3); P.roll=(rnd()<.5?-1:1)*(calmFx?.03:.05+d*.008); M.fx.ouch(); $('hit').style.opacity=.55; if(P.hp<=0) lose(); }
function lose(){ G.mode='fallen'; G.t=3.8; G.losses++; blastOff(); mode(''); M.hush(true); M.fx.fall(); CO.mode='cheer'; CO.t=0; say(G.losses>1?'这次真的起不来了':'你被指挥打趴了',3); }
function win(){ CO.life=0; CO.mode='ko'; CO.vj=2.6; if(!CO.stars){ CO.stars=ringStars(); scene.add(CO.stars); } G.mode='won'; G.t=5; G.boss=true; blastOff(); mode(''); M.hush(true); M.fx.fall(); setTimeout(M.fx.win,700); setTimeout(M.fx.clap,1500); G.wild=1; task('win'); say('打赢了！乐团归你指挥',3.4); for(const m of ORCH) if(!free(m)) m.st=rnd()<.3?'cower':'cheer'; }
function regroup(){ for(const m of ORCH){ m.wait=0; if(m.st==='gone'){ m.st='back'; m.g.visible=true; } else if(m.st!=='sit') m.st='back'; m.cs=''; } G.mode='regroup'; G.t=7; G.wild=0; G.crowd=0; for(const s of stands) if(s.down){ s.down=false; s.fall=0; s.g.rotation.set(0,s.yaw,0); s.g.quaternion.setFromEuler(s.g.rotation); }
  if(G.boss){ G.baton=true; G.stolen=0; held.baton.visible=true; CO.baton.visible=false; say('走得越快，音乐越快！',2.6); } else { CO.mode='return'; P.sit=true; P.x=seat.x; P.z=seat.z; P.yaw=wrap(seat.yaw+Math.PI); P.pitch=0; say('你被按回了座位',2.4); } P.hp=100; P.rollT=0; }
function restart(){ G.mode='count'; G.t=0; G.cs=0; G.rage=.12; G.crowd=0; const s=secAt(G.beat); G.from=G.beat=s.q>=3?M.sections[M.sections.indexOf(s)+1].b:s.b; G.ni=M.notes.findIndex(n=>n.b>=G.from-.01); part.forEach(p=>{ if(p.b>=G.from&&p.hit){ p.hit=0; G.good--; } }); for(const m of ORCH) m.a=.1; CO.a=.35; }
function dodge(){ if(!fighting()||P.dash>0||P.cool2>0) return; let f=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joy.y, s=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x; if(Math.hypot(f,s)<.2){ f=-.8; s=rnd()<.5?-.8:.8; } const l=Math.hypot(f,s),[a,b]=front(); P.dx=(a*f-b*s)/l; P.dz=(b*f+a*s)/l; P.dash=.24; P.cool2=.7; P.inv=Math.max(P.inv,.36); M.fx.whoosh(); }
function brawl(dt){ // 指挥的打法：靠近、举棒、扑过来、喘气；离远了就扔总谱
  const o=CO,f=o.f,w=f.wild,D=Math.hypot(P.x-o.x,P.z-o.z), turn=k=>{ o.yaw+=wrap(Math.atan2(P.x-o.x,P.z-o.z)-o.yaw)*Math.min(1,dt*k); }; f.t-=dt; f.thr-=dt; if((f.seen-=dt)<0) f.n=0; o.x+=o.vx*dt; o.z+=o.vz*dt; o.vx*=Math.max(0,1-dt*5); o.vz*=Math.max(0,1-dt*5); bound(o,o.z); let sp=0;
  if(f.st==='in'){ turn(5); if(D>2.4) { moveCO(P.x,P.z,1.6,dt); sp=1.6; } o.pose=sp?'run':'stare'; if(f.t<0) f.st='go'; }
  else if(f.st==='go'){ if(D>1.45){ sp=w?3.7:3.0; moveCO(P.x,P.z,sp,dt); o.pose='chase'; if(D>3&&f.thr<0){ f.st='aim'; f.t=.65; bookM.visible=true; word(o.x,o.y+2.3,o.z,'！',.7); } } else { f.st='wind'; f.t=w?.40:.55; word(o.x,o.y+2.3,o.z,'！',.7); } }
  else if(f.st==='wind'){ turn(9); o.pose='wind'; if(f.t<0){ f.st='hit'; f.t=.24; f.done=false; const d=D||1; o.vx=(P.x-o.x)/d*6.5; o.vz=(P.z-o.z)/d*6.5; M.fx.whoosh(); } }
  else if(f.st==='hit'){ o.pose='hit'; if(!f.done&&D<1.35){ f.done=true; hurt(w?15:12,o.x,o.z); } if(f.t<0){ f.st=w&&!f.two&&rnd()<.6?(f.two=1,'wind'):(f.two=0,'rest'); f.t=f.st==='wind'?.30:w?.65:.95; } }
  else if(f.st==='rest'){ o.pose='dazed'; if(f.t<0) f.st='go'; }
  else if(f.st==='stag'){ o.pose='dazed'; if(f.t<0) f.st=rnd()<.5?'go':'wind',f.t=.45; }
  else if(f.st==='hop'){ o.pose='wind'; turn(9); if(f.t<0){ f.st='go'; } }
  else if(f.st==='aim'){ turn(9); o.pose='wind'; if(f.t<0){ bookM.visible=false; const b=S.book(); b.castShadow=true; b.position.set(o.x,o.y+1.75,o.z); scene.add(b); const t=Math.max(.35,D/8.5); books.push({o:b,vx:(P.x-o.x)/t,vz:(P.z-o.z)/t,vy:(P.y+1.35-b.position.y+3.5*t*t)/t,t:0}); f.st='rest'; f.t=.45; f.thr=w?2:3.2; M.fx.whoosh(); } }
  { const ex=o.x-P.x,ez=o.z-P.z,e=Math.hypot(ex,ez)||.01; if(e<1.02){ o.x=P.x+ex/e*1.02; o.z=P.z+ez/e*1.02; if(o.vx*ex+o.vz*ez<0) o.vx=o.vz=0; } }
  o.spd+=(sp-o.spd)*Math.min(1,dt*9); }
function effects(dt){
  for(let i=fx.length;i--;){ const f=fx[i]; f.t+=dt; const k=f.t/f.life; if(k>=1){ scene.remove(f.o); if(f.o.isSprite) f.o.material.dispose(); fx.splice(i,1); continue; } if(f.star){ f.vy-=dt*8; f.o.position.x+=f.vx*dt; f.o.position.y+=f.vy*dt; f.o.position.z+=f.vz*dt; f.o.rotation.x+=dt*9; f.o.rotation.y+=dt*7; f.o.scale.setScalar(1.2*(1-k*k)); } else { const s=f.s*(k<.18?k/.18*1.25:1.25-.25*Math.min(1,(k-.18)*4)); f.o.scale.set(s,s*.625,1); f.o.position.y+=dt*.5; f.o.material.opacity=k>.65?(1-k)/.35:1; } }
  for(let i=books.length;i--;){ const b=books[i],p=b.o.position; b.t+=dt; b.vy-=7*dt; p.x+=b.vx*dt; p.y+=b.vy*dt; p.z+=b.vz*dt; b.o.rotation.x+=dt*11; b.o.rotation.y+=dt*6; let gone=p.y<floorY(p.x,p.z)+.05||b.t>3; if(!b.back&&Math.hypot(p.x-P.x,p.z-P.z)<.5&&p.y<P.y+2){ hurt(10,p.x-b.vx,p.z-b.vz); gone=true; } if(b.back&&CO.mode==='fight'&&Math.hypot(p.x-CO.x,p.z-CO.z)<.7){ const l=Math.hypot(b.vx,b.vz)||1; if(CO.f.st==='hop') CO.f.st='go'; hitCO(18,b.vx/l,b.vz/l); gone=true; } if(gone){ books.splice(i,1); b.back||p.y<floorY(p.x,p.z)+.1?loose.push({m:b.o,vx:b.vx*.2,vy:1.5,vz:b.vz*.2,s:[3,2,1],rest:false}):scene.remove(b.o); } }
  if(CO.stars){ CO.stars.position.set(CO.x-Math.sin(CO.yaw)*1.45*CO.fall,CO.y+.45+1.55*(1-CO.fall),CO.z-Math.cos(CO.yaw)*1.45*CO.fall); CO.stars.rotation.y+=dt*4; }
  const h=+$('hit').style.opacity; if(h>0) $('hit').style.opacity=Math.max(0,h-dt*1.8);
}

// ---------- 互动 ----------
const near=(o,r)=>Math.hypot(o.x-P.x,o.z-P.z)<r;
function action(){
  if(!live()) return null; if(fighting()) return touch?null:['闪开',dodge];
  if(G.mode!=='walkoff'&&!G.boss&&CO.g.visible&&near(CO,1.5)) { if(!G.baton&&CO.mode==='podium'&&G.mode!=='stare') return ['抢走指挥棒',steal]; if(G.baton) return ['把指挥棒还给指挥',()=>giveBack(false)]; }
  if(near(timp,1.75)) return ['敲定音鼓',()=>{ M.fx.drum(); P.kick=1; noise(.55); task('timp'); }];
  if(!P.sit&&near(seat,1.1)) return ['坐回座位',()=>{ P.sit=true; P.x=seat.x; P.z=seat.z; chairUp(seat.ci); }];
  if(!P.sit){ const [a,b]=front(), m=ORCH.find(m=>m.st!=='down'&&m.g.visible&&near(m,1.45)&&((m.x-P.x)*a+(m.z-P.z)*b)/Math.hypot(m.x-P.x,m.z-P.z)>.8); if(m) return ['敲TA脑袋',()=>{ const d=Math.hypot(m.x-P.x,m.z-P.z)||1; P.sw=1; P.kick=1; hitMan(m,(m.x-P.x)/d,(m.z-P.z)/d); noise(.35); G.rage+=.12; for(const q of ORCH) if(q!==m&&q.st==='sit'&&Math.hypot(q.x-m.x,q.z-m.z)<1.9&&rnd()<.7) rise(q,'circle',5+rnd()*4); }]; }
  const s=stands.find(s=>!s.down&&near(s,1.25)); if(s&&!P.sit) return ['推倒谱架',()=>knock(s)];
  return null;
}
function steal(){ G.baton=true; G.stolen=0; held.baton.visible=true; CO.baton.visible=false; CO.mode='chase'; CO.t=0; CO.a=1.35; for(const m of ORCH) m.a=Math.max(m.a,.9); M.fx.gasp(); task('baton'); say('走得越快，音乐越快！',2.6); }
function giveBack(caught){ G.baton=false; held.baton.visible=false; CO.baton.visible=true; CO.mode='return'; say(caught?'指挥棒被抢回去了':'指挥一把夺了回去'); M.fx.tap(); }
const act=()=>{ if(fighting()){ dodge(); return; } const a=action(); a?.[1](); };
function stare(){ G.mode='stare'; G.stares++; G.t=3.6; G.extra=0; G.crowd=1.1; M.hush(true); if(!G.blast) M.off(); for(const m of ORCH) m.a=1.3; CO.a=1.35; task('stare'); setTimeout(M.fx.cough,1700); say(G.boss?'……':['……','指挥受够了'][G.stares-1]||'……',3); if(G.baton&&!G.boss) giveBack(true); }

// ---------- 输入 ----------
addEventListener('keydown',e=>{ if(e.repeat||inC()||!$('menu').hidden||!$('end').hidden||!$('songs').hidden) return; const c=e.code; keys[c]=1; const d=/^(Digit|Numpad)([1-7])$/.exec(c); if(d) press(+d[2]); if(c==='Space'){ e.preventDefault(); document.activeElement?.blur?.(); blastOn(); } if(c==='KeyE') act(); if(c==='KeyQ') swap(); });
addEventListener('keyup',e=>{ keys[e.code]=0; const d=/^(Digit|Numpad)([1-7])$/.exec(e.code); if(d) release(+d[2]); if(e.code==='Space') blastOff(); });
addEventListener('blur',()=>{ for(const k in keys) keys[k]=0; blastOff(); M.off(); });
const swap=()=>{ const o=['tb','vio','cym']; blastOff(); pickKind(o[(o.indexOf(G.kind)+1)%3]); hint('换成'+NAMES[G.kind]); };
const hint=t=>say(G.kind==='cym'?'大镲：看到 × 就按任意数字':t,1.8);
const look=(dx,dy,k)=>{ P.yaw=wrap(P.yaw-dx*k); P.pitch=clamp(P.pitch-dy*k,-1.2,1.1); P.looked=.5; };
const V=$('view'); let drag=null;
V.addEventListener('pointerdown',e=>{ if(!live()) return; if(e.pointerType==='mouse'){ if(document.pointerLockElement===V){ if(e.button===0) blastOn(); else if(e.button===2) act(); return; } lock(); } drag={id:e.pointerId,x:e.clientX,y:e.clientY}; });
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
$('go').addEventListener('click',()=>begin()); $('again').addEventListener('click',()=>begin()); $('duel').addEventListener('click',()=>begin(true)); $('duel2').addEventListener('click',()=>begin(true));
$('free').addEventListener('click',()=>{ $('end').hidden=true; G.mode='free'; M.hush(true); if(G.losses>1){ G.losses=0; } lock(); say('音乐停了，你还在台上'); });
$('btnList').addEventListener('click',()=>$('list').classList.toggle('shut'));

// ---------- 乐谱条 ----------
const sc=$('strip'), sx=sc.getContext('2d'); let flash=0, flashOk=true; const mark=ok=>{ flash=1; flashOk=ok; };
function strip(dt){
  const w=sc.clientWidth,h=58,r=Math.min(2,devicePixelRatio||1); if(sc.width!==(w*r|0)){ sc.width=w*r|0; sc.height=h*r; } sx.setTransform(r,0,0,r,0,0); sx.clearRect(0,0,w,h);
  if(inC()){ stripC(w,h); return; }
  if(fighting()||G.mode==='fallen'||G.mode==='won'){ const m=16,g=w<500?34:60,L=(w-m*2-g)/2; sx.textBaseline='middle'; [[m,P.hp,'你',0,'#c98a12'],[m+L+g,CO.life,'指挥',1,'#a3182b']].forEach(([x,v,t,e,c])=>{ v=clamp(v/100,0,1); sx.fillStyle='#dcc99c'; sx.fillRect(x,28,L,16); sx.fillStyle=v<.3&&Math.sin(performance.now()/90)>0?'#ff5a3c':c; sx.fillRect(e?x+L*(1-v):x,28,L*v,16); sx.fillStyle='#2a0d10'; sx.font='700 15px "PingFang SC","Noto Sans SC",sans-serif'; sx.textAlign=e?'right':'left'; sx.fillText(t,e?x+L:x,15); }); sx.textAlign='center'; sx.font='900 20px sans-serif'; sx.fillText('VS',w/2,36); return; }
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
  if(P.dash>0){ P.dash-=dt; const oz=P.z; P.x+=P.dx*8.5*dt; P.z+=P.dz*8.5*dt; bound(P,oz); } if(P.vx||P.vz){ const oz=P.z; P.x+=P.vx*dt; P.z+=P.vz*dt; const k=Math.max(0,1-dt*6); P.vx=Math.abs(P.vx)<.05?0:P.vx*k; P.vz=Math.abs(P.vz)<.05?0:P.vz*k; bound(P,oz); }
  let v=0; if(l>.15&&!P.sit){ v=(keys.ShiftLeft||keys.ShiftRight||Math.hypot(joy.x,joy.y)>.95||fighting()?(fighting()?3.7:4.4):2.5)*Math.min(1,l); f/=l; s/=l; const [fx,fz]=front(), oz=P.z; P.x+=(fx*f-fz*s)*v*dt; P.z+=(fz*f+fx*s)*v*dt;
    for(const m of [...ORCH,CO]){ if(!m.g.visible||m.st==='down'||m===CO&&(m.mode==='ko'||m.mode==='fight')) continue; const dx=P.x-m.x,dz=P.z-m.z,d=Math.hypot(dx,dz)||.01; if(d<.5){ P.x=m.x+dx/d*.5; P.z=m.z+dz/d*.5; if(m.a<.8){ m.a=1; m.vj=1.2; } } }
    { const dx=P.x-timp.x,dz=P.z-timp.z,d=Math.hypot(dx,dz)||.01; if(d<.85){ P.x=timp.x+dx/d*.85; P.z=timp.z+dz/d*.85; } }
    for(const q of stands) if(!q.down&&near(q,.42)) knock(q);
    bound(P,oz); P.bob+=v*dt*3.1; }
  P.speed+=(v-P.speed)*Math.min(1,dt*6); P.y+=(floorY(P.x,P.z)-P.y)*Math.min(1,dt*10); P.h+=((P.sit?1.32:1.66)-P.h)*Math.min(1,dt*7);
  if(!P.sit){ for(const m of ORCH) if(near(m,2.6)) m.a=Math.max(m.a,Math.min(.5,m.a+dt*.9)); if(playing()){ CO.a=Math.max(CO.a,Math.min(.6,CO.a+dt*.6)); G.rage+=dt*.008; }
    if(P.z>7){ task('aisle'); G.crowd=Math.max(G.crowd,.8); } if(near({x:0,z:0},.75)&&CO.mode!=='podium') task('podium'); }
  // 手机上打架时，镜头自动跟住指挥
  if(fighting()&&touch&&(P.looked=(P.looked||0)-dt)<0){ P.yaw+=wrap(Math.atan2(P.x-CO.x,P.z-CO.z)-P.yaw)*Math.min(1,dt*4); P.pitch+=(-.04-P.pitch)*Math.min(1,dt*3); }
}
function moveCO(tx,tz,sp,dt){ const o=CO; if(o.z>4.65&&tz<4.6){ tx=0; tz=4.4; } else if(o.z<=4.65&&tz>4.6&&Math.abs(o.x)>.9){ tx=0; tz=4.5; } const dx=tx-o.x,dz=tz-o.z,d=Math.hypot(dx,dz)||.01,oz=o.z; if(d>.05){ const k=Math.min(d,sp*dt); o.x+=dx/d*k; o.z+=dz/d*k; o.yaw+=wrap(Math.atan2(dx,dz)-o.yaw)*Math.min(1,dt*8); }
  for(const m of ORCH){ if(!m.g.visible||m.st==='down') continue; const ex=o.x-m.x,ez=o.z-m.z,e=Math.hypot(ex,ez)||.01; if(e<.55){ o.x=m.x+ex/e*.55-ez/e*dt*1.6; o.z=m.z+ez/e*.55+ex/e*dt*1.6; } } for(const s of stands) if(!s.down&&Math.hypot(s.x-o.x,s.z-o.z)<.36) knock(s,o.x,o.z,false); bound(o,oz); return d; }
function conductor(dt){
  const o=CO; o.t+=dt;
  if(o.mode==='fight') brawl(dt);
  else if(o.mode==='ko'){ o.pose='down'; o.spd=0; o.x+=o.vx*dt; o.z+=o.vz*dt; o.vx*=Math.max(0,1-dt*4); o.vz*=Math.max(0,1-dt*4); bound(o,o.z); }
  else if(o.mode==='cheer'){ o.pose='cheer'; o.spd=0; o.yaw+=wrap(Math.atan2(P.x-o.x,P.z-o.z)-o.yaw)*Math.min(1,dt*6); }
  else if(o.mode==='chase'||o.mode==='return'){ const c=o.mode==='chase', sp=c?2.25+Math.min(1.2,o.t*.05):3, d=moveCO(c?P.x:0,c?P.z:0,sp,dt); o.spd=sp; o.pose=c?'chase':'run'; if(c){ o.a=1.35; if(near(o,.95)&&o.t>1.2) startFight('指挥追上你了！'); } else if(d<.12){ o.mode='podium'; o.x=o.z=0; } }
  else { o.spd=0; o.pose='idle'; o.yaw+=wrap(Math.PI-o.yaw)*Math.min(1,dt*6); }
  o.y+=(floorY(o.x,o.z)-o.y)*Math.min(1,dt*10);
}
const eye=new T.Vector3(), aR=new T.Vector3(), aL=new T.Vector3(), pole=new T.Vector3(-.8,-1,-.2), dv=new T.Vector3();
function people(dt){
  cam.getWorldPosition(eye); const inc=inC(); if(inc) eye.set(0,1.95,0); const menu=G.mode==='menu', staring=G.mode==='stare'||menu, s=secAt(G.beat), cnt={}, on={};
  for(const m of [...ORCH,CO]){ if(!m.g.visible) continue;
    if(!G.blast) m.a=Math.max(0,m.a-dt*(m===CO?.16:.14));
    const isC=m===CO, seated=!isC&&m.st==='sit', busy=isC?['fight','ko','chase','return','cheer'].includes(m.mode):!seated, down=m.pose==='down', running=m.pose==='panic'||m.pose==='run';
    const cAct=inc&&seated&&G.mode==='cond'&&Q.on[m.kind]&&Q.moving&&!(m.wv>0&&m.wt<0), lookAt=!down&&!running&&(inc?!isC&&!cAct:staring||busy||m.a>.28), mad=menu?m.ph>.07||isC:m.a>.42;
    K.face(m,down?'ko':inc?(m.pose==='panic'&&!m.happy?'scare':'calm'):busy?(m.pose==='panic'||m.pose==='cower'?'scare':m.pose==='cheer'&&!isC?'calm':m.pose==='run'?'calm':m.pose==='dazed'?'scare':'mad'):lookAt&&mad?(isC||m.ph>.012?'mad':'scare'):'calm');
    let yw=0,pt=0; if(lookAt){ yw=wrap(Math.atan2(eye.x-m.x,eye.z-m.z)-m.yaw); const hy=m.y+(m.sitk>.5?1.30:1.70); pt=-Math.atan2(eye.y-hy,Math.hypot(eye.x-m.x,eye.z-m.z)); }
    const lim=busy?.5:1.15, uy=clamp(yw*.45,-lim,lim), k=Math.min(1,dt*(lookAt?5.5*m.lag:3)); m.uy+=(uy-m.uy)*k; m.hy+=(clamp(yw-uy,-1.5,1.5)-m.hy)*k; m.hp+=(clamp(pt,-.6,.6)-m.hp)*k;
    if(m.vj||m.jump){ m.vj-=dt*11; m.jump+=m.vj*dt; if(m.jump<=0){m.jump=0;m.vj=0;} }
    m.up.rotation.y=m.uy; m.neck.rotation.set(m.hp-m.up.rotation.x*.8,m.hy,down?Math.sin(m.clock*3)*.1:0,'YXZ');
    m.g.position.set(m.x,m.y+m.jump+(m.fall||0)*.13,m.z); m.g.rotation.y=m.yaw; if(seated&&m.kind!=='timp'&&m.sitk<1){ const q=.32*(1-m.sitk); m.g.position.x+=Math.sin(m.yaw)*q; m.g.position.z+=Math.cos(m.yaw)*q; }
    if(!isC) m.g.rotation.z=inc&&seated?Math.sin((Q.moving?Q.u*Math.PI:Q.clock*3))*.12*Q.swayK:0;
    if(isC) continue;
    if(inc){ const b=Q.u*Q.song.per+m.ph; if(seated) m.pose=m.wv>0&&m.wt<0||G.mode==='bow'&&m.kind==='vc'?'cheer':cAct?'play':'idle'; Anim.step(m,dt,{act:cAct,w:cAct?Math.sin(b*Math.PI*.5*(Q.song.per>1?1:2)):0,b,amp:clamp(.3+Q.dyn*.85,.3,1.15),still:true}); continue; }
    cnt[m.kind]=(cnt[m.kind]||0)+1; const act=seated&&playing()&&s.active.includes(m.kind)&&m.a<.78, b=G.beat+m.ph; if(act) on[m.kind]=(on[m.kind]||0)+1;
    if(seated) m.pose=act?'play':'idle'; Anim.step(m,dt,{act,w:act?Math.sin(b*Math.PI*(s.q<1?1:.5)):0,b,amp:s.q<1?1:.65,still:!staring&&m.a<.3});
  }
  if(playing()) for(const k in cnt) M.mix(k,.12+.88*(on[k]||0)/ORCH.filter(m=>m.kind===k).length);
  const c=CO; let o={}; if(c.mode==='podium'){ const b=G.beat*Math.PI; aR.set(-.27,.42,.40); aL.set(.27,.42,.40);
    if(G.mode==='stare'||c.a>.6&&!menu||menu){ c.pose='stare'; const S0=c.B[5].position; dv.set(eye.x,eye.y-.25,eye.z); c.up.worldToLocal(dv); dv.sub(S0).normalize().multiplyScalar(.56); aL.copy(S0).add(dv); aR.set(-.32,.05,.10); if(menu) aR.set(-.30,.62,.30); }
    else if(G.mode==='count') aR.y+=.16+Math.max(0,Math.sin(G.t*9))*.16;
    else if(playing()){ const A=s.q>=3?0:s.q<1?1:s.q>1.3?.4:.65; aR.set(-.26-Math.sin(b/2)*A*.17,.30+A*.36*Math.abs(Math.cos(b/2)),.44); aL.set(.26+Math.sin(b/2)*A*.13,.28+A*.30*Math.abs(Math.cos(b/2)),.42); if(s.q>=3){ aR.set(-.30,.72,.25); aL.set(.30,.72,.25); } }
    o={R:aR,L:aL,pole}; }
  if(inc){ c.pose='idle'; const e=Q.ges, hx=W.hx, hy=W.hy; aR.set(-.26-hx*.26,.46-hy*.32,.40); aL.set(.28+hx*.14,.42-hy*.20,.40);
    if(e==='up'){ aL.set(.34,.92,.16); aR.set(-.34,.92,.16); } else if(e==='stop'){ aL.set(.10,.66,.44); aR.set(-.12,.66,.44); } else if(e==='cue') aL.set(.16-Math.sin(Q.gx)*.42,.56,.48); else if(e==='calm') aL.set(.24,.14,.50); o={R:aR,L:aL,pole}; }
  if(c.g.visible) Anim.step(c,dt,o);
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
  P.sw=Math.max(0,P.sw-dt/(COOL[G.kind]*.95)); { const k=1-P.sw, on=P.sw>0, a=on?Math.sin(Math.min(1,k*1.5)*Math.PI):0, w2=on&&k<.25?k*4:0, sd=P.side||1;
    if(G.kind==='tb'){ held.tb.position.x+=-a*.20; held.tb.position.y+=a*.10; held.tb.position.z-=a*.42; held.tb.rotation.y=.02+(on?(w2?-.5*w2:-.5+1.25*Math.min(1,(k-.25)*2.4))*a*sd*-1:0); held.tb.rotation.z=a*.3; }
    if(G.kind==='vio'){ held.vio.position.z-=a*.22; held.vio.position.x+=a*.12*sd; held.bow.rotation.y=a*1.1*sd; held.bow.position.z=-a*.35; } else held.bow.rotation.y=0;
    if(G.kind==='cym'){ held.cym.position.z-=a*.34; held.cym.position.y+=a*.12; } }
  P.roll+=(P.rollT-P.roll)*Math.min(1,dt*(P.rollT?3:7));
  cam.position.set(P.x,P.y+P.h+boby*1.5,P.z); cam.rotation.set(P.pitch,P.yaw,P.roll+(P.dash>0?-.05*Math.sign(P.dx||1):0));
}
// ---------- 当指挥 ----------
// 一笔 = 一拍：每次换方向（或重新按下再划）就是下一拍。乐团的拍子跟着你走，划多大就多响，停手就停下等你。
const SEC=[['vn','小提琴'],['vc','大提琴'],['fl','木管'],['hn','圆号'],['timp','定音鼓']], SN=Object.fromEntries(SEC), CC={vn:'#c98a12',vc:'#8a4a1c',fl:'#3f6f8a',hn:'#a3182b',timp:'#5a3a6a'};
const CMD=[['stand','起立'],['jump','跳一下'],['wave','人浪'],['sway','摇摆'],['run','跑圈'],['stop','收']];
const conducting=()=>G.mode==='cond', inC=()=>G.mode==='cond'||G.mode==='bow';
// 每一笔的终点；起点是上一笔的终点。y 向下为正
const PAT={2:[[.12,.85],[0,-1]],3:[[0,.85],[.85,.55],[0,-1]],4:[[0,.85],[-.8,.3],[.8,.3],[0,-1]]};
const Q={song:null,free:store.get('free',false),view:null,on:{},best:store.get('best',{})};
const W={id:null,ax:0,ay:0,cx:0,cy:0,x:0,y:0,h:null,len:0,fired:true,lt:0,ref:300,trail:[],hx:0,hy:-1,pos:[0,-1]};
const patN=()=>PAT[Q.song.meter], ends=k=>patN()[((k%Q.song.meter)+Q.song.meter)%Q.song.meter];
function along(u){ // 示范球：u 从 0 起，第 k 拍走第 k 笔；带一点弧度和落点的弹性
  const k=Math.floor(u+1e-6), f=u-k, a=ends(k-1), b=ends(k), e=f*f*(3-2*f), dx=b[0]-a[0], dy=b[1]-a[1], bow=Math.sin(f*Math.PI)**2*.13; return [a[0]+dx*e+dy*bow, a[1]+dy*e-dx*bow]; }
const bpsAt=b=>{ const s=Q.song, k=clamp(b/s.total,0,1); return (s.bps[0]+(s.bps[1]-s.bps[0])*k)/s.per; };   // 目标：每秒几笔
const dynName=d=>d<.38?'轻':d<.68?'中':'响';
const wantDyn=b=>{ let d=Q.song.dyn; for(const p of Q.song.plan) if(b>=p[0]-.01) d=p[1]; return d; };

function beginC(id,o={}){ M.init(); M.off(); blastOff(); clearFx(); mode(''); G.mode='cond'; G.blast=false; G.boss=false; G.baton=false; G.rage=G.crowd=G.wild=0; G.t=0; G.stop=0;
  const song=Songs.find(s=>s.id===id); Object.assign(Q,{song,tut:o.tut?0:-1,tn:0,free:o.tut?true:Q.free,u:0,k:0,ni:0,bps:bpsAtSong(song),dyn:.5,show:.5,last:-9,clock:0,run:false,halt:false,wait:0,idle:0,right:0,strokes:0,tempoN:0,tempoOk:0,dynN:0,dynOk:0,dynB:-1,fast:0,cues:[],stand:false,sway:false,swayK:0,ges:'',gt:0,ran:false,look:0,lookT:0,tip:'',tipT:0,fb:'',fbT:0,slow:0});
  Q.on={}; for(const [k] of SEC) Q.on[k]=song.start.includes(k);
  for(const [b,d,a,z] of song.plan){ if(a) Q.cues.push({b,k:a,on:true,st:0}); if(z) Q.cues.push({b,k:z,on:false,st:0}); if(d!==wantDyn(b-1)) Q.cues.push({b,d,st:0}); }
  if(Q.view===null) Q.view=innerHeight>innerWidth?1:0;
  Object.assign(P,{x:0,z:0,yaw:0,pitch:-.12,sit:false,h:1.66,y:.24,speed:0,vx:0,vz:0,dash:0,roll:0,rollT:0,hp:100});
  Object.assign(CO,{x:0,z:0,y:.24,yaw:Math.PI,mode:'cond',a:0,life:100,vx:0,vz:0,jump:0,vj:0,bald:false,spd:0}); CO.wig.visible=true; K.face(CO,'calm'); CO.baton.visible=true; held.baton.visible=held.tb.visible=held.vio.visible=held.cym.visible=false;
  for(const s of stands){ s.down=false; s.fall=0; s.g.rotation.set(0,s.yaw,0); } loose.splice(0).forEach(l=>scene.remove(l.m));
  for(const m of ORCH){ m.a=0; m.bald=false; m.wig.visible=true; m.stand=false; m.wv=0; sitDown(m); } chairUp(seat.ci);
  Object.assign(W,{id:null,h:null,len:0,fired:true,trail:[],hx:0,hy:-1});
  document.body.classList.remove('bow'); document.body.classList.add('cond'); $('menu').hidden=$('end').hidden=$('songs').hidden=true; $('hud').hidden=false; document.exitPointerLock?.(); $('act').hidden=true; actTxt=''; partTxt=''; $('say').style.opacity=0;
  $('cSkip').textContent=o.tut?'跳过':'结束'; resize(); M.hush(false); for(const [k] of SEC) M.mix(k,0); secBtns(); tutText(); if(!o.tut) tip(Q.free?'按住画面划动指挥棒，一笔就是一拍':'跟着金色圆点划，一笔就是一拍',6); }
const bpsAtSong=s=>s.bps[0]/s.per;
function leaveC(){ document.body.classList.remove('cond','bow'); wipe(); for(const m of ORCH){ m.stand=false; m.wv=0; m.g.rotation.z=0; m.g.position.z=m.z; K.club(m,false); } for(const k of ['vn','vc','fl','hn','timp']) M.mix(k,1); held.baton.visible=false; held.baton.scale.x=1; held.baton.position.set(-.3,-.22,-.55); held.baton.rotation.set(0,0,0); CO.g.visible=true; CO.mode='podium'; Q.song=null; }
const tip=(t,d=3)=>{ if(Q.tip!==t){ Q.tip=t; $('tip').firstElementChild.textContent=t; } Q.tipT=d; $('tip').style.opacity=t?1:0; };

// ----- 识别手势 -----
const wrapA=a=>Math.abs(wrap(a));
function wandDown(x,y,t){ const g=guideBox(); W.ref=Math.min(Math.min(innerWidth,innerHeight)*.6,330); const p=Q.run||Q.k?ends(Q.k-1):[0,-1]; Object.assign(W,{ax:x,ay:y,x,y,cx:x-p[0]*g.r,cy:y-p[1]*g.r,h:null,len:0,fired:false,lt:t}); W.trail.length=0; }
function wandMove(x,y,t){ W.x=x; W.y=y; W.trail.push([x,y,Q.clock]); if(W.trail.length>60) W.trail.shift(); const dx=x-W.ax, dy=y-W.ay, d=Math.hypot(dx,dy); if(d<6) return; const h=Math.atan2(dy,dx);
  if(W.h===null||wrapA(h-W.h)>1.13||t-W.lt>.5){ if(W.h!==null&&W.fired) W.amp=W.len/W.ref*(W.f||1); W.h=h; W.len=0; W.fired=false; W.sx=W.ax; W.sy=W.ay; }
  else W.h=wrap(W.h+wrap(h-W.h)*.25);
  W.len+=d; W.ax=x; W.ay=y; W.lt=t; if(!W.fired&&W.len>=16){ W.fired=true; stroke(t,Math.atan2(y-W.sy,x-W.sx)); }
  if(W.fired){ const a=clamp(W.len/W.ref*(W.f||1),0,1.1); if(a>Q.dyn) Q.dyn+=(a-Q.dyn)*.35; else W.cur=a; } }
function wandUp(){ if(W.fired&&W.h!==null) W.amp=W.len/W.ref*(W.f||1); W.id=null; W.h=null; W.fired=true; }
function stroke(t,dir){
  const iv=t-Q.last; if(iv<.13) return; if(W.amp!==undefined){ Q.dyn+=(clamp(W.amp,0,1.1)-Q.dyn)*.5; W.amp=undefined; }
  Q.halt=false; Q.last=t; Q.idle=0; if(Q.ges==='stop') Q.ges='';
  if(iv<1.7) Q.bps+=(clamp(1/iv,.35,4)-Q.bps)*(iv<.9/Q.bps||iv>1.1/Q.bps?.5:.35);
  if(!Q.free) Q.bps+=(bpsAt(Q.u*Q.song.per)-Q.bps)*.12;
  if(!Q.run){ Q.run=true; Q.k=Math.ceil(Q.u-.03); }
  const a=ends(Q.k-1), b=ends(Q.k), good=Math.cos(Math.atan2(b[1]-a[1],b[0]-a[0])-dir)>.55; Q.lastGood=good; Q.gT=.35; W.f=good?1.85/Math.hypot(b[0]-a[0],b[1]-a[1]):1;
  if(Q.k+1-Q.u<2.6){ Q.k++; Q.strokes++; if(good) Q.right++; if(!Q.free&&Q.strokes>4){ const r=Q.bps/bpsAt(Q.u*Q.song.per); Q.tempoN++; Q.tempoOk+=r>.8&&r<1.24?1:r>.62&&r<1.5?.5:0; } }
  if(Q.tut>=0) tutStroke(good); }

// ----- 声部与口令 -----
const cueNow=k=>Q.cues.find(c=>c.k===k&&!c.st&&Q.u*Q.song.per>c.b-5);
function section(k,x){ if(!conducting()) return; const on=Q.on[k]=!Q.on[k], b=Q.u*Q.song.per, c=Q.free?null:Q.cues.find(c=>c.k===k&&!c.st&&c.on===on); M.init();
  const L=ORCH.filter(m=>m.kind===k&&m.st==='sit'); for(const m of L){ if(on) m.vj=1.5+rnd()*.5; } const m=L[L.length>>1]; if(m) word(m.x,m.y+2.1,m.z,on?'进！':'停',1);
  if(c){ const e=b-c.b, s=e>-5&&e<5?1:e<=-5&&e>-9?.5:e>=5?.5:0; if(s){ c.st=s===1?1:2; note(s===1?SN[k]+(on?'进得正好':'收得干净'):SN[k]+(e<0?'早了一点':'晚了一点'),s===1); if(s===1) M.fx.pop(); } }
  Q.look=lookOf(k); Q.lookT=1.6; Q.ges=on?'cue':'calm'; Q.gt=.7; Q.gx=Q.look; if(Q.tut===4&&k==='hn'&&on) tutNext(); secBtns(); }
const note=(t,ok)=>{ Q.fb=t; Q.fbT=1.8; $('part').textContent=t; $('part').style.color=ok===false?'#a3182b':ok?'#7a5200':''; partTxt=t; };
const lookOf=k=>{ let a=0,n=0; for(const m of ORCH) if(m.kind===k){ a+=Math.atan2(m.hx,-m.hz); n++; } return a/n; };
function command(c){ if(!conducting()) return; M.init(); Q.ges=c==='stop'?'stop':'up'; Q.gt=c==='stop'?1.4:.9;
  const L=ORCH.filter(m=>m.st==='sit');
  if(c==='stand'){ Q.stand=!Q.stand; L.forEach(m=>{ if(m.kind!=='vc'&&m.kind!=='timp') m.stand=Q.stand; }); }
  else if(c==='jump'){ Q.ges='up'; L.forEach(m=>{ m.vj=2.7+rnd()*.5; }); M.fx.whoosh(); }
  else if(c==='wave'){ L.forEach(m=>{ m.wt=(Math.atan2(m.hx,-m.hz)+1.3)*.55+.05; m.wv=.75; }); M.fx.whoosh(); }
  else if(c==='sway') Q.sway=!Q.sway;
  else if(c==='run'){ if(Q.ran) return; Q.ran=true; ORCH.forEach(m=>{ if(m.kind==='timp'||m.st!=='sit') return; m.stand=false; m.wv=0; K.club(m,false); rise(m,'circle',4.5+rnd()*2); m.dir=1; m.fast=3.4+rnd()*.8; m.happy=true; }); M.fx.yelp(); }
  else if(c==='stop'){ Q.halt=true; Q.run=false; Q.u=Math.min(Q.u,Q.k); Q.k=Math.ceil(Q.u-.03); M.hush(true); setTimeout(()=>inC()&&M.hush(false),260); M.fx.whoosh(); }
  if(Q.tut===5&&c!=='stop') tutNext(); else if(Q.tut===6&&c==='stop') tutNext(); secBtns(); }
let btnKey=''; function secBtns(){ const key=SEC.map(([k])=>(Q.on[k]?1:0)+(cueNow(k)&&!Q.free||Q.tut===4&&k==='hn'?'c':'')).join()+Q.stand+Q.sway+Q.tut; if(key===btnKey) return; btnKey=key;
  $('secs').querySelectorAll('button').forEach(b=>{ const k=b.dataset.k; b.setAttribute('aria-pressed',!!Q.on[k]); b.classList.toggle('want',!Q.free&&!!cueNow(k)||Q.tut===4&&k==='hn'); });
  $('cmds').querySelectorAll('button').forEach(b=>{ const c=b.dataset.c; if(c==='stand') b.textContent=Q.stand?'坐下':'起立'; b.setAttribute('aria-pressed',c==='stand'&&Q.stand||c==='sway'&&Q.sway); b.classList.toggle('want',Q.tut===5&&c==='stand'||Q.tut===6&&c==='stop'); }); }

// ----- 动作教学 -----
const TUT=['按住画面，跟着金色圆点划：下、左、右、上。一笔就是一拍','很好！划大一点，乐团就更响','划小一点，乐团就轻下来','划快一点，音乐就跟着快','点亮“圆号”，让他们加入','试试“起立”，全团听你的','点“收”，全场一起停住'];
function tutText(){ if(Q.tut>=0) tip(`${Q.tut+1}/${TUT.length}　${TUT[Q.tut]}`,1e9); btnKey=''; secBtns(); }
function tutNext(){ Q.tut++; Q.tn=0; M.fx.pop(); if(Q.tut>=TUT.length){ Q.tut=-2; tip('全学会了，去挑一首歌吧',9); store.set('taught',1); setTimeout(()=>{ if(conducting()&&Q.tut===-2) songList(); },2600); return; } tutText(); }
function tutStroke(good){ const s=Q.tut; if(s===0){ if(good) Q.tn++; if(Q.tn>=8||Q.strokes>=16) tutNext(); } else if(s===1){ Q.tn=Q.dyn>.62?Q.tn+1:0; if(Q.tn>=3) tutNext(); } else if(s===2){ Q.tn=Q.dyn<.38?Q.tn+1:0; if(Q.tn>=3) tutNext(); } else if(s===3){ Q.tn=Q.bps>bpsAt(0)*1.3?Q.tn+1:0; if(Q.tn>=4) tutNext(); } }

// ----- 每帧：拍子跟着手走 -----
function tickC(dt){
  Q.clock+=dt; const s=Q.song, per=s.per; Q.gt-=dt; if(Q.gt<=0&&Q.ges!=='stop') Q.ges=''; if(Q.tipT>0&&(Q.tipT-=dt)<=0&&Q.tut<0) $('tip').style.opacity=0; if(Q.fbT>0&&(Q.fbT-=dt)<=0){ $('part').style.color=''; partTxt=''; } Q.gT=(Q.gT||0)-dt;
  Q.moving=false;
  if(Q.run){ const err=(Q.k-1)-Q.u, rate=Q.bps*clamp(1+err*.55,.6,1.7), lim=Q.k-.015, was=Q.u; Q.u=Math.min(Math.max(Q.u,lim),Q.u+rate*dt); if(Q.u>=lim) Q.u=Math.max(was,lim); Q.wait=Q.u-was<1e-4?Q.wait+dt:0; Q.moving=Q.wait<.3; Q.idle=Q.wait;
    const b=Q.u*per, ahead=Math.min(b+.12*rate*per,Q.k*per-.01); for(;Q.ni<s.notes.length&&s.notes[Q.ni].b<ahead;Q.ni++){ const n=s.notes[Q.ni]; if(!Q.on[n.v]) continue; const r=Math.max(.5,Q.bps*per); M.play(n,M.now()+Math.max(.005,(n.b-b)/r),Math.min(3,n.d/r),0); }
    if(Q.wait>3.2&&Q.wait-dt<=3.2){ M.fx.cough(); if(Q.tut<0) tip('大家在等你的下一拍',3); }
    // 太快了，乐手会跟不上
    if(Q.bps>bpsAt(b)*1.7&&Q.moving) { if((Q.fast+=dt)>2.4){ Q.fast=.9; const L=ORCH.filter(m=>m.st==='sit'&&m.kind!=='timp'&&Q.on[m.kind]); const m=L[rnd()*L.length|0]; if(m){ m.stand=false; hitMan(m,rnd()-.5,.2); if(Q.tut<0) note('太快了，有人跟不上！',false); } } } else Q.fast=Math.max(0,Q.fast-dt);
    if(!Q.free){ const bi=Math.floor(b); if(bi!==Q.dynB&&bi>2&&Q.moving){ Q.dynB=bi; Q.dynN++; const e=Math.abs(Math.min(Q.dyn,.95)-wantDyn(b)); Q.dynOk+=e<.2?1:e<.32?.5:0; }
      for(const c of Q.cues){ if(c.st) continue; if(!c.pre&&b>c.b-5){ c.pre=1; if(c.k){ Q.look=lookOf(c.k); Q.lookT=3; if(Q.on[c.k]===c.on) c.st=2; else tip(c.on?`${SN[c.k]}准备，点亮他们`:`让${SN[c.k]}停下`,4.5); } } if(c.d!==undefined&&b>=c.b-2){ c.st=3; tip(c.d<.38?'轻下来，划小一点':'响起来，划大一点',3.5); } if(c.k&&!c.st&&b>c.b+9){ c.st=4; note(SN[c.k]+'没等到你的手势',false); } }
    }
    if(b>=s.total-.35){ if(Q.tut!==-1||Q.free){ Q.u-=s.total/per; Q.k-=s.total/per; Q.ni=0; Q.loops=(Q.loops||0)+1; } else { endC(); return; } } }
  Q.show+=((Q.halt||!Q.moving?0:clamp(Q.dyn,.08,1.05))-Q.show)*Math.min(1,dt*7); for(const [k] of SEC) M.mix(k,Q.on[k]?.16+1.25*Math.min(1,Q.dyn):0);
  // 乐手
  Q.swayK+=((Q.sway?1:0)-Q.swayK)*Math.min(1,dt*3); for(const m of ORCH){ if(m.wv>0){ if((m.wt-=dt)<0){ if(m.wv===.75){ K.club(m,m.kind!=='vc'); m.vj=1.6; } m.wv=Math.max(0,m.wv-dt); if(!m.wv) K.club(m,false); } } }
  if(Q.ran&&ORCH.every(m=>m.st==='sit')){ Q.ran=false; ORCH.forEach(m=>{ m.happy=false; if(Q.stand&&m.kind!=='vc'&&m.kind!=='timp') m.stand=true; }); for(const q of stands) if(q.down){ q.down=false; q.fall=0; q.g.rotation.set(0,q.yaw,0); q.g.quaternion.setFromEuler(q.g.rotation); } }
  wandPose(dt); camC(dt); people(dt); crew(dt); things(dt); effects(dt); hall.crowd(P,0,dt,0); if(sayT>0&&(sayT-=dt)<=0) $('say').style.opacity=0;
  secBtns(); strip(dt); guide(); marks();
  if(Q.fbT<=0){ const t=Q.tut>=0?'动作教学 · 小星星':Q.halt?'已收住，再划就继续':!Q.run?`${s.name} · 等你起拍`:s.name+(Q.free?' · 自由指挥':''); if(t!==partTxt) $('part').textContent=partTxt=t; }
  const r=Q.run?Q.bps/bpsAt(Q.u*per):1; $('spd').style.left=clamp(50+Math.log2(r)*62,4,96)+'%'; }
const wipe=()=>{ $('guide').getContext('2d').clearRect(0,0,9999,9999); for(const a of arrows) a.visible=false; };
function endC(){ wipe(); document.body.classList.add('bow'); G.mode='bow'; G.t=5.2; Q.run=false; W.id=null; tip(''); $('tip').style.opacity=0; for(const m of ORCH) if(m.st==='sit'&&m.kind!=='timp') m.stand=m.kind!=='vc'; setTimeout(M.fx.clap,500); setTimeout(M.fx.win,300); say('谢幕！',3); }
function tickBow(dt){ G.t-=dt; Q.clock+=dt; Q.moving=false; Q.ges='up'; Q.yaw=(Q.yaw||0); wandPose(dt); camC(dt,G.t<4.2); people(dt); crew(dt); things(dt); effects(dt); hall.crowd(P,1.1,dt,.7); if(sayT>0&&(sayT-=dt)<=0) $('say').style.opacity=0; strip(dt); if(G.t<=0) scoreC(); }
function scoreC(){ const s=Q.song, tm=Q.tempoOk/Math.max(1,Q.tempoN), dy=Q.dynOk/Math.max(1,Q.dynN), cs=Q.cues.filter(c=>c.k), cu=cs.reduce((a,c)=>a+(c.st===1?1:c.st===2?.5:0),0)/Math.max(1,cs.length), tot=Math.round(100*(tm*.4+dy*.3+cu*.3)), st=tot>=90?5:tot>=75?4:tot>=58?3:tot>=40?2:1;
  const best=Math.max(Q.best[s.id]||0,st); Q.best[s.id]=best; store.set('best',Q.best);
  $('eT').textContent=['《乐团决定自己演》','《指挥好像在赶蚊子》','《大体上跟得上》','《一位像样的指挥》','《全场起立，返场三次》'][st-1];
  const low=[[tm,'速度忽快忽慢，下次跟着金色圆点走。'],[dy,'强弱不够分明，轻的时候划小，响的时候划大。'],[cu,'有几个声部没等到你的手势，看到按钮闪就点。']].sort((a,b)=>a[0]-b[0])[0]; $('eP').textContent=`${s.name}　${'★'.repeat(st)}${'☆'.repeat(5-st)}　`+(low[0]>.8?'速度、强弱、声部都稳稳的。':low[1]);
  $('stats').innerHTML=[[Math.round(tm*100),'速度'],[Math.round(dy*100),'强弱'],[Math.round(cu*100),'声部']].map(([a,b])=>`<div><b>${a}</b>${b}</div>`).join('');
  const id=s.id; leaveC(); G.mode='cend'; $('hud').hidden=true; endBtns(true); $('end').hidden=false; $('cAgain').dataset.s=id; $('cAgain').focus(); }
const endBtns=c=>{ for(const i of ['again','duel2','free']) $(i).hidden=c; for(const i of ['cAgain','cList']) $(i).hidden=!c; };
function songList(){ if(Q.song) leaveC(); Q.free=store.get('free',false); M.off(); G.mode='menu'; $('hud').hidden=$('end').hidden=$('menu').hidden=true; $('songs').hidden=false; for(const m of ORCH) sitDown(m); $('hud').hidden=true; clearFx(); loose.splice(0).forEach(l=>scene.remove(l.m)); held.baton.visible=false; CO.baton.visible=CO.g.visible=true;
  $('slist').innerHTML=`<button data-s="" class="${store.get('taught',0)?'':'want'}">动作教学<small>一分钟学会</small></button>`+Songs.map(s=>`<button data-s="${s.id}">${s.name}<small>${s.by} · ${s.level}</small><small>${Q.best[s.id]?'★'.repeat(Q.best[s.id])+'☆'.repeat(5-Q.best[s.id]):'还没指挥过'}</small></button>`).join(''); freeBtns(); }
const freeBtns=()=>{ $('mGuide').setAttribute('aria-pressed',!Q.free); $('mFree').setAttribute('aria-pressed',Q.free); };

// ----- 画面 -----
function wandPose(dt){ // 手的位置 -1..1：按着就跟手指；没按就自己示范
  let x,y; if(W.id!==null){ const r=Math.max(60,guideBox().r); x=clamp((W.x-W.cx)/r,-1.3,1.3); y=clamp((W.y-W.cy)/r,-1.3,1.2); } else if(!Q.run&&conducting()&&!Q.halt){ const a=along(Q.clock*bpsAt(0)); x=a[0]*.8; y=a[1]*.8; } else { x=W.hx*.9; y=W.hy; } const k=Math.min(1,dt*20); W.hx+=(x-W.hx)*k; W.hy+=(y-W.hy)*k; }
function camC(dt,crowd){ const por=innerHeight>innerWidth, first=Q.view===0; CO.g.visible=!first; held.baton.visible=first&&!crowd; CO.mode='cond';
  Q.lookT-=dt; const tgt=Q.lookT>0?Q.look:0, lim=first?(por?.95:.55):(por?.34:.12); Q.cy=(Q.cy||0)+(clamp(tgt,-lim,lim)-(Q.cy||0))*Math.min(1,dt*3);
  if(crowd){ Q.turn=Math.min(1,(Q.turn||0)+dt*1.1); } else Q.turn=0; const e=Q.turn*Q.turn*(3-2*Q.turn);
  if(first) { cam.position.set(0,2.02,.25-e*.25); cam.rotation.set(-.13+e*.10,-Q.cy+e*Math.PI,0); }
  else if(crowd){ cam.position.set(e*.4,3.0-.2*e,(por?5.3:4.4)*(1-e)-4.2*e); cam.lookAt(0,1.2+.2*e,-2.8*(1-e)+4*e); }
  else { cam.position.set(Math.sin(Q.cy)*-1.2,por?3.35:2.95,por?5.4:4.3); cam.lookAt(Math.sin(Q.cy)*3.4,por?.55:.8,-2.9); }
  P.yaw=0; held.baton.scale.x=-1; held.baton.position.set(.20+W.hx*.16,-.17-W.hy*.13,-.55); held.baton.rotation.set(W.hy*.35,0,-W.hx*.25); }
const guideBox=()=>{ const w=innerWidth,h=innerHeight, por=h>w, d=Q.free||!Q.song?.5:wantDyn(Q.u*Q.song.per+1), T0=Q.tut===1?.85:Q.tut===2?.25:Q.tut>=0?.5:d; return {x:w/2,y:por?h*.655:h*.60,r:Math.max(40,T0*Math.min(Math.min(w,h)*.6,330)/1.85)}; };
function guide(){ const c=$('guide'), x=c.getContext('2d'), r=Math.min(2,devicePixelRatio||1), w=innerWidth,h=innerHeight; if(c.width!==(w*r|0)||c.height!==(h*r|0)){ c.width=w*r|0; c.height=h*r|0; } x.setTransform(r,0,0,r,0,0); x.clearRect(0,0,w,h); if(!conducting()) return;
  const g=guideBox(); Q.gr=(Q.gr||g.r)+(g.r-(Q.gr||g.r))*.12; const R0=Q.gr, X=p=>g.x+p[0]*R0, Y=p=>g.y+p[1]*R0; x.lineCap=x.lineJoin='round';
  if(!Q.free||!Q.run||Q.tut>=0){ const n=Q.song.meter, idle=!Q.run, u=idle?Q.clock*bpsAt(0):Q.u, cur=idle?Math.floor(u):(Q.u>Q.k-.2?Q.k:Q.k-1), m=((cur%n)+n)%n;
    for(let i=0;i<n;i++){ const on=i===m; for(const [lw,col] of on?[[13,'#2a0d10b0'],[7,'#ffd15c']]:[[7,'#2a0d1070'],[3,'#fff6dfa0']]){ x.lineWidth=lw; x.strokeStyle=col; x.beginPath(); for(let j=0;j<=14;j++){ const p=along(i+j/14*.999); x[j?'lineTo':'moveTo'](X(p),Y(p)); } x.stroke(); if(on){ const a=along(i+.80), b=along(i+.999), t=Math.atan2(Y(b)-Y(a),X(b)-X(a)), s=lw===13?17:13; x.fillStyle=col; x.beginPath(); x.moveTo(X(b)+Math.cos(t)*s,Y(b)+Math.sin(t)*s); x.lineTo(X(b)+Math.cos(t+2.3)*s,Y(b)+Math.sin(t+2.3)*s); x.lineTo(X(b)+Math.cos(t-2.3)*s,Y(b)+Math.sin(t-2.3)*s); x.fill(); } } }
    x.font='700 15px "Noto Sans SC",sans-serif'; x.textAlign='center'; x.textBaseline='middle'; for(let i=0;i<n;i++){ const p=PAT[n][i], o=[[0,24],[-22,4],[22,4],[0,-24]], q=n===4?o[i]:n===3?[[0,24],[24,2],[0,-24]][i]:[[0,24],[0,-24]][i]; x.lineWidth=4; x.strokeStyle='#2a0d10'; x.strokeText(i+1,X(p)+q[0],Y(p)+q[1]); x.fillStyle=i===m?'#ffd15c':'#fff6df'; x.fillText(i+1,X(p)+q[0],Y(p)+q[1]); }
    const p=along(Q.run&&Q.wait>.4?Q.k+(Q.clock*bpsAt(Q.u*Q.song.per))%1*.999:u); x.beginPath(); x.arc(X(p),Y(p),13,0,7); x.fillStyle='#ffd15c'; x.fill(); x.lineWidth=3; x.strokeStyle='#2a0d10'; x.stroke(); }
  const T0=W.trail; for(let i=1;i<T0.length;i++){ const a=1-(Q.clock-T0[i][2])/.55; if(a<=0) continue; x.globalAlpha=a; x.lineWidth=3+a*7; x.strokeStyle=Q.gT>0&&Q.lastGood===false?'#ff9a7a':'#fffdf4'; x.beginPath(); x.moveTo(T0[i-1][0],T0[i-1][1]); x.lineTo(T0[i][0],T0[i][1]); x.stroke(); } x.globalAlpha=1; }
// 该进的声部头顶有箭头
const arrows=[]; function marks(){ if(!arrows.length){ const c=document.createElement('canvas'); c.width=c.height=64; const q=c.getContext('2d'); q.beginPath(); q.moveTo(8,14); q.lineTo(56,14); q.lineTo(32,56); q.closePath(); q.lineJoin='round'; q.lineWidth=8; q.strokeStyle='#2a0d10'; q.stroke(); q.fillStyle='#ffd15c'; q.fill(); const t=new T.CanvasTexture(c); t.encoding=T.sRGBEncoding; for(let i=0;i<12;i++){ const a=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,toneMapped:false})); a.visible=false; scene.add(a); arrows.push(a); } }
  let n=0; for(const m of ORCH){ if(n>=12) break; if(m.st==='sit'&&(!Q.free&&cueNow(m.kind)||Q.tut===4&&m.kind==='hn')){ const a=arrows[n++]; a.visible=true; a.position.set(m.x,m.y+(m.stand?2.25:1.85)+Math.abs(Math.sin(Q.clock*5))*.14,m.z); a.scale.set(.34,.34,1); } } for(;n<arrows.length;n++) arrows[n].visible=false; }
function stripC(w,h){ // 上方谱条：台阶越高越响，标出谁进谁停；白点是你现在的力度
  const s=Q.song, b=Q.u*s.per, bpsB=s.bps[0], k=clamp(w/(bpsB*6.5),14,70), px=Math.min(w*.2,150), X=q=>px+(q-b)*k, Y=d=>h-7-clamp(d,0,1)*(h-22); sx.textBaseline='middle';
  if(!Q.free){ const L=[[0,s.dyn],...s.plan.map(p=>[p[0],p[1]]),[s.total,0]]; for(let i=0;i<L.length-1;i++){ const x0=Math.max(0,X(L[i][0])),x1=Math.min(w,X(L[i+1][0])); if(x1<=x0) continue; const d=L[i][1]; sx.fillStyle=d<.38?'#ecdcb6':d<.68?'#e8c676':'#dd9a4a'; sx.fillRect(x0,Y(d),x1-x0,h-Y(d)); }
    sx.font='700 14px "Noto Sans SC",sans-serif'; sx.textAlign='left'; let lb=-99; for(const c of Q.cues){ const x=X(c.b); if(x<-90||x>w+10) continue; const t=c.k?SN[c.k]+(c.on?'进':'停'):dynName(c.d); const tw=sx.measureText(t).width+12; const yy=x<lb?h-14:14; if(yy===14) lb=x+tw+2; sx.globalAlpha=c.st===4?.4:1; sx.fillStyle=c.k?(c.st===1||c.st===2?'#7b8a4a':CC[c.k]):'#6b4a3a'; sx.fillRect(x,yy-11,tw,22); sx.fillRect(x-1,0,2,h); sx.fillStyle='#fff6df'; sx.fillText(t,x+6,yy+1); sx.globalAlpha=1; } }
  else { sx.fillStyle='#ecdcb6'; sx.fillRect(0,h-7,w,7); sx.fillStyle='#a3182b'; sx.fillRect(0,h-7,w*clamp(b/s.total,0,1),7); }
  sx.strokeStyle='#a3182b'; sx.lineWidth=3; sx.beginPath(); sx.moveTo(px,0); sx.lineTo(px,h); sx.stroke(); sx.beginPath(); sx.arc(px,Y(Q.show),8,0,7); sx.fillStyle='#fff'; sx.fill(); sx.stroke(); }

// ----- 输入 -----
{ const V=$('view'), tapOn=(x,y)=>{ let b=null,bd=46; const v=new T.Vector3(); for(const m of ORCH){ if(m.st!=='sit') continue; v.set(m.x,m.y+(m.stand?1.4:.95),m.z).project(cam); if(v.z>1) continue; const d=Math.hypot((v.x+1)/2*innerWidth-x,(1-v.y)/2*innerHeight-y); if(d<bd){ bd=d; b=m; } } if(b) section(b.kind); };
  let sx0=0,sy0=0,st0=0,far=0; const now=e=>e.timeStamp/1000;
  V.addEventListener('pointerdown',e=>{ if(!conducting()||W.id!==null||e.button>0) return; M.init(); W.id=e.pointerId; try{ V.setPointerCapture(e.pointerId); }catch{} wandDown(e.clientX,e.clientY,now(e)); sx0=e.clientX; sy0=e.clientY; st0=now(e); far=0; });
  addEventListener('pointermove',e=>{ if(!conducting()||e.pointerId!==W.id) return; far=Math.max(far,Math.hypot(e.clientX-sx0,e.clientY-sy0)); wandMove(e.clientX,e.clientY,now(e)); });
  for(const n of ['pointerup','pointercancel']) addEventListener(n,e=>{ if(e.pointerId!==W.id) return; wandUp(); if(n==='pointerup'&&conducting()&&far<10&&now(e)-st0<.35) tapOn(e.clientX,e.clientY); });
  $('secs').innerHTML=SEC.map(([k,n])=>`<button data-k="${k}">${n}</button>`).join(''); $('cmds').innerHTML=CMD.map(([k,n])=>`<button data-c="${k}">${n}</button>`).join('');
  $('secs').querySelectorAll('button').forEach(b=>b.addEventListener('pointerdown',e=>{ e.preventDefault(); section(b.dataset.k); })); $('cmds').querySelectorAll('button').forEach(b=>b.addEventListener('pointerdown',e=>{ e.preventDefault(); command(b.dataset.c); }));
  addEventListener('keydown',e=>{ if(!conducting()||e.repeat) return; const c=e.code, i='12345'.indexOf(c.slice(-1)), j=['KeyQ','KeyW','KeyE','KeyR','KeyT','Space'].indexOf(c); if(/^(Digit|Numpad)[1-5]$/.test(c)) section(SEC[i][0]); else if(j>=0){ e.preventDefault(); document.activeElement?.blur?.(); command(CMD[j][0]); } else if(c==='KeyV') $('cView').click(); });
  $('cView').addEventListener('click',()=>{ Q.view=Q.view?0:1; resize(); }); $('cSkip').addEventListener('click',()=>{ if(inC()) songList(); });
  $('baton').addEventListener('click',()=>{ M.init(); songList(); }); $('back').addEventListener('click',()=>{ $('songs').hidden=true; $('menu').hidden=false; });
  $('slist').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.s) beginC(b.dataset.s); else { beginC('star',{tut:true}); } });
  $('mGuide').addEventListener('click',()=>{ Q.free=false; store.set('free',false); freeBtns(); }); $('mFree').addEventListener('click',()=>{ Q.free=true; store.set('free',true); freeBtns(); });
  $('cAgain').addEventListener('click',()=>beginC($('cAgain').dataset.s)); $('cList').addEventListener('click',songList); }

let last=performance.now(), actTxt='', taps=0, partTxt='';
function tick(dt){
  if(G.mode==='cond'){ tickC(dt); return; } if(G.mode==='bow'){ tickBow(dt); return; } if(G.mode==='cend'){ hall.crowd(P,1,dt,.35); return; }
  if(G.mode==='menu'){ const t=performance.now()/1000, por=innerHeight>innerWidth; cam.position.set(Math.sin(t*.25)*.5*(calmFx?0:1),por?2.1:1.75,por?3.6:2.7); cam.lookAt(0,por?.1:.15,-3); CO.x=por?.85:1.35; CO.z=-.1; CO.yaw=.3; CO.mode='podium'; CO.y=floorY(CO.x,CO.z); held.tb.visible=held.vio.visible=held.cym.visible=false; crew(dt); people(dt); hall.crowd(P,0,dt); return; }
  held[G.kind].visible=true; if(G.stop>0){ G.stop-=dt; dt*=.06; }
  P.inv-=dt; P.cool-=dt; P.cool2=(P.cool2||0)-dt; if(P.hitAt>0&&(P.hitAt-=dt)<=0) land();
  G.t-=dt; G.hot=Math.max(0,G.hot-dt); G.rage=clamp(G.rage-dt*.022,0,1); G.crowd=Math.max(0,G.crowd-dt*.22);
  if(live()) walk(dt); else if(G.mode==='fallen'){ P.h+=(.32-P.h)*Math.min(1,dt*7); P.rollT=1.15; P.pitch+=(.25-P.pitch)*Math.min(1,dt*3); } else if(G.mode==='won'||G.mode==='regroup'){ if(!P.sit) walk(dt); P.h+=((P.sit?1.32:1.66)-P.h)*Math.min(1,dt*5); P.y+=(floorY(P.x,P.z)-P.y)*Math.min(1,dt*10); P.rollT=0; }
  if(fighting()||G.mode==='fallen'){ G.t+=G.mode==='fight'?dt:0; const bps=2.55; G.fb+=dt*bps; for(;;){ const L=M.chase,n=L[G.fi%L.length],b=n.b+32*(G.fi/L.length|0); if(b>G.fb+.3) break; G.fi++; if(fighting()&&G.fb>1) M.play(n,M.now()+Math.max(.005,(b-G.fb)/bps),n.d/bps,.05); } if(fighting()){ G.crowd=1.1; G.wild=.5; if(G.blast) swing(); } }
  if(G.blast&&!fighting()){ M.wobble(); noise(dt*.95); if(G.kind==='cym'&&(crashT-=dt)<0){ crashT=.24; P.kick=1; M.on('cym',0,true); } }
  if(G.baton) G.stolen+=dt;
  if(G.mode==='count'){ if(G.t<=0&&!G.cs){ G.cs=1; G.t=2.6; taps=0; } if(G.cs&&taps<3&&G.t<2.1-taps*.45){ taps++; M.fx.tap(); } if(G.cs&&G.t<.35){ G.cs=0; G.mode='play'; M.hush(false); } }
  else if(playing()){
    const want=G.baton?.55+P.speed*.32:1; G.tempo+=(want-G.tempo)*Math.min(1,dt*3); const bps=116/60*G.tempo; G.beat+=dt*bps;
    let mean=0; for(const m of ORCH) mean+=Math.min(1,m.a); mean/=ORCH.length;
    for(;G.ni<M.notes.length&&M.notes[G.ni].b<G.beat+.12*bps;G.ni++){ const n=M.notes[G.ni]; if(n.b>=G.from-.01) M.play(n,M.now()+Math.max(.005,(n.b-G.beat)/bps),n.d/bps*.96,mean); }
    if(G.rage>=1) stare(); else if(G.beat>=M.total-1) finish('end');
  }
  else if(G.mode==='stare'&&G.blast&&G.t<3&&G.extra<4){ task('fuel'); G.extra+=dt; G.t+=dt; } // 被瞪时按住不放也算
  else if(G.mode==='stare'&&G.t<=0){ if(G.boss&&G.stares>=3){ G.mode='walkoff'; G.t=6; for(const m of ORCH){ rise(m,'flee'); m.st='flee'; } say('乐手全跑了……',3); } else if(!G.boss&&G.stares>=2) startFight();
    else { restart(); say(G.boss?'从这一段重来':'指挥敲敲谱台，从这一段重来'); } }
  else if(G.mode==='fallen'&&G.t<=0){ if(G.losses>1) finish('lose'); else regroup(); }
  else if(G.mode==='won'&&G.t<=0) regroup();
  else if(G.mode==='regroup'){ if(G.t<=0) for(const m of ORCH) if(m.st!=='sit') sitDown(m); if(ORCH.every(m=>m.st==='sit')&&(G.boss||CO.mode==='podium'||G.t<=0)) restart(); }
  else if(G.mode==='walkoff'&&G.t<=0) finish('walkoff');
  conductor(dt); crew(dt); people(dt); things(dt); effects(dt); hands(dt); hall.crowd(fighting()?CO:P,G.crowd,dt,G.wild||0);
  if(sayT>0&&(sayT-=dt)<=0) $('say').style.opacity=0;
  strip(dt); $('rage').querySelector('b').style.width=G.rage*100+'%';
  const pt={count:'指挥准备起拍',stare:'所有人都在看你',free:'自由捣乱，没有音乐了',walkoff:'乐手离场',fight:'看到红色“！”就闪开，等指挥喘气再打',fallen:'站不起来了',won:'指挥倒下了',regroup:'大家回到座位'}[G.mode]||secAt(G.beat).name; if(pt!==partTxt) $('part').textContent=partTxt=pt;
  const a=action(), tx=a?(touch?'':'E　')+a[0]:''; if(tx!==actTxt){ actTxt=tx; $('act').hidden=!tx; $('act').textContent=tx; }
}
function resize(){ const w=innerWidth,h=innerHeight; R.setSize(w,h,false); cam.aspect=w/h; cam.fov=inC()?(w<h?80:Q.view?56:66):w<h?84:68; cam.updateProjectionMatrix(); }
addEventListener('resize',resize); resize(); list();
// 手机跟不上时自动降画质：先降分辨率，再关阴影
let ft=16, warm=0, level=0;
function adapt(ms){ if(ms>250) return; ft+=(ms-ft)*.04; if(++warm<90||ft<30||level>2) return; warm=0; ft=16; level++;
  if(level===1) R.setPixelRatio(Math.min(devicePixelRatio||1,1)); else if(level===2){ R.shadowMap.enabled=false; scene.traverse(o=>{ if(o.isLight) o.castShadow=false; if(o.material) o.material.needsUpdate=true; }); } else R.setPixelRatio(.7);
  resize(); }
function frame(now){ requestAnimationFrame(frame); adapt(now-last); const dt=clamp((now-last)/1000,0,.1); last=now; if(dt) tick(dt); R.render(scene,cam); }
$('go').disabled=false; $('go').textContent='上台';
window.__orch={Q,W,beginC,wandDown,wandMove,wandUp,section,command,songList,guideBox,along,bpsAt,wantDyn,startFight,swing,dodge,hitCO,hurt,rise,win,lose,cam,scene,R,adapt,level:()=>level,G,P,CO,ORCH,stands,seat,tick,press,release,blastOn,blastOff,act,begin,keys,done:()=>done,render:()=>R.render(scene,cam)};
requestAnimationFrame(frame);
}
