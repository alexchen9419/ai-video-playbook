// 《趕公車》九個鏡頭（風格 paper）。用 build_anim.py 組裝，函式庫：base＋stickman（見 07_火柴人動畫.md）
const G=560, flat=()=>G, W=1280;
const RC=(x,y,w,h,fill,stroke,par,rx=0,sw=4)=>{const r=sv('rect',{x,y,width:w,height:h,rx,'stroke-width':sw},par);r.style.fill=fill;r.style.stroke=stroke||'none';return r};
const L=(x1,y1,x2,y2,col,w,par)=>{const l=sv('line',{x1,y1,x2,y2,'stroke-width':w,'stroke-linecap':'round'},par);l.style.stroke=col;return l};
const txt=(s,x,y,fs,col,par)=>{const e=sv('text',{x,y,'font-size':fs,'font-weight':800,'text-anchor':'middle'},par);e.style.fill=col;e.style.fontFamily='TC';e.textContent=s;return e};
const INK='#1f2937';
// 時鐘（7:50）
function clock(x,y,r,par){const g=sv('g',{},par);const c=sv('circle',{cx:x,cy:y,r,'stroke-width':5},g);c.style.fill='#fff';c.style.stroke=INK;
  for(let i=0;i<12;i++){const a=i*30*D;L(x+Math.sin(a)*r*0.8,y-Math.cos(a)*r*0.8,x+Math.sin(a)*r*0.9,y-Math.cos(a)*r*0.9,INK,3,g)}
  L(x,y,x+Math.sin(-60*D)*r*0.7,y-Math.cos(-60*D)*r*0.7,INK,4,g);L(x,y,x+Math.sin(235*D)*r*0.5,y-Math.cos(235*D)*r*0.5,'#dc2626',5,g);return g}
// 街景（可平移的長街）：遠景房子（視差 0.5）＋近景路樹、路燈
function street(par,x0,x1,seed=3){
  const far=sv('g',{},par),near=sv('g',{},par),r=rng(seed);
  for(let x=x0;x<x1;x+=170+r()*90){const h=120+r()*110,w=120+r()*60,col=['#e7dcc8','#d9e2ec','#eadfd3','#dfe7d8'][Math.floor(r()*4)];
    RC(x,G-40-h,w,h,col,'#cbbfaa',far,4,3);const tri=sv('path',{d:`M${x-8} ${G-40-h} L${x+w/2} ${G-80-h} L${x+w+8} ${G-40-h} Z`},far);tri.style.fill='#c97b63';
    for(let wy=G-30-h;wy<G-70;wy+=46)for(let wx=x+16;wx<x+w-30;wx+=40)RC(wx,wy,22,26,'#9cc3e6','#7aa',far,2,2);}
  RC(x0-200,G-40,x1-x0+400,40,'#e9e4d8','none',par);
  L(x0-200,G,x1+200,G,INK,3,par);
  for(let x=x0+60;x<x1;x+=260+r()*160){if(r()<0.6){L(x,G,x,G-120,'#8b5e3c',10,near);const c=sv('circle',{cx:x,cy:G-150,r:46+r()*14},near);c.style.fill='#7bbf6a';}
    else{L(x,G,x,G-210,'#6b7280',6,near);RC(x-14,G-226,28,14,'#6b7280','none',near,4);}}
  return {far,near};
}
// 公車（往右開）：車身挖空窗戶與車門，裡面放 interior
function bus(par,x0,sc=1,withDoor=true){
  const g=sv('g',{},par),inner=sv('g',{},g),seat=sv('g',{},g),body=sv('g',{},g);
  const X=v=>x0+v*sc,Y=v=>G-(G-v)*sc;
  RC(X(10),Y(300),640*sc,230*sc,'#dde4ee','none',inner);
  const win=[[60,330,110,80],[300,330,110,80],[430,330,110,80],[560,330,70,80]],door=withDoor?[[190,330,80,200]]:[];
  let d=`M${X(0)} ${Y(318)} Q${X(0)} ${Y(300)} ${X(20)} ${Y(300)} L${X(620)} ${Y(300)} Q${X(660)} ${Y(300)} ${X(665)} ${Y(360)} L${X(670)} ${Y(520)} L${X(0)} ${Y(520)} Z`;
  [...win,...door].forEach(([x,y,w,h])=>{d+=` M${X(x)} ${Y(y)} L${X(x+w)} ${Y(y)} L${X(x+w)} ${Y(y+h)} L${X(x)} ${Y(y+h)} Z`});
  const b=sv('path',{d,'fill-rule':'evenodd','stroke-width':5},body);b.style.fill='#16a34a';b.style.stroke=INK;
  RC(X(0),Y(440),670*sc,18*sc,'#facc15','none',body);
  const sign=RC(X(560),Y(306),90*sc,22*sc,'#111827','none',body,3);const st=txt('8 學校',X(605),Y(323),16*sc,'#fbbf24',body);
  let panel=null;if(withDoor){panel=RC(X(190),Y(330),80*sc,190*sc,'rgba(147,197,253,.55)',INK,body,2,3)}
  const wh=[150,540].map(wx=>{const wg=sv('g',{},body);const c=sv('circle',{cx:X(wx),cy:G-30*sc,r:32*sc,'stroke-width':5},wg);c.style.fill='#374151';c.style.stroke=INK;
    const hub=sv('circle',{cx:X(wx),cy:G-30*sc,r:12*sc},wg);hub.style.fill='#d1d5db';const sp=[0,1,2].map(i=>L(X(wx),G-30*sc,X(wx),G-30*sc-12*sc,'#6b7280',3,wg));return {wg,cx:X(wx),cy:G-30*sc}});
  return {g,inner,seat,body,panel,wh,X,Y,spin(a){wh.forEach(w=>w.wg.setAttribute('transform',`rotate(${a} ${w.cx} ${w.cy})`))},door(p){if(panel)panel.setAttribute('transform',`translate(${-70*sc*p} 0)`)}};
}

