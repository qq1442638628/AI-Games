// 灯光、环境反射。人物和舞台共用。
const Light = {
  env(R,scene){ const T=THREE, s=new T.Scene(), b=new T.BoxGeometry(1,1,1), add=(c,i,x,y,z,w,h,d)=>{ const m=new T.Mesh(b,new T.MeshBasicMaterial({color:new T.Color(c).convertSRGBToLinear().multiplyScalar(i),side:T.DoubleSide})); m.position.set(x,y,z); m.scale.set(w,h,d); s.add(m); };
    add('#5a2a20',.55,0,0,0,20,12,20); add('#7a4a24',.7,0,-5.8,0,20,.2,20); add('#ffe6bd',9,2,5.6,4,7,.2,2.2); add('#ffd9a0',6,-5,5.6,-3,4,.2,2); add('#ffb45e',3.2,-9.6,1,2,.2,1.2,12); add('#ffb45e',3.2,9.6,1,2,.2,1.2,12); add('#ffc37a',2.2,0,1,-9.6,9,3,.2); add('#9fb6ff',1.4,0,3.5,9.6,8,2,.2);
    const g=new T.PMREMGenerator(R); scene.environment=g.fromScene(s,.03).texture; g.dispose(); }
};
