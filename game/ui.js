const $=s=>document.querySelector(s);
const pad=n=>String(n).padStart(2,'0');
const sign=n=>n>0?'+'+n:String(n);
const names=Object.keys(strategies);
const tag=i=>i===0?'lime':i===1?'blue':'muted';
const opts=(v,list=names)=>list.map(n=>`<option ${n===v?'selected':''}>${n}</option>`).join('');
const choose=(label,id,v,list)=>`<label>${label}<select id="${id}">${opts(v,list)}</select></label>`;
const input=(v,id='seed')=>`<label>Seed<input id="${id}" inputmode="numeric" value="${v}" maxlength="10"></label>`;
const button=(action,text,cls='')=>`<button data-action="${action}" class="${cls}">${text}</button>`;
let log=duel('Pace v2','Dice',317), hash=logHash(log);
let at=0, page='', timer=null, delay=1150, noticeTimer, bestSeed=317;
let x='Pace v1', y='Pace v2', seeds=[317,712,2048], filter='All', view, fixtureList;
let historyList=[], comparison=null;
let decisionFilter='all';
try { historyList=JSON.parse(localStorage.getItem('botarena-v1')||'[]').slice(0,12).map(r=>duel(...r.players,r.seed)); } catch {}
function archive() {
  historyList=[log,...historyList.filter(g=>g.seed!==log.seed||g.players.join('/')!==log.players.join('/'))].slice(0,12);
  try {localStorage.setItem('botarena-v1', JSON.stringify(historyList.map(({players,seed})=>({players,seed}))));}catch{}
}
function notice(msg) {
  $('#notice').textContent=msg; $('#notice').hidden=false;
  clearTimeout(noticeTimer); noticeTimer=setTimeout(()=>$('#notice').hidden=true,3600);
}
function parseSeed(s) {
  if (!/^\d{1,10}$/.test(s.trim()) || Number(s)>4294967295) throw Error('Use a seed from 0 to 4294967295.');
  return Number(s);
}
function stop(){clearInterval(timer); timer=null;}
function loadGame(g,n=0,route='replay',origin=null) {
  comparison=origin;
  decisionFilter='all';
  stop(); log=g; hash=logHash(log); at=n;
  if (route==='replay'||at===60) archive();
  if (location.hash==='#'+route) render(); else location.hash=route;
}
function setup(replay) {
  return `<div class="setup">${choose('Bot A','a',log.players[0])}${choose('Bot B','b',log.players[1])}${input(log.seed)}
  ${button('new',replay?'Load replay':'New duel','solid')}
  ${replay?`<label>Recent<select id="recent"><option value="">Choose a duel</option>${historyList.map((g,i)=>`<option value="${i}">${g.players.join(' / ')} · ${g.seed}</option>`).join('')}</select></label>`:''}
  </div>`;
}
function metadata() {
  return `<div class="identity"><span>Seed <b>${log.seed}</b></span><span>Log hash <b>${hash}</b></span></div>`;
}
function arena(replay) {
  return `<div class="intro"><div><div class="eyebrow">${replay?'Match archive':'Sealed-bid delivery'}</div>
    <h1>${replay?'Replay':'Live duel'}</h1></div>${replay?metadata():setup(false)}</div>
    ${replay?setup(true):''}
    ${replay&&comparison?`<div class="switch">Same order against ${comparison.pair[0].players[1]} &nbsp;
      ${button('switch','Switch to '+comparison.pair[1-comparison.k].players[0])} &nbsp; <a href="#compare">Back to comparison ↗</a></div>`:''}
    <div id="board"></div>
    <div class="foot"><span>Space &nbsp; Play / pause &nbsp; · &nbsp; ← → &nbsp; Step &nbsp; · &nbsp; Home / End &nbsp; Jump</span>
    <div>${button('export','Export JSON ↓')}${button('import','Import JSON ↑')}<a href="#developer">Bot API ↗</a></div></div>
    <input id="file" type="file" accept=".json,application/json" hidden>
    ${replay?'<section id="review"></section>':''}`;
}
function side(f,i) {
  const who=log.players[i], b=f.bids[i], won=f.winner===i && at>0;
  const capacity=at?f.capacity[i]:24;
  return `<section class="player ${tag(i)} ${won?'won':''}">
    <div class="line"><strong>${who}</strong><span class="seat">Seat ${f.firstSeat===i?1:2}</span></div>
    <div class="portrait">${courier(who,i===1)}<div><small>Total score</small><b>${at?f.score[i]:0}</b></div></div>
    <div class="bid line"><span>Bid <b>${at?(b.bid??'Pass'):'—'}</b></span><span>${!at?'Sealed':won?'Won +'+f.profit:b.reason==='Valid'?'Lost':b.reason}</span></div>
    <div class="line capacity"><span>Capacity</span><b>${capacity} / 24</b></div>
    <div class="meter">${Array.from({length:24},(_,k)=>`<i class="${k<capacity?'lit':''}"></i>`).join('')}</div>
  </section>`;
}
function order(f) {
  return `<section class="delivery"><div class="eyebrow">Leg ${f.leg} / 2</div>
    <h2>Order ${pad(f.order)} <span>/ 30</span></h2>${parcel(f.size)}
    <div class="spec">${[['Units',f.size],['Cost',f.cost],['Ceiling',f.ceiling]].map(([key,n])=>`<div><small>${key}</small><b>${n}</b></div>`).join('')}</div>
    <div class="muted">3 pts / unit &nbsp; · &nbsp; Seat 1 wins ties</div></section>`;
}
function explanation(f) {
  if (!at) return 'Press Play or step forward to reveal the first bids.';
  const why = f.winner===null ? f.bids.map((b,i)=>log.players[i]+' · '+b.reason.toLowerCase()).join(' &nbsp; / &nbsp; ') :
    `<strong class="${tag(f.winner)}">${log.players[f.winner]} wins</strong> &nbsp; ${f.bids[f.winner].bid} − ${f.cost} = +${f.profit} pts &nbsp; · &nbsp; ${f.before[f.winner]} → ${f.capacity[f.winner]} units`;
  return `<b>${f.rule}</b><span>${why}</span>`;
}
function control(id,label,off=false) {
  return `<button data-action="${id}" title="${label}" aria-label="${label}" ${off?'disabled':''}>${icon(id)}</button>`;
}
function timeline() {
  return [0,1].map(leg=>`<div class="track"><small>Leg ${leg+1}</small>${log.frames.slice(leg*30,leg*30+30).map((f,i)=>{
    const n=i+1+leg*30, shown=at>=n||page==='replay';
    const hint='Leg '+f.leg+', order '+f.order+(shown?' · '+(log.players[f.winner]||'Unfilled')+' +'+f.profit:'');
    return `<button title="${hint}" aria-label="${hint}" data-step="${n}" class="${shown?tag(f.winner):'future'} ${at===n?'current':''}">${i+1}</button>`;
  }).join('')}</div>`).join('');
}
function draw() {
  const f=log.frames[Math.max(0,at-1)];
  const end=at===60, replay=page==='replay';
  if (end) { stop(); archive(); }
  const status=end?(log.result==='Draw'?'Draw':log.result+' wins the duel'):timer?'Playing':at?'Paused':'Ready';
  const first=log.frames[29].score;
  if (replay) $('#review').innerHTML=reviewPanel(log,at,decisionFilter);
  $('#board').innerHTML=`<div class="status line"><div><b class="live">● &nbsp;${status}</b> &nbsp; ${end||replay?
    'Leg 1 &nbsp; '+first.join(' – ')+' &nbsp; / &nbsp; Leg 2 &nbsp; '+log.score.map((s,i)=>s-first[i]).join(' – ')+' &nbsp; / &nbsp; Final &nbsp; '+log.score.join(' – '):
    '30 orders × 2 legs &nbsp; · &nbsp; Seats swap after leg 1'}</div>${replay?'<b>Final · '+(log.result==='Draw'?'Draw':log.result+' wins')+'</b>':metadata()}</div>
    <div class="stage">${side(f,0)}${order(f)}${side(f,1)}</div>
    <div class="verdict" role="status">${explanation(f)}</div>
    <section class="deck"><div class="line controls"><div>
    ${control('start','Start',!at)}${control('back','Previous order',!at)}
    ${button('play',icon(timer?'pause':'play')+(timer?'Pause':end?'Restart':'Play'),'primary')}
    ${control('next','Next order',end)}${control('end','Finish',end)}
    <select aria-label="Speed" id="speed">${[.5,1,2,4].map(v=>`<option value="${1150/v}" ${delay===1150/v?'selected':''}>${v}×</option>`).join('')}</select></div>
    <div class="key"><span class="lime">■ ${log.players[0]}</span><span class="blue">■ ${log.players[1]}</span><span>■ Unfilled</span></div>
    <b>${pad(at)} / 60</b></div>
    ${timeline()}</section>`;
}
function step(n) {stop();at=Math.min(60,Math.max(0,n));draw();}
function play() {
  if(timer) return step(at);
  if(at===60) at=0;
  timer=setInterval(()=>{at++;draw();},delay);draw();
}
function leaguePage() {
  const rows=league(bestSeed), top=rows[0];
  fixtureList=rows.flatMap(r=>r.fixtures);
  return `<div class="intro"><div><div class="eyebrow">Round robin · ${fixtureList.length/2} duels</div><h1>Leaderboard</h1></div>
  <div class="setup">${input(bestSeed)}${button('run','Run league','primary')}</div></div>
  <div class="champ"><div>${courier(top.name)}<div><small>League leader · seed ${bestSeed}</small><h2>${top.name}</h2></div></div><h2>${top.points} pts</h2></div>
  <p>Every pair plays both seats. Win = 3 pts &nbsp; · &nbsp; Draw = 1 &nbsp; · &nbsp; Loss = 0 &nbsp; · &nbsp; Ties ranked by average duel score, then roster order.</p>
  <div class="sheet"><table><thead><tr><th>Rank</th><th>Bot</th><th>W</th><th>D</th><th>L</th><th>Avg score</th><th>Points</th><th>Replay a duel</th></tr></thead>
  <tbody>${rows.map((r,i)=>`<tr><td>${pad(i+1)}</td><td><div class="name ${tag(i%2)}">${courier(r.name)}${r.name}</div></td>
  <td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${(r.total/r.fixtures.length).toFixed(2)}</td><td class="lime"><b>${r.points}</b></td>
  <td>${r.fixtures.map(({game,k},j)=>`<button data-fix="${i*r.fixtures.length+j}" title="vs ${game.players[1-k]} · ${game.score[k]}–${game.score[1-k]}" class="${game.score[k]>game.score[1-k]?'lime':game.score[k]===game.score[1-k]?'':'blue'}">${game.players[1-k]}</button>`).join(' ')}</td></tr>`).join('')}</tbody></table></div>`;
}