const SCENES={
  // ① 睡過頭
  s1:{
    build(){
      RC(560,90,240,170,'#cfe6f7',INK,svg,6,5);L(680,90,680,260,INK,4);L(560,175,800,175,INK,4);
      const cur=sv('path',{d:'M548 82 Q600 180 570 270 L548 270 Z'});cur.style.fill='#f6a5a5';
      L(-600,G,1900,G,INK,3);RC(-600,G,2500,170,'#ece6d8','none');
      RC(230,470,110,G-470,'#d4a373',INK,svg,4,4);this.clk=clock(285,425,30,svg);
      RC(380,456,430,22,'#fff',INK,svg,8,4);RC(380,478,430,30,'#b08968',INK,svg,4,4);L(392,508,392,G,INK,8);L(798,508,798,G,INK,8);
      const pil=sv('ellipse',{cx:450,cy:446,rx:42,ry:16,'stroke-width':4});pil.style.fill='#fff';pil.style.stroke=INK;
      this.m=stickman({});
      const bl=sv('path',{d:'M560 434 Q680 418 800 438 L806 476 L556 476 Z','stroke-width':4});bl.style.fill='#93c5fd';bl.style.stroke=INK;
      this.z=[0,1,2].map(i=>txt('Z',0,0,28+i*8,'#6b7280'));
      this.ring=[0,1].map(()=>txt('鈴！',0,0,30,'#dc2626'));
      this.d=dust(svg);
    },
    pose(t){const c0=S(0).s,c1=S(0).e;
      const sleep=pose({x:560,y:444,torso:-90*D,lN:[90*D,0],lF:[88*D,0],aN:[95*D,0],aF:[92*D,0],face:'sleep',blink:1});
      return track(t,[[0,sleep],[1.3,sleep],[1.45,Object.assign({},sleep,{face:'shock',blink:0,mouth:0.4})],
        [2.0,pose({x:560,y:444,torso:0,lN:[90*D,0],lF:[88*D,0],aN:[25*D,40*D],aF:[15*D,40*D],face:'shock',mouth:0.3})],
        [c0+0.5,pose({x:560,y:444,torso:-0.18,lN:[90*D,0],lF:[88*D,0],aN:[178*D,0],aF:[170*D,0],face:'tired',mouth:0.9,blink:0.6})],
        [c0+1.6,pose({x:560,y:444,torso:-0.18,lN:[90*D,0],lF:[88*D,0],aN:[178*D,0],aF:[170*D,0],face:'tired',mouth:0.9,blink:0.6})],
        [c1-0.4,pose({x:560,y:444,torso:0,lN:[90*D,0],lF:[88*D,0],aN:[15*D,35*D],aF:[8*D,35*D],face:'neutral'})],
        [c1,pose({x:560,y:444,torso:0.05,f:-1,lN:[90*D,0],lF:[88*D,0],aN:[15*D,35*D],aF:[8*D,35*D],face:'neutral'})],
        [c1+0.3,pose({x:560,y:444,torso:0.05,f:-1,lN:[90*D,0],lF:[88*D,0],aN:[60*D,60*D],aF:[50*D,60*D],face:'shock',mouth:0.7,sweat:1})],
        [c1+0.9,pose({x:580,y:440,torso:0.1,f:1,lN:[80*D,40*D],lF:[70*D,40*D],aN:[60*D,60*D],aF:[50*D,60*D],face:'shock',mouth:0.5,sweat:1})],
        [c1+1.3,pose({x:760,y:400,torso:0.2,f:1,lN:[70*D,100*D],lF:[40*D,90*D],aN:[150*D,20*D],aF:[120*D,20*D],face:'grit',sweat:1})],
        [c1+1.65,pose({x:900,y:G-STAND+20,torso:0.15,f:1,lN:[20*D,40*D],lF:[-10*D,40*D],aN:[40*D,40*D],aF:[-20*D,40*D],face:'grit',sweat:1})],
        [c1+2.0,pose({x:905,y:G-STAND,f:1,face:'grit',sweat:1})]]);
    },
    draw(t){const c0=S(0).s,c1=S(0).e,p=this.pose(t);if(t>1.45)p.blink=Math.max(p.blink,blink(t));this.m.draw(p,t<S(0).e+0.9?456:G);
      const ringing=t<1.95,sh=ringing?Math.sin(t*60)*8:0;this.clk.setAttribute('transform',`rotate(${sh} 285 425)`);
      this.ring.forEach((e,i)=>{e.setAttribute('x',285+(i?55:-50)+Math.sin(t*40+i)*3);e.setAttribute('y',380-i*14);e.style.opacity=ringing&&t>0.2?1:0});
      this.z.forEach((e,i)=>{const q=((t*0.6+i/3)%1);e.setAttribute('x',470+q*60+i*10);e.setAttribute('y',410-q*80);e.style.opacity=t<1.3?(1-q):0});
      this.d(t,c1+1.65,900,G);
      cam(t,[[0,{x:500,y:420,s:1.6}],[2.0,{x:540,y:400,s:1.4}],[c1,{x:560,y:400,s:1.35}],[c1+1.4,{x:760,y:420,s:1.3}]]);
    },
    sfx(){const c1=S(0).e;return [[0.1,'alarm',0.5],[c1+1.2,'whoosh',0.5],[c1+1.65,'land',0.7],[0,'amb_room',1]]}
  },

  // ② 拿書包
  s2:{
    o(){return {x0:430,f:1,ground:flat,t0:0,speed:t=>t<0.15?0:230*(1-pr(t,1.1,1.45)),prm:BLEND}},
    build(){L(-600,G,1900,G,INK,3);RC(-600,G,2500,170,'#ece6d8','none');
      clock(300,190,52,svg);RC(1080,300,110,G-300,'#f8f5ef',INK,svg,2,4);
      this.door=RC(1084,304,102,G-304,'#c08457',INK,svg,2,4);this.knob=sv('circle',{cx:1100,cy:440,r:7});this.knob.style.fill=INK;
      const g=gait(1.45,this.o());this.gx=g.x;this.bag=V(this.gx+78,G-22);
      this.m=stickman({bag:'#f59e0b'});this.d=dust(svg);},
    draw(t){const c0=S(0).s,gx=this.gx,yC=G-62,bag=this.bag,o=this.o();
      const handle=V(bag.x,bag.y-26),top=V(gx+6,G-STAND-150),back=V(gx-20,G-STAND-60),rest=V(gx+8,G-STAND+12);
      const crouch=h=>pose({x:gx,y:yC,torso:0.75,ikN:V(gx+22,G),ikF:V(gx-14,G),hN:h,hF:V(gx+40,G-40),face:'grit',sweat:1});
      const stand=(h,o2={})=>pose(Object.assign({x:gx,y:G-STAND,ikN:V(gx+12,G),ikF:V(gx-12,G),hN:h,hF:V(gx-2,G-STAND+12),face:'grit',sweat:1},o2));
      const g2=t=>gait(t,{x0:gx,f:1,ground:flat,t0:4.3,speed:tt=>tt<4.3?0:240*pr(tt,4.3,4.6),prm:BLEND});
      const p=chain(t,[
        [0,t=>gaitPose(gait(t,o),1,{face:'shock',sweat:1,mouth:0.3})],
        [1.45,t=>track(t,[[1.45,crouch(V(gx+50,G-80))],[1.85,crouch(handle)]])],
        [2.35,t=>track(t,[[2.35,crouch(handle)],[2.75,stand(top,{torso:-0.1})],[3.1,stand(back)],[3.35,stand(rest)]])],
        [3.4,t=>track(t,[[3.4,stand(rest)],[3.7,stand(rest,{f:-1,face:'shock'})],[4.05,stand(rest,{f:-1,face:'shock'})],[4.3,stand(rest)]])],
        [4.3,t=>gaitPose(g2(t),1,{face:'grit',sweat:1})]],0.3);
      p.blink=blink(t,0.5);
      let mode;
      if(t<2.35)mode={free:bag,rot:0};else if(t<3.1)mode={hand:1,rot:(t-2.35)*480};
      else{const q=t-3.1,g=t>4.3?g2(t):null;mode={swing:28*Math.exp(-4*q)*Math.sin(12*q)+(g?-6*Math.cos(4*Math.PI*g.ph):0)}}
      this.m.draw(p,G,mode);
      const op2=pr(t,4.6,5.0);this.door.setAttribute('transform',`translate(1084 0) scale(${1-0.85*op2} 1) translate(-1084 0)`);this.knob.style.opacity=1-op2;
      this.d(t,1.45,gx,G);
      cam(t,[[0,{x:560,y:420,s:1.35}],[1.5,{x:gx,y:440,s:1.55}],[3.4,{x:gx,y:440,s:1.55}],[4.0,{x:800,y:420,s:1.3}]]);
    },
    sfx(){const o=this.o();return [...stepsOf(o,1.45),[2.35,'grab',0.6],[2.6,'whoosh',0.5],[3.1,'thud',0.6],[4.7,'door',0.6],
      ...stepsOf({x0:this.gx,f:1,ground:flat,t0:4.3,speed:tt=>tt<4.3?0:240*pr(tt,4.3,4.6),prm:BLEND},T_END()),[0,'amb_room',1]]}
  },

  // ③ 邊走邊看錶
  s3:{
    o(){return {x0:0,f:1,ground:flat,speed:()=>150,prm:BLEND}},
    build(){this.st=street(svg,-700,2200,3);this.m=stickman({bag:'#f59e0b'});
      this.watch=RC(-7,-5,14,10,'#e5e7eb',INK,this.m.extra,2,2);},
    draw(t){const c0=S(0).s,c1=S(0).e,g=gait(t,this.o());
      const w=pr(t,c0,c0+0.5)*(1-pr(t,c1+0.2,c1+0.7)),late=pr(t,T_END()-1.6,T_END()-1.2);
      const p=gaitPose(g,1,{face:late>0.5?'shock':w>0.3?'worry':'neutral',sweat:late,mouth:late*0.4});
      p.aN=[lerp(p.aN[0],70*D,w),lerp(p.aN[1],125*D,w)];p.head=0.3*w;p.blink=blink(t,1);
      const k=this.m.draw(p,G,{swing:-6*Math.cos(4*Math.PI*g.ph)});
      this.watch.setAttribute('transform',`translate(${k.hN.x} ${k.hN.y-6})`);
      const cx=g.x+110;this.st.far.setAttribute('transform',`translate(${0.5*(cx-640)} 0)`);
      cam(t,[[0,{x:cx,y:440,s:1.55}]]);
    },
    sfx(){return [...stepsOf(this.o(),T_END()),[T_END()-1.5,'horn',0.35],[0,'amb_street',1]]}
  },

  // ④ 公車來了，開跑
  s4:{
    o(){return {x0:0,f:1,ground:flat,speed:t=>t<0.7?150:t<1.0?lerp(150,40,pr(t,0.7,1.0)):lerp(40,330,pr(t,1.0,1.9)),prm:BLEND}},
    build(){this.st=street(svg,-900,3200,5);this.b=bus(svg,0,0.82,false);this.m=stickman({bag:'#f59e0b'});this.ls=speedLines(svg);this.d=dust(svg)},
    draw(t){const g=gait(t,this.o()),turn=pr(t,0.75,0.95)*(1-pr(t,1.25,1.45));
      const p=gaitPose(g,1,{face:t<0.75?'neutral':t<1.5?'shock':'grit',sweat:t>0.75?1:0,mouth:t>0.75&&t<1.5?0.6:0});
      p.f=1-2*turn;p.blink=blink(t,2);
      const bx=-560+470*t;this.b.g.setAttribute('transform',`translate(${bx} -18)`);this.b.spin(t*600);
      this.m.draw(p,G,{swing:-8*Math.cos(4*Math.PI*g.ph)});
      this.ls(t,g.x,g.y,1,cl((g.v-240)/80));this.d(t,1.0,g.x,G);
      const cx=g.x+170;this.st.far.setAttribute('transform',`translate(${0.5*(cx-640)} 0)`);
      cam(t,[[0,{x:cx,y:430,s:1.3}]]);
    },
    sfx(){return [...stepsOf(this.o(),T_END(),0.6),[0.6,'horn',0.6],[0.9,'bus_pass',0.7],[0,'amb_street',1]]}
  },

  // ⑤ 跳過水坑
  s5:{
    J(){return S(0).e-0.35},
    o(){return {x0:0,f:1,ground:flat,speed:()=>320,prm:BLEND}},
    build(){this.st=street(svg,-900,3200,7);
      const J=this.J(),xJ=gait(J,this.o()).x;this.xJ=xJ;this.px=xJ+105;
      const pd=sv('ellipse',{cx:this.px,cy:G+6,rx:92,ry:14,'stroke-width':3});pd.style.fill='#7dd3fc';pd.style.stroke='#38bdf8';
      this.rip=[0,1].map(()=>{const e=sv('ellipse',{cx:this.px,cy:G+6,rx:0,ry:0,fill:'none','stroke-width':2});e.style.stroke='#e0f2fe';return e});
      this.m=stickman({bag:'#f59e0b'});this.ls=speedLines(svg);this.d=dust(svg);},
    draw(t){const J=this.J(),xJ=this.xJ,air=0.62,xL=xJ+320*air,o=this.o();
      const crouchY=G-STAND+24;
      const g0=gait(J-0.12,o),fN=g0.feet[0].p,fF=g0.feet[1].p;
      const g2=tt=>gait(tt,{x0:xL,f:1,ground:flat,t0:J+air,speed:t2=>lerp(120,310,pr(t2,J+air,J+air+0.4)),prm:BLEND});
      const p=chain(t,[
        [0,tt=>gaitPose(gait(tt,o),1,{face:'grit',sweat:1})],
        [J-0.12,tt=>pose({x:lerp(g0.x,xJ,pr(tt,J-0.12,J)),y:crouchY,torso:0.45,ikN:V(fN.x,G),ikF:V(fF.x,G),aN:[-40*D,60*D],aF:[-30*D,60*D],face:'grit'})],
        [J,tt=>{const q=cl((tt-J)/air);return pose({x:xJ+320*(tt-J),y:crouchY-170*Math.sin(Math.PI*q)+10*q,torso:0.25,
          lN:[75*D,115*D],lF:[35*D,95*D],aN:[155*D,25*D],aF:[125*D,25*D],face:'smile',mouth:0.4})}],
        [J+air,tt=>pose({x:xL+120*(tt-J-air),y:G-STAND+30*(1-pr(tt,J+air,J+air+0.3)),torso:0.35,ikN:V(xL+20,G),ikF:V(xL-18,G),aN:[50*D,50*D],aF:[-20*D,50*D],face:'smile'})],
        [J+air+0.25,tt=>gaitPose(g2(tt),1,{face:'smile'})]],0.12);
      p.blink=blink(t,1.5);
      this.m.draw(p,G,{swing:t>J&&t<J+air?-18*Math.sin(Math.PI*(t-J)/air):-8*Math.cos(4*Math.PI*(t<J?gait(t,o).ph:0))});
      this.ls(t,p.x,p.y,1,0.8);this.d(t,J+air,xL,G);
      this.rip.forEach((e,i)=>{const q=((t*0.7+i*0.5)%1);e.setAttribute('rx',10+60*q);e.setAttribute('ry',2+8*q);e.style.opacity=1-q});
      const cx=p.x+110;this.st.far.setAttribute('transform',`translate(${0.5*(cx-640)} 0)`);
      cam(t,[[0,{x:cx,y:440,s:1.45}]]);
    },
    sfx(){const J=this.J();return [...stepsOf(this.o(),J-0.12,0.6),[J,'whoosh',0.7],[J+0.62,'land',0.8],
      ...stepsOf({x0:this.xJ+198.4,f:1,ground:flat,t0:J+0.62,speed:t2=>lerp(120,310,pr(t2,J+0.62,J+1.02)),prm:BLEND},T_END(),0.6),[0,'amb_street',1]]}
  },

  // ⑥ 跌倒、爬起來
  s6:{
    tr:0.55,
    o(){return {x0:0,f:1,ground:flat,speed:()=>320,prm:BLEND}},
    build(){this.st=street(svg,-900,2400,9);const g=gait(this.tr,this.o());this.X=g.x;
      const stn=sv('path',{d:`M${g.feet[0].p.x+30} ${G} q6 -16 20 -14 q12 2 14 14 Z`,'stroke-width':3});stn.style.fill='#9ca3af';stn.style.stroke=INK;
      this.m=stickman({bag:'#f59e0b'});this.d=dust(svg);this.d2=dust(svg);
      this.stars=[0,1,2].map(()=>txt('★',0,0,22,'#f59e0b'));},
    draw(t){const tr=this.tr,X=this.X,o=this.o();
      const lim=tt=>gait(tt,{x0:X+150,f:1,ground:flat,t0:tr+5.0,speed:tt2=>tt2<tr+5?0:95*pr(tt2,tr+5,tr+5.4),prm:WALK});
      const pat=Math.sin((t-tr-4.0)*14);
      const p=chain(t,[
        [0,tt=>gaitPose(gait(tt,o),1,{face:'smile'})],
        [tr,tt=>track(tt,[[tr,gaitPose(gait(tr,o),1,{face:'smile'})],
          [tr+0.25,pose({x:X+70,y:G-STAND+5,torso:0.95,aN:[110*D,10*D],aF:[95*D,20*D],lN:[-40*D,30*D],lF:[35*D,60*D],face:'shock',mouth:0.7})],
          [tr+0.5,pose({x:X+125,y:G-55,torso:1.35,hN:V(X+215,G-4),hF:V(X+200,G-4),lN:[-75*D,10*D],lF:[-60*D,30*D],face:'shock',mouth:0.7})],
          [tr+0.72,pose({x:X+140,y:G-14,torso:1.57,hN:V(X+232,G-4),hF:V(X+220,G-4),lN:[-90*D,0],lF:[-88*D,8*D],face:'grit',blink:0.6})],
          [tr+2.0,pose({x:X+140,y:G-14,torso:1.57,hN:V(X+232,G-4),hF:V(X+220,G-4),lN:[-90*D,0],lF:[-88*D,8*D],face:'grit',blink:0.6})],
          [tr+2.6,pose({x:X+132,y:G-50,torso:0.6,hN:V(X+190,G-4),hF:V(X+176,G-4),lN:[0,92*D],lF:[-5*D,92*D],face:'tired'})],
          [tr+3.3,pose({x:X+136,y:G-52,torso:0.08,hN:V(X+150,G-50),hF:V(X+120,G-50),lN:[85*D,85*D],lF:[0,92*D],face:'tired'})],
          [tr+3.9,standAt(X+142,1,{hN:V(X+150,G-STAND+12),hF:V(X+134,G-STAND+12),face:'tired',sweat:0.8})]])],
        [tr+4.0,tt=>standAt(X+142,1,{hN:V(X+152,G-STAND+4+10*Math.sin((tt-tr-4)*14)),hF:V(X+128,G-STAND-20+8*Math.cos((tt-tr-4)*14)),face:'tired',sweat:0.8,torso:0.1})],
        [tr+5.0,tt=>{const g=lim(tt),pp=gaitPose(g,1,{face:'tired',sweat:0.6,torso:0.15});pp.y+=7*Math.max(0,Math.sin(2*Math.PI*(g.ph+0.5)));return pp}]],0.25);
      p.blink=Math.max(p.blink,blink(t,0.7));
      this.m.draw(p,G,{swing:t<tr?-8*Math.cos(4*Math.PI*gait(t,o).ph):6*Math.sin(t*5)*Math.exp(-(t-tr))});
      this.d(t,tr+0.65,X+180,G);this.d2(t,tr+4.1,X+142,G-60);
      this.stars.forEach((s,i)=>{const a=t*4+i*2.1,on=t>tr+0.8&&t<tr+2.3;s.setAttribute('x',X+250+Math.cos(a)*30);s.setAttribute('y',G-40+Math.sin(a)*10);s.style.opacity=on?1:0});
      const cx=t<tr?gait(t,o).x+150:X+170;this.st.far.setAttribute('transform',`translate(${0.5*(cx-640)} 0)`);
      cam(t,[[0,{x:gait(0,o).x+120,y:440,s:1.45}],[tr,{x:gait(tr,o).x+120,y:440,s:1.45}],[tr+0.8,{x:X+180,y:470,s:1.7}],[tr+3.6,{x:X+170,y:450,s:1.5}],[tr+6,{x:X+300,y:440,s:1.45}]]);
    },
    sfx(){const tr=this.tr,X=this.X;return [...stepsOf(this.o(),tr,0.6),[tr,'trip',0.6],[tr+0.65,'thud',0.9],[tr+0.9,'dizzy',0.35],
      [tr+4.05,'pat',0.5],[tr+4.5,'pat',0.5],[tr+4.95,'pat',0.5],
      ...stepsOf({x0:X+150,f:1,ground:flat,t0:tr+5,speed:t2=>t2<tr+5?0:95*pr(t2,tr+5,tr+5.4),prm:WALK},T_END(),0.45),[0,'amb_street',1]]}
  },

  // ⑦ 阿華在公車站
  s7:{
    o(){return {x0:-80,f:1,ground:flat,speed:()=>76,prm:WALK}},
    build(){this.st=street(svg,-600,2200,11);L(470,G,470,G-200,'#6b7280',6);RC(440,G-250,60,50,'#2563eb',INK,svg,6,3);txt('站',470,G-216,26,'#fff');
      this.b=bus(svg,560,1);this.b.door(1);
      this.m=stickman({bag:'#f59e0b'});this.a=stickman({body:'#1e3a8a',far:'#93c5fd',hat:'#ef4444',tuft:false});},
    draw(t){const g=gait(t,this.o());const p=gaitPose(g,1,{face:t<S(0).e?'worry':'smile',sweat:0.6,torso:0.12});
      p.y+=7*Math.max(0,Math.sin(2*Math.PI*(g.ph+0.5)));p.blink=blink(t,0.3);
      this.m.draw(p,G,{swing:-5*Math.cos(4*Math.PI*g.ph)});
      const wv=Math.sin(t*9);
      this.a.draw(standAt(712,-1,{aN:[165*D,(25+25*wv)*D],hF:V(762,G-150),face:speaking(t,0)?'worry':'smile',mouth:talk(t),blink:blink(t,1.2),torso:0.05}),G);
      cam(t,[[0,{x:500,y:430,s:1.25}],[T_END(),{x:600,y:440,s:1.4}]]);
    },
    sfx(){return [...stepsOf(this.o(),T_END(),0.4),[0,'amb_bus',1]]}
  },

  // ⑧ 擊掌、喘氣
  s8:{
    build(){this.st=street(svg,-600,2200,11);L(470,G,470,G-200,'#6b7280',6);RC(440,G-250,60,50,'#2563eb',INK,svg,6,3);txt('站',470,G-216,26,'#fff');
      this.b=bus(svg,560,1);this.b.door(1);
      this.m=stickman({bag:'#f59e0b'});this.a=stickman({body:'#1e3a8a',far:'#93c5fd',hat:'#ef4444',tuft:false});
      this.fx=sv('g',{});this.rays=[...Array(8)].map(()=>L(0,0,0,0,'#f59e0b',5,this.fx));this.pa=txt('啪！',0,0,40,'#dc2626',this.fx);},
    draw(t){const xm=560,xa=690,M=V(625,G-STAND-108),hit=1.3;
      const rM=V(xm+8,G-STAND+12),rA=V(xa-8,G-STAND+12);
      const br=Math.sin(t*2*Math.PI*1.4);
      const bend=(o={})=>standAt(xm,1,Object.assign({y:G-STAND+14,torso:0.8+0.04*br,ikN:V(xm+16,G),ikF:V(xm-14,G),hN:V(xm+36,G-46),hF:V(xm+22,G-50),face:'tired',mouth:0.45+0.25*br,sweat:1},o));
      const pm=track(t,[[0,standAt(xm,1,{hN:rM,hF:V(xm-4,G-STAND+12),face:'tired',sweat:1})],[0.6,standAt(xm,1,{hN:V(xm+30,G-STAND-60),face:'smile'})],
        [hit,standAt(xm,1,{hN:M,hF:V(xm-4,G-STAND+12),face:'smile',torso:-0.05})],[hit+0.4,standAt(xm,1,{hN:M,face:'smile'})],[2.2,bend()],[9,bend()]]);
      if(t>2.2){const b=bend();pm.torso=b.torso;pm.mouth=b.mouth}
      pm.blink=blink(t,0.4);
      const back=V(xm-10,G-STAND-50);
      const pa=track(t,[[0,standAt(xa,-1,{hN:rA,face:'smile'})],[0.6,standAt(xa,-1,{hN:V(xa-30,G-STAND-60),face:'smile'})],[hit,standAt(xa,-1,{hN:M,face:'smile',torso:-0.05})],
        [hit+0.4,standAt(xa,-1,{hN:M,face:'smile'})],[2.2,standAt(xa,-1,{hN:rA,face:'smile'})],[4.2,standAt(xa,-1,{hN:rA,face:'smile'})],[4.6,standAt(xa-20,-1,{hN:back,face:'smile',torso:0.2})]]);
      if(t>4.6&&t<5.8)pa.hN=V(back.x,back.y-10*Math.abs(Math.sin((t-4.6)*9)));
      pa.blink=blink(t,1.7);pa.mouth=t>hit&&t<2.0?0.4:0;
      this.m.draw(pm,G);this.a.draw(pa,G);
      const q=(t-hit)/0.35;this.fx.style.opacity=q>0&&q<1?1-q:0;
      this.rays.forEach((l,i)=>{const a=i*Math.PI/4,r0=20+30*q,r1=40+50*q;l.setAttribute('x1',M.x+Math.cos(a)*r0);l.setAttribute('y1',M.y+Math.sin(a)*r0);l.setAttribute('x2',M.x+Math.cos(a)*r1);l.setAttribute('y2',M.y+Math.sin(a)*r1)});
      this.pa.setAttribute('x',M.x);this.pa.setAttribute('y',M.y-60);
      cam(t,[[0,{x:620,y:440,s:1.35}],[hit-0.3,{x:625,y:390,s:1.6}],[hit+0.6,{x:625,y:390,s:1.6}],[2.4,{x:620,y:450,s:1.45}]]);
    },
    sfx(){return [[1.3,'clap',0.9],[2.6,'pant',0.4],[4.75,'pat',0.5],[5.1,'pat',0.5],[5.45,'pat',0.5],[0,'amb_bus',1]]}
  },

  // ⑨ 上車、公車開走
  s9:{
    gr(x){return x<790?G:x<820?G-22:G-44},
    build(){this.st=street(svg,-600,3400,11);L(690,G,690,G-200,'#6b7280',6);RC(660,G-250,60,50,'#2563eb',INK,svg,6,3);txt('站',690,G-216,26,'#fff');
      this.b=bus(svg,600,1);this.b.door(1);RC(790,G-22,80,22,'#9ca3af',INK,this.b.inner,0,3);RC(820,G-44,50,22,'#9ca3af',INK,this.b.inner,0,3);
      // 坐在窗邊的兩人（在車身後面，窗戶露出上半身）
      this.sm=stickman({bag:'#f59e0b'});this.sa=stickman({body:'#1e3a8a',far:'#93c5fd',hat:'#ef4444',tuft:false});
      this.b.seat.appendChild(this.sm.g);this.b.seat.appendChild(this.sa.g);
      this.m=stickman({bag:'#f59e0b'});this.a=stickman({body:'#1e3a8a',far:'#93c5fd',hat:'#ef4444',tuft:false});
      this.puff=[0,1,2,3].map(()=>{const c=sv('circle',{r:0});c.style.fill='rgba(107,114,128,.35)';return c});
      this.end=txt('完',640,200,64,INK);},
    draw(t){const c0=S(0).s,TT=T_END(),gr=x=>this.gr(x);
      const ga=gait(t,{x0:700,f:1,ground:gr,speed:tt=>tt<1.4?150:0,prm:WALK}),gm=gait(t,{x0:540,f:1,ground:gr,t0:0,speed:tt=>tt<0.5?0:tt<2.7?150:0,prm:WALK});
      const pa=gaitPose(ga,1,{face:'smile',blink:blink(t,1)}),pm=gaitPose(gm,1,{face:'smile',sweat:0.4,blink:blink(t,0.2)});
      this.a.draw(pa,gr(ga.x));this.m.draw(pm,gr(gm.x),{swing:-5*Math.cos(4*Math.PI*gm.ph)});
      this.a.g.style.opacity=1-pr(t,0.85,1.15);this.m.g.style.opacity=1-pr(t,2.2,2.5);
      // 坐下的兩人
      const sit=(x,o)=>pose(Object.assign({x,y:G-95,f:1,lN:[90*D,90*D],lF:[88*D,90*D],aN:[30*D,60*D],aF:[20*D,60*D]},o));
      const sleepy=pr(t,c0+0.3,c0+1.2);
      this.sm.draw(sit(this.b.X(345),{face:sleepy>0.5?'tired':'smile',blink:Math.max(0.75*sleepy,blink(t,0.2)),head:0.35*sleepy,mouth:sleepy*0.6*Math.max(0,Math.sin((t-c0)*2))}),2000);
      this.sa.draw(sit(this.b.X(485),{face:'smile',blink:blink(t,1.1)}),2000);
      this.b.seat.style.opacity=pr(t,2.6,3.0);this.b.door(1-pr(t,2.9,3.3));
      const go=4.4,dx=t<go?0:0.5*230*(t-go)*(t-go);this.b.g.setAttribute('transform',`translate(${dx} 0)`);this.b.spin(dx/32/D);
      this.puff.forEach((c,i)=>{const q=((t-go)*1.2+i*0.25)%1;const on=t>go;c.setAttribute('cx',this.b.X(-10)+dx-q*60);c.setAttribute('cy',G-30-q*30);c.setAttribute('r',6+18*q);c.style.opacity=on?(1-q)*0.9:0});
      this.end.style.opacity=pr(t,TT-1.3,TT-0.8);
      cam(t,[[0,{x:720,y:440,s:1.35}],[2.6,{x:840,y:400,s:1.45}],[go,{x:840,y:400,s:1.45}],[go+2.5,{x:640,y:380,s:1.0}]]);
    },
    sfx(){const go=4.4,TT=T_END();return [...stepsOf({x0:700,f:1,ground:x=>this.gr(x),speed:tt=>tt<1.4?150:0,prm:WALK},1.4,0.4),
      ...stepsOf({x0:540,f:1,ground:x=>this.gr(x),speed:tt=>tt<0.5?0:tt<2.7?150:0,prm:WALK},2.7,0.45),[2.9,'door',0.6],[go,'bus_go',0.9],[0,'amb_street',1]]}
  },
};
