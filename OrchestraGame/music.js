// 乐谱与声音。《欢乐颂》旋律出自贝多芬（公有领域），配器和音色都是代码合成。
const Music = (() => {
  const DEG = {1:62,2:64,3:66,4:67,5:69,6:71,7:73};           // D 大调，1 = D4
  // [级数, 拍数]；-5 是低音 5
  const A = [[3,1],[3,1],[4,1],[5,1],[5,1],[4,1],[3,1],[2,1],[1,1],[1,1],[2,1],[3,1],[3,1.5],[2,.5],[2,2]];
  const A2 = [...A.slice(0,12),[2,1.5],[1,.5],[1,2]];
  const B = [[2,1],[2,1],[3,1],[1,1],[2,1],[3,.5],[4,.5],[3,1],[1,1],[2,1],[3,.5],[4,.5],[3,1],[2,1],[1,1],[2,1],[-5,2]];
  const HA = 'IIIVIIIV', HA2 = 'IIIVIIVI', HB = 'VIVIVEIV';     // 每两拍一个和弦
  const CH = {I:[50,57,62,66], V:[45,57,61,64], E:[52,55,59,64]};
  const midi = d => d < 0 ? DEG[-d]-12 : DEG[d];
  const notes = [], sections = []; let at = 0;
  const partMel = [];
  const mel = (seq, b0, voice, oct, vol) => { let b=b0; for (const [d,l] of seq){ notes.push({b,d:l,m:midi(d)+oct*12,v:voice,vol}); b+=l; } };
  const part = (seq, b0) => { let b=b0; for (const [d,l] of seq){ partMel.push({b,d:l,n:d}); b+=l; } };
  const harm = (h, b0, mode, vol) => [...h].forEach((c,i) => { const b=b0+i*2, k=CH[c];
    notes.push({b,d:1.9,m:k[0]-12,v:'vc',vol:vol*1.1});
    if (mode==='bass') return;
    for (const m of k.slice(1)) if (mode==='off') notes.push({b:b+1,d:.6,m,v:'vn',vol:vol*.6}); else notes.push({b,d:1.9,m,v:mode==='tutti'?'hn':'vn',vol:vol*.55});
    if (mode==='tutti') notes.push({b,d:1,m:k[0]-12,v:'timp',vol:vol*(i%4===3?1.2:.8)});
  });
  const sec = (len, q, name, active) => { sections.push({b:at,len,q,name,active}); at += len; };
  let s = at; sec(32,1.5,'大提琴轻声开场，你先休息',['vc']);
  mel(A,s,'vc',-1,.32); mel(A2,s+16,'vc',-1,.36);
  s = at; sec(32,1.1,'小提琴加入，后半段轮到你',['vn','vc']);
  mel(B,s,'vn',0,.36); mel(A2,s+16,'vn',0,.42); harm(HB+HA2,s,'bass',.4); part(A2,s+16);
  s = at; sec(32,.9,'木管接过旋律，跟着一起奏',['vn','vc','fl']);
  mel(A,s,'fl',1,.4); mel(A2,s+16,'fl',1,.42); harm(HA+HA2,s,'off',.42); part(A,s); part(A2,s+16);
  s = at; sec(16,1.6,'双簧管独奏，千万别出声',['fl']); mel(B,s,'fl',0,.42);
  s = at; sec(5,3,'全场静默……',[]);
  s = at; sec(64,.6,'全团齐奏，尽情地响',['vn','vc','fl','hn','timp']);
  [A,A2,B,A2].forEach((q,i)=>{ mel(q,s+i*16,'vn',1,.45); mel(q,s+i*16,'hn',0,.42); harm([HA,HA2,HB,HA2][i],s+i*16,'tutti',.5); part(q,s+i*16); });
  s = at; sec(12,.6,'最后三声',['vn','vc','fl','hn','timp']);
  [['I',0,1.5,1],['V',2,1.5,5],['I',4,5,1]].forEach(([c,b,d,n])=>{ const k=CH[c];
    k.forEach((m,i)=>['vn','hn'].forEach(v=>notes.push({b:s+b,d,m:m+(v==='vn'?12:0),v,vol:.42})));
    notes.push({b:s+b,d,m:k[0]-12,v:'vc',vol:.6},{b:s+b,d:1,m:k[0]-12,v:'timp',vol:.9}); partMel.push({b:s+b,d,n}); });
  notes.sort((x,y)=>x.b-y.b);
  const tut = sections[5].b, fin = sections[6].b, partCym = [];
  for (let b=tut;b<fin;b+=4) partCym.push({b,d:1,n:0});
  partCym.push({b:fin,d:1,n:0},{b:fin+2,d:1,n:0},{b:fin+4,d:2,n:0});

  // 追打时的音乐：奥芬巴赫《地狱中的奥菲欧》里的康康舞曲（公有领域）
  const chase=[]; { const m0=[[1,2],[2,.5],[4,.5],[3,.5],[2,.5],[5,1],[5,1],[5,.5],[6,.5],[3,.5],[4,.5],[2,1],[2,1],[2,.5],[4,.5],[3,.5],[2,.5],[1,.5],[8,.5],[7,.5],[6,.5],[5,.5],[4,.5],[3,.5],[2,.5]], g=d=>d===8?74:midi(d);
    for(let k=0;k<2;k++){ let b=k*16; for(const [d,l] of m0){ chase.push({b,d:l*.8,m:g(d)+12,v:'vn',vol:.46}); chase.push(k?{b,d:l*.8,m:g(d),v:'hn',vol:.42}:{b,d:l*.8,m:g(d)+12,v:'fl',vol:.36}); b+=l; }
      [...'IVIIVVIV'].forEach((c,i)=>{ const h=CH[c]; for(let j=0;j<2;j++){ const q=k*16+i*2+j; chase.push({b:q,d:.4,m:h[0]-12+(j&&c==='I'?7:0),v:'vc',vol:.6},{b:q,d:.5,m:h[0]-12,v:'timp',vol:j?.35:.7}); for(const x of h.slice(1)) chase.push({b:q+.5,d:.3,m:x,v:'vn',vol:.26}); } }); }
    chase.sort((x,y)=>x.b-y.b); }

  let ac, out, rev, bus = {}, nz, orch;
  const f = m => 440*2**((m-69)/12);
  function init(){
    if (ac) { ac.resume(); return; }
    try { if (navigator.audioSession) navigator.audioSession.type='playback'; } catch {}   // iPhone 静音开关打开时也出声
    ac = new (window.AudioContext||window.webkitAudioContext)(); ac.resume();
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    out = ac.createGain(); out.gain.value=.8; out.connect(comp);
    const L = ac.sampleRate*2|0, ir = ac.createBuffer(2,L,ac.sampleRate);
    for (let c=0;c<2;c++){ const d=ir.getChannelData(c); for (let i=0;i<L;i++) d[i]=(Math.random()*2-1)*(1-i/L)**3.2; }
    rev = ac.createConvolver(); rev.buffer=ir; const rg=ac.createGain(); rg.gain.value=.35; rev.connect(rg); rg.connect(out);
    nz = ac.createBuffer(1,L,ac.sampleRate); const n=nz.getChannelData(0); for (let i=0;i<L;i++) n[i]=Math.random()*2-1;
    orch = ac.createGain(); orch.connect(out); orch.connect(rev);
    for (const k of ['vn','vc','fl','hn','timp']) { bus[k]=ac.createGain(); bus[k].connect(orch); }
  }
  const env = (t,a,d,r,v) => { const g=ac.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+a); g.gain.setValueAtTime(v,Math.max(t+a,t+d-r)); g.gain.linearRampToValueAtTime(0,t+d+r); return g; };
  const osc = (type,fr,t,e,det=0) => { const o=ac.createOscillator(); o.type=type; o.frequency.value=fr; o.detune.value=det; o.start(t); o.stop(e); return o; };
  const lp = (fr,type='lowpass',q=.7) => { const x=ac.createBiquadFilter(); x.type=type; x.frequency.value=fr; x.Q.value=q; return x; };
  function play(n, t, dur, chaos){
    const det=(Math.random()-.5)*chaos*260, fr=f(n.m), v=n.vol;
    if (n.v==='timp') { drum(t,v,bus.timp,fr); return; }
    const a={vn:.05,vc:.05,fl:.04,hn:.03}[n.v], g=env(t,a,dur,.07,v*({vn:.17,vc:.34,fl:.34,hn:.14}[n.v])), e=t+dur+.2;
    const fl=lp({vn:3000,vc:1300,fl:3500,hn:1100+v*1800}[n.v]); fl.connect(g); g.connect(bus[n.v]);
    if (n.v==='fl') { osc('triangle',fr,t,e,det).connect(fl); const o=osc('square',fr,t,e,det+3), q=ac.createGain(); q.gain.value=.13; o.connect(q); q.connect(fl); }
    else { osc('sawtooth',fr,t,e,det-6).connect(fl); osc('sawtooth',fr,t,e,det+7).connect(fl); }
  }
  function drum(t,v,to,fr=73){ const g=ac.createGain(); g.gain.setValueAtTime(v*.8,t); g.gain.exponentialRampToValueAtTime(.001,t+.9); const o=osc('sine',fr*1.5,t,t+1); o.frequency.exponentialRampToValueAtTime(fr,t+.06); o.connect(g); g.connect(to); burst(t,.05,300,'lowpass',v*.5,to); }
  function burst(t,d,fr,type,v,to,q=.8){ const s=ac.createBufferSource(); s.buffer=nz; s.loop=true; const x=lp(fr,type,q), g=ac.createGain(); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0008,t+d); s.connect(x); x.connect(g); g.connect(to||out); if(!to) g.connect(rev); s.start(t,Math.random()); s.stop(t+d+.02); }
  function crash(v=.5){ const t=ac.currentTime; burst(t,1.8,5200,'highpass',v*.55); burst(t,.25,2600,'bandpass',v*.6);
    [421,587,813,1187].forEach(h=>{ const g=ac.createGain(); g.gain.setValueAtTime(v*.05,t); g.gain.exponentialRampToValueAtTime(.0005,t+1.1); osc('square',h,t,t+1.2).connect(g); g.connect(out); }); }
  // 玩家的乐器：按住发声，松开停止
  let me=null;
  function on(kind, m, blast){
    if (!ac) return; const t=ac.currentTime;
    if (kind==='cym') { crash(blast?.75:.5); return; }
    if (me && me.kind===kind && me.blast===blast) { me.o.forEach(o=>o.frequency.setTargetAtTime(f(m)*o.k,t,.03)); me.base=f(m); return; }
    off();
    const g=ac.createGain(); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(blast?.34:.24,t+.03);
    const x = kind==='vio' ? lp(blast?2600:3200,blast?'bandpass':'lowpass',blast?2:.7) : lp(400); if (kind!=='vio') { x.frequency.linearRampToValueAtTime(blast?2600:1500,t+.09); }
    const o=[1,blast?1.03:1.004].map(k=>{ const q=ac.createOscillator(); q.type='sawtooth'; q.k=k; q.frequency.value=f(m)*k; q.connect(x); q.start(); return q; });
    x.connect(g); g.connect(out); g.connect(rev); me={kind,o,g,blast,base:f(m),next:0};
  }
  function wobble(){ if (!me||!me.blast) return; const t=ac.currentTime; if (t<me.next) return; me.next=t+.09+Math.random()*.16;
    const k=me.kind==='vio'?2**(Math.random()*1.6-.5):2**(Math.random()*1.3-.8); me.o.forEach(o=>o.frequency.setTargetAtTime(me.base*k*o.k,t,me.kind==='vio'?.012:.06)); }
  function off(){ if (!me) return; const t=ac.currentTime, x=me; me=null; x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0,t,.03); x.o.forEach(o=>o.stop(t+.25)); }
  const fx = {
    tap(){ burst(ac.currentTime,.05,2300,'bandpass',.9,null,5); },
    clatter(){ for (let i=0;i<4;i++) burst(ac.currentTime+i*.07+Math.random()*.03,.09,1200+Math.random()*2500,'bandpass',.6,null,6); },
    cough(){ const t=ac.currentTime; burst(t,.14,750,'bandpass',.7,null,1.5); burst(t+.24,.2,620,'bandpass',.6,null,1.5); },
    gasp(){ burst(ac.currentTime,.5,1500,'bandpass',.35,null,.9); },
    pop(){ const t=ac.currentTime,g=ac.createGain(); g.gain.setValueAtTime(.3,t); g.gain.exponentialRampToValueAtTime(.001,t+.25); const o=osc('sine',300,t,t+.3); o.frequency.exponentialRampToValueAtTime(1100,t+.2); o.connect(g); g.connect(out); },
    drum(){ drum(ac.currentTime,1.1,out); },
    whoosh(){ const t=ac.currentTime, s=ac.createBufferSource(), x=lp(500,'bandpass',1.4), g=env(t,.05,.16,.06,.32); s.buffer=nz; s.loop=true; x.frequency.setValueAtTime(500,t); x.frequency.exponentialRampToValueAtTime(2400,t+.13); s.connect(x); x.connect(g); g.connect(out); s.start(t,Math.random()); s.stop(t+.3); },
    bonk(){ const t=ac.currentTime, fr=230+Math.random()*120; for(const [k,v] of [[1,.42],[2.76,.16]]){ const g=ac.createGain(); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.001,t+.28); const o=osc('sine',fr*k*1.5,t,t+.3); o.frequency.exponentialRampToValueAtTime(fr*k,t+.05); o.connect(g); g.connect(out); g.connect(rev); } burst(t,.05,900,'bandpass',.5,out,1.2); },
    ouch(){ const t=ac.currentTime; const g=ac.createGain(); g.gain.setValueAtTime(.4,t); g.gain.exponentialRampToValueAtTime(.001,t+.3); const o=osc('sine',150,t,t+.32); o.frequency.exponentialRampToValueAtTime(60,t+.2); o.connect(g); g.connect(out); burst(t,.08,500,'lowpass',.6,out); },
    yelp(){ const t=ac.currentTime+Math.random()*.1, b=300+Math.random()*320, d=.28+Math.random()*.3, o=osc('sawtooth',b,t,t+d+.1), x=lp(1100,'bandpass',3), y=lp(2600,'bandpass',5), g=env(t,.03,d,.08,.10); o.frequency.linearRampToValueAtTime(b*1.7,t+d*.35); o.frequency.linearRampToValueAtTime(b*1.1,t+d); o.connect(x); o.connect(y); x.connect(g); y.connect(g); g.connect(out); g.connect(rev); },
    fall(){ const t=ac.currentTime, g=env(t,.02,.55,.1,.14), o=osc('triangle',900,t,t+.7); o.frequency.exponentialRampToValueAtTime(140,t+.55); o.connect(g); g.connect(out); drum(t+.58,.9,out,58); },
    win(){ const t=ac.currentTime; [62,66,69,74,69,74].forEach((n,i)=>{ const s=t+[0,.13,.26,.39,.62,.75][i],d=i===5?.8:.12,g=env(s,.02,d,.05,.13),x=lp(2200),o=osc('sawtooth',f(n),s,s+d+.2); o.connect(x); x.connect(g); g.connect(out); g.connect(rev); }); },
    clap(){ const t=ac.currentTime; for (let i=0;i<230;i++) burst(t+Math.random()*4.5,.03,900+Math.random()*1500,'bandpass',.16*Math.random()+.05,out,1.5); },
    boo(){ const t=ac.currentTime; for (let i=0;i<9;i++) { const s=t+Math.random()*.8,d=1.6+Math.random(),fr=100+Math.random()*90,g=env(s,.2,d,.3,.05),x=lp(420,'lowpass',3),o=osc('sawtooth',fr,s,s+d+.4); o.frequency.linearRampToValueAtTime(fr*.8,s+d); o.connect(x); x.connect(g); g.connect(out); g.connect(rev); } }
  };
  const safe = Object.fromEntries(Object.entries(fx).map(([k,v])=>[k,()=>{ if(ac) v(); }]));
  return { notes, chase, sections, total:at, partMel, partCym, midi, init, play, on, off, wobble, fx:safe,
    now:()=>ac?ac.currentTime:0,
    mix(k,v){ if(ac) bus[k].gain.setTargetAtTime(v,ac.currentTime,.12); },
    hush(on){ if(ac) orch.gain.setTargetAtTime(on?0:1,ac.currentTime,on?.06:.01); } };
})();
