// ---- base.js：所有函式庫共用的小工具（build_anim.py 一定會先載入）----
function sv(tag,attrs,par){const e=document.createElementNS(SVGNS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);(par||svg).appendChild(e);return e}
const lerp=(a,b,p)=>a+(b-a)*p;
// 固定種子亂數（大量粒子用；同一個種子每次結果一樣，符合純函式）
function rng(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
// 只有一張字卡的段落
const cardScene=(tag,main,sub)=>({build(){this.c=card(tag,main,sub)},draw(t){this.c.draw(t,0)}});
// 這一段的總長（秒）：最後一句結束＋tail；build_anim.py 會寫入 window.TAILS
const T_END=()=>S(CUES.length-1).e+((window.TAILS||{})[SCENE]||0);
