'use strict';
const board=document.getElementById('board'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));let game;
function read(){try{game=JSON.parse(localStorage.getItem('ansan-match-v5'))}catch{}render()}
const positionNumber=p=>({P:'1',C:'2','1B':'3','2B':'4','3B':'5',SS:'6',LF:'7',CF:'8',RF:'9',DH:'지명'}[String(p||'').toUpperCase()]||p||'');
function dots(n,m,c){return Array.from({length:m},(_,i)=>`<i class="dot ${i<n?c:''}"></i>`).join('')}
function render(){if(!game){board.innerHTML='<div class="empty">기록원 화면에서 경기를 준비하세요.</div>';fit();hrFirstState=false;resetHomer();return}board.style.visibility=game.blank?'hidden':'visible';document.body.classList.toggle('blank',!!game.blank);const s=game.half==='초'?'a':'h',p=game.lineups[s][game.turns[s]],def=s==='a'?'h':'a',pitch=game.rosters[def][game.pitchers[def]],start=Math.max(0,game.inn-12);const rows=k=>Array.from({length:9},(_,i)=>game.lineups[k][i]).map((q,i)=>q?`<div class="row ${k===s&&game.turns[k]===i?'on':''}"><span>${i+1}</span><span>${esc(q[1])}</span><span>${esc(positionNumber(q[2]))}</span></div>`:'<div class="row"></div>').join('');const pc=game.pitchCounts?.[def]?.[game.pitchers[def]];const mascot=window.ansanMascots;const pitchImage=playerPhoto(pitch);const image=playerPhoto(p);if(mascot){if(pitch&&!pitchImage.src)pitchImage.src=mascot[def].pitch;if(p&&!image.src)image.src=mascot[s].hit;}const pic=`${image.src?`<img src="${esc(image.src)}" alt="${image.sample?'야구선수 샘플 사진':esc(p?.[1])}">`:esc(p?.[0])}${image.sample?'<span class="sample-badge">샘플 사진</span>':''}`;board.innerHTML=`<div class="top-score"><table><colgroup><col style="width:174px"><col span="16"></colgroup><tfoot><tr><th>TEAM</th>${Array.from({length:12},(_,i)=>`<th>${i+start+1}회</th>`).join('')}<th>R</th><th>H</th><th>E</th><th>B</th></tr></tfoot><tbody>${['a','h'].map(k=>`<tr><td class="${k==='a'?'away':'home'}">${esc(game.teamNames[k])}</td>${Array.from({length:12},(_,i)=>`<td>${game.scores[k][i+start]??'·'}</td>`).join('')}<td class="total">${game.scores[k].reduce((a,b)=>a+(b||0),0)}</td><td>${game.stats[k].H}</td><td>${game.stats[k].E}</td><td>${game.stats[k].B}</td></tr>`).join('')}</tbody></table></div><div class="main"><div class="line"><h2>${esc(game.teamNames.a)}</h2>${rows('a')}</div><div class="center ${s==='h'?'home-attack':''}"><div class="hero"><div class="batter"><div class="photo">${pic}</div><div class="batter-name"><small>#${esc(p?.[0])}</small><strong>${esc(p?.[1]||'—')}</strong></div></div><div class="state"><div class="inning">${game.finished?'경기 종료':game.inn+'회 '+game.half}</div><div class="count-event"><div class="counts"><div>B ${dots(game.b,3,'B')}</div><div>S ${dots(game.s,2,'S')}</div><div>O ${dots(game.o,2,'O')}</div></div><div class="result-lights">${["H","E","FC"].map(k=>`<div class="result-light ${((k==="H"&&/안타|루타|HOME RUN/.test(game.event))||(k==="E"&&/실책/.test(game.event))||(k==="FC"&&/야수 선택/.test(game.event)))?"lit":""}">${k}<i></i></div>`).join("")}</div><span class="event">${esc(game.event||'')}</span></div></div></div><div class="pitch-strip"><div class="pitch-photo">${pitchImage.src?`<img src="${esc(pitchImage.src)}" alt="${pitchImage.sample?'투수 샘플 사진':esc(pitch?.[1])}">`:""}</div><span class="pitch-label">상대 투수</span><strong>${esc(pitch?.[1]||'—')}</strong><span class="pitch-number">#${esc(pitch?.[0]||'—')}</span><div class="pitch-stats"><span>총 투구수 <b>${pc?pc.s+pc.b:'—'}</b></span><span>S <b>${pc?.s??'—'}</b></span><span>B <b>${pc?.b??'—'}</b></span></div><span class="velocity"><b>${game.speed||'—'}</b> <small>km/h</small></span></div></div><div class="line"><h2>${esc(game.teamNames.h)}</h2>${rows('h')}</div></div>`;fit();onHomeRunState(game)}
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
addEventListener('resize',fit);addEventListener('storage',e=>{if(e.key==='ansan-match-v5')read()});try{const bc=new BroadcastChannel('ansan-game-v4');bc.onmessage=e=>{if(e.data?.type==='match-v5'){game=e.data.game;render()}}}catch{}read();

function applyAssociationLogo(){const img=document.querySelector('.association-logo');if(!img)return;const src=localStorage.getItem('ansan-association-logo');if(src&&/^data:image\/(png|jpeg|webp);base64,/.test(src)){img.src=src;img.hidden=false}}
addEventListener('storage',e=>{if(e.key==='ansan-association-logo')render()});
