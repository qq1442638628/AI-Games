// 指挥模式的曲库。旋律全部是公有领域作品，配器由代码生成：
// 小提琴=旋律，木管=高八度旋律，大提琴=低音，圆号=和弦，定音鼓=重拍。指挥让谁进，谁才出声。
const Songs = (() => {
  const SC={1:0,2:2,3:4,4:5,5:7,6:9,7:11};
  const CH={I:[0,4,7],IV:[5,9,12],V:[7,11,14],vi:[9,12,16],ii:[2,5,9],II:[2,6,9],i:[0,3,7],III:[3,7,10],P:[0,7],D:[7,11,14]};
  // "5,*1.5" = 低音 5，一拍半；"1'" = 高音 1；"#4"、"b3" 为升降
  const parse=s=>s.trim().split(/\s+/).map(t=>{ const [,a,d,o,l]=/^([#b]?)([1-7])([,']*)(?:\*([\d.]+))?$/.exec(t); let m=SC[d]+(a==='#'?1:a==='b'?-1:0); for(const c of o) m+=c===','?-12:12; return [m,l?+l:1]; });
  const semi=s=>s.trim().split(/\s+/).map(t=>{ const [m,l]=t.split('*'); return [+m,l?+l:.5]; });
  const fit=(m,lo)=>{ while(m<lo) m+=12; while(m>=lo+12) m-=12; return m; };
  function build(o){
    const notes=[]; let at=0;
    for(const [seq,chords,sh=0] of o.parts){ const key=o.key+sh; let b=at;
      for(const [m,l] of seq){ const d=l*(o.crisp?.8:.96); notes.push({b,d,m:key+m,v:'vn',vol:.46},{b,d,m:key+m+12,v:'fl',vol:.34}); b+=l; }
      const len=b-at, bars=chords.trim().split(/\s+/), n=len/o.bar; if(bars.length!==n) throw new Error(o.id+' 小节数不符 '+n+'/'+bars.length);
      bars.forEach((bar,i)=>{ const hs=bar.split('/'), w=o.bar/hs.length; hs.forEach((h,j)=>{ const c=CH[h], q=at+i*o.bar+j*w, root=fit(key+c[0],38), fifth=fit(key+c[0]+7,38), up=c.map(x=>fit(key+x,57));
        const vc=(b,d,m,v=.5)=>notes.push({b,d,m,v:'vc',vol:v}), hn=(b,d)=>up.forEach(m=>notes.push({b,d,m,v:'hn',vol:.26})), tp=(b,m,v)=>notes.push({b,d:.6,m,v:'timp',vol:v});
        if(o.feel==='waltz'){ vc(q,.95,root,.56); vc(q+1,.7,fifth,.3); vc(q+2,.7,fifth,.3); hn(q+1,.6); hn(q+2,.6); tp(q,root,.6); if(i%4===3) tp(q+2,fifth,.4); }
        else if(o.feel==='oom'){ for(let k=0;k<w;k+=2){ vc(q+k,.6,root,.58); vc(q+k+1,.6,fifth,.42); hn(q+k+.5,.32); hn(q+k+1.5,.32); tp(q+k,root,.62); if((q+k)%8===6) { tp(q+k+1,fifth,.45); tp(q+k+1.5,fifth,.45); } } }
        else { vc(q,w>2?1.9:w*.96,root,.54); if(w>2) vc(q+2,1.9,fifth,.46); hn(q,w*.96); tp(q,root,j?.42:.62); if(w>2) tp(q+2,fifth,.42); }
      }); }); at=b; }
    if(o.coda) [[0,1],[2,1],[4,3.6]].forEach(([b,d])=>{ const k=o.key; for(const x of [0,3,7,12]) notes.push({b:at+b,d,m:k+x+(x<7?12:0),v:'vn',vol:.3},{b:at+b,d,m:k+x+12,v:'fl',vol:.2}); [0,3,7].forEach(x=>notes.push({b:at+b,d,m:fit(k+x,57),v:'hn',vol:.34})); notes.push({b:at+b,d,m:fit(k,38),v:'vc',vol:.7},{b:at+b,d:1,m:fit(k,38),v:'timp',vol:1}); }), at+=8;
    notes.sort((x,y)=>x.b-y.b); o.notes=notes; o.total=at; delete o.parts; return o;
  }
  const rep=(a,n)=>Array.from({length:n},()=>a);
  const sA=parse("1 1 5 5 6 6 5*2 4 4 3 3 2 2 1*2"), sB=parse("5 5 4 4 3 3 2*2 5 5 4 4 3 3 2*2"), cA='I IV/I IV/I V/I', cB='I/IV I/V I/IV I/V';
  const oA=parse("3 3 4 5 5 4 3 2 1 1 2 3 3*1.5 2*.5 2*2"), oA2=parse("3 3 4 5 5 4 3 2 1 1 2 3 2*1.5 1*.5 1*2"), oB=parse("2 2 3 1 2 3*.5 4*.5 3 1 2 3*.5 4*.5 3 2 1 2 5,*2");
  const hA=['I I/V I I/V',oA], hA2=['I I/V I V/I',oA2], hB=['V/I V/I V/I II/V',oB], O=x=>[x[1],x[0]];
  const mol=parse("3 3*.5 5*.5 6*.5 1'*.5 1'*.5 6*.5 5 5*.5 6*.5 5*2 3 3*.5 5*.5 6*.5 1'*.5 1'*.5 6*.5 5 5*.5 6*.5 5*2 5 5 5 3*.5 5*.5 6 6 5*2 3 2*.5 3*.5 5 3*.5 2*.5 1 1*.5 2*.5 1*2 3*.5 2*.5 1*.5 3*.5 2*1.5 3*.5 5 6*.5 1'*.5 5*2 2 3*.5 5*.5 2*.5 3*.5 1*.5 6,*.5 5,*2 6, 1 2*1.5 3*.5 1*.5 2*.5 1*.5 6,*.5 5,*4");
  const m1="5 1*.5 2*.5 3*.5 4*.5 5 1 1 6 4*.5 5*.5 6*.5 7*.5 1' 1 1 4 5*.5 4*.5 3*.5 2*.5 3 4*.5 3*.5 2*.5 1*.5 ";
  const min1=parse(m1+"7, 1*.5 2*.5 3*.5 1*.5 2*3 "+m1+"2 3*.5 2*.5 1*.5 7,*.5 1*3");
  const min2=parse("3' 1'*.5 2'*.5 3'*.5 1'*.5 2' 5*.5 6*.5 7*.5 5*.5 1' 6*.5 7*.5 1'*.5 5*.5 #4 3*.5 #4*.5 2 2*.5 3*.5 #4*.5 5*.5 6*.5 7*.5 1' 7 6 7 2 #4 5*3 5 1*.5 7,*.5 1 6 1*.5 7,*.5 1 5 4 3 2*.5 1*.5 7,*.5 1*.5 2 5,*.5 6,*.5 7,*.5 1*.5 2*.5 3*.5 4 3 2 3*.5 5*.5 1 7, 1*3");
  const jv=parse("5, 3 2 1 5,*3 5,*.5 5,*.5 5, 3 2 1 6,*4 6, 4 3 2 7,*4 5 5 4 2 3*4 5, 3 2 1 5,*4 5, 3 2 1 6,*3 6, 6, 4 3 2 5 5 5 5 6 5 4 2 1*2 5*2");
  const jc=parse("3 3 3*2 3 3 3*2 3 5 1*1.5 2*.5 3*4 4 4 4*1.5 4*.5 4 3 3 3*.5 3*.5 3 2 2 3 2*2 5*2 3 3 3*2 3 3 3*2 3 5 1*1.5 2*.5 3*4 4 4 4*1.5 4*.5 4 3 3 3*.5 3*.5 5 5 4 2 1*4");
  const can=parse("1*2 2*.5 4*.5 3*.5 2*.5 5 5 5*.5 6*.5 3*.5 4*.5 2 2 2*.5 4*.5 3*.5 2*.5 1*.5 1'*.5 7*.5 6*.5 5*.5 4*.5 3*.5 2*.5"), cc='I I V V/I';
  const kP=semi("0 2 3 5 7 3 7*1 6 2 6*1 5 1 5*1 0 2 3 5 7 3 7 12 10 7 3 7 10*2"), kQ=semi("7 9 11 12 14 11 14*1 15 11 15*1 14 11 14*1 7 9 11 12 14 11 14*1 15 11 15*1 14*2"), cP='i P i III', cQ='D D D D';
  // plan: [拍, 力度, 进的声部, 停的声部]
  return [
    {id:'star',name:'小星星',by:'法国民谣',level:'入门',meter:4,per:1,bar:4,key:62,bps:[1.6,1.6],start:['vn'],dyn:.5,parts:[...rep([sA,cA],1),[sB,cB],[sA,cA],[sA,cA],[sB,cB],[sA,cA]],plan:[[16,.5,'vc'],[32,.5,'fl'],[48,.25],[64,.5,'hn'],[80,.85,'timp']]},
    {id:'joy',name:'欢乐颂',by:'贝多芬',level:'简单',meter:4,per:1,bar:4,key:62,bps:[1.85,1.85],start:['vn'],dyn:.25,parts:[O(hA),O(hA2),O(hB),O(hA2),O(hB),O(hA2)],plan:[[16,.5,'vc'],[32,.5,'fl'],[48,.85,'hn'],[64,.25,,'hn'],[76,.5,'timp'],[80,.85,'hn']]},
    {id:'jasmine',name:'茉莉花',by:'中国民歌',level:'简单',meter:4,per:1,bar:4,key:65,bps:[1.4,1.4],start:['vn'],dyn:.25,parts:[[mol,'I/vi I I/vi I I IV/I I I I/V I V/vi V/vi V/vi I']],plan:[[8,.25,'vc'],[16,.5,'fl'],[32,.85,'hn'],[48,.25,,'hn']]},
    {id:'minuet',name:'G 大调小步舞曲',by:'佩措尔德',level:'三拍子',meter:3,per:1,bar:3,feel:'waltz',key:67,bps:[2,2],start:['vn'],dyn:.5,parts:[[min1,'I I IV I IV I V V I I IV I ii I V I'],[min2,'I V vi II II vi V V I IV I V V ii I I']],plan:[[24,.5,'vc'],[48,.25,'fl'],[72,.85,'hn'],[84,.85,'timp']]},
    {id:'bells',name:'铃儿响叮当',by:'皮尔彭特',level:'轻快',meter:2,per:2,bar:4,feel:'oom',crisp:1,key:65,bps:[2.9,2.9],start:['vn','vc'],dyn:.5,parts:[[jv,'I I I IV IV V V I I I I IV IV V V I'],[jc,'I I I I IV I II V I I I I IV I V I']],plan:[[32,.25,'fl'],[56,.5,'timp'],[64,.85,'hn'],[96,.25,,'timp'],[112,.85,'timp']]},
    {id:'cancan',name:'康康舞曲',by:'奥芬巴赫',level:'越来越快',meter:2,per:2,bar:4,feel:'oom',crisp:1,key:62,bps:[2.4,3.6],start:['fl','vc'],dyn:.25,parts:[[can,cc],[can,cc],[can,cc],[can,cc,2],[can,cc,2],[can,cc,2]],plan:[[16,.5,'vn'],[32,.85,'hn'],[48,.85,'timp'],[64,.25,,'timp'],[80,.85,'timp']]},
    {id:'king',name:'山魔王的宫殿',by:'格里格',level:'高手',meter:2,per:2,bar:4,feel:'oom',crisp:1,coda:1,key:59,bps:[2.2,4.8],start:['vn'],dyn:.25,parts:[[kP,cP],[kQ,cQ],[kP,cP],[kQ,cQ],[kP,cP],[kP,cP,12]],plan:[[16,.25,'vc'],[32,.5,'fl'],[48,.5,'hn'],[64,.85,'timp']]}
  ].map(build);
})();
