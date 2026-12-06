// ===== stickman.js：進階火柴人骨架（說明見 07_火柴人動畫.md）=====
// 角度：四肢以「正下方」為 0，往面向的方向為正；軀幹以「正上方」為 0，往前傾為正。f=+1 面向右、-1 面向左。
const D=Math.PI/180;
const V=(x,y)=>({x,y}), vadd=(a,b)=>V(a.x+b.x,a.y+b.y), vsub=(a,b)=>V(a.x-b.x,a.y-b.y), vmul=(a,k)=>V(a.x*k,a.y*k), vlen=a=>Math.hypot(a.x,a.y), vlerp=(a,b,p)=>V(a.x+(b.x-a.x)*p,a.y+(b.y-a.y)*p);
const DIM={head:23,neck:9,torso:72,ua:40,fa:38,th:50,sh:50};
const LEG=DIM.th+DIM.sh, STAND=LEG-2;   // 站立時髖到腳底的高度

// 兩節 IK：root→target，回傳中間關節；prefer(mid) 越大越好
function ik(root,target,l1,l2,prefer){
  let d=vsub(target,root),L=vlen(d);const max=l1+l2-0.01;
  if(L>max){d=vmul(d,max/L);L=max;target=vadd(root,d)} if(L<1e-3)L=1e-3;
  const ang=Math.atan2(d.y,d.x),A=Math.acos(cl((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1));
  const m1=vadd(root,V(l1*Math.cos(ang+A),l1*Math.sin(ang+A))),m2=vadd(root,V(l1*Math.cos(ang-A),l1*Math.sin(ang-A)));
  return {mid:prefer(m1)>=prefer(m2)?m1:m2,end:target};
}
const limb=(a,f)=>V(f*Math.sin(a),Math.cos(a));

// 姿勢（預設：站直）
function pose(o={}){return Object.assign({x:640,y:560-STAND,f:1,torso:0,head:0,aN:[8*D,15*D],aF:[-8*D,15*D],lN:[3*D,4*D],lF:[-3*D,4*D],
  ikN:null,ikF:null,hN:null,hF:null,face:'neutral',blink:0,mouth:0,look:0,sweat:0},o)}
// 兩個姿勢之間插值（數值逐項；IK 目標兩邊都有才插值）
function mix(a,b,p){
  const o={};for(const k in a){const x=a[k],y=b[k];
    if(typeof x==='number'&&typeof y==='number')o[k]=x+(y-x)*p;
    else if(Array.isArray(x)&&Array.isArray(y))o[k]=x.map((v,i)=>v+(y[i]-v)*p);
    else if(x&&y&&typeof x==='object'&&'x' in x&&'x' in y)o[k]=vlerp(x,y,p);
    else o[k]=p<0.5?x:y;}
  for(const k in b)if(!(k in o))o[k]=b[k];return o;
}
// 關鍵姿勢時間軸：keys=[[秒,姿勢],...]
function track(t,keys){if(t<=keys[0][0])return keys[0][1];for(let i=0;i<keys.length-1;i++){const [t0,a]=keys[i],[t1,b]=keys[i+1];if(t<=t1)return mix(a,b,ez((t-t0)/(t1-t0)))}return keys[keys.length-1][1]}

// ---- 步態：從 t0 模擬到 t（固定步長，純函式）----
// opts: x0, f, ground(x)→地面 y, speed(t)→px/s, prm(speed)→{S 步長, sf 著地比例, h 抬腳, hip 髖高, bob 起伏}
function gait(t,o){
  const dt=1/240;let x=o.x0,ph=0,tt=o.t0||0;const f=o.f,G=o.ground;
  const feet=[{p:V(o.x0+f*6,G(o.x0+f*6)),from:null,to:null},{p:V(o.x0-f*6,G(o.x0-f*6)),from:null,to:null}];
  const off=[0,0.5];let prm=o.prm(0),v=0;
  const st=()=>feet.map((ft,i)=>{const u=ph+off[i],c=u-Math.floor(u);return c});
  let prev=st();
  while(tt<t-1e-9){const h=Math.min(dt,t-tt);v=o.speed(tt);prm=o.prm(v);x+=f*v*h;ph+=v*h/prm.S;tt+=h;
    const cur=st();
    feet.forEach((ft,i)=>{const c0=prev[i],c=cur[i];
      if(c<c0){ // 著地
        const px=x+f*prm.sf/2*prm.S;ft.p=V(px,G(px));ft.from=null;if(o.ev)o.ev.push([tt,i,v]);}
      else if(c0<prm.sf&&c>=prm.sf){ // 抬腳：記下起點
        ft.from=V(ft.p.x,ft.p.y);}
    });prev=cur;}
  const c=prev;
  const pos=feet.map((ft,i)=>{if(c[i]<prm.sf||!ft.from)return {p:ft.p,air:0};
    const q=(c[i]-prm.sf)/(1-prm.sf),rate=Math.max(v,1)/prm.S,remain=(1-c[i])/rate;
    const tx=x+f*(v*remain+prm.sf/2*prm.S),to=V(tx,G(tx));
    const e=ez(q);return {p:V(lerp(ft.from.x,to.x,e),lerp(ft.from.y,to.y,e)-prm.h*Math.sin(Math.PI*q)),air:q}});
  const gy=G(x),bob=prm.bob*Math.cos(4*Math.PI*(ph+0.1));
  return {x,y:gy-prm.hip+bob,feet:pos,ph,v,prm};
}
// 步態 → 姿勢（腳用 IK，手臂反向擺）
function gaitPose(g,f,extra={}){
  const k=g.prm,run=k.run||0,a=k.arm||22*D;
  const sw=Math.cos(2*Math.PI*g.ph);
  return pose(Object.assign({x:g.x,y:g.y,f,torso:k.lean||0.05,ikN:g.feet[0].p,ikF:g.feet[1].p,
    aN:[-a*sw,lerp(20,95,run)*D],aF:[a*sw,lerp(20,95,run)*D]},extra));
}
const WALK=v=>({S:118,sf:0.62,h:16,hip:STAND-3,bob:3,lean:0.06,arm:24*D,run:0});
const RUN=v=>({S:190,sf:0.36,h:34,hip:STAND-10,bob:7,lean:0.32,arm:58*D,run:1});
const BLEND=(v,v0=140,v1=260)=>{const p=ez((v-v0)/(v1-v0)),a=WALK(v),b=RUN(v);const o={};for(const k in a)o[k]=a[k]+(b[k]-a[k])*p;return o};

// ---- 角色 ----
function stickman(opt){
  const c=Object.assign({body:'#1f2937',far:'#6b7280',skin:'#fffdf7',w:12,bag:null,hat:null,tuft:true},opt);
  const g=sv('g',{});
  const shadow=sv('ellipse',{rx:44,ry:8},g);shadow.style.fill='rgba(0,0,0,.16)';
  const P=(w,col)=>{const p=sv('path',{fill:'none','stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'},g);p.style.stroke=col;return p};
  const legF=P(c.w,c.far),armF=P(c.w-1,c.far);
  const handF=sv('circle',{r:6},g);handF.style.fill=c.far;
  let bagG=null,bag=null,strap=null;
  if(c.bag){bagG=sv('g',{},g);bag=sv('rect',{x:-17,y:-24,width:34,height:44,rx:9,'stroke-width':4},bagG);bag.style.fill=c.bag;bag.style.stroke=c.body;
    const pk=sv('rect',{x:-11,y:2,width:22,height:12,rx:4,'stroke-width':3},bagG);pk.style.fill='rgba(255,255,255,.35)';pk.style.stroke=c.body;
    strap=P(4,c.body);}
  const torso=P(c.w+4,c.body),legN=P(c.w,c.body);
  const head=sv('g',{},g);
  const hc=sv('circle',{r:DIM.head,'stroke-width':5},head);hc.style.fill=c.skin;hc.style.stroke=c.body;
  let hat=null;if(c.hat){hat=sv('path',{d:'M-24 -4 Q-24 -30 0 -30 Q24 -30 24 -4 Z M18 -6 L36 -4','stroke-width':4,'stroke-linejoin':'round'},head);hat.style.fill=c.hat;hat.style.stroke=c.body}
  let tuft=null;if(c.tuft){tuft=sv('path',{d:'M-4 -22 Q-2 -34 4 -38 M2 -22 Q6 -32 12 -34','stroke-width':4,fill:'none','stroke-linecap':'round'},head);tuft.style.stroke=c.body}
  const eyes=[0,1].map(()=>{const e=sv('ellipse',{rx:2.8,ry:3.8},head);e.style.fill=c.body;return e});
  const brows=[0,1].map(()=>{const b=sv('line',{'stroke-width':3,'stroke-linecap':'round'},head);b.style.stroke=c.body;return b});
  const mouth=sv('path',{'stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'},head);mouth.style.stroke=c.body;
  const sweat=sv('path',{d:'M0 0 Q-5 8 0 12 Q5 8 0 0 Z'},head);sweat.style.fill='#60a5fa';
  const armN=P(c.w-1,c.body);
  const handN=sv('circle',{r:6},g);handN.style.fill=c.body;const hands=[handN,handF];
  const extra=sv('g',{},g);
  const pts=a=>'M'+a.map(p=>p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' L');
  const api={g,c,extra,draw(p,G=560,bagMode=null){
    const f=p.f,hip=V(p.x,p.y);
    const up=V(f*Math.sin(p.torso),-Math.cos(p.torso));
    const neck=vadd(hip,vmul(up,DIM.torso)),sh=vadd(hip,vmul(up,DIM.torso-8));
    const hd=vadd(neck,vmul(V(f*Math.sin(p.torso+p.head),-Math.cos(p.torso+p.head)),DIM.neck+DIM.head-4));
    const leg=(ang,tgt)=>{if(tgt){const r=ik(hip,tgt,DIM.th,DIM.sh,m=>f*(m.x-hip.x)-0.2*m.y);return [hip,r.mid,r.end]}
      const k=vadd(hip,vmul(limb(ang[0],f),DIM.th));return [hip,k,vadd(k,vmul(limb(ang[0]-ang[1],f),DIM.sh))]};
    const arm=(ang,tgt)=>{if(tgt){const r=ik(sh,tgt,DIM.ua,DIM.fa,m=>-f*(m.x-sh.x)+0.5*(m.y-sh.y));return [sh,r.mid,r.end]}
      const e=vadd(sh,vmul(limb(ang[0]+p.torso*0,f),DIM.ua));return [sh,e,vadd(e,vmul(limb(ang[0]+ang[1],f),DIM.fa))]};
    const LN=leg(p.lN,p.ikN),LF=leg(p.lF,p.ikF),AN=arm(p.aN,p.hN),AF=arm(p.aF,p.hF);
    legN.setAttribute('d',pts(LN));legF.setAttribute('d',pts(LF));armN.setAttribute('d',pts(AN));armF.setAttribute('d',pts(AF));
    torso.setAttribute('d',pts([hip,neck]));
    hands[0].setAttribute('cx',AN[2].x);hands[0].setAttribute('cy',AN[2].y);hands[1].setAttribute('cx',AF[2].x);hands[1].setAttribute('cy',AF[2].y);
    const tilt=(p.torso+p.head)/D;
    head.setAttribute('transform',`translate(${hd.x} ${hd.y}) rotate(${f*tilt}) scale(${f} 1)`);
    // 表情
    const bl=cl(p.blink),E=[[5,-4],[15,-4]];
    eyes.forEach((e,i)=>{e.setAttribute('cx',E[i][0]+p.look);e.setAttribute('cy',E[i][1]);e.setAttribute('ry',Math.max(0.5,3.8*(1-bl)));e.setAttribute('rx',bl>0.8?3.5:2.8)});
    const B={neutral:[0,0],smile:[1,0],shock:[-4,-3],tired:[2,3],sleep:[0,1],grit:[2,-4],worry:[-2,4]}[p.face]||[0,0];
    brows.forEach((b,i)=>{const x=E[i][0],dy=B[0];b.setAttribute('x1',x-4);b.setAttribute('x2',x+4);b.setAttribute('y1',-12+dy+(i?-1:1)*B[1]*0.5);b.setAttribute('y2',-12+dy-(i?-1:1)*B[1]*0.5)});
    const m=cl(p.mouth);let md;
    if(p.face==='smile')md=`M4 8 Q10 ${14+m*4} 17 8`;
    else if(p.face==='shock'||m>0.05)md=`M7 ${10-1-m*3} Q11 ${10-2-m*3} 13 ${10-1-m*3} Q14 ${10+m*6} 10 ${10+1+m*6} Q6 ${10+m*6} 7 ${10-1-m*3} Z`;
    else if(p.face==='grit')md='M5 10 L16 10 M8 8 L8 12 M12 8 L12 12';
    else if(p.face==='tired'||p.face==='worry')md='M5 12 Q10 8 16 12';
    else md='M6 10 L14 10';
    mouth.setAttribute('d',md);mouth.style.fill=(p.face==='shock'||m>0.05)?c.body:'none';
    sweat.setAttribute('transform',`translate(-14 ${-14+p.sweat*6})`);sweat.style.opacity=p.sweat>0?Math.min(1,p.sweat*3):0;
    // 影子：依離地高度縮小
    const fy=Math.max(LN[2].y,LF[2].y),hgt=Math.max(0,G-fy);
    shadow.setAttribute('cx',(LN[2].x+LF[2].x)/2);shadow.setAttribute('cy',G+2);shadow.setAttribute('rx',44*Math.max(0.35,1-hgt/220));shadow.style.opacity=Math.max(0.3,1-hgt/220);
    // 書包
    if(bagG){
      if(bagMode&&bagMode.free){bagG.setAttribute('transform',`translate(${bagMode.free.x} ${bagMode.free.y}) rotate(${bagMode.rot||0})`);strap.style.opacity=0}
      else if(bagMode&&bagMode.hand){const hp=AN[2];bagG.setAttribute('transform',`translate(${hp.x} ${hp.y+20}) rotate(${bagMode.rot||0})`);strap.style.opacity=0}
      else{const sw=(bagMode&&bagMode.swing)||0,bp=vadd(vadd(hip,vmul(up,DIM.torso*0.55)),V(-f*20,0));
        bagG.setAttribute('transform',`translate(${bp.x} ${bp.y}) rotate(${f*(p.torso/D)+sw})`);
        strap.style.opacity=1;strap.setAttribute('d',pts([vadd(sh,V(f*2,4)),vadd(bp,V(-f*4,-18))]))}
    }
    return {hip,neck,sh,hd,hN:AN[2],hF:AF[2],fN:LN[2],fF:LF[2]};
  }};
  return api;
}
// 灰塵：在 (x,y) 於 t0 揚起
function dust(par){const cs=[0,1,2,3,4].map(()=>{const c=sv('circle',{r:0},par);c.style.fill='rgba(120,113,108,.35)';return c});
  return (t,t0,x,y,f=1)=>cs.forEach((c,i)=>{const q=(t-t0)/0.6;if(q<0||q>1){c.style.opacity=0;return}
    const a=(i-2)*0.5;c.setAttribute('cx',x+Math.sin(a)*40*q-f*10*q);c.setAttribute('cy',y-14*q*(1+i%2));c.setAttribute('r',6+12*q);c.style.opacity=(1-q)*0.9})}
// 速度線
function speedLines(par,n=6){const ls=[...Array(n)].map(()=>{const l=sv('line',{'stroke-width':3,'stroke-linecap':'round'},par);l.style.stroke='rgba(31,41,55,.35)';return l});
  return (t,x,y,f,amt)=>ls.forEach((l,i)=>{const yy=y-70+i*24,ph=((t*3+i*0.37)%1),len=40+50*amt,xx=x-f*(60+ph*80);
    l.setAttribute('x1',xx);l.setAttribute('x2',xx-f*len);l.setAttribute('y1',yy);l.setAttribute('y2',yy);l.style.opacity=amt*(1-ph)})}

// ---- 常用組合 ----
// 多段串接：parts=[[開始秒,t=>姿勢],...]，切換時在 b 秒內平滑混合（步態 → 關鍵姿勢 → 步態）
function chain(t,parts,b=0.25){let i=0;for(let k=0;k<parts.length;k++)if(t>=parts[k][0])i=k;
  const cur=parts[i][1](t);if(i===0||t>parts[i][0]+b)return cur;return mix(parts[i-1][1](t),cur,ez((t-parts[i][0])/b))}
// 站在 x，雙腳踩在地面 G
const standAt=(x,f=1,o={},G=560)=>pose(Object.assign({x,y:G-STAND,f,ikN:V(x+f*12,G),ikF:V(x-f*12,G)},o));
// 自動眨眼（s 錯開不同角色）、說話時嘴巴開合（第 k 句旁白期間）
const blink=(t,s=0)=>{const q=((t+s)%3.3);return q<0.14?1-Math.abs(q-0.07)/0.07:0};
const talk=(t,k=0)=>speaking(t,k)?0.3+0.35*Math.abs(Math.sin(t*15)):0;
// 腳步聲事件（給 sfx()）：用同一組步態參數模擬，回傳 [[秒,'step'|'step_run',音量],...]
const stepsOf=(o,t1,gain=0.5)=>{const ev=[];gait(t1,Object.assign({},o,{ev}));return ev.map(e=>[e[0],e[2]>230?'step_run':'step',gain])};
