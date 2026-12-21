// ---- base.js：所有函式庫共用的小工具（build_anim.py 一定會先載入）----
function sv(tag,attrs,par){const e=document.createElementNS(SVGNS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);(par||svg).appendChild(e);return e}
const lerp=(a,b,p)=>a+(b-a)*p;
// 固定種子亂數（大量粒子用；同一個種子每次結果一樣，符合純函式）
function rng(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
// 只有一張字卡的段落
const cardScene=(tag,main,sub)=>({build(){this.c=card(tag,main,sub)},draw(t){this.c.draw(t,0)}});
// 這一段的總長（秒）：最後一句結束＋tail；build_anim.py 會寫入 window.TAILS
const T_END=()=>S(CUES.length-1).e+((window.TAILS||{})[SCENE]||0);
// 條列段落：標題＋副標，第 k 句旁白時第 k 條浮現並反白；bullets 可用 <b> 標紅。side 同 codeScene（例如 ioPanel(...)）
const listScene=(title,sub,bullets,side)=>({
  build(){
    this.t=at(el('div','abs title',title),80,60); this.s=sub?at(el('div','abs sub',sub),84,140):null;
    this.b=bullets.map((h,i)=>at(el('div','abs bul',h),80,230+i*96)); this.side=side?side():null;
  },
  draw(t){
    enter(this.t,t,0,0.5); if(this.s)enter(this.s,t,0.3,0.5);
    this.b.forEach((e,k)=>{if(k>=CUES.length){op(e,0);return} enter(e,t,S(k).s-0.2); e.classList.toggle('hl',speaking(t,k))});
    const n=Math.min(this.b.length,CUES.length)-1, k=[[0,{x:640,y:360,s:1}]];
    if(n>=2) k.push([S(n).s,{x:640,y:360,s:1}],[S(n).s+1.2,{x:620,y:380,s:1.06}]);   // 最後一條時稍微推近，標題不會被切掉
    cam(t,k); if(this.side)this.side.draw(t);
  }});
