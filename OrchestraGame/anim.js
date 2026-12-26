// 人物动作：坐姿、演奏、奔跑、惊慌、挥打、倒地。手臂用反向运动学，手真的握在乐器上。
const Anim = (() => {
  const {T,V,reach,ss,mix,clamp}=Kit, c=V(),d=V(),n=V(),h=V(),pR=V(),pL=V(),X=V(),m4=new T.Matrix4(), want={R:V(),L:V()}, HP=Math.PI/2;
  const set=(v,x,y,z)=>v.set(x,y,z);
  // m.pose: play | idle | stare | run | panic | chase | wind | hit | cheer | cower | down | dazed
  function step(m,dt,o={}){
    const k=Math.min(1,dt*14), P=m.pose||'idle', B=m.B, run=P==='run'||P==='panic'||P==='chase', R=want.R, L=want.L, t=m.clock=(m.clock||0)+dt;
    // 腿
    const sit=m.sitk, sp=m.spd||0, sw=m.stride=(m.stride||0)+sp*dt*3.1, amp=Math.min(1,sp/3)*(1-sit); let crouch=P==='wind'?.10:P==='cower'?.30:0; m.cr=mix(m.cr||0,crouch,k);
    m.hips.position.y=mix(.92,.525,sit)-m.cr*(1-sit)+Math.abs(Math.cos(sw))*.05*amp;
    for(const [th,sh,s] of [[7,8,1],[9,10,-1]]){ const a=Math.sin(sw)*s, bend=Math.acos(clamp(1-m.cr*1.1,-1,1)); let tx=mix(-a*.85*amp-.12*amp-bend,-HP,sit), sx=mix((.25+.95*Math.max(0,Math.cos(sw)*s))*amp+bend*2,HP,sit);
      if(P==='down'){ tx=-.35-.25*s*Math.sin(t*2)*.3; sx=.6; } if(P==='kick'){ } B[th].rotation.x+=(tx-B[th].rotation.x)*k; B[sh].rotation.x+=(sx-B[sh].rotation.x)*k; B[th].rotation.y=0; B[th].rotation.z=mix(s*-.05*(1+m.cr*4),0,sit); if(sit>.5) B[th].rotation.set(B[th].rotation.x,0,0); if(m.kind==='vc'&&sit>.5){ B[th].rotation.order='YXZ'; B[th].rotation.y=-s*.42; } else B[th].rotation.y=0; }
    // 躯干
    let lx=0,lz=0; if(run) lx=.16+.05*Math.sin(sw*2); if(P==='wind') lx=-.18; if(P==='hit') lx=.38; if(P==='cower') lx=.55; if(P==='cheer') lz=Math.sin(t*7)*.08; if(P==='play'){ lx=(m.kind==='vc'?.12:.02)+(o.w||0)*.035; lz=Math.sin((o.b||0)*HP)*.05*(o.amp||0); } if(P==='dazed') { lx=.25; lz=Math.sin(t*2.2)*.12; } if(m.kind==='cond'&&P==='stare') lx=.14;
    m.up.rotation.x+=(lx-m.up.rotation.x)*k; m.up.rotation.z+=(lz-m.up.rotation.z)*k;
    // 手的目标点，相对腰部
    set(pR,-.5,-1,-.35); set(pL,.5,-1,-.35); set(R,-.27,-.10,.06); set(L,.27,-.10,.06);
    const arms=m.hold, kind=m.kind, seated=sit>.5||m.stand; let bow=false;
    if(o.R){ R.copy(o.R); L.copy(o.L); if(o.pole) { pR.copy(o.pole); pL.copy(o.pole); pL.x*=-1; } }
    else if(run&&P!=='panic'){ const a=Math.sin(sw); set(R,-.27,.12+.12*Math.max(0,a),.20+a*.24); set(L,.27,.12+.12*Math.max(0,-a),.20-a*.24); if(P==='chase') set(R,-.30,.72+.05*Math.sin(t*9),.10); }
    else if(P==='panic'){ set(R,-.30+.10*Math.sin(t*15),.90,.06+.10*Math.cos(t*13)); set(L,.30+.10*Math.sin(t*14),.90,.06+.10*Math.sin(t*12)); set(pR,-1,-.2,-.1); set(pL,1,-.2,-.1); }
    else if(P==='wind'){ set(R,-.24,.86,-.10); set(L,.22,.28,.40); set(pR,-1,-.1,0); }
    else if(P==='hit'){ set(R,.05,.22,.56); set(L,.30,.10,-.05); }
    else if(P==='cheer'){ const a=Math.sin(t*9)*.07; set(R,-.26,.86+a,.12); set(L,.26,.86-a,.12); set(pR,-1,-.1,0); set(pL,1,-.1,0); }
    else if(P==='cower'){ set(R,-.08,.80,.10); set(L,.08,.80,.10); set(pR,-.8,-.2,.8); set(pL,.8,-.2,.8); }
    else if(P==='down'){ set(R,-.52,.42,.05); set(L,.52,.42,.05); }
    else if(P==='dazed'){ set(R,-.17,.70,.16); set(L,.25,.05,.25); }
    else if(seated||kind==='timp'){
      if((kind==='vn'||kind==='vc')&&!m.clubbed){ const s=kind==='vn'?1:-1, q=m.ins; m4.compose(q.position,q.quaternion,q.scale); X.set(1,0,0).transformDirection(m4); n.set(0,1,0).transformDirection(m4); const sc=kind==='vn'?1.05:2.05;
        c.set(0,(kind==='vn'?.058:.078)*sc,-.035*sc+.02).applyMatrix4(m4); d.copy(X).multiplyScalar(-s); if(kind==='vn') d.y-=.12; else d.y-=.10; d.normalize();
        const e=o.act?mix(.12,kind==='vn'?.50:.42,.5+.5*(o.w||0)*(o.amp||1)):.40; R.copy(c).addScaledVector(d,e); if(!o.act&&!o.still) R.addScaledVector(n,.05); L.set(0,kind==='vn'?.0:.03*sc,(kind==='vn'?.29:.27)*sc).applyMatrix4(m4); if(o.act) L.addScaledVector(d,-.012*Math.sin(t*6)); set(pR,-.9,-.5,-.1); set(pL,kind==='vn'?.3:1,-1,.1); bow=true; }
      else if(kind==='fl'&&!m.clubbed){ if(m.flute){ set(L,-.12,.61,.235); set(R,-.36,.605,.225); set(pR,-1,-.7,-.2); set(pL,.6,-1,.5); } else { set(L,.012,.475,.325); set(R,-.012,.345,.435); set(pR,-1,-.9,0); set(pL,1,-.9,0); } }
      else if(kind==='hn'&&!m.clubbed){ set(L,.035,.60,.355); set(R,-.035,.635,.375); set(pR,-1,-.8,-.1); set(pL,1,-.8,-.1); }
      else if(kind==='timp'){ const b=(o.b||0)*Math.PI; set(R,-.17,.22+(o.act?Math.max(0,Math.cos(b))*.22:0),.36); set(L,.17,.22+(o.act?Math.max(0,-Math.cos(b))*.22:0),.36); }
    }
    const snap=bow&&o.act?Math.min(1,dt*30):Math.min(1,dt*(P==='hit'?34:12)); if(m.first===undefined){ m.first=1; m.tR.copy(R); m.tL.copy(L); } m.tR.lerp(R,snap); m.tL.lerp(L,Math.min(1,dt*12)); reach(m,-1,m.tR,pR); reach(m,1,m.tL,pL);
    if(bow&&m.bow){ d.copy(c).sub(m.tR).normalize(); X.crossVectors(n,d).normalize(); h.crossVectors(d,X); m4.makeBasis(X,h,d); m.bow.quaternion.setFromRotationMatrix(m4); m.bow.position.copy(m.tR); }
    // 倒地
    const f=P==='down'?1:0; m.fall=(m.fall||0)+(f-(m.fall||0))*Math.min(1,dt*(f?9:4)); m.g.rotation.order='YXZ'; m.g.rotation.x=-m.fall*1.42;
  }
  return {step};
})();
