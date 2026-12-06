// ---- 光學工具（兩版共用）----
// 水的折射率（紅→紫，約 700→400 nm）
const SPEC=[['紅','#ff3b30',1.3310],['橙','#ff9500',1.3322],['黃','#f2c200',1.3335],['綠','#2fbf4a',1.3352],['藍','#1f7bff',1.3375],['靛','#5a4fe0',1.3402],['紫','#a64dff',1.3430]];
const N_RED=1.331;
function refract(d,nr,n1,n2){const ci=-(d.x*nr.x+d.y*nr.y),eta=n1/n2,k=1-eta*eta*(1-ci*ci),c=eta*ci-Math.sqrt(Math.max(0,k));return {x:eta*d.x+c*nr.x,y:eta*d.y+c*nr.y}}
function reflect(d,nr){const k=2*(d.x*nr.x+d.y*nr.y);return {x:d.x-k*nr.x,y:d.y-k*nr.y}}
function farHit(p,d,c,R){const ox=p.x-c.x,oy=p.y-c.y,b=ox*d.x+oy*d.y,cc=ox*ox+oy*oy-R*R,t=-b+Math.sqrt(Math.max(0,b*b-cc));return {x:p.x+t*d.x,y:p.y+t*d.y}}
// 光從左邊水平射入，b 是撞擊參數（0 中心、1 邊緣，正值在圓心上方）；回傳 [入射起點, 入射點, 反射點..., 出射點, 出射終點]
function trace(c,R,b,n,bounces=1,inLen=600,outLen=600){
  const p0={x:c.x-Math.sqrt(1-b*b)*R,y:c.y-b*R};let d={x:1,y:0},p=p0;
  const pts=[{x:p0.x-inLen,y:p0.y},p0];
  d=refract(d,{x:(p.x-c.x)/R,y:(p.y-c.y)/R},1,n);
  for(let i=0;i<bounces;i++){p=farHit(p,d,c,R);pts.push(p);d=reflect(d,{x:(p.x-c.x)/R,y:(p.y-c.y)/R})}
  p=farHit(p,d,c,R);pts.push(p);
  d=refract(d,{x:-(p.x-c.x)/R,y:-(p.y-c.y)/R},n,1);
  pts.push({x:p.x+d.x*outLen,y:p.y+d.y*outLen});
  return {pts,dir:d,deg:Math.acos(-d.x)*180/Math.PI};
}
// 線段（可依進度畫出）
function seg(a,b,color,w=5,par){
  const l=sv('line',{x1:a.x,y1:a.y,x2:a.x,y2:a.y,'stroke-width':w,'stroke-linecap':'round'},par);l.style.stroke=color;
  const f=v=>{v=cl(v);l.setAttribute('x2',a.x+(b.x-a.x)*v);l.setAttribute('y2',a.y+(b.y-a.y)*v);l.style.opacity=v>0?1:0};f(0);return Object.assign(f,{el:l,set(na,nb){a=na;b=nb}});
}
// 一條光線（多段），progress[k] 依序畫第 k 段
function ray(pts,color,w=5,par){const s=[];for(let i=0;i<pts.length-1;i++)s.push(seg(pts[i],pts[i+1],color,w,par));return s}
function glow(e,c,r=8){e.style.filter=`drop-shadow(0 0 ${r}px ${c})`}
// 固定種子亂數
function rng(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
// 小人（側面，面向右）
function person(x,y,s=1,color='var(--fg)'){
  const g=sv('g',{});
  const c=sv('circle',{cx:x,cy:y-80*s,r:16*s,'stroke-width':4*s,fill:'none'},g);c.style.stroke=color;
  [[x,y-64*s,x,y-24*s],[x,y-24*s,x-14*s,y],[x,y-24*s,x+14*s,y],[x,y-52*s,x+16*s,y-34*s],[x,y-52*s,x-14*s,y-36*s]].forEach(([a,b,c2,d])=>{
    const l=sv('line',{x1:a,y1:b,x2:c2,y2:d,'stroke-width':4*s,'stroke-linecap':'round'},g);l.style.stroke=color});
  return g;
}
// 圓弧（以角度掃出）：中心、半徑、起訖角（度，0 在右、逆時針為正、畫面向上）
function arcPath(cx,cy,r,a0,a1){const P=a=>[cx+r*Math.cos(a*Math.PI/180),cy-r*Math.sin(a*Math.PI/180)];const [x0,y0]=P(a0),[x1,y1]=P(a1);
  return `M${x0} ${y0} A${r} ${r} 0 ${Math.abs(a1-a0)>180?1:0} ${a1>a0?0:1} ${x1} ${y1}`}
function band(cx,cy,r,color,w,par){const p=sv('path',{fill:'none','stroke-width':w},par);p.style.stroke=color;
  return (a0,a1,o=1)=>{if(a1===a0){p.style.opacity=0;return}p.setAttribute('d',arcPath(cx,cy,r,a0,a1));p.style.opacity=o}}
// 共用小工具（與 UVa 練習相同）
function sv(tag,attrs,par){const e=document.createElementNS(SVGNS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);(par||svg).appendChild(e);return e}
const cardScene=(tag,main,sub)=>({build(){this.c=card(tag,main,sub)},draw(t){this.c.draw(t,0)}});
const lerp=(a,b,p)=>a+(b-a)*p;