function comparePage() {
  view=compareVersions(x,y,seeds);
  const {rivals,totals,wins,changes,matches}=view;
  const sum=totals[1]-totals[0];
  const result=f=>f.winner===null?'Unfilled':f.winner===0?'Won +'+f.profit:'Lost';
  return `<div class="intro"><div><div class="eyebrow">Version comparison</div><h1>Compare</h1></div>
    <div class="setup">${choose('Version X','x',x)}${choose('Version Y','y',y)}<label>Seeds<input id="seeds" value="${seeds.join(', ')}"></label>${button('compare','Compare','primary')}</div></div>
    <div class="stats">${[x,y].map((name,i)=>`<div class="${tag(i)}">${courier(name)}<div><small>${i?'Y':'X'} · ${name}</small><h2>${totals[i]} pts</h2>${wins[i]} wins / ${matches.length} duels</div></div>`).join('')}
    <div><div><small>Score change · Y − X</small><h2 class="${sum>=0?'lime':'blue'}">${sign(sum)} pts</h2>${changes.length} changed orders</div></div></div>
    <p>Same ${seeds.length} seed${seeds.length===1?'':'s'} per rival &nbsp; · &nbsp; Both seats &nbsp; · &nbsp; Changes include a new winner or a different profit.</p>
    <div class="filters">${['All',...rivals].map(r=>{
      const dif=matches.filter(m=>r==='All'||r===m.rival).reduce((v,m)=>v+m.delta,0);
      return `<button data-filter="${r}" class="${filter===r?'solid':''}">${r} &nbsp; ${sign(dif)}</button>`;
    }).join('')}</div>
    <div class="line"><h2>Changed orders</h2><span>Click an outcome to replay that bid</span></div>
    <div class="sheet"><table><thead><tr><th>Rival</th><th>Seed</th><th>Leg / Order</th><th>Units · Ceiling</th><th class="lime">X · ${x}</th><th class="blue">Y · ${y}</th><th>Δ pts</th></tr></thead>
    <tbody>${changes.filter(c=>filter==='All'||filter===c.match.rival).map(({match:m,i,a,b,delta})=>`<tr><td>${m.rival}</td><td>${m.seed}</td><td>${a.leg} / ${pad(a.order)}</td><td>${a.size} · ${a.ceiling}</td>${[a,b].map((f,k)=>`<td><button data-diff="${m.index},${k},${i+1}">${f.bids[0].bid??'Pass'} → ${result(f)} ↗</button></td>`).join('')}<td class="${delta>0?'lime':delta<0?'blue':''}">${sign(delta)}</td></tr>`).join('')||'<tr><td colspan="7">Same outcome on every order.</td></tr>'}</tbody></table></div>`;
}
function developer() {
  return `<div class="intro"><div><div class="eyebrow">Local JavaScript</div><h1>Developer</h1></div>${metadata()}</div>
  <div class="docs"><section><h2>Write a bot</h2><p>Append a pure strategy to <code>game/bots.js</code>, save and reload. Pick it in Arena or Compare.</p>
  <pre>registerBot('Glide', 'One point of profit',
  ({ cost, ceiling, size, capacity }) => {
    if (capacity &lt; size || cost &gt;= ceiling)
      return null;
    return cost + 1;
  });</pre>
  <p>Return an integer above cost and at most ceiling, or null to pass. Impossible deliveries are skipped before bidding. Overpriced or invalid bids lose.</p>
  <p>The frozen state also provides <code>order</code> (1–30), <code>left</code> including this order and <code>random</code> in [0, 1), fixed for this seed and order. Avoid clocks, shared mutable state and Math.random().</p></section>
  <section><h2>Duel JSON</h2><p>${log.players.join(' vs ')} · All 60 decisions</p>
  ${button('export','Export JSON ↓','primary')} ${button('import','Import JSON ↑')}
  <input id="file" type="file" accept=".json,application/json" hidden>
  <p>Import checks every frame against a fresh run, including priority, bids, capacity and totals. Keep the exported key order and use the same strategies. The hash is a 32-bit FNV-1a fingerprint of the compact log.</p>
  <h3>Strategy roster</h3>${names.map(n=>`<div class="line"><b>${n}</b><span>${strategies[n].description}</span></div>`).join('')}</section></div>`;
}
function render() {
  stop();
  page=location.hash.slice(1);
  if(!['arena','replay','league','compare','developer'].includes(page)) page='arena';
  if(page!=='replay') comparison=null;
  document.body.className=page;
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+page));
  $('#app').innerHTML=page==='league'?leaguePage():page==='compare'?comparePage():page==='developer'?developer():arena(page==='replay');
  if($('#board')) draw();
  window.scrollTo(0,0);
}
const actions={
  switch:()=>{
    const {pair,k}=comparison;
    loadGame(pair[1-k],at,'replay',{pair,k:1-k});
  },
  start:()=>step(0),end:()=>step(60),next:()=>step(at+1),back:()=>step(at-1),play,
  new:()=>loadGame(duel($('#a').value,$('#b').value,parseSeed($('#seed').value)),page==='replay'?1:0,page),
  run:()=>{bestSeed=parseSeed($('#seed').value);render();},
  compare:()=>{
    const batch=[...new Set($('#seeds').value.split(',').map(parseSeed))];
    if(batch.length>12) throw Error('Use up to 12 comma-separated seeds.');
    x=$('#x').value;y=$('#y').value;seeds=batch;filter='All';render();
  },
  import:()=>$('#file').click(),
  export:()=>{
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([exportDuelLog(log)],{type:'application/json'}));
    link.download='duel-'+log.seed+'-'+hash+'.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),2000);
  }
};
$('#guide').onclick=()=>{if(timer)step(at);$('#rules').showModal();};
$('#app').onclick=e=>{
  const target=e.target.closest('button');
  if(!target)return;
  const {step:n,action,fix,diff,filter:f}=target.dataset;
  try {
    if (target.dataset.jump) {
      step(Number(target.dataset.jump));
      window.scrollTo(0,0);
    }
    if(n)step(+n);
    if(action)actions[action]();
    if(fix)loadGame(fixtureList[fix].game,60);
    if(diff){
      const [m,k,i]=diff.split(',').map(Number);
      const pair=view.matches[m].pair;
      loadGame(pair[k],i,'replay',x===y?null:{pair,k});
    }
    if(f){filter=f;render();}
  }catch(err){notice(err.message);}
};
$('#app').onchange=async e=>{
  const t=e.target;
  if (t.id==='reviewFilter') {
    decisionFilter=t.value;
    step(at);
  }
  if(t.id==='speed'){
    delay=Number(t.value);
    if(timer){stop();play();}
  }
  if(t.id==='recent'&&t.value!=='')loadGame(historyList[t.value],1);
  if(t.id==='file'&&t.files.length){
    try {
      if(t.files[0].size>1000000)throw Error();
      const g=importDuelLog(await t.files[0].text());
      loadGame(g,1);notice('Log verified. Replay loaded.');
    }catch{notice('Cannot verify this JSON. Check the file and bot versions.');}
    t.value='';
  }
};
window.addEventListener('keydown',e=>{
  if(!$('#board')||$('#rules').open||e.target.matches('input,select')||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key===' '&&e.target.matches('button'))return;
  const action={ArrowLeft:'back',ArrowRight:'next',Home:'start',End:'end',' ':'play'}[e.key];
  if(action){e.preventDefault();actions[action]();}
});
window.addEventListener('hashchange',render);
render();

