// ===== code.js：程式解說工具（程式碼面板、逐行反白推近、輸入輸出面板、字母方塊）=====
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const DARK=['chalk','neon','blueprint'].includes(STYLE_ID);
const CODEBG={paper:'#1e1e2e',chalk:'rgba(0,0,0,.22)',neon:'#0d1530',editorial:'#141414',pop:'#fff',blueprint:'rgba(255,255,255,.05)'}[STYLE_ID];
const CODEFG={paper:'#cdd6f4',chalk:'#f3f0e4',neon:'#e6f1ff',editorial:'#f2f2f2',pop:'#111',blueprint:'#eaf4ff'}[STYLE_ID];
const KWC={paper:'#f5a3c7',chalk:'#ffd866',neon:'#a78bfa',editorial:'#ff8a5c',pop:'#1f6fb2',blueprint:'#ffcf5c'}[STYLE_ID];
const STRC={paper:'#a6e3a1',chalk:'#9fe0c0',neon:'#5eead4',editorial:'#9ad48a',pop:'#178a43',blueprint:'#7fd1ff'}[STYLE_ID];
const LNHL={paper:'rgba(255,255,255,.10)',chalk:'rgba(255,216,102,.14)',neon:'rgba(34,211,238,.13)',editorial:'rgba(255,79,31,.22)',pop:'rgba(230,57,100,.14)',blueprint:'rgba(255,207,92,.14)'}[STYLE_ID];
const KW=/\b(import|from|for|in|if|elif|else|while|and|not|or|break|True|False|print|len|set|list|sum|zip|min|abs|map|int)\b/g;

function hiPy(s){ // 很簡單的上色：字串、關鍵字
  return esc(s).split(/('[^']*'|"[^"]*"|f"[^"]*")/).map((p,i)=>i%2?`<span style="color:${STRC}">${p}</span>`:
    p.replace(KW,m=>`<span style="color:${KWC}">${m}</span>`)).join('');
}
function codePanel(src,x,y,w,fs){
  const lh=Math.round(fs*1.5), lines=src.split('\n');
  const p=at(el('div','abs'),x,y);
  Object.assign(p.style,{width:w+'px',padding:'16px 0',background:CODEBG,borderRadius:'var(--r)',boxShadow:'var(--shadow)',
    border:STYLE_ID==='pop'?'4px solid #111':STYLE_ID==='blueprint'?'1px solid var(--fg)':STYLE_ID==='chalk'?'2px dashed rgba(255,255,255,.35)':'none',boxSizing:'border-box'});
  const L=lines.map((s,i)=>{const d=el('div','',`<i style="position:absolute;left:14px;width:34px;text-align:right;font-style:normal;opacity:.45">${i+1}</i>`+hiPy(s),p);
    Object.assign(d.style,{font:`${fs}px/${lh}px MONO`,color:CODEFG,whiteSpace:'pre',paddingLeft:'62px',position:'relative',height:lh+'px'});return d});
  return {p,L,lh,cy:i=>y+16+i*lh+lh/2};
}
// 程式段：steps[k]=[起行,迄行,推近?]（從 0 算），第 k 句旁白時反白那幾行；side(par) 回傳 {draw(t)} 畫右側面板
function codeScene(title,src,steps,fs,side){
  return {
    build(){
      this.h=at(el('div','abs title',title),50,22); this.h.style.fontSize='40px';
      this.c=codePanel(src,40,96,790,fs);
      this.s=side?side():null;
    },
    draw(t){
      enter(this.h,t,0,0.4); enter(this.c.p,t,0.15,0.5);
      let cur=-1; steps.forEach((r,k)=>{if(k<CUES.length&&t>=S(k).s-0.15)cur=k});
      this.c.L.forEach((d,i)=>{const on=cur>=0&&i>=steps[cur][0]&&i<=steps[cur][1];
        d.style.background=on?LNHL:'transparent'; d.style.boxShadow=on?'inset 6px 0 0 var(--acc)':'none';
        d.style.opacity=(cur<0||on)?1:0.42});
      const full={x:640,y:360,s:1}, keys=[[0,full]]; let prev=full;
      steps.forEach((r,k)=>{if(k>=CUES.length)return;
        const tgt=r[2]?{x:470,y:(this.c.cy(r[0])+this.c.cy(r[1]))/2,s:1.38}:full;
        keys.push([S(k).s-0.2,prev],[S(k).s+0.7,tgt]); prev=tgt});
      const last=S(CUES.length-1).e; keys.push([last+0.1,prev],[last+0.8,full]);
      cam(t,keys);
      const z=parseFloat((STAGE.style.transform.match(/scale\(([\d.]+)/)||[0,1])[1]);
      if(this.s)this.s.draw(t,cl(1-(z-1)/0.2));
    }};
}
// 右側輸入／輸出小面板
function ioPanel(inp,out,x=870,y=110){
  return ()=>{
    const box=(lab,txt,yy)=>{const w=at(el('div','abs'),x,yy);
      w.innerHTML=`<div class="sub" style="font-size:22px">${lab}</div><pre style="margin:6px 0 0;font:22px/1.45 MONO;color:var(--fg);white-space:pre;padding:10px 14px;border:var(--bw) solid var(--acc2);border-radius:var(--r);background:var(--card);box-shadow:var(--shadow)">${esc(txt)}</pre>`;return w};
    const a=box('輸入',inp,y), b=box('輸出',out,y+84+inp.split('\n').length*33);
    return {draw(t,v=1){enter(a,t,0.6,0.5); op(a,+a.style.opacity*v); enter(b,t,S(CUES.length-1).s,0.5); op(b,+b.style.opacity*v)}};
  };
}
// 一排字母方塊（回傳每格中心）
function letters(word,cx,cy,w=86,gap=14){
  const n=word.length,x0=cx-(n*w+(n-1)*gap)/2;
  return [...word].map((c,i)=>{const e=at(el('div','abs box',c),x0+i*(w+gap),cy-w/2);
    e.style.width=e.style.height=w+'px';e.style.fontSize=Math.round(w*0.55)+'px';return {e,x:x0+i*(w+gap)+w/2,y:cy,c}});
}
