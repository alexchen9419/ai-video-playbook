// 場景檔（build_anim.py 會把它接在範本工具＋函式庫後面）。工具清單見 範本/API.md。
// 每個 key＝project.json 裡 anim 段的 scene（或 id）；S(k) 是第 k 句旁白的時間，重點跟著 S(k) 出現。
// 解題片常見骨架：字卡 → 題目條列 → 例子大特寫 → 程式碼 → 結論字卡。內容全部換成你的題目，版面也可以換。
const SCENES={
  f1: cardScene('UVa 00000', '題目名稱<br>一句話講<b>核心</b>', '副標：這題在考什麼'),

  a1: listScene('題目在說什麼', '輸入／輸出一句話', [
    '第一句旁白講的<b>條件</b>',
    '第二句旁白講的條件',
    '第三句旁白講的條件',
  ], ioPanel('3 1 2', '2')),

  a2: { // 大特寫：例子要大，動作要真的動，講到哪推近到哪
    build(){
      this.t=at(el('div','abs title','用例子看'),80,50);
      this.b=boxes([3,1,2],640,380);
      this.a=arc(this.b[0],this.b[1],150);
      this.n=at(el('div','abs sub','交換次數：<b>0</b>'),540,500);
    },
    draw(t){
      enter(this.t,t,0,0.5); op(this.t,(1-pr(t,S(1).s,S(1).s+0.6))*+this.t.style.opacity);  // 推近前標題淡出，不會被切一半
      this.b.forEach((o,i)=>enter(o.e,t,S(0).s+i*0.15,0.45));
      const p=pr(t,S(1).s,S(1).s+0.8); this.a(p);
      this.n.innerHTML=`交換次數：<b>${p>=1?1:0}</b>`; enter(this.n,t,S(1).s,0.4);
      cam(t,[[0,{x:640,y:360,s:1}],[S(1).s,{x:640,y:360,s:1}],[S(1).s+1,{x:560,y:380,s:1.3}],
             [S(2).s,{x:560,y:380,s:1.3}],[S(2).s+1,{x:640,y:360,s:1}]]);
    }
  },

  // 程式碼：steps[k]=[起行,迄行,推近?]（從 0 算），第 k 句旁白反白那幾行；第三個參數 true 會推近
  a3: codeScene('程式碼', `n = int(input())
a = list(map(int, input().split()))
print(sum(a))`, [[0,0],[1,1,true],[2,2,true]], 30, ioPanel('3\n1 2 3', '6')),

  f2: cardScene('結論', '一句<b>口訣</b>', '下次看到 ___，先想到 ___'),
};
