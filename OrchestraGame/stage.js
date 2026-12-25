// 音乐厅、乐手、乐器的模型。每个人合并成几块网格，手机也跑得动。
const Stage = (() => {
  const T=THREE, C=h=>new T.Color(h).convertSRGBToLinear();
  const cloth=new T.MeshLambertMaterial({vertexColors:true}), shiny=new T.MeshPhongMaterial({vertexColors:true,shininess:70,specular:0x665533});
  // parts: [几何体, 颜色, [x,y,z], [rx,ry,rz], [sx,sy,sz]]
  function merge(parts){
    const P=[],N=[],K=[];
    for (const [g0,c,p=[0,0,0],r=[0,0,0],s=[1,1,1]] of parts){
      const g=g0.index?g0.toNonIndexed():g0.clone();
      g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...s)));
      const a=g.attributes.position.array,n=g.attributes.normal.array,k=C(c);
      for (let i=0;i<a.length;i++){P.push(a[i]);N.push(n[i]);} for (let i=0;i<a.length;i+=3)K.push(k.r,k.g,k.b);
    }
    const o=new T.BufferGeometry(); o.setAttribute('position',new T.Float32BufferAttribute(P,3)); o.setAttribute('normal',new T.Float32BufferAttribute(N,3)); o.setAttribute('color',new T.Float32BufferAttribute(K,3)); return o;
  }
  const box=new T.BoxGeometry(1,1,1), sph=new T.SphereGeometry(1,18,14), cyl=new T.CylinderGeometry(1,1,1,14), half=new T.SphereGeometry(1,18,10,0,6.3,0,1.75), cone=new T.CylinderGeometry(.25,1,1,18,1,true), tor=new T.TorusGeometry(1,.12,8,24);
  const mesh=(parts,m=cloth)=>{ const x=new T.Mesh(merge(parts),m); x.castShadow=true; x.receiveShadow=true; return x; };
  // 从 a 到 b 的圆棍
  const stick=(a,b,r,c)=>{ const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize())); return [cyl,c,A.add(B).multiplyScalar(.5).toArray(),[e.x,e.y,e.z],[r,d.length(),r]]; };

  function headGeo(skin,angry){
    const s=angry?new T.Color(skin).lerp(new T.Color('#e0432e'),.32).getStyle():skin, t=angry?.5:-.12;
    return merge([[sph,s,[0,0,0],[0,0,0],[.19,.215,.19]],[sph,s,[0,-.03,.2],[0,0,0],[.036,.04,.05]],[sph,s,[.19,-.01,0],[0,0,0],[.03,.05,.035]],[sph,s,[-.19,-.01,0],[0,0,0],[.03,.05,.035]],
      ...[-1,1].flatMap(k=>[[sph,'#ffffff',[k*.075,.045,.152],[0,0,0],angry?[.058,.064,.042]:[.05,.046,.042]],[sph,'#1a0d0a',[k*(angry?.066:.075),.045,.188],[0,0,0],angry?[.017,.019,.014]:[.024,.026,.014]],[box,'#2b1710',[k*.078,angry?.112:.125,.18],[0,0,k*t],[.095,.022,.03]]]),
      [box,angry?'#5a1414':'#9c4a3c',[0,-.105,.165],[0,0,0],angry?[.1,.02,.03]:[.06,.014,.03]]]);
  }
  const hairs=[c=>[[half,c,[0,.035,-.025],[-.35,0,0],[.208,.215,.208]]],
    c=>[[half,c,[0,.035,-.03],[-.4,0,0],[.21,.225,.215]],[sph,c,[0,.24,-.1],[0,0,0],[.09,.08,.09]]],
    c=>[[half,c,[0,.03,-.03],[-.4,0,0],[.215,.22,.215]],[sph,c,[0,-.12,-.13],[0,0,0],[.19,.24,.1]]],
    c=>[...[-1,1].flatMap(k=>[[sph,c,[k*.17,.06,-.05],[0,0,0],[.09,.1,.12]],[sph,c,[k*.12,.17,-.06],[0,0,0],[.11,.08,.12]]]),[sph,c,[0,.06,-.16],[0,0,0],[.15,.15,.09]]]];
  const skins=['#f2c39b','#e8ae82','#c98a5e','#8d5a3b','#f6d2b3'], cols=['#1d1512','#4a2a18','#8b5a2b','#b9b3aa','#c98f3a','#2a2230'];
  const SUIT='#17151c';
  const arm=v=>[stick([0,0,0],v,.05,SUIT),[cyl,'#ffffff',v.map(x=>x*.93),stick([0,0,0],v,1,SUIT)[3],[.045,.05,.045]],[sph,'#edbd96',v,[0,0,0],[.055,.055,.055]]];
  const wood='#9a4a1c', brass='#e8b43c';
  const violin=[[sph,wood,[0,0,0],[0,0,0],[.1,.03,.11]],[sph,wood,[0,0,.17],[0,0,0],[.08,.03,.09]],[box,'#20120c',[0,.03,.32],[0,0,0],[.025,.02,.36]],[box,'#20120c',[0,.036,-.05],[0,0,0],[.05,.012,.09]],[box,'#f3e3c0',[0,.045,.06],[0,0,0],[.06,.03,.01]]];
  const cello=[[sph,wood,[0,0,0],[0,0,0],[.21,.24,.08]],[sph,wood,[0,.33,0],[0,0,0],[.16,.2,.075]],[box,'#20120c',[0,.62,.07],[0,0,0],[.035,.6,.03]],[box,'#f3e3c0',[0,.12,.1],[0,0,0],[.09,.02,.04]],stick([0,-.2,0],[0,-.5,0],.012,'#999999')];
  const pipe=[stick([0,0,0],[0,-.3,.4],.018,'#1b1412'),[cone,'#1b1412',[0,-.33,.44],[-.93,0,0],[.045,.1,.045]],...[.3,.45,.6,.75].map(k=>[sph,'#d8d8d8',[0,-.3*k+.02,.4*k],[0,0,0],[.016,.016,.016]])];
  const trumpet=[stick([0,0,0],[0,-.02,.46],.017,brass),[cone,brass,[0,-.02,.52],[-Math.PI/2,0,0],[.09,.18,.09]],[tor,brass,[0,-.07,.22],[0,Math.PI/2,0],[.07,.07,.07]],...[.17,.22,.27].map(z=>stick([0,-.09,z],[0,.05,z],.014,'#fff0b0'))];

  function person({kind,skin,hair,hc,stand=0,cond}){
    const g=new T.Group(), up=new T.Group(), head=new T.Group(); up.position.y=stand; g.add(up);
    const legs = stand ? [[cyl,SUIT,[.09,.42,0],[0,0,0],[.08,.86,.08]],[cyl,SUIT,[-.09,.42,0],[0,0,0],[.08,.86,.08]],[sph,'#0b0b0d',[.09,.04,.06],[0,0,0],[.07,.05,.14]],[sph,'#0b0b0d',[-.09,.04,.06],[0,0,0],[.07,.05,.14]]]
      : [...[-1,1].flatMap(k=>[stick([k*.09,.5,0],[k*.15,.5,.4],.08,SUIT),stick([k*.15,.5,.4],[k*.15,.05,.4],.065,SUIT),[sph,'#0b0b0d',[k*.15,.05,.46],[0,0,0],[.06,.05,.13]]]),
        [box,'#5b1620',[0,.4,-.02],[0,0,0],[.44,.06,.44]],[box,'#5b1620',[0,.78,-.25],[-.1,0,0],[.42,.36,.05]],...[-1,1].flatMap(k=>[stick([k*.19,0,-.2],[k*.19,.6,-.24],.017,brass),stick([k*.19,0,.17],[k*.19,.4,.17],.017,brass)])];
    g.add(mesh(legs));
    up.add(mesh([[sph,SUIT,[0,.58,0],[0,0,0],[.21,.18,.17]],[cyl,SUIT,[0,.78,0],[0,0,0],[.2,.4,.14]],[sph,SUIT,[0,.97,0],[0,0,0],[.225,.11,.14]],
      [sph,'#fbf7ee',[0,.86,.08],[0,0,0],[.09,.2,.09]],[cyl,skin,[0,1.07,0],[0,0,0],[.06,.12,.06]],[box,cond?'#fbf7ee':'#a3182b',[.04,1.02,.155],[0,0,.35],[.07,.045,.03]],[box,cond?'#fbf7ee':'#a3182b',[-.04,1.02,.155],[0,0,-.35],[.07,.045,.03]],
      ...(cond?[[box,SUIT,[.08,.5,-.12],[.15,0,0],[.12,.4,.04]],[box,SUIT,[-.08,.5,-.12],[.15,0,0],[.12,.4,.04]]]:[])]));
    head.position.y=1.29; up.add(head);
    const calm=new T.Mesh(headGeo(skin,false),cloth), mad=new T.Mesh(headGeo(skin,true),cloth), wig=mesh(hairs[hair](hc)); calm.castShadow=mad.castShadow=true; mad.visible=false; head.add(calm,mad,wig);
    const poses={vn:[[-.02,-.13,.36],[.13,-.02,.42]],vc:[[.1,-.33,.36],[-.13,-.06,.32]],fl:[[.14,-.02,.3],[-.14,.08,.22]],hn:[[.17,.1,.3],[-.17,.12,.24]],timp:[[.05,-.22,.36],[-.05,-.22,.36]],cond:[[-.12,.12,.42],[.12,.12,.42]]}[kind];
    const R=new T.Group(),L=new T.Group(); R.position.set(-.23,.97,0); L.position.set(.23,.97,0); up.add(R,L);
    R.add(mesh(arm(poses[0]))); L.add(mesh(arm(poses[1])));
    let baton;
    if (kind==='vn') { const v=mesh(violin,shiny); v.position.set(.16,1.05,.17); v.rotation.set(.12,.45,-.25); up.add(v); R.add(mesh([stick([-.28,-.14,.24],[.42,.13,.43],.008,'#e9d3a0')])); }
    if (kind==='vc') { const v=mesh(cello,shiny); v.position.set(.03,.55,.42); v.rotation.x=-.2; up.add(v); R.add(mesh([stick([-.15,-.33,.38],[.5,-.3,.44],.009,'#e9d3a0')])); }
    if (kind==='fl') { const v=mesh(pipe,shiny); v.position.set(0,1.19,.2); up.add(v); }
    if (kind==='hn') { const v=mesh(trumpet,shiny); v.position.set(0,1.19,.2); up.add(v); }
    if (kind==='timp') for (const a of [R,L]) a.add(mesh([stick([0,-.22,.36],[0,-.28,.74],.012,'#e9d3a0'),[sph,'#ffffff',[0,-.28,.75],[0,0,0],[.04,.04,.04]]]));
    if (kind==='cond') { baton=mesh([stick(poses[0],[-.06,.3,.82],.009,'#ffffff')]); R.add(baton); }
    return {g,up,head,calm,mad,wig,R,L,baton,kind};
  }

  function tex(w,h,draw,rx,ry){ const c=document.createElement('canvas'); c.width=w;c.height=h; draw(c.getContext('2d')); const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(rx,ry); t.encoding=T.sRGBEncoding; t.anisotropy=4; return t; }
  function build(scene){
    const planks=tex(256,256,x=>{ for(let i=0;i<8;i++){ x.fillStyle=`hsl(${27+i%3},52%,${43+((i*5)%4)*3}%)`; x.fillRect(0,i*32,256,32); x.fillStyle='#0003'; x.fillRect(0,i*32,256,2); x.fillRect((i*83)%256,i*32,2,32); for(let k=0;k<7;k++){x.fillStyle='#5a2a0a18';x.fillRect((k*61+i*37)%230,i*32+5+(k*9)%22,60,1);} } },1,1);
    const floorM=new T.MeshLambertMaterial({map:planks});
    const add=(g,m,x=0,y=0,z=0)=>{ const o=new T.Mesh(g,m); o.position.set(x,y,z); o.receiveShadow=true; scene.add(o); return o; };
    const pl=new T.PlaneGeometry(24,18); { const u=pl.attributes.uv; for(let i=0;i<u.count;i++) u.setXY(i,u.getX(i)*10,u.getY(i)*7.5); }
    add(pl,floorM,0,0,-4.4).rotation.x=-Math.PI/2;
    // 阶梯台
    const ring=(a,b,h)=>{ const s=new T.Shape(); s.absarc(0,0,b,-.12,Math.PI+.12,false); s.absarc(0,0,a,Math.PI+.12,-.12,true); const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:40}); { const u=g.attributes.uv,p=g.attributes.position; for(let i=0;i<u.count;i++) u.setXY(i,p.getX(i)*.42,p.getY(i)*.42); } add(g,floorM).rotation.x=-Math.PI/2; };
    ring(5.55,7.5,.3); ring(7.5,10.3,.6);
    const st=[], W='#8a4520', W2='#a75a2b', G='#d9a441', V='#8e1526';
    st.push([box,'#5b1620',[0,.12,0],[0,0,0],[1.3,.24,1.3]],[box,G,[0,.23,.64],[0,0,0],[1.3,.03,.03]]);
    for (let i=0;i<13;i++){ const a=(i-6)*.24; st.push([box,i%2?W:W2,[Math.sin(a)*12.2,3.6,-Math.cos(a)*12.2],[0,-a,0],[2.98,8,.3]],[box,G,[Math.sin(a)*12,6.9,-Math.cos(a)*12],[0,-a,0],[2.95,.1,.1]]); }
    for (let i=0;i<25;i++){ const k=i-12,h=2.6+2.3*Math.cos(k*.5)**2; st.push([cyl,i%2?'#e9c15f':'#cf9c3c',[k*.34,2.5+h/2,-10.9-Math.abs(k)*-.045],[0,0,0],[.14,h,.14]],[box,'#2a0d10',[k*.34,2.9,-10.72+Math.abs(k)*.045],[0,0,0],[.12,.14,.05]]); }
    st.push([box,W,[0,2.3,-10.8],[0,0,0],[9,.5,.9]]);
    for (const k of [-1,1]) { for (let i=0;i<9;i++) st.push([cyl,i%2?V:'#a81c30',[k*(9.4+i*.34),4.4,4.2],[0,0,0],[.24,9,.24]]);
      for (let f=0;f<2;f++){ st.push([box,'#7a1a26',[k*11.4,2+f*3,15],[0,0,0],[2.6,.9,19]],[box,G,[k*10.08,2.45+f*3,15],[0,0,0],[.1,.12,19]]); for(let i=0;i<8;i++) st.push([sph,'#ffe9b0',[k*10,2+f*3,6.8+i*2.3],[0,0,0],[.11,.16,.11]]); }
      st.push([box,'#4a1018',[k*13,4,11],[0,0,0],[.3,14,36]]); }
    for (let i=0;i<30;i++) st.push([sph,i%2?V:'#a81c30',[(i-14.5)*.86,8.9,4.3],[0,0,0],[.5,1.1,.24]]);
    st.push([box,W,[-6.7,-.56,4.7],[0,0,0],[10.7,1.1,.12]],[box,W,[6.7,-.56,4.7],[0,0,0],[10.7,1.1,.12]],[box,'#3a0d14',[0,11,8],[0,0,0],[28,.3,44]],[box,'#4a1018',[0,4,25],[0,0,0],[28,14,.3]],[box,'#5a1520',[0,-1.2,6],[0,0,0],[26,.1,4.4]]);
    for (let i=0;i<5;i++) st.push([box,W2,[0,-.17-i*.22-.4,4.95+i*.45],[0,0,0],[2.6,.8,.46]]);
    const sl=Math.atan(.11), hall=new T.Mesh(merge([[box,'#5a1520',[0,-.05,0],[0,0,0],[26,.1,18]],[box,'#b32438',[0,.01,0],[0,0,0],[2.4,.02,18]]]),cloth); hall.position.set(0,-1.1+.88,16); hall.rotation.x=-sl; scene.add(hall);
    // 枝形吊灯
    st.push([cyl,G,[0,9.6,10],[0,0,0],[.04,2.6,.04]]); for(let r=0;r<2;r++){ st.push([tor,G,[0,8.3+r*.6,10],[Math.PI/2,0,0],[1.7-r*.7,1.7-r*.7,.6]]); for(let i=0;i<14-r*5;i++){const a=i/(14-r*5)*6.283,R=1.7-r*.7;st.push([sph,'#fff3cf',[Math.sin(a)*R,8.48+r*.6,10+Math.cos(a)*R],[0,0,0],[.09,.15,.09]]);} }
    const s=mesh(st); s.castShadow=false; scene.add(s);
    // 定音鼓
    const tp=[]; for (const x of [-.48,.48]) tp.push([sph,'#b8632e',[x,.55,0],[0,0,0],[.44,.45,.44]],[cyl,'#f7efdc',[x,.8,0],[0,0,0],[.44,.3,.44]],[tor,G,[x,.95,0],[Math.PI/2,0,0],[.44,.44,.3]]);
    const timp=mesh(tp,shiny); scene.add(timp);
    // 灯光
    scene.add(new T.HemisphereLight(0xffe2bd,0x4a1a14,.62));
    const sp=new T.SpotLight(0xfff0d2,1.25,40,.78,.5,0); sp.position.set(2,10.5,8); sp.target.position.set(0,0,-4); sp.castShadow=true; sp.shadow.mapSize.set(1536,1536); sp.shadow.camera.near=3; sp.shadow.camera.far=26; sp.shadow.bias=-.0012; scene.add(sp,sp.target);
    const back=new T.PointLight(0xffa860,.5,22,1.4); back.position.set(0,6,-8); scene.add(back);
    // 观众
    const A=[]; for(let r=0;r<13;r++) for(let i=0;i<10;i++) for(const k of[-1,1]) if((r*7+i*13+k)%11) A.push({x:k*(1.85+i*.78+(r%2)*.2),z:8.6+r*1.05,y:-1.1+(.6+r*1.05)*.11,yaw:Math.PI,s:Math.random()});
    const im=(g)=>{ const m=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true}),A.length); m.frustumCulled=false; scene.add(m); return m; };
    const seats=im(merge([[box,'#8e1526',[0,.4,0],[0,0,0],[.6,.14,.5]],[box,'#8e1526',[0,.72,-.27],[0,0,0],[.6,.7,.1]]]));
    const bodies=im(merge([[cyl,'#ffffff',[0,.75,0],[0,0,0],[.2,.55,.14]],[sph,'#ffffff',[0,1,0],[0,0,0],[.23,.12,.15]]]));
    const heads=im(merge([[sph,'#f0c29a',[0,0,0],[0,0,0],[.17,.2,.17]],[half,'#ffffff',[0,.03,-.025],[-.35,0,0],[.187,.2,.187]],...[-1,1].flatMap(k=>[[sph,'#ffffff',[k*.066,.04,.14],[0,0,0],[.045,.045,.035]],[sph,'#1a0d0a',[k*.066,.04,.17],[0,0,0],[.02,.022,.012]]])]));
    const o=new T.Object3D(), tone=['#6a5a68','#40506e','#7d3b46','#57614a','#8a7a66','#2e2a38'];
    A.forEach((a,i)=>{ o.position.set(a.x,a.y,a.z); o.rotation.y=Math.PI; o.scale.setScalar(1); o.updateMatrix(); seats.setMatrixAt(i,o.matrix); bodies.setMatrixAt(i,o.matrix); bodies.setColorAt(i,C(tone[i*7%6])); heads.setColorAt(i,C(['#ffffff','#e0c6b0','#cfa78c'][i%3])); });
    function crowd(target,look,dt){ A.forEach((a,i)=>{ const want=look>a.s?Math.atan2(target.x-a.x,target.z-a.z):Math.PI; let d=want-a.yaw; d=Math.atan2(Math.sin(d),Math.cos(d)); a.yaw+=d*Math.min(1,dt*(4+a.s*4)); o.position.set(a.x,a.y+1.24,a.z); o.rotation.set(0,a.yaw,0); o.updateMatrix(); heads.setMatrixAt(i,o.matrix); }); heads.instanceMatrix.needsUpdate=true; }
    return {timp,crowd};
  }
  const sheet=()=>{ const g=new T.Group(); g.add(mesh([stick([0,0,0],[0,.85,0],.014,'#26262c'),stick([0,.02,0],[.2,0,.12],.012,'#26262c'),stick([0,.02,0],[-.2,0,.12],.012,'#26262c'),stick([0,.02,0],[0,0,-.22],.012,'#26262c'),[box,'#26262c',[0,.92,0],[.5,0,0],[.44,.3,.015]],[box,'#fff6df',[0,.935,-.012],[.5,0,0],[.38,.26,.01]]])); return g; };
  const paper=()=>mesh([[box,'#fff6df',[0,0,0],[0,0,0],[.21,.005,.28]]]);
  // 玩家手里的乐器，挂在镜头上
  function held(){
    const tb=new T.Group(), sl=new T.Group();
    tb.add(mesh([stick([-.05,0,.1],[-.05,0,-.75],.011,brass),stick([.05,0,.25],[.05,0,-.5],.013,brass),[cone,brass,[.05,0,-.6],[Math.PI/2,0,0],[.12,.24,.12]],stick([-.05,0,0],[.05,0,0],.009,brass),[tor,brass,[0,0,.25],[Math.PI/2,0,0],[.05,.05,.09]],[sph,'#edbd96',[0,-.01,.02],[0,0,0],[.045,.05,.05]]],shiny));
    sl.add(mesh([stick([-.05,-.005,-.35],[-.05,-.005,-.98],.015,'#ffdf8a'),stick([-.05,-.07,-.35],[-.05,-.07,-.98],.015,'#ffdf8a'),stick([-.05,0,-.98],[-.05,-.075,-.98],.015,'#ffdf8a'),stick([-.05,0,-.38],[-.05,-.075,-.38],.01,brass),[sph,'#edbd96',[-.05,-.04,-.38],[0,0,0],[.045,.055,.045]],stick([-.06,-.06,-.36],[-.2,-.35,.1],.05,SUIT)],shiny)); tb.add(sl); tb.position.set(.24,-.2,-.28); tb.rotation.set(.04,.04,0);
    const vi=new T.Group(), bow=new T.Group(), v=mesh(violin,shiny); v.rotation.y=Math.PI; vi.add(v,mesh([[sph,'#edbd96',[0,-.03,-.42],[0,0,0],[.04,.05,.06]],stick([0,-.06,-.42],[-.15,-.4,-.2],.05,SUIT)]));
    bow.add(mesh([stick([-.38,.09,-.05],[.38,.06,-.02],.006,'#6b3a1c'),stick([-.38,.07,-.05],[.38,.045,-.02],.004,'#fff6df'),[sph,'#edbd96',[.38,.05,-.02],[0,0,0],[.045,.045,.05]],stick([.4,.04,0],[.55,-.3,.2],.05,SUIT)])); vi.add(bow); vi.position.set(-.1,-.2,-.42); vi.rotation.set(.3,-.25,.15);
    const cy=new T.Group(), cL=new T.Group(), cR=new T.Group(); for (const [c,k] of [[cL,-1],[cR,1]]) { c.add(mesh([[cyl,'#e9bb48',[0,0,0],[0,0,Math.PI/2],[.2,.008,.2]],[sph,'#c99228',[k*.01,0,0],[0,0,0],[.025,.06,.06]],[sph,'#edbd96',[k*.06,0,.02],[0,0,0],[.045,.05,.05]],stick([k*.07,-.01,.04],[k*.2,-.3,.25],.05,SUIT)],shiny)); cy.add(c); } cy.position.set(0,-.2,-.55);
    const bt=mesh([stick([0,0,0],[.1,.32,-.22],.007,'#ffffff'),[sph,'#edbd96',[0,0,0],[0,0,0],[.045,.05,.045]],stick([0,-.02,0],[-.08,-.32,.2],.05,SUIT)]); bt.position.set(-.3,-.22,-.55); bt.visible=false;
    [tb,vi,cy,bt].forEach(g=>g.traverse(o=>{o.castShadow=o.receiveShadow=false;}));
    return {tb,sl,vio:vi,bow,cym:cy,cL,cR,baton:bt};
  }
  return {person,build,sheet,paper,held,skins,cols};
})();
