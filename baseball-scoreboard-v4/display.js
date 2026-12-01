'use strict';
const board=document.getElementById('board'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));let game;
function read(){try{game=JSON.parse(localStorage.getItem('ansan-match-v5'))}catch{}render()}
const positionNames=['P','C','1B','2B','3B','SS','LF','CF','RF'];
function positionLabel(p){
 const v=String(p??'').normalize('NFKC').trim().toUpperCase();
 if(/^[1-9]$/.test(v))return positionNames[Number(v)-1];
 if(positionNames.includes(v)||v==='DH')return v;
 return ({'투수':'P','포수':'C','1루':'1B','1루수':'1B','2루':'2B','2루수':'2B','3루':'3B','3루수':'3B','유격':'SS','유격수':'SS','좌익':'LF','좌익수':'LF','중견':'CF','중견수':'CF','우익':'RF','우익수':'RF','지명':'DH','지명타자':'DH'})[v]??(v||'—');
}
function dots(n,m,c){return Array.from({length:m},(_,i)=>`<i class="dot ${i<n?c:''}"></i>`).join('')}
function batterStats(match,side,p){
 if(!p)return null;
 const key=p[5]?'id:'+String(p[5]):'player:'+JSON.stringify([String(p[0]),String(p[1])]);
 const year=id=>new Date(Number(id)+9*3600000).getUTCFullYear();
 const season=year(match.id), fields=['pa','ab','h','hr','tb','bb','hbp','rbi'];
 const totals=Object.fromEntries(fields.map(k=>[k,0]));
 let archive=[];try{const saved=JSON.parse(localStorage.getItem('ansan-archive-v5'));if(Array.isArray(saved))archive=saved}catch{}
 const seen=new Set();
 for(const g of [match,...archive]){
  if(!g||seen.has(g.id)||g.league!==match.league||year(g.id)!==season)continue;
  seen.add(g.id);
  for(const k of ['a','h']){
   if(g.teamNames?.[k]!==match.teamNames[side])continue;
   const row=g.batterBook?.[k]?.[key];
   for(const f of fields)if(Number.isSafeInteger(row?.[f])&&row[f]>=0)totals[f]+=row[f];
  }
 }
 return totals.pa>0?totals:null;
}
function fmtDecimal(n,d){return d>0?(n/d).toFixed(3).replace(/^0(?=\.)/,''):'—'}
function batterNumbers(r){
 const ob=r?r.ab+r.bb+r.hbp:0;
 const reaches=r?r.h+r.bb+r.hbp:0;
 return [['타율',r?fmtDecimal(r.h,r.ab):'—'],['안타',r?.h??'—'],['홈런',r?.hr??'—'],['타점',r?.rbi??'—'],['출루율',r?fmtDecimal(reaches,ob):'—'],['OPS',ob&&r?.ab?((reaches/ob)+(r.tb/r.ab)).toFixed(3).replace(/^0(?=\.)/,''):'—']]
}
function resultCode(e){
 if(/실책/.test(e))return 'E';
 if(/야수\s*선택/.test(e))return 'FC';
 if(/안타|루타|홈런|HOME RUN/i.test(e))return 'H';
 return '';
}
function athlete(g,k,role,p,detail){
 const fallback=window.ansanMascots?.[k]?.[role==='타자'?'hit':'pitch'];
 const uploaded=playerPhoto(p).src,src=uploaded||fallback;
 const alt=uploaded?(p?.[1]||role):(k==='h'?'더비':'함이')+' '+role+' 캐릭터';
 const number=p?.[0];
 return `<div class="stage-player" data-team="${k}"><div class="stage-portrait">${src?`<img src="${esc(src)}" alt="${esc(alt)}">`:'<span>—</span>'}</div><div class="stage-name"><small>${role}</small><strong>${esc(p?.[1]||'—')}</strong>${number!==null&&number!==undefined&&number!==''?`<b>#${esc(number)}</b>`:''}</div><div class="stage-detail">${detail}</div></div>`;
}
function render(){
 if(!game){board.innerHTML='<div class="empty">기록원 화면에서 경기를 준비하세요.</div>';fit();hrFirstState=false;resetHomer();return}
 board.style.visibility=game.blank?'hidden':'visible';
 document.body.classList.toggle('blank',!!game.blank);
 const s=game.half==='초'?'a':'h',def=s==='a'?'h':'a',p=game.lineups[s][game.turns[s]],pitch=game.rosters[def][game.pitchers[def]],start=Math.max(0,game.inn-12);
 const rows=k=>Array.from({length:9},(_,i)=>game.lineups[k][i]).map((q,i)=>q?`<div class="row ${k===s&&game.turns[k]===i?'on':''}"><span>${i+1}</span><span>${esc(q[1])}</span><span>${esc(positionLabel(q[2]))}</span></div>`:'<div class="row"></div>').join('');
 const pc=game.pitchCounts?.[def]?.[game.pitchers[def]], hasPitch=Number.isFinite(pc?.s)&&Number.isFinite(pc?.b);
 const batting=athlete(game,s,'타자',p,`<div class="stage-stats" aria-label="타자 기록">${batterNumbers(batterStats(game,s,p)).map(([label,value])=>`<span>${label}<b>${value}</b></span>`).join('')}</div>`);
 const pitching=athlete(game,def,'투수',pitch,`<div class="stage-pitch-tally"><span>투구수 <b>${hasPitch?pc.s+pc.b:'—'}</b></span><span><b>${Number(game.speed)>0?esc(game.speed):'—'}</b> km/h</span></div><span class="stage-pitch-breakdown">S ${hasPitch?pc.s:'—'} &nbsp; B ${hasPitch?pc.b:'—'}</span>`);
 const e=String(game.event??''),result=resultCode(e);
 const baseNames=['1루','2루','3루'];
 const runners=baseNames.filter((_,i)=>game.bases?.[i]);
 const center=`<div class="center united-stage" data-attack="${game.finished?'':s}"><div class="stage-top"><b>${game.finished?'경기 종료':esc(game.inn)+'회 '+esc(game.half)}</b>${game.finished?'':`<span>${s==='h'?'홈':'어웨이'} 공격</span>`}</div><div class="stage-main">${s==='a'?batting:pitching}<div class="stage-state"><div class="stage-bases" role="img" aria-label="${runners.length?esc(runners.join(' · ')+' 주자'):'주자 없음'}">${baseNames.map((base,i)=>`<i class="base-${i+1}${game.bases?.[i]?' occupied':''}"></i>`).join('')}<i class="base-plate"></i></div><div class="stage-counts">${[['B',game.b,3],['S',game.s,2],['O',game.o,2]].map(([name,num,max])=>`<div aria-label="${name} ${Number(num)||0}"><b>${name}</b><span>${dots(num,max,name)}</span></div>`).join('')}</div></div>${s==='a'?pitching:batting}</div><div class="stage-result">${[['H','안타'],['E','실책'],['FC','야수 선택']].map(([k,label])=>`<span class="${k===result?'active':''}"><b>${k}</b> ${label}</span>`).join('')}${e&&!['경기 시작','경기 진행'].includes(e)&&!result?`<span class="stage-event">${esc(e)}</span>`:''}</div></div>`;
 board.innerHTML=`<div class="top-score"><table><colgroup><col style="width:174px"><col span="16"></colgroup><tfoot><tr><th>TEAM</th>${Array.from({length:12},(_,i)=>`<th>${i+start+1}회</th>`).join('')}<th>R</th><th>H</th><th>E</th><th>B</th></tr></tfoot><tbody>${['a','h'].map(k=>`<tr><td class="${k==='a'?'away':'home'}">${esc(game.teamNames[k])}</td>${Array.from({length:12},(_,i)=>`<td>${game.scores[k][i+start]??'·'}</td>`).join('')}<td class="total">${game.scores[k].reduce((a,b)=>a+(b||0),0)}</td><td>${game.stats[k].H}</td><td>${game.stats[k].E}</td><td>${game.stats[k].B}</td></tr>`).join('')}</tbody></table></div><div class="main"><div class="line"><h2>${esc(game.teamNames.a)}</h2>${rows('a')}</div>${center}<div class="line"><h2>${esc(game.teamNames.h)}</h2>${rows('h')}</div></div>`;
 fit();onHomeRunState(game);
}
function fit(){const svg=document.getElementById('displayViewport');const vv=window.visualViewport;const widths=[document.documentElement.clientWidth,innerWidth,vv?.width].filter(v=>v>0);const heights=[document.documentElement.clientHeight,innerHeight,vv?.height].filter(v=>v>0);svg.style.width=Math.floor(Math.min(...widths))+'px';svg.style.height=Math.floor(Math.min(...heights))+'px'}
const hrVideo=document.getElementById('hr-stage');
const hrPlayed=new Set();
let hrTimer, hrPlayback=0, hrFirstState=true;
function resetHomer(){
 hrPlayback++;
 clearTimeout(hrTimer);
 hrVideo.pause();
 hrVideo.hidden=true;
}
async function playHomer(){
 resetHomer();
 const playback=hrPlayback;
 hrVideo.currentTime=0;
 hrVideo.muted=false;
 hrVideo.hidden=false;
 hrTimer=setTimeout(resetHomer,20000);
 try{
  await hrVideo.play();
 }catch(error){
  if(playback!==hrPlayback)return;
  if(error.name!=='NotAllowedError'){resetHomer();return}
  hrVideo.muted=true;
  try{await hrVideo.play()}catch{if(playback===hrPlayback)resetHomer()}
 }
}
hrVideo.addEventListener('ended',resetHomer);
hrVideo.addEventListener('error',resetHomer);
function onHomeRunState(g){
 if(g.blank){resetHomer();hrFirstState=false;return}
 const event=g.log?.[0]?.celebration, first=hrFirstState;hrFirstState=false;
 if(!event||!['a','h'].includes(event.side)||typeof event.id!=='string')return;
 const key=g.id+':'+event.id;
 if(hrPlayed.has(key))return;
 const age=Date.now()-event.at;
 if(!first&&(!Number.isFinite(age)||age<0||age>5000))return;
 if(!first){try{const saved=JSON.parse(localStorage.getItem('ansan-match-v5'));if(saved?.id!==g.id||saved.log?.[0]?.celebration?.id!==event.id)return;}catch{return;}}
 hrPlayed.add(key);if(hrPlayed.size>256)hrPlayed.delete(hrPlayed.values().next().value);
 if(!first)playHomer();
}
if(new URLSearchParams(location.search).get('preview')==='homer'){
 const wrap=document.createElement('div');wrap.id='hr-demo-wrap';
 const b=document.createElement('button');b.type='button';b.textContent='함이 홈런 영상 보기';b.onclick=playHomer;wrap.append(b);
 document.body.append(wrap);
}
window.visualViewport?.addEventListener('resize',fit);window.visualViewport?.addEventListener('scroll',fit);
addEventListener('resize',fit);addEventListener('storage',e=>{if(e.key==='ansan-match-v5'||e.key==='ansan-archive-v5')read()});try{const bc=new BroadcastChannel('ansan-game-v4');bc.onmessage=e=>{if(e.data?.type==='match-v5'){game=e.data.game;render()}}}catch{}read();

function applyAssociationLogo(){const img=document.querySelector('.association-logo');if(!img)return;const src=localStorage.getItem('ansan-association-logo');if(src&&/^data:image\/(png|jpeg|webp);base64,/.test(src)){img.src=src;img.hidden=false}}
addEventListener('storage',e=>{if(e.key==='ansan-association-logo')render()});
