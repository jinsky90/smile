/* 습관 정책을 담은 순수 함수. 화면과 분리해 두어 그대로 테스트한다. */
(function(root){
const pad=n=>String(n).padStart(2,'0');
const key=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d,12)};
const add=(k,n)=>{const d=parse(k);d.setDate(d.getDate()+n);return key(d)};
const diff=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const RESET=4;                                   // 하루는 새벽 4시에 바뀐다
const today=(now=new Date())=>{const d=new Date(now);d.setHours(d.getHours()-RESET);return key(d)};
const monday=k=>add(k,-((parse(k).getDay()+6)%7));
const week=k=>{const m=monday(k);return[0,1,2,3,4,5,6].map(i=>add(m,i))};
const count=(days,k)=>week(k).filter(x=>days[x]).length;
/* 정원 테두리: 7일 모두 웃으면 full(꽃), 목표를 채웠으면 goal(덩굴). 목표 달성은 황금 꽃으로 판단해 나중에 목표를 바꿔도 그대로다 */
const frame=(days,k)=>count(days,k)===7?'full':week(k).some(x=>days[x]?.gold)?'goal':null;
const monthFull=(days,ym)=>{const[y,m]=ym.split('-').map(Number),n=new Date(y,m,0).getDate();for(let i=1;i<=n;i++)if(!days[`${ym}-${pad(i)}`])return false;return true};  // 그 달의 모든 날
const stageOf=v=>v>=.6?3:v>=.3?2:1;              // 3 활짝, 2 반쯤, 1 봉오리
const hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
/* ---- 오늘의 꽃 ----
 기본 꽃 12종은 12일마다 순서를 새로 섞는다. 엿새마다 하루는 그 계절의 꽃이 대신 핀다.
 희귀 꽃은 날짜가 아니라 '심은 송이 수'로 나온다. 여덟 송이에 한 번이고, 쉬어도 사라지지 않고 기다린다. */
const BASIC=['dahlia','daisy','sunflower','aster','gerbera','camellia','cornflower','tulip','peony','lotus','anemone','rose'];
const SEASON=['poinsettia','cherry','lily','cosmos'],RARE=['rainbow','moon','aurora'];
const legacy=k=>BASIC[(diff('2026-01-05',k)%6+6)%6];   // 종류를 저장하기 전(첫 버전)에 심은 꽃
const mod=(a,n)=>(a%n+n)%n;
const rnd=s=>{let h=hash(s);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);return(h^h>>>15)>>>0};
function cycle(c){const a=BASIC.slice();for(let i=11;i>0;i--){const j=rnd('c'+c+'-'+i)%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function basicOf(k){const n=diff('2026-01-05',k),c=Math.floor(n/12),a=cycle(c),last=cycle(c-1)[11];if(a[0]===last)[a[0],a[1]]=[a[1],a[0]];return a[mod(n,12)]}
const seasonOf=k=>SEASON[Math.floor(+k.slice(5,7)%12/3)];
function dateKind(k){const n=diff('2026-01-05',k),b=Math.floor(n/6);return rnd('s'+b)%5===mod(n,6)?seasonOf(k):basicOf(k)}
function rareAt(n,salt){const b=Math.floor(n/8);return n%8===1+rnd(salt+'r'+b)%7?RARE[mod(rnd(salt)+b,3)]:null}
function kindOf(days,k,salt){const d=days[k];if(d)return d.kind||legacy(k);
 return rareAt(Object.values(days).filter(x=>!x.gold).length,salt)||dateKind(k)}
/* 하루 한 송이. 같은 날 다시 웃으면 더 활짝 핀 쪽만 남긴다. 목표를 채운 날의 꽃은 황금 꽃 */
function plant(days,k,stage,mode,goal,kind){
 const old=days[k];
 if(old)return stage>old.stage?{...old,stage,mode}:old;
 return{stage,mode,gold:count(days,k)+1===goal,kind};
}
/* 오늘 꽃을 심은 뒤 보여줄 내일의 예고. 내일 웃으면 실제로 필 꽃과 같다 */
function tomorrow(days,t,salt,goal){const k=add(t,1),kind=kindOf(days,k,salt);
 return{kind,type:count(days,k)+1===goal?'gold':RARE.includes(kind)?'rare':SEASON.includes(kind)?'season':'basic'}}
/* KPI. t = 오늘 */
function stats(days,goal,t){
 const ks=Object.keys(days).sort();if(!ks.length)return{total:0,thisWeek:0,weeks:0,hit:0,rests:0,back:0,d1:null,d7:null,d30:null,first:null};
 const first=ks[0],has=k=>!!days[k];let weeks=0,hit=0;
 for(let m=monday(first);add(m,6)<t;m=add(m,7)){if(m<first||!count(days,m))continue;weeks++;if(count(days,m)>=goal)hit++} // 끝까지 지났고 하루라도 웃은 주만
 let rests=0,back=0;
 for(const k of ks){if(has(add(k,1))||diff(k,t)<3)continue;rests++;if(has(add(k,2))||has(add(k,3)))back++}  // 쉰 뒤 이틀 안에 복귀
 const on=n=>diff(first,t)>n||has(add(first,n))?has(add(first,n)):null;
 return{total:ks.length,thisWeek:count(days,t),weeks,hit,rests,back,d1:on(1),d7:on(7),d30:on(30),first};
}
root.Habit={key,parse,add,diff,today,monday,week,count,frame,monthFull,stageOf,hash,BASIC,SEASON,RARE,legacy,dateKind,rareAt,kindOf,plant,tomorrow,stats};
})(typeof window==='undefined'?globalThis:window);
