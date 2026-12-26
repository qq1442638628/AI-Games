// 人物、乐器的建模。全部由代码生成；每个人是一张带骨骼的网格，能坐、能跑、能打。
const Kit = (() => {
  const T=THREE, C=h=>h.isColor?h:new T.Color(h).convertSRGBToLinear(), V=(x,y,z)=>new T.Vector3(x,y,z);
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ss=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); }, mix=(a,b,k)=>a+(b-a)*k;
  // 手机上曲面分段少一些
  const Q=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches?.8:1, q=n=>Math.max(6,Math.round(n*Q));
  // 粗糙度、金属度跟着顶点走，一种材质就能同时表现布、皮肤、漆木和铜
  function std(o={}){ const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,...o});
    m.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 rm; varying vec2 vRM;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRM=rm;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vRM;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor*=vRM.x;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=vRM.y;'); };
    m.customProgramCacheKey=()=>'rm'; return m; }
  const mat=std(), skinMat=std({skinning:true});
  const CLOTH=[.86,0], SATIN=[.32,0], SKIN=[.55,0], BRASS=[.2,1], WOOD=[.24,0], STEEL=[.25,1], GLOSS=[.12,0], HAIR=[.6,0];

  // 部件：[几何体, 颜色或函数, 位置, 旋转, 缩放, [粗糙,金属], 骨骼号或函数]
  function merge(parts,{skin=false,uv=0}={}){
    let nv=0,ni=0; const L=parts.map(([g0,c,p=[0,0,0],r=[0,0,0],s=[1,1,1],rm=CLOTH,b=0])=>{ const g=g0.clone(); g.applyMatrix4(new T.Matrix4().compose(V(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),V(...s))); nv+=g.attributes.position.count; ni+=g.index?g.index.count:g.attributes.position.count; return {g,c,rm,b,flip:s[0]*s[1]*s[2]<0}; });
    const P=new Float32Array(nv*3),N=new Float32Array(nv*3),K=new Float32Array(nv*3),M=new Float32Array(nv*2),I=new (nv>65535?Uint32Array:Uint16Array)(ni),U=uv?new Float32Array(nv*2):null,SI=skin?new Uint16Array(nv*4):null,SW=skin?new Float32Array(nv*4):null;
    let v=0,i=0;
    for(const {g,c,rm,b,flip} of L){ const a=g.attributes.position.array,n=g.attributes.normal.array,cnt=a.length/3,col=typeof c==='function'?null:C(c);
      P.set(a,v*3); N.set(n,v*3);
      for(let j=0;j<cnt;j++){ const x=a[j*3],y=a[j*3+1],z=a[j*3+2],k=col||c(x,y,z); K[(v+j)*3]=k.r;K[(v+j)*3+1]=k.g;K[(v+j)*3+2]=k.b; M[(v+j)*2]=rm[0];M[(v+j)*2+1]=rm[1];
        if(U){ const nx=Math.abs(n[j*3]),ny=Math.abs(n[j*3+1]),nz=Math.abs(n[j*3+2]); U[(v+j)*2]=(ny>nx&&ny>nz?x:nx>nz?z:x)*uv; U[(v+j)*2+1]=(ny>nx&&ny>nz?z:y)*uv; }
        if(skin){ const w=typeof b==='function'?b(x,y,z):[b,b,0]; SI[(v+j)*4]=w[0];SI[(v+j)*4+1]=w[1];SW[(v+j)*4]=1-w[2];SW[(v+j)*4+1]=w[2]; } }
      const ix=g.index?g.index.array:null, m=ix?ix.length:cnt; for(let j=0;j<m;j+=3){ const q=ix?[ix[j],ix[j+1],ix[j+2]]:[j,j+1,j+2]; I[i++]=v+q[0]; I[i++]=v+q[flip?2:1]; I[i++]=v+q[flip?1:2]; }
      v+=cnt; }
    const o=new T.BufferGeometry(), A=(k,a,n)=>o.setAttribute(k,new T.BufferAttribute(a,n)); A('position',P,3);A('normal',N,3);A('color',K,3);A('rm',M,2); if(U)A('uv',U,2); if(skin){A('skinIndex',SI,4);A('skinWeight',SW,4);} o.setIndex(new T.BufferAttribute(I,1)); return o;
  }
  const mesh=(parts,m=mat,o)=>{ const x=new T.Mesh(parts.isBufferGeometry?parts:merge(parts,o),m); x.castShadow=x.receiveShadow=true; return x; };
  // 网格面：f(u,v) 返回坐标，u 是绕圈方向
  function grid(nu,nv,f,wrap){ const P=[],I=[]; for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(...f(i/nu,j/nv)); for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){ const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1; I.push(a,b,d,a,d,c); }
    const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals();
    if(wrap){ const n=g.attributes.normal; for(let j=0;j<=nv;j++){ const a=j*(nu+1),b=a+nu,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1; n.setXYZ(a,x/l,y/l,z/l); n.setXYZ(b,x/l,y/l,z/l); } } return g; }
  const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
  // 放样：rings = [y, 半宽, 半厚, z偏移, x偏移]，从下往上
  const ring=(R,t,smooth=true)=>{ const n=R.length-1,x=clamp(t,0,1)*n,i=Math.min(n-1,x|0),k=x-i,g=(j,w)=>R[clamp(j,0,n)][w]||0; return [0,1,2,3,4].map(q=>smooth?(q===1||q===2?Math.max(0,cr(g(i-1,q),g(i,q),g(i+1,q),g(i+2,q),k)):cr(g(i-1,q),g(i,q),g(i+1,q),g(i+2,q),k)):mix(g(i,q),g(i+1,q),k)); };
  const loft=(R,seg=14,sub=2,smooth=true)=>grid(q(seg),(R.length-1)*sub,(u,v)=>{ const r=ring(R,v,smooth),a=u*6.28318; return [r[4]+Math.sin(a)*r[1],r[0],r[3]+Math.cos(a)*r[2]]; },true);
  const lathe=(p,seg=18)=>loft(p.map(([r,y])=>[y,r,r]),seg,1,false);
  const patch=(R,t0,t1,a0,a1,off,nu=6,nv=10)=>grid(nu,nv,(u,v)=>{ const t=mix(t0,t1,v),r=ring(R,t),a=mix(a0(v),a1(v),u); return [r[4]+Math.sin(a)*(r[1]+off),r[0],r[3]+Math.cos(a)*(r[2]+off)]; });
  function tube(pts,r,n=10,seg=8){ const c=new T.CatmullRomCurve3(pts.map(p=>V(...p))), F=c.computeFrenetFrames(n,false), rr=typeof r==='function'?r:()=>r, p=new T.Vector3();
    return grid(seg,n+2,(u,v)=>{ const j=Math.round(v*(n+2)),i=clamp(j-1,0,n),R=j===0||j===n+2?0:rr(i/n),a=-u*6.28318; c.getPointAt(i/n,p); const N=F.normals[i],B=F.binormals[i],x=Math.cos(a)*R,y=Math.sin(a)*R; return [p.x+N.x*x+B.x*y,p.y+N.y*x+B.y*y,p.z+N.z*x+B.z*y]; },true); }
  const sph=(a=12,b=9)=>new T.SphereGeometry(1,a,b), S1=sph(14,10), S2=sph(7,5), box=new T.BoxGeometry(1,1,1), tor=(t=.12,a=6,b=20)=>new T.TorusGeometry(1,t,a,b);

  // ---------- 头 ----------
  const gs=(d,x,y,z,w)=>{ const l=Math.hypot(x,y,z); return Math.exp(-((d[0]-x/l)**2+(d[1]-y/l)**2+(d[2]-z/l)**2)/(w*w)); };
  const both=(d,x,y,z,w)=>gs(d,x,y,z,w)+gs(d,-x,y,z,w);
  function skull(d,o,nose=true){ const [x,y,z]=d, low=ss(.1,-.9,y); let r=1;
    let px=x*.162*o.w*(1-low*.17*o.jaw), py=y*.205*o.h, pz=z*(z<0?.185:.17)+low*.012;
    r+=-.13*both(d,.40,.10,.9,.2)+.05*both(d,.36,.36,.85,.2)+.075*both(d,.55,-.3,.78,.26)+.05*gs(d,0,-.5,.85,.26)+.05*gs(d,0,-.80,.6,.34);
    if(nose&&z>0){ const f=ss(.2,-.12,y)*ss(-.34,-.2,y); r+=o.nose*.40*Math.exp(-((x/(.10+.05*ss(.1,-.2,y)))**2))*f; }
    return [px*r,py*r,pz*(1+(r-1)*1.25)]; }
  const dir=(u,v)=>{ const a=(u-.5)*6.28318,p=(v-.5)*Math.PI; return [Math.sin(a)*Math.cos(p),Math.sin(p),Math.cos(a)*Math.cos(p)]; };
  const REF={w:1,h:1,jaw:.9,nose:0};
  // 脸部表面在 (x,y) 处的深度，五官贴着它放
  function zs(x,y){ let a=x/.162,b=y/.205,p; for(let i=0;i<8;i++){ const q=Math.min(.98,a*a+b*b); p=skull([a,b,Math.sqrt(1-q)],REF,false); a+=(x-p[0])/.17; b+=(y-p[1])/.21; } return p[2]; }
  const headGeo=(o,a=q(32),b=q(24))=>grid(a,b,(u,v)=>skull(dir(u,v),o),true);
  const line=(az,k)=>{ const P=[[0,.56],[.7,.50],[1.12,.20],[1.4,-.12],[1.75,-.10],[2.2,-.42],[3.2,-.52]]; for(let i=1;i<P.length;i++) if(az<=P[i][0]) return mix(P[i-1][1],P[i][1],(az-P[i-1][0])/(P[i][0]-P[i-1][0]))+k; return -.5+k; };
  // 发型：0 偏分 1 发髻 2 波波头 3 指挥的爆炸白发 4 卷发 5 地中海
  function hairParts(st,hc,o,na=st===3||st===4?q(56):q(40),nb=q(13)){ const base=C(hc), hi=base.clone().lerp(C('#ffffff'),.035), lo=base.clone().multiplyScalar(.45);
    const strand=(az,y)=>Math.sin(az*23+y*3)*.5+Math.sin(az*41+1.3+y*5)*.35+Math.sin(az*9+2)*.3;
    // v 从头顶走到发际线，边缘就是一条光滑的线
    const g=grid(na,nb,(u,v)=>{ const a=(u-.5)*6.28318,az=Math.abs(a); let k=st===3&&az<.7?.10:0, e0=Math.asin(clamp(line(az,k),-1,1)); if(st===2) e0=mix(e0,-1.45,ss(1.0,1.35,az));
      const pTop=st===5?.42:1.5708, p=mix(pTop,e0-.03,v), d=[Math.sin(a)*Math.cos(p),Math.sin(p),Math.cos(a)*Math.cos(p)], y=d[1], q=skull(d,o,false), top=1-ss(.80,.99,y); let t=.028;
      if(st===0) t=.034+.030*ss(.3,.9,y)+.020*Math.sin(a+.7)*top*ss(.2,.7,y);
      if(st===1) t=.020+.010*ss(.3,.9,y);
      if(st===2) t=.036+.014*ss(.3,.9,y);
      if(st===3) t=.040+.080*ss(.6,1.4,az)*(.65+.35*Math.sin(a*13+y*5))*top+.012*Math.sin(a*9)*top;
      if(st===4) t=.064+.016*Math.sin(a*12+Math.sin(y*9)*2)*Math.sin(y*15)*top;
      const edge=ss(0,.16,1-v)*(st===5?ss(0,.2,v)*ss(.75,1.15,az):1), e=t*edge*(1+.14*strand(a,y)*top*(st===4?0:1))-.008*(1-edge), l=Math.hypot(...q)||1, w=q.map(c=>c*(1+e/l));
      if(st===2&&az>1.0&&y<0){ const f=ss(0,-.8,y)*ss(1.0,1.35,az), W=Math.hypot(w[0],w[2])||1, Q=mix(W,.172,f); w[1]=mix(w[1],-.24-.015*Math.sin(a*8),f); w[0]*=Q/W; w[2]=w[2]*Q/W-.015*f; }
      return w; },true); { const n=g.attributes.normal,ps=g.attributes.position; for(let i=0;i<n.count;i++) if(n.getX(i)*ps.getX(i)+n.getY(i)*ps.getY(i)+n.getZ(i)*ps.getZ(i)<0) { n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i)); } const x=g.index.array; for(let i=0;i<x.length;i+=3){ const q=x[i]; x[i]=x[i+1]; x[i+1]=q; } }
    const col=(x,y,z)=>{ const s=.5+.5*strand(Math.atan2(x,z),y*5)/1.15; return lo.clone().lerp(hi,clamp(.25+.6*s+y*.8,0,1)); };
    const L=[[g,col,,,,HAIR]]; if(st===1) L.push([grid(24,14,(u,v)=>{ const d=dir(u,v),r=.075*(1+.06*Math.sin(Math.atan2(d[0],d[1])*7+d[2]*9)); return [d[0]*r,.17+d[1]*r*.85,-.13+d[2]*r]; },true),col,,,,HAIR],[tor(.2,6,16),'#a3182b',[0,.13,-.105],[.9,0,0],[.045,.045,.05],SATIN]);
    return L; }
  const lids=new T.SphereGeometry(1,12,5,0,6.2832,0,1.5708);
  // 四种表情：平静、生气、惊恐、昏倒
  function faceParts(e,skin,hc,iris){ const S=C(skin), red=S.clone().lerp(C('#d9402c'),e==='mad'?.35:0), lid=red.clone().multiplyScalar(.86), dark=C(hc).clone().multiplyScalar(.55), L=[];
    const E={calm:[.031,.017,-.42,0,.030],mad:[.034,.013,-.30,.36,.030],scare:[.041,.010,-1.15,0,.030],ko:[.031,.012,1.2,0,.03]}[e];
    for(const k of [-1,1]){ const x=k*.062,y=.022,z=.128;
      L.push([S1,'#f7f1e6',[x,y,z],,[E[0],E[0],E[0]*.85],[.18,0]]);
      const ix=e==='mad'?-k*.006:0;
      if(e!=='ko'){ L.push([S2,iris,[x+ix,y-.002,z+E[0]*.85-E[1]*.36],,[E[1],E[1],E[1]*.8],[.15,0]],[S2,'#070405',[x+ix,y-.002,z+E[0]*.85+E[1]*.12],,[E[1]*.58,E[1]*.58,E[1]*.5],[.08,0]],[S2,'#ffffff',[x+ix+.006,y+.006,z+E[0]*.85+E[1]*.50],,[.0032,.0032,.002],[.1,0]]); }
      L.push([lids,lid,[x,y,z],[E[2],0,-k*E[3]],[E[0]*1.1,E[0]*1.1,E[0]*.98],SKIN]);
      if(e!=='scare') L.push([lids,lid,[x,y,z],[e==='ko'?.9:Math.PI-(e==='mad'?-.52:-.75),0,k*E[3]*.3],[E[0]*1.07,E[0]*1.07,E[0]*.95],SKIN]);
      const by={calm:.071,mad:.066,scare:.098,ko:.074}[e], inn={calm:0,mad:-.022,scare:.016,ko:.012}[e];
      L.push([tube([[k*.020,by+inn],[k*.044,by+.007+inn*.45],[k*.072,by+.010-inn*.25],[k*.104,by-.003-inn*.5]].map(([x,y])=>[x,y,zs(x,y)+.009]),t=>.0125*(1-.6*t*t),10,6),dark,,,,HAIR]); }
    const m='#8e3a34', mz=zs(0,-.095), lip=(P)=>tube(P.map(([x,y])=>[x,y,zs(x,y)+.002]),t=>.0062*Math.sin(.4+t*2.34),12,6);
    if(e==='calm') L.push([lip([[-.040,-.086],[-.014,-.093],[.014,-.093],[.040,-.086]]),m,,,,SKIN]);
    if(e==='mad') L.push([S1,'#2a0608',[0,-.095,mz-.012],,[.046,.021,.02],[.6,0]],[box,'#f5efe0',[0,-.0850,mz-.004],,[.054,.010,.008],[.2,0]],[box,'#e9e2d2',[0,-.1060,mz-.005],,[.046,.008,.008],[.2,0]],[tor(.16,6,18),m,[0,-.095,mz],,[.046,.022,.03],SKIN]);
    if(e==='scare') L.push([S1,'#2a0608',[0,-.104,mz-.014],,[.027,.038,.022],[.6,0]],[S2,'#c4524e',[0,-.125,mz-.004],,[.016,.012,.012],[.4,0]],[tor(.18,6,18),m,[0,-.104,mz],,[.027,.038,.03],SKIN]);
    if(e==='ko') L.push([lip([[-.036,-.094],[-.012,-.086],[.010,-.098],[.036,-.088]]),m,,,,SKIN],[S2,'#d8635f',[.014,-.112,mz],[.3,0,.2],[.014,.024,.009],[.35,0]]);
    return L; }
  const fc={}, faceGeo=(e,s,h,i)=>fc[e+s+h+i]||(fc[e+s+h+i]=merge(faceParts(e,s,h,i)));

  // ---------- 手：握拳，掌心朝前(+z)，指头向内收 ----------
  function hand(skin,k,at=[0,0,0],b=0,n=6){ const L=[[S2,skin,[at[0],at[1]+.012,at[2]],,[.030,.040,.019],SKIN,b]];
    for(let i=0;i<4;i++){ const x=at[0]+k*(-.024+i*.0155), y=at[1]-.018+(i===3||i===0?.004:0); L.push([tube([[x,y+.012,at[2]+.002],[x,y-.018,at[2]+.010],[x,y-.014,at[2]+.034],[x,y+.010,at[2]+.034]],.0088,4,n),skin,,,,SKIN,b]); }
    L.push([tube([[at[0]-k*.024,at[1]+.022,at[2]+.004],[at[0]-k*.034,at[1]+.002,at[2]+.024],[at[0]-k*.012,at[1]-.008,at[2]+.046]],.0098,3,n),skin,,,,SKIN,b]); return L; }

  // ---------- 身体 ----------
  const SUIT='#15141b', SATINC='#26242e';
  const bend=(y0,w,lo,hi)=>(x,y)=>[lo,hi,ss(y0-w,y0+w,y)];
  function body(o){
    const f=o.fem, w=f?.88:1, B=o.belly||0, TR=[[.84,.02,.02],[.862,.13*w,.10],[.95,.166*(f?1.02:1),.128+B*.03],[1.05,.150*w,.118+B*.06,.004+B*.03],[1.18,.176*w,.126+B*.04,.010+B*.02],[1.30,.202*w,.128+(f?.014:0),.012],[1.385,.200*w,.108,0],[1.432,.135,.086,-.006],[1.462,.078,.068,-.006],[1.475,.02,.02]];
    const tw=(x,y)=>[0,1,ss(.93,1.06,y)], yT=y=>{ for(let i=0;i<=100;i++) if(ring(TR,i/100)[0]>=y) return i/100; return 1; };
    const L=[[loft(TR,22,2),SUIT,,,,CLOTH,tw]], sk=C(o.skin), blush=C('#d8523f');
    const t0=yT(1.0),t1=yT(1.435);
    if(!f){ const a=v=>.10+.62*v**1.2;
      L.push([patch(TR,t0,t1,v=>-a(v),a,.005,12,14),o.cond?'#fdfaf2':'#f4efe4',,,,[.6,0],tw]);
      for(const k of [-1,1]) L.push([patch(TR,yT(.98),yT(1.432),v=>k>0?a(v)-.05:-a(v)-.10-.42*Math.sin(v*2.5),v=>k>0?a(v)+.10+.42*Math.sin(v*2.5):-a(v)+.05,.013,5,14),SATINC,,,,SATIN,tw]);
      for(const y of [1.09,1.17,1.25]){ const r=ring(TR,yT(y)); L.push([S2,'#1a1a1f',[0,y,r[3]+r[2]+.006],,[.008,.008,.004],GLOSS,1]); }
      const tie=o.cond?'#ffffff':'#16151b', cone=new T.CylinderGeometry(.03,.012,.052,10); const z=.079; for(const k of [-1,1]) L.push([cone,tie,[k*.031,1.462,z],[0,0,-k*1.57],[1,1,.42],o.cond?[.6,0]:SATIN,1]); L.push([S2,tie,[0,1.462,z+.004],,[.012,.014,.01],SATIN,1]);
      L.push([loft([[1.435,.074,.076,-.004],[1.482,.066,.069,-.002],[1.484,.060,.062,-.002]],18,1),'#fbf7ee',,,,[.6,0],1]);
      if(!o.cond) L.push([box,'#a3182b',[-.115,1.30,.128],[.1,-.45,.1],[.05,.022,.006],SATIN,1]);
    } else { L.push([patch(TR,yT(1.33),1,v=>-.25-1.05*v,v=>.25+1.05*v,.004,12,8),o.skin,,,,SKIN,1]); for(let i=-5;i<=5;i++){ const a=i*.17,r=ring(TR,yT(1.415+.0025*i*i*.5)); L.push([S2,'#f3e2b0',[Math.sin(a)*(r[1]*.86+.01),1.392+.0022*i*i,r[3]+Math.cos(a)*(r[2]+.012)],,[.009,.009,.009],[.15,.5],1]); } }
    if(o.cond) for(const k of [-1,1]) L.push([grid(6,10,(u,v)=>{ const a=k>0?.18+u*1.0:-1.18+u*1.0, y=.98-v*.52, r=.125+.02*v; return [Math.sin(a)*(.165-.05*v),y,-Math.cos(a)*r-.012-.05*v*v]; }),SUIT,,,,CLOTH,0],[grid(6,10,(u,v)=>{ const a=k>0?1.18-u*1.0:-.18-u*1.0, y=.98-v*.52, r=.120+.02*v; return [Math.sin(a)*(.162-.05*v),y,-Math.cos(a)*r-.006-.05*v*v]; }),SATINC,,,,CLOTH,0]);
    // 脖子和头
    L.push([loft([[1.42,.056,.058,-.004],[1.50,.050,.054,0],[1.60,.054,.060,.0]],14,1),o.skin,,,,SKIN,(x,y)=>[1,2,ss(1.46,1.54,y)]]);
    L.push([headGeo(o),(x,y,z)=>sk.clone().lerp(blush,clamp(.32*ss(.12,.17,z)*Math.exp(-(((y-1.655)/.05)**2)),0,.4)),[0,1.7,0],,,SKIN,2]);
    for(const k of [-1,1]) L.push([S1,sk.clone().lerp(blush,.18),[k*.158*o.w,1.695,-.012],[0,k*-.45,k*-.12],[.013,.042,.027],SKIN,2],[tor(.3,6,14),sk.clone().lerp(blush,.12),[k*.164*o.w,1.70,-.012],[0,k*1.1,0],[.022,.034,.02],SKIN,2]);
    if(o.glass) for(const k of [-1,1]) L.push([tor(.07,6,20),'#2a2320',[k*.062,1.718,.172],[0,k*.16,0],[.043,.040,.05],[.2,.7],2],[tube([[k*.103,1.722,.163],[k*.158,1.722,.07],[k*.168,1.715,-.02]],.0032,5,5),'#2a2320',,,,[.2,.7],2]);
    if(o.glass) L.push([tube([[-.02,1.722,.178],[0,1.728,.184],[.02,1.722,.178]],.003,4,5),'#2a2320',,,,[.2,.7],2]);
    if(o.must) for(const k of [-1,1]) L.push([tube([[k*.002,1.643,.176],[k*.026,1.638,.176],[k*.052,1.624,.150],[k*.068,1.640,.136]],t=>.0115*(1-t*.8),9,7),C(o.hc).multiplyScalar(.8),,,,HAIR,2]);
    if(o.beard) L.push([grid(28,12,(u,v)=>{ const a=(u-.5)*2.9,p=-1.35+v*1.02*(1-.0*Math.abs(a)),d=[Math.sin(a)*Math.cos(p),Math.sin(p),Math.cos(a)*Math.cos(p)],q=skull(d,o,false),h=ss(1.5,1.2,Math.abs(a))*(1-ss(.62,.98,v)*ss(.6,.2,Math.abs(a))*1.3),e=1+(.022*h-.01)/.18*(1+.12*Math.sin(a*30)); return [q[0]*e,q[1]*e+1.7,q[2]*e]; }),C(o.hc).multiplyScalar(.75),,,,HAIR,2]);
    // 手臂
    for(const [k,ua,fa] of [[-1,3,4],[1,5,6]]){ const X=k*.2*(f?.92:1), slim=f?.86:1;
      L.push([loft([[.868,.030*slim,.030*slim,0,X],[.872,.044*slim,.042*slim,0,X],[.96,.046*slim,.045*slim,0,X],[1.13,.053*slim,.052*slim,-.002,X],[1.28,.060*slim,.062*slim,0,X],[1.385,.066,.070,0,X-k*.008],[1.435,.045,.052,0,X-k*.020],[1.450,.004,.004,0,X-k*.03]],14,2),SUIT,,,,CLOTH,bend(1.13,.05,fa,ua)]);
      if(!f) L.push([loft([[.848,.026,.026,0,X],[.850,.035,.034,0,X],[.880,.036,.035,0,X]],14,1),'#fbf7ee',,,,[.6,0],fa]);
      L.push([loft([[.835,.022,.018,0,X],[.88,.024,.021,0,X]],10,1),o.skin,,,,SKIN,fa],...hand(o.skin,k,[X,.815,0],fa,4)); }
    // 腿和皮鞋
    for(const [k,th,sh] of [[-1,7,8],[1,9,10]]){ const X=k*.092;
      L.push([loft([[.075,.030,.030,0,X],[.080,.056,.060,0,X],[.30,.058,.060,-.004,X],[.48,.066,.068,0,X],[.66,.078,.082,0,X],[.82,.090,.098,0,X-k*.004],[.90,.080,.092,0,X-k*.008],[.93,.01,.01,0,X]],14,2),SUIT,,,,CLOTH,bend(.48,.07,sh,th)]);
      L.push([grid(14,10,(u,v)=>{ const a=u*6.28318,z=-.075+v*.25,w=.040*Math.sin(Math.acos(clamp(v*2-1,-1,1)))**.55*(1+.14*Math.sin(v*4.5)),h=(.078-.036*ss(.3,.75,v))*Math.sin(Math.acos(clamp(v*2-1,-1,1)))**.5; return [X+Math.sin(a)*w,Math.max(.006,.012+Math.max(-.01,Math.cos(a)*h)),z]; },true),'#0c0b0e',,,,[.16,0],sh]); }
    return merge(L,{skin:true}); }

  // ---------- 乐器 ----------
  const RIM=C('#5a1f0a'), MID=C('#c4651c');
  const fiddleW=t=>{ const a=[.0,.062,.078,.080,.070,.055,.050,.056,.080,.098,.104,.098,.074,0],n=a.length-1,x=t*n,i=Math.min(n-1,x|0),g=j=>a[clamp(j,0,n)]; return Math.max(0,cr(g(i-1),g(i),g(i+1),g(i+2),x-i)); };
  // 琴身：长轴 +z 为琴头方向，面板朝 +y；s 整体大小，d 厚度
  function fiddle(s=1,d=1){ const top=(sg)=>grid(12,18,(u,v)=>{ const x=(u*2-1),w=fiddleW(1-v),h=.020*d*(sg>0?1:1)+.012*Math.max(0,1-x*x)*Math.min(1,w*14); return [sg*x*w,sg*h,-.18+v*.36]; });
    const col=(x,y,z)=>{ const w=fiddleW(1-clamp((z/s+.18)/.36,0,1)); return RIM.clone().lerp(MID,ss(1.0,.55,Math.abs(x/s)/(w+.001))*ss(0,.03,Math.min(z/s+.18,.18-z/s))); }, k=[s,s,s];
    const rib=grid(30,1,(u,v)=>{ const q=u*2,t=q<1?q:2-q,g=q<1?1:-1; return [g*fiddleW(1-t)*.97,(v-.5)*.040*d,-.18+t*.36]; }), rb2=rib.clone(); const L=[[top(1),col,,,k,WOOD],[top(-1),col,,,k,WOOD],[rib,'#7a2f0e',,,k,WOOD],[rib,'#7a2f0e',,,[-s,s,s],WOOD]], D=.02*d;
    const a=(g,c,p,r,q,m)=>L.push([g,c,p.map(x=>x*s),r,q.map(x=>x*s),m]);
    a(box,'#17100d',[0,D+.026,.17],[-.03,0,0],[.022,.008,.27],[.3,0]); a(box,'#8a3d14',[0,D+.012,.25],undefined,[.018,.018,.15],WOOD); a(box,'#17100d',[0,D+.016,-.115],[.05,0,0],[.030,.008,.10],[.3,0]); a(box,'#ead2a0',[0,D+.020,.0],undefined,[.044,.030,.005],[.6,0]);
    L.push([tube([[0,D+.012,.32],[0,D+.014,.37],[0,D+.004,.395],[0,D-.014,.385],[0,D-.008,.368]].map(p=>p.map(x=>x*s)),t=>s*(.012-.005*t),12,7),'#8a3d14',,,,WOOD]);
    for(const e of [-1,1]) for(const z of [.335,.36]) a(S2,'#17100d',[e*.026,D+.012,z],undefined,[.014,.006,.006],[.3,0]);
    for(let i=0;i<4;i++) L.push([tube([[(i-1.5)*.009*s,(D+.022)*s,-.075*s],[(i-1.5)*.009*s,(D+.036)*s,0],[(i-1.5)*.005*s,(D+.030)*s,.32*s]],.0011*s,3,4),'#e8e2d4',,,,STEEL]);
    for(const e of [-1,1]) L.push([tube([[e*.030,D+.0135,-.045],[e*.036,D+.0125,-.02],[e*.030,D+.013,.01],[e*.034,D+.012,.035]].map(p=>p.map(x=>x*s)),.0028*s,8,4),'#120806',,,,[.7,0]]);
    return L; }
  // 弓：从手(原点)指向 +z
  const bow=(l=.70)=>[[tube([[0,0,-.02],[0,.008,l*.5],[0,.022,l]],.0042,10,6),'#5a2410',,,,WOOD],[box,'#f4ead2',[0,-.012,l*.5],[-.012,0,0],[.009,.0016,l*.96],[.7,0]],[box,'#120c0a',[0,-.006,.03],,[.012,.020,.05],[.3,0]],[box,'#120c0a',[0,.008,l],,[.010,.034,.012],[.3,0]]];
  const at=(p,q,r=[0,0,0])=>p.map(x=>{ const g=merge([x]); return g; });
  const bell=(R,L,n=10,seg=26)=>{ const o=[],i=[]; for(let j=0;j<=n;j++){ const t=j/n,r=.010+(R-.010)*(.10*t+.90*t**5); o.push([r,-L*(1-t)]); } for(let j=n;j>=0;j--) i.push([Math.max(.002,o[j][0]-.003),o[j][1]]); return lathe([...o,[R+.004,.001],[R+.003,.005],...i],seg); };
  const BR='#e3a92f', BL='#f2cf6a';
  const trumpetP=()=>[[bell(.062,.24),BR,[0,0,.46],[Math.PI/2,0,0],,BRASS],[tube([[0,0,.0],[0,0,.24],[0,0,.36],[0,-.030,.395],[0,-.062,.36],[0,-.062,.12],[0,-.040,.085],[0,-.004,.10],[0,0,.24]],.0062,40,7),BR,,,,BRASS],[lathe([[.004,0],[.008,.01],[.012,.022],[.0125,.026],[.004,.024]],12),BL,[0,0,-.0],[-Math.PI/2,0,0],,BRASS],...[.17,.20,.23].flatMap(z=>[[lathe([[.001,-.085],[.012,-.084],[.012,.018],[.005,.020],[.004,.040],[.010,.042],[.010,.046],[.001,.047]],10),BL,[0,0,z],,,BRASS]])];
  const clarP=()=>[[lathe([[.003,0],[.011,.03],[.012,.07],[.0145,.075],[.0145,.09],[.0125,.095],[.013,.30],[.0165,.303],[.0165,.318],[.0135,.322],[.0145,.47],[.022,.53],[.034,.57],[.032,.571],[.012,.50]],14),'#15110f',,,,[.28,0]],...[.14,.18,.22,.26,.34,.38,.42,.46].flatMap((y,i)=>[[tor(.2,5,12),'#dfe3e8',[0,y,.013],,[.0085,.0085,.012],STEEL],[S2,'#cfd4da',[(i%2?-1:1)*.013,y+.012,.006],,[.005,.012,.004],STEEL]]),[tor(.12,5,16),'#dfe3e8',[0,.31,0],[1.57,0,0],[.017,.017,.02],STEEL]];
  const fluteP=()=>[[lathe([[.002,0],[.0105,.002],[.0105,.60],[.002,.602]],12),'#dfe5ec',,,,[.18,1]],[S2,'#f4f7fa',[0,.085,.010],,[.011,.017,.006],[.15,1]],...Array.from({length:11},(_,i)=>[lathe([[.001,.006],[.0095,.005],[.0095,0]].reverse(),10),'#f1f4f8',[0,.20+i*.034,.0095],[Math.PI/2,0,0],,[.2,1]])];
  const malletP=()=>[[tube([[0,0,0],[0,0,.34]],.0055,3,6),'#e9c98e',,,,WOOD],[S2,'#fbf7ef',[0,0,.35],,[.026,.026,.026],[.95,0]]];
  const batonP=()=>[[tube([[0,0,.02],[0,0,.40]],t=>.0042*(1-t*.6),3,6),'#ffffff',,,,[.4,0]],[S2,'#b87333',[0,0,0],,[.012,.012,.026],WOOD]];

  // ---------- 组装 ----------
  const J=[[0,.92,0,-1],[0,.98,0,0],[0,1.5,0,1],[-.2,1.4,0,1],[-.2,1.13,0,3],[.2,1.4,0,1],[.2,1.13,0,5],[-.092,.90,0,0],[-.092,.48,0,7],[.092,.90,0,0],[.092,.48,0,9]];
  const q1=new T.Quaternion(),q2=new T.Quaternion(),m4=new T.Matrix4(),a1=V(),a2=V(),a3=V(),a4=V(),a5=V(),a6=V();
  // 两节手臂的反向运动学：手到 t，肘部朝 pole
  function reach(p,k,t,pole){ const ub=p.B[k<0?3:5], fb=p.B[k<0?4:6], S=ub.position, L1=.27, L2=.31; a1.copy(t).sub(S); const d=clamp(a1.length(),.12,.575); a1.normalize(); a2.copy(pole).addScaledVector(a1,-pole.dot(a1)).normalize();
    const a=(L1*L1-L2*L2+d*d)/(2*d), h=Math.sqrt(Math.max(0,L1*L1-a*a)); a3.copy(a1).multiplyScalar(a).addScaledVector(a2,h); a4.copy(a1).multiplyScalar(d).sub(a3).normalize(); a3.normalize(); a5.crossVectors(a1,a2).normalize();
    const set=(dn,q)=>{ const y=a6.copy(dn).negate(); m4.makeBasis(a5,y,a2.crossVectors(a5,y)); q.setFromRotationMatrix(m4); }; set(a3,q1); ub.quaternion.copy(q1); set(a4,q2); fb.quaternion.copy(q1.invert()).multiply(q2); }
  function person({kind,skin,hair,hc,cond,fem,glass,must,beard,seed=0}){
    const r=i=>{ const x=Math.sin(seed*91.7+i*37.3)*4375.5; return x-Math.floor(x); }, o={skin,hc,cond,fem,glass,must,beard,w:.94+r(1)*.14,h:.95+r(2)*.10,jaw:fem?1.25:.5+r(3)*.9,nose:fem?.55+r(4)*.35:.75+r(4)*.75,belly:cond?.55:fem?0:r(5)**2};
    const g=new T.Group(), B=J.map(()=>new T.Bone()); J.forEach(([x,y,z,p],i)=>{ const q=p<0?[0,0,0]:J[p]; B[i].position.set(x-q[0],y-q[1],z-q[2]); if(p>=0) B[p].add(B[i]); });
    const sm=new T.SkinnedMesh(body(o),skinMat); sm.castShadow=sm.receiveShadow=true; sm.frustumCulled=false; sm.add(B[0]); sm.updateMatrixWorld(true); sm.bind(new T.Skeleton(B)); g.add(sm);
    const head=new T.Group(); head.position.set(0,.2,0); B[2].add(head); const iris=['#5a3418','#3f6a86','#4d6b3a','#3a2413'][(r(6)*4)|0], F={}; for(const e of ['calm','mad','scare','ko']){ const f=F[e]=new T.Mesh(faceGeo(e,skin,cond?'#cfc8bc':hc,iris),mat); f.visible=e==='calm'; f.scale.set(o.w,o.h,1); head.add(f); }
    const wig=mesh(hairParts(hair,hc,o)); head.add(wig);
    const p={g,B,hips:B[0],up:B[1],neck:B[2],head,F,wig,kind,o,sm,sitk:0,face:'calm',tR:V(),tL:V()}; const hR=new T.Group(), hL=new T.Group(); hR.position.set(0,-.315,.022); hL.position.set(0,-.315,.022); B[4].add(hR); B[6].add(hL); p.hR=hR; p.hL=hL;
    const I=(parts,x,y,z,rx=0,ry=0,rz=0)=>{ const m=mesh(parts); m.position.set(x,y,z); m.rotation.set(rx,ry,rz); B[1].add(m); p.ins=m; p.play=[m.position.clone(),m.quaternion.clone()]; return m; };
    if(kind==='vn'){ I(fiddle(1.05),.125,.475,.195,.10,.50,-.22); p.bow=mesh(bow(.66)); B[1].add(p.bow); }
    if(kind==='vc'){ I([...fiddle(2.05,1.5),[tube([[0,0,-.36],[0,0,-.60]],.006,2,6),'#c9c9c9',,,,STEEL]],.03,-.02,.33,-1.75,0,Math.PI); p.bow=mesh(bow(.60)); B[1].add(p.bow); }
    if(kind==='fl'){ p.flute=r(7)>.5; if(p.flute) I(fluteP(),.085,.655,.200,0,0,1.62); else I(clarP(),0,.625,.180,2.45,0,0); }
    if(kind==='hn') I(trumpetP(),0,.632,.185,.06,0,0);
    if(kind==='timp'){ for(const h of [hR,hL]){ const m=mesh(malletP()); m.rotation.x=.75; h.add(m); } }
    if(kind==='cond'){ p.baton=mesh(batonP()); p.baton.rotation.x=.9; hR.add(p.baton); }
    return p; }
  // 乐器在手里当棍子 / 放回演奏位置
  function club(p,on){ if(!p.ins||p.clubbed===on) return; p.clubbed=on; if(p.bow) p.bow.visible=!on; if(p.kind==='vc'){ p.ins.visible=!on; return; } if(on){ p.hR.add(p.ins); p.ins.position.set(0,0,0); p.ins.rotation.set(.35,0,0); if(p.kind==='vn') p.ins.position.set(0,-.12,.30),p.ins.rotation.set(.35,Math.PI,0); if(p.kind==='fl') p.ins.rotation.set(1.9,0,0); } else { p.B[1].add(p.ins); p.ins.position.copy(p.play[0]); p.ins.quaternion.copy(p.play[1]); } }
  const face=(p,e)=>{ if(p.face===e) return; p.F[p.face].visible=false; p.F[p.face=e].visible=true; };
  return {T,C,V,mat,std,merge,mesh,grid,loft,lathe,tube,patch,tor,box,S1,S2,sph,hand,fiddle,bow,bell,batonP,headGeo,hairParts,person,reach,club,face,ss,mix,clamp,CLOTH,SATIN,SKIN,BRASS,WOOD,STEEL,GLOSS,BR,BL,SUIT};
})();
