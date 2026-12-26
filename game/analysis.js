function league(seed) {
  const names = Object.keys(strategies);
  const rows = names.map(name=>({name,w:0,d:0,l:0,points:0,total:0,fixtures:[]}));
  rows.forEach((r,i)=>rows.slice(i+1).forEach(s=>{
    const game = duel(r.name,s.name,seed);
    [r,s].forEach((team,k)=>{
      const diff = game.score[k]-game.score[1-k];
      team[diff>0?'w':diff<0?'l':'d']++;
      team.points += diff>0?3:diff===0?1:0;
      team.total += game.score[k];
      team.fixtures.push({game,k});
    });
  }));
  return rows.sort((a,b)=>b.points-a.points || b.total-a.total || names.indexOf(a.name)-names.indexOf(b.name));
}
function compareVersions(x,y,seeds) {
  const rivals = Object.keys(strategies).filter(n=>n!==x && n!==y).slice(0,3);
  const changes = [], matches = [];
  const totals = [0,0], wins = [0,0];
  for (const rival of rivals) for (const seed of seeds) {
    const pair = [duel(x,rival,seed),duel(y,rival,seed)];
    const match = {rival, seed, pair, index:matches.length, delta:pair[1].score[0]-pair[0].score[0]};
    matches.push(match);
    pair.forEach(({score},i)=>{
      totals[i] += score[0];
      if(score[0]>score[1]) wins[i]++;
    });
    pair[0].frames.forEach((a,i)=>{
      const b = pair[1].frames[i];
      if (a.winner!==b.winner || a.profit!==b.profit) {
        const gain = f=>f.winner===0?f.profit:0;
        changes.push({match,i,a,b,delta:gain(b)-gain(a)});
      }
    });
  }
  return {rivals, matches, changes, totals, wins};
}
