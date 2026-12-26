// 音乐厅、观众、谱架、玩家手里的乐器。
const Stage = (() => {
  const {T,C,V,mat,std,merge,mesh,grid,loft,lathe,tube,tor,box,sph,hand,fiddle,bow,bell,batonP,headGeo,hairParts,ss,mix,clamp,CLOTH,SATIN,SKIN,BRASS,WOOD,STEEL,GLOSS,BR,BL,SUIT}=Kit;
  const S0=sph(12,8), cyl=new T.CylinderGeometry(1,1,1,16), GOLD='#c8923a', GD=[.34,.85], VEL=[.95,0], LAC=[.42,0], PI=Math.PI;
  const tex=(w,h,draw,srgb=true)=>{ const c=document.createElement('canvas'); c.width=w;c.height=h; draw(c.getContext('2d'),w,h); const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; if(srgb)t.encoding=T.sRGBEncoding; t.anisotropy=8; return t; };
  let sd=7; const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const grain=(x,X,Y,W,H,n,a)=>{ for(let k=0;k<n;k++){ const y=Y+rn()*H,l=W*(.2+rn()*.8),q=X+rn()*(W-l); x.strokeStyle=`rgba(40,16,4,${a*rn()})`; x.lineWidth=.5+rn(); x.beginPath(); x.moveTo(q,y); x.bezierCurveTo(q+l*.3,y+rn()*4-2,q+l*.6,y+rn()*4-2,q+l,y+rn()*2-1); x.stroke(); } };
  function build(scene){
    const planks=tex(1024,1024,x=>{ for(let i=0;i<8;i++){ const o=rn()*500; for(let j=-1;j<3;j++){ const X=j*512+o; x.fillStyle=`hsl(${25+rn()*5},${50+rn()*10}%,${25+rn()*9}%)`; x.fillRect(X,i*128,512,128); x.save(); x.beginPath(); x.rect(X,i*128,512,128); x.clip(); grain(x,X,i*128,512,128,70,.30); x.restore(); x.fillStyle='#1a0a0499'; x.fillRect(X,i*128,3,128); } x.fillStyle='#1a0a04aa'; x.fillRect(0,i*128,1024,3); x.fillStyle='#ffffff14'; x.fillRect(0,i*128+3,1024,2); } });
    const veneer=tex(512,512,(x,w,h)=>{ x.fillStyle='#d8d0c8'; x.fillRect(0,0,w,h); x.save(); x.translate(0,h); x.rotate(-PI/2); for(let k=0;k<240;k++){ const y=rn()*w; x.strokeStyle=`rgba(60,30,14,${rn()*.28})`; x.lineWidth=.6+rn()*2; x.beginPath(); x.moveTo(0,y); x.bezierCurveTo(h*.3,y+rn()*26-13,h*.6,y+rn()*26-13,h,y); x.stroke(); } x.restore(); });
    const floorM=new T.MeshStandardMaterial({map:planks,roughness:.36,metalness:0,envMapIntensity:.5}), woodM=std({map:veneer});
    const add=(g,m,x=0,y=0,z=0)=>{ const o=new T.Mesh(g,m); o.position.set(x,y,z); o.receiveShadow=true; scene.add(o); return o; };
    const pl=new T.PlaneGeometry(24,18); { const u=pl.attributes.uv; for(let i=0;i<u.count;i++) u.setXY(i,u.getX(i)*9,u.getY(i)*6.75); } add(pl,floorM,0,0,-4.4).rotation.x=-PI/2;
    const ring=(a,b,h)=>{ const s=new T.Shape(); s.absarc(0,0,b,-.12,PI+.12,false); s.absarc(0,0,a,PI+.12,-.12,true); const g=new T.ExtrudeGeometry(s,{depth:h-.03,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:44}); { const u=g.attributes.uv,p=g.attributes.position; for(let i=0;i<u.count;i++) u.setXY(i,p.getX(i)*.375,p.getY(i)*.375); } add(g,floorM).rotation.x=-PI/2; };
    ring(5.55,7.5,.3); ring(7.5,10.3,.6);
    const st=[], wd=[], glow=[], bulbs=[], R1='#6d1420', R2='#8e1a2a', W1='#8a4a22', W2='#6e3517';
    const bulb=(x,y,z,s=1)=>{ bulbs.push(x,y,z); glow.push([S0,'#ffdf9e',[x,y,z],,[.045*s,.075*s,.045*s]]); };
    // 指挥台
    st.push([box,'#7a1826',[0,.215,0],,[1.26,.03,1.26],VEL]); wd.push([box,W2,[0,.10,0],,[1.34,.20,1.34],LAC]); for(const e of [-1,1]) st.push([box,GOLD,[0,.185,e*.675],,[1.36,.022,.02],GD],[box,GOLD,[e*.675,.185,0],,[.02,.022,1.36],GD]);
    // 后墙：弧形木墙板，凹进去的线脚加金边，下方有壁灯往上打的光
    const lit=(c,y0,h)=>{ const k=C(c); return (x,y)=>k.clone().multiplyScalar(.45+1.0*Math.exp(-Math.max(0,y-y0)/h)); };
    for(let i=0;i<15;i++){ const a=(i-7)*.215, sx=Math.sin(a), cz=-Math.cos(a), P=(r,y,u=0)=>[sx*r+Math.cos(a)*u,y,cz*r+Math.sin(a)*u], ry=-a, w=2.62;
      wd.push([box,lit(W2,.6,3.2),P(12.3,4.4),[0,ry,0],[w,9,.2],LAC],[new T.BoxGeometry(1,1,1,1,10,1),lit('#a8602c',.6,3),P(12.16,4.5),[0,ry,0],[w-.62,6.6,.10],LAC]);
      for(const e of [-1,1]) st.push([box,GOLD,P(12.08,4.5,e*(w/2-.27)),[0,ry,0],[.045,6.7,.05],GD]); for(const y of [1.18,7.82]) st.push([box,GOLD,P(12.08,y),[0,ry,0],[w-.5,.045,.05],GD]);
      wd.push([box,'#4c2410',P(12.05,.75),[0,ry,0],[w+.02,.35,.2],LAC]); st.push([box,GOLD,P(11.95,8.6),[0,ry,0],[w+.03,.16,.24],GD],[box,'#4a1a12',P(11.9,8.95),[0,ry,0],[w+.03,.5,.3],LAC]);
      if(i%2&&Math.abs(i-7)>2){ const p=P(11.9,3.4); st.push([tube([P(12.1,3.15),P(11.95,3.1),p].map(q=>q),.02,6,6),GOLD,,,,GD]); bulb(...p,1.3); } }
    // 管风琴
    const pipeG=(r,h)=>[lathe([[.001,0],[r*.35,.02],[r,.34],[r,h],[r*.92,h],[r*.92,h-.05]],12)];
    for(let i=0;i<29;i++){ const k=i-14,ak=Math.abs(k), tower=ak<=2||(ak>=9&&ak<=12), h=tower?(ak<=2?5.0-ak*.4:3.9-Math.abs(ak-10.5)*.4):2.3+.35*Math.cos(k*.9)+ak*.10, r=tower?.155:.115, x=k*.315, z=-10.75+(tower?.16:0)-Math.abs(k)*.012; st.push([pipeG(r,h)[0],i%2?'#d9b25a':'#e6c777',[x,2.62,z],,,[.27,1]],[box,'#120806',[x,3.08,z+r*.93],,[r*.95,.11,.03],[.8,0]]); }
    wd.push([box,W2,[0,1.75,-10.95],,[9.7,1.75,.8],LAC],[box,'#a8602c',[0,1.7,-10.52],,[8.9,1.1,.06],LAC]); st.push([box,GOLD,[0,2.64,-10.72],,[9.9,.09,1.0],GD],[box,GOLD,[0,.92,-10.72],,[9.9,.06,.98],GD]);
    for(const k of [-1,1]) for(const x of [.98,2.7,4.75]) { wd.push([box,W1,[k*x,4.6,-10.85],,[.17,4.0,.5],LAC]); st.push([S0,GOLD,[k*x,6.72,-10.75],,[.13,.17,.13],GD],[box,GOLD,[k*x,6.56,-10.8],,[.26,.06,.56],GD]); }
    // 台口：金色拱框和丝绒幕布
    const drape=(x0,x1,y0,y1,z,n,amp,tie)=>grid(n*6,14,(u,v)=>{ const q=tie?1-.42*Math.exp(-(((v-.36)/.16)**2)):1, x=mix(x0,x0+(x1-x0)*q,u); return [x,mix(y0,y1,v),z+Math.sin(u*n*6.2832)*amp*(.6+.4*q)+Math.sin(u*n*2.1)*amp*.4]; });
    const velvet=(x,y,z)=>C('#a01a2c').multiplyScalar(.35+.75*ss(3.95,4.45,z)+.0*x);
    for(const k of [-1,1]){ st.push([drape(k*11.6,k*9.0,0,9.4,4.2,9,.16,true),velvet,,,,VEL],[drape(k*9.0,k*11.6,0,9.4,4.05,9,.16,false),velvet,,,,VEL],[tube([[k*11.6,3.7,4.3],[k*10.9,3.35,4.45],[k*10.1,3.42,4.42]],.06,8,8),GOLD,,,,GD]);
      wd.push([box,W1,[k*12.1,4.6,4.7],,[1.0,11.4,.8],LAC]); st.push([box,GOLD,[k*11.62,4.6,5.08],,[.08,11.2,.08],GD],[box,GOLD,[k*12.45,4.6,5.12],,[.08,11.2,.08],GD]); }
    for(let i=0;i<7;i++){ const x0=(i-3.5)*3.3; st.push([grid(26,12,(u,v)=>{ const sag=Math.sin(u*PI), y=9.7-v*(1.0+1.15*sag); return [x0+u*3.3,y,4.35+Math.sin(v*13+sag*2)*.055*(1-.2*v)+sag*.16]; }),velvet,,,,VEL],[tube(Array.from({length:9},(_,j)=>{ const u=j/8,g=Math.sin(u*PI); return [x0+u*3.3,9.7-1.02-1.15*g,4.4+g*.17]; }),.035,20,6),GOLD,,,,GD]); }
    wd.push([box,W1,[0,10.1,4.7],,[25,1.2,.8],LAC]); st.push([box,GOLD,[0,9.52,5.1],,[24,.09,.09],GD],[box,GOLD,[0,10.62,5.1],,[24,.09,.09],GD]);
    // 两侧包厢：鼓出来的栏板、柱子、拱形小窗里透暖光
    for(const k of [-1,1]){ st.push([box,'#3f0f18',[k*13.2,4,15],,[.3,14,21.5],VEL]);
      for(let f=0;f<2;f++) for(let i=0;i<6;i++){ const z=6.9+i*3.0,y=1.9+f*3.3; st.push([grid(14,8,(u,v)=>{ const b=Math.sin(u*PI),h=Math.sin(v*PI*.9+.25); return [k*(11.35-.55*Math.sqrt(b)-.16*h*b),y-.5+v*1.02,z-1.38+u*2.76]; }),(x,Y,Z)=>C(R2).lerp(C('#c23a40'),.35*Math.exp(-(((Z-z)/.7)**2))),,,[1,1,1],[.7,0]]);
        st.push([tube(Array.from({length:9},(_,j)=>{ const u=j/8; return [k*(11.33-.55*Math.sqrt(Math.sin(u*PI)+1e-6)),y+.54,z-1.38+u*2.76]; }),.05,16,6),GOLD,,,,GD],[tube(Array.from({length:9},(_,j)=>{ const u=j/8; return [k*(11.33-.55*Math.sqrt(Math.sin(u*PI)+1e-6)),y-.52,z-1.38+u*2.76]; }),.035,16,6),GOLD,,,,GD],[tor(.16,6,18),GOLD,[k*10.62,y,z],[0,PI/2,0],[.17,.17,.12],GD],[S0,GOLD,[k*10.66,y,z],,[.05,.09,.09],GD]);
        st.push([lathe([[.16,0],[.17,.1],[.11,.16],[.10,2.7],[.17,2.78],[.17,2.9]],12),'#d8c39a',[k*11.5,y+.5,z-1.5],,,[.45,.1]]); bulb(k*10.55,y+.86,z-1.5,1.3);
        glow.push([new T.CircleGeometry(.62,20,0,PI),'#7a3a16',[k*13.0,y+1.55,z],[0,-k*PI/2,0],[1,1,1]],[new T.PlaneGeometry(1.24,1.1),'#7a3a16',[k*13.0,y+1.0,z],[0,-k*PI/2,0],[1,1,1]]); st.push([new T.TorusGeometry(.66,.05,6,18,PI),GOLD,[k*12.98,y+1.55,z],[0,PI/2,0],,GD]); }
      for(let f=0;f<2;f++) st.push([box,'#2e0b12',[k*12.2,1.36+f*3.3,15],,[1.9,.14,20],VEL]); }
    for(const k of [-1,1]) st.push([drape(k*11.7,k*11.9,0,9.6,1.2,1,.0,false),'#5a1420',,,,VEL],[grid(40,1,(u,v)=>[k*(11.5+.16*Math.sin(u*70)),v*9.6,k>0?4.3-u*7.5:-3.2+u*7.5]),'#7a1a28',,,,VEL]);
    // 台沿、观众厅
    for(const k of [-1,1]) wd.push([box,W1,[k*6.7,-.60,4.72],,[10.7,1.1,.12],LAC]); for(const k of [-1,1]) st.push([box,GOLD,[k*6.7,-.05,4.76],,[10.7,.05,.10],GD]); for(let i=-10;i<=10;i++) if(Math.abs(i)>1) glow.push([S0,'#ffd992',[i*1.02,.03,4.5],,[.09,.045,.06]]),bulbs.push(i*1.02,.07,4.5);
    st.push([box,'#3a0d14',[0,11,15],,[28,.3,22],VEL],[box,'#4a1520',[0,4,25],,[28,14,.3],VEL],[box,'#4a1520',[0,-1.2,6],,[26,.1,4.4],VEL]); for(let i=0;i<5;i++) st.push([box,GOLD,[0,10.8,6+i*4.4],,[26,.16,.18],GD]); for(let i=-3;i<=3;i++) st.push([box,GOLD,[i*3.9,10.8,15],,[.18,.16,22],GD]);
    for(let i=0;i<5;i++) wd.push([box,W1,[0,-.17-i*.22-.4,4.95+i*.45],,[2.6,.8,.46],LAC]),st.push([box,'#8e1a2a',[0,-.17-i*.22+.005,4.95+i*.45],,[1.7,.012,.47],VEL]);
    const hallF=mesh([[box,'#4a1520',[0,-.05,0],,[26,.1,18],VEL],[box,'#8e1a2a',[0,.01,0],,[2.4,.02,18],VEL]]); hallF.position.set(0,-.22,16); hallF.rotation.x=-Math.atan(.11); scene.add(hallF);
    // 后墙：楼座、金线和三扇门
    st.push([box,'#5a1420',[0,3.1,24.0],,[24,1.0,1.6],VEL],[box,GOLD,[0,3.64,23.16],,[24,.09,.12],GD],[box,GOLD,[0,2.58,23.16],,[24,.07,.10],GD]); for(let i=-5;i<=5;i++) st.push([tor(.16,6,18),GOLD,[i*2.1,3.1,23.16],,[.2,.2,.12],GD]),bulb(i*2.1+1.05,4.0,23.1,1.5);
    for(const x of [-7,0,7]){ glow.push([new T.PlaneGeometry(1.9,2.4),'#6a3214',[x,5.4,24.8],[0,PI,0]],[new T.CircleGeometry(.95,20,0,PI),'#6a3214',[x,6.6,24.8],[0,PI,0]]); st.push([new T.TorusGeometry(1.02,.08,6,20,PI),GOLD,[x,6.6,24.75],,,GD],[box,GOLD,[x-1.02,5.4,24.75],,[.15,2.4,.15],GD],[box,GOLD,[x+1.02,5.4,24.75],,[.15,2.4,.15],GD]); }
    for(const k of [-1,1]) for(let f=0;f<2;f++) st.push([box,GOLD,[k*11.5,5.35+f*3.3,14.4],,[.4,.12,19],GD]);
    // 水晶吊灯
    st.push([lathe([[.03,-1],[.03,.2],[.16,.35],[.05,.55],[.10,.8],[.03,.95],[.03,2.4]],12),GOLD,[0,8.5,10],,,GD]); for(let r=0;r<3;r++){ const R=1.9-r*.62,y=8.0+r*.55,n=16-r*4; st.push([tor(.03,6,40),GOLD,[0,y,10],[PI/2,0,0],[R,R,R*.8],GD]); for(let i=0;i<n;i++){ const a=i/n*6.2832,x=Math.sin(a)*R,z=10+Math.cos(a)*R; bulb(x,y+.17,z,1.4); st.push([S0,'#fff4dc',[x,y-.14,z],,[.03,.085,.03],[.05,.3]]); if(i%2) st.push([tube([[Math.sin(a)*.1,y+.35,10+Math.cos(a)*.1],[x*.55,y-.12,10+(z-10)*.55],[x,y,z]],.018,8,5),GOLD,,,,GD]); } }
    const s=mesh(st); s.castShadow=false; scene.add(s); const w=mesh(wd,woodM,{uv:.28}); w.castShadow=false; scene.add(w);
    const gl=new T.Mesh(merge(glow),new T.MeshBasicMaterial({vertexColors:true})); gl.material.color.setScalar(1.6); scene.add(gl);
    { const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(bulbs,3)); const t=tex(64,64,x=>{ const q=x.createRadialGradient(32,32,0,32,32,32); q.addColorStop(0,'rgba(255,220,150,.85)'); q.addColorStop(.25,'rgba(255,190,100,.28)'); q.addColorStop(1,'rgba(255,150,60,0)'); x.fillStyle=q; x.fillRect(0,0,64,64); }); const p=new T.Points(g,new T.PointsMaterial({map:t,size:1.0,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.75})); scene.add(p); }
    // 舞台上方的灯和光柱
    const beamT=tex(8,128,x=>{ const q=x.createLinearGradient(0,0,0,128); q.addColorStop(0,'rgba(255,226,170,.55)'); q.addColorStop(1,'rgba(255,200,130,0)'); x.fillStyle=q; x.fillRect(0,0,8,128); }), bm=new T.MeshBasicMaterial({map:beamT,transparent:true,opacity:.045,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
    for(const [x,tx,tz] of [[-6,-2.6,-4],[0,0,-3],[6,2.6,-4]]){ const g=new T.CylinderGeometry(.16,2.3,9.4,28,1,true), b=new T.Mesh(g,bm), A=V(x,9.2,3.4),B=V(tx,0,tz),d=A.clone().sub(B); b.position.copy(A).add(B).multiplyScalar(.5); b.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); scene.add(b); }
    // 定音鼓
    const tp=[]; for(const x of [-.48,.48]){ tp.push([lathe([[.02,.16],[.16,.18],[.33,.32],[.42,.55],[.445,.80],[.455,.90],[.44,.905]],28),'#c4693a',[x,0,0],,,[.24,1]],[lathe([[.45,.90],[.462,.905],[.462,.945],[.44,.95],[.43,.935]],28),BL,[x,0,0],,,BRASS],[cyl,'#f1e8d2',[x,.925,0],,[.437,.02,.437],[.55,0]]); for(let i=0;i<8;i++){ const a=i/8*6.283+.2; tp.push([cyl,'#d8dce0',[x+Math.sin(a)*.468,.86,Math.cos(a)*.468],,[.009,.16,.009],STEEL]); if(i%2) tp.push([tube([[x+Math.sin(a)*.46,.80,Math.cos(a)*.46],[x+Math.sin(a)*.42,.40,Math.cos(a)*.42],[x+Math.sin(a)*.36,.02,Math.cos(a)*.36]],.014,6,6),'#d8dce0',,,,STEEL]); } }
    const timp=mesh(tp); scene.add(timp);
    // 灯光
    scene.add(new T.HemisphereLight(0xffdcb0,0x3a120e,.30));
    const sp=new T.SpotLight(0xfff0d6,1.75,44,.80,.55,0); sp.position.set(2.5,10.5,8); sp.target.position.set(0,0,-4); sp.castShadow=true; sp.shadow.mapSize.set(2048,2048); sp.shadow.camera.near=3; sp.shadow.camera.far=26; sp.shadow.bias=-.0006; sp.shadow.normalBias=.02; sp.shadow.radius=2.5; scene.add(sp,sp.target);
    const rim=new T.DirectionalLight(0xff9c50,.75); rim.position.set(-3,6,-10); scene.add(rim);
    const house=new T.PointLight(0xffb060,.55,30,1.2); house.position.set(0,7.4,10); scene.add(house);
    // 观众
    const A=[]; for(let r=0;r<12;r++) for(let i=0;i<10;i++) for(const k of[-1,1]) if((r*7+i*13+k)%11) A.push({x:k*(1.85+i*.78+(r%2)*.2),z:8.6+r*1.05,y:-1.1+(.6+r*1.05)*.11,yaw:PI,s:Math.random(),j:0});
    const im=(g)=>{ const m=new T.InstancedMesh(g,std(),A.length); m.frustumCulled=false; scene.add(m); return m; };
    const O={skin:'#f0c29a',w:1,h:1,jaw:.9,nose:1};
    const seats=im(merge([[loft([[.30,.27,.24],[.36,.31,.27],[.44,.30,.26],[.45,.05,.05]],10,1),'#9a1c2e',,,,VEL],[loft([[.42,.27,.05,-.29],[.8,.30,.06,-.30],[1.06,.27,.05,-.33],[1.10,.10,.02,-.33]],10,1),'#9a1c2e',,,,VEL],...[-1,1].map(k=>[box,'#4a2410',[k*.33,.55,-.05],,[.06,.06,.44],LAC])]));
    const bodies=im(merge([[loft([[.40,.18,.13],[.62,.185,.13],[.92,.225,.125],[1.02,.17,.09],[1.07,.06,.06]],8,1),'#ffffff',,,,CLOTH],...[-1,1].map(k=>[tube([[k*.22,.95,0],[k*.27,.70,.06],[k*.12,.60,.26]],.055,3,5),'#ffffff',,,,CLOTH])]));
    const hd=(st,col)=>im(merge([[headGeo(O,12,8),'#f0c29a',,,,SKIN],[sph(6,4),'#f0c29a',[0,-.2,-.01],,[.06,.08,.06],SKIN],...hairParts(st,col,O,14,5).slice(0,1).map(p=>{ return [p[0],'#ffffff',,,,CLOTH]; }),...[-1,1].flatMap(k=>[[sph(5,3),'#f7f1e6',[k*.062,.022,.128],,[.032,.032,.028],[.3,0]],[sph(4,3),'#120a08',[k*.062,.02,.150],,[.016,.016,.010],[.2,0]]])]));
    const heads=hd(0,'#ffffff');
    const o=new T.Object3D(), tone=['#5a4a58','#34436a','#7d3040','#4a5a40','#8a7458','#26222e'];
    A.forEach((a,i)=>{ o.position.set(a.x,a.y,a.z); o.rotation.y=PI; o.scale.setScalar(1); o.updateMatrix(); seats.setMatrixAt(i,o.matrix); bodies.setColorAt(i,C(tone[i*7%6])); heads.setColorAt(i,C(['#ffffff','#d9bfa8','#b98f74','#8a634c'][i%4])); });
    let ct=0; function crowd(target,look,dt,wild=0){ ct+=dt; A.forEach((a,i)=>{ const want=look>a.s?Math.atan2(target.x-a.x,target.z-a.z):PI; let d=want-a.yaw; d=Math.atan2(Math.sin(d),Math.cos(d)); a.yaw+=d*Math.min(1,dt*(4+a.s*4)); const j=wild>a.s?Math.abs(Math.sin(ct*(6+a.s*3)+i))*.20:0; o.rotation.set(0,PI,0); o.position.set(a.x,a.y+j,a.z); o.updateMatrix(); bodies.setMatrixAt(i,o.matrix); o.position.set(a.x,a.y+1.27+j,a.z); o.rotation.set(0,a.yaw,0); o.updateMatrix(); heads.setMatrixAt(i,o.matrix); }); heads.instanceMatrix.needsUpdate=bodies.instanceMatrix.needsUpdate=true; }
    return {timp,crowd};
  }
  const sheetG=()=>merge([[cyl,'#1b1b20',[0,.45,0],,[.012,.82,.012],[.35,.6]],[cyl,'#1b1b20',[0,.30,0],,[.018,.5,.018],[.35,.6]],...[0,1,2].map(i=>[tube([[0,.12,0],[Math.sin(i*2.094+3.14)*.13,.06,Math.cos(i*2.094+3.14)*.13],[Math.sin(i*2.094+3.14)*.25,.012,Math.cos(i*2.094+3.14)*.25]],.010,5,5),'#1b1b20',,,,[.35,.6]]),
    [box,'#1b1b20',[0,.94,0],[.5,0,0],[.50,.33,.010],[.5,.3]],[box,'#1b1b20',[0,.80,-.105],[.5,0,0],[.50,.012,.06],[.5,.3]],...[-1,1].map(k=>[box,'#fbf4e2',[k*.105,.952,-.016],[.5,0,k*.01],[.205,.28,.006],[.85,0]]),...[-1,1].flatMap(k=>[0,1,2,3,4].map(i=>[box,'#54483c',[k*.105,.952+(i-2)*.044,-.0205+(i-2)*.0245],[.5,0,0],[.165,.010,.001],[.9,0]]))]);
  let sg; const sheet=()=>{ const g=new T.Group(); g.add(mesh(sg||(sg=sheetG()))); return g; };
  let pg; const paper=()=>mesh(pg||(pg=merge([[grid(4,4,(u,v)=>[(u-.5)*.21,.02*Math.sin(u*3+v*2),(v-.5)*.29]),'#fbf4e2',,,,[.85,0]],[grid(4,4,(u,v)=>[(.5-u)*.21,.02*Math.sin((1-u)*3+v*2)-.002,(v-.5)*.29]),'#e8dfc8',,,,[.85,0]]])));
  let bg; const book=()=>mesh(bg||(bg=merge([[box,'#7a1826',,,[.26,.045,.34],[.5,0]],[box,'#f6eeda',[.006,0,0],,[.255,.034,.33],[.9,0]],[box,GOLD,[0,.0235,0],,[.16,.002,.05],GD]])));
  // 椅子：一次画完，还能单独翻倒
  function chairs(scene,list){ const L=[[loft([[.42,.20,.19],[.445,.235,.225],[.475,.23,.22],[.49,.15,.14],[.492,.01,.01]],18,1),'#8e1a2a',,,,VEL],[loft([[.400,.225,.215],[.425,.235,.225],[.426,.02,.02]],18,1),'#1a1210',,,,GLOSS],[tube([[-.19,.42,-.19],[-.20,.72,-.24],[-.15,.92,-.27],[0,.965,-.28],[.15,.92,-.27],[.20,.72,-.24],[.19,.42,-.19]],.016,22,6),'#1a1210',,,,GLOSS],[grid(8,6,(u,v)=>[(u-.5)*.30*(1-.25*v),.62+v*.27,-.225-.05*v-.025*Math.sin(u*PI)]),'#8e1a2a',,,,VEL],[grid(8,6,(u,v)=>[(.5-u)*.30*(1-.25*v),.62+v*.27,-.240-.05*v-.025*Math.sin(u*PI)]),'#5a0f1a',,,,VEL]]; for(const x of [-1,1]) for(const z of [-1,1]) L.push([tube([[x*.17,.41,z*.16],[x*.185,.2,z*.175],[x*.20,0,z*.195]],t=>.015-.004*t,5,6),'#1a1210',,,,GLOSS]);
    const m=new T.InstancedMesh(merge(L),mat,list.length); m.castShadow=m.receiveShadow=true; m.frustumCulled=false; scene.add(m); const o=new T.Object3D(); o.rotation.order='YXZ';
    const put=(i)=>{ const c=list[i], f=c.fall||0; o.position.set(c.x-Math.sin(c.yaw)*f*.35,c.y+Math.sin(f*1.57)*.20*f,c.z-Math.cos(c.yaw)*f*.35); o.rotation.set(-f*1.55,c.yaw,0); o.updateMatrix(); m.setMatrixAt(i,o.matrix); m.instanceMatrix.needsUpdate=true; }; list.forEach((_,i)=>put(i)); return {put}; }
  let sgm; function star(){ if(!sgm){ const s=new T.Shape(); for(let i=0;i<10;i++){ const a=i/10*6.283,r=i%2?.026:.062; s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r); } sgm=new T.ExtrudeGeometry(s,{depth:.018,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:1}); } return new T.Mesh(sgm,star.m||(star.m=new T.MeshStandardMaterial({color:C('#ffcf3a'),emissive:C('#e08a10'),emissiveIntensity:.7,roughness:.3,metalness:.3}))); }
  // 玩家的手和袖子：hand 在 h，袖子伸向 e
  function arm(h,e,k,s=1.12){ const g=new T.Group(), d=V(e[0]-h[0],e[1]-h[1],e[2]-h[2]), n=d.length(); g.add(mesh([...hand('#edbd96',k,[0,0,0],0,8),[loft([[.026,.022,.018],[.075,.026,.023]],12,1),'#edbd96',,,,SKIN],[loft([[.062,.030,.029],[.064,.038,.037],[.10,.040,.039]],16,1),'#fbf7ee',,,,[.6,0]],[loft([[.082,.036,.036],[.086,.050,.048],[.22,.056,.054],[n/s,.074,.070]],18,2),SUIT,,,,CLOTH],[S0,GOLD,[k*.05,.11,.012],,[.006,.008,.008],GD]])); g.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); g.position.set(...h); g.scale.setScalar(s); return g; }
  function held(){
    const tb=new T.Group(), sl=new T.Group(), RF=[-PI/2,0,0];
    tb.add(mesh([[bell(.118,.62,16,36),BR,[.055,.0,-.62],RF,,BRASS],[tube([[.055,0,-.02],[.055,0,.16],[.030,.0,.235],[0,0,.25],[-.030,0,.235],[-.052,0,.16],[-.052,0,-.40]],.0105,40,10),BR,,,,BRASS],[tube([[-.052,-.072,-.40],[-.052,-.072,.12],[-.052,-.072,.17]],.0095,8,10),BR,,,,BRASS],[lathe([[.006,0],[.010,.02],[.019,.05],[.0205,.056],[.008,.050]],16),'#dfe3e8',[-.052,-.072,.165],[PI/2,0,0],,STEEL],[tube([[-.052,0,.02],[.055,0,.02]],.007,3,8),BL,,,,BRASS],[tube([[-.052,0,-.14],[.055,0,-.14]],.007,3,8),BL,,,,BRASS],[tube([[-.052,0,-.02],[-.052,-.072,-.02]],.007,3,8),BL,,,,BRASS],...[-.38,-.06].flatMap(z=>[[cyl,BL,[-.052,0,z],[PI/2,0,0],[.0135,.035,.0135],BRASS],[cyl,BL,[-.052,-.072,z],[PI/2,0,0],[.0135,.035,.0135],BRASS]])]));
    tb.add(arm([-.052,-.045,-.03],[-.30,-.42,.24],-1));
    sl.add(mesh([[tube([[-.052,0,-.36],[-.052,0,-.94],[-.052,-.010,-.985],[-.052,-.036,-1.0],[-.052,-.062,-.985],[-.052,-.072,-.94],[-.052,-.072,-.36]],.0128,44,10),BL,,,,BRASS],[tube([[-.052,0,-.42],[-.052,-.072,-.42]],.007,3,8),BR,,,,BRASS],[S0,BL,[-.052,-.036,-1.02],,[.012,.012,.012],BRASS]])); sl.add(arm([-.040,-.055,-.40],[.16,-.42,.10],1)); tb.add(sl); tb.position.set(.20,-.19,-.30);
    const vi=new T.Group(), v=mesh(fiddle(1.12)); v.rotation.y=PI; vi.add(v,arm([0,-.035,-.33],[-.16,-.40,-.02],-1)); const bw=new T.Group(), b=mesh(bow(.70)); b.rotation.y=-PI/2-.12; b.position.set(.40,.075,-.02); bw.add(b,arm([.41,.055,-.02],[.56,-.32,.22],1)); vi.add(bw); vi.position.set(-.1,-.2,-.42); vi.rotation.set(.3,-.25,.15);
    const cy=new T.Group(), cL=new T.Group(), cR=new T.Group(), prof=[[.001,.036],[.02,.036],[.036,.026],[.044,.012],[.10,.006],[.17,0],[.205,-.004],[.205,-.006],[.17,-.003],[.10,.002],[.044,.008],[.001,.030]].reverse(); for(const [c,k] of [[cL,-1],[cR,1]]){ c.add(mesh([[lathe(prof,48),(x,y,z)=>{ const r=Math.hypot(y,z); return C('#d9a53a').multiplyScalar(.86+.14*Math.sin(r*420)); },,[0,0,-k*PI/2],,[.24,1]]]),arm([k*.055,0,.0],[k*.24,-.34,.26],k)); cy.add(c); } cy.position.set(0,-.2,-.55);
    const bt=new T.Group(), bs=mesh(batonP()); bs.rotation.set(-.9,0,0); bs.rotation.y=PI; bs.rotation.x=.9; bt.add(bs,arm([0,0,0],[-.10,-.34,.22],-1)); bt.position.set(-.3,-.22,-.55); bt.visible=false;
    [tb,vi,cy,bt].forEach(g=>g.traverse(o=>{o.castShadow=o.receiveShadow=false;}));
    return {tb,sl,vio:vi,bow:bw,cym:cy,cL,cR,baton:bt};
  }
  const skins=['#f2c39b','#e3a878','#c08558','#85543a','#f3ceb0'], cols=['#1d1512','#4a2a18','#7a4a24','#9a958c','#b9803a','#2a2230'];
  return {build,sheet,paper,book,chairs,star,held,skins,cols};
})();
