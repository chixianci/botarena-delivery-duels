// Run with node test.cjs. Exercise the same classic scripts as desktop Chrome.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
for (const file of ['bots','duel','analysis','review']) {
  vm.runInThisContext(fs.readFileSync(__dirname + '/game/' + file + '.js','utf8'));
}
const roster=Object.keys(strategies);
let count=0;
for(const seed of [...Array(32).keys(),317,712,2048,4294967295]) {
  const standings=league(seed);
  let net=0;
  for(const row of standings) {
    assert.equal(row.w+row.d+row.l,roster.length-1);
    assert.equal(row.points,row.w*3+row.d);
    assert.equal(row.total,row.fixtures.reduce((s,{game,k})=>s+game.score[k],0));
    net+=row.w-row.l;
  }
  assert.equal(net,0);
  for (const a of roster) for (const b of roster) {
    const g=duel(a,b,seed);
    count++;
    assert.equal(g.frames.length,60);
    assert.deepEqual(g,duel(a,b,seed));
    assert.deepEqual(g.score,duel(b,a,seed).score.reverse());
    assert.deepEqual(importDuelLog(exportDuelLog(g)),g);
    const totals=[0,0];
    let free;
    g.frames.forEach((f,i)=>{
      if (i%30===0) free=[24,24];
      assert.deepEqual(f.before,free);
      assert.equal(f.order,i%30+1);
      assert.equal(f.firstSeat,Math.floor(i/30));
      assert.equal(f.leg,1+f.firstSeat);
      assert.ok(f.size>=1 && f.size<=5 && f.ceiling>=8 && f.ceiling<=28);
      assert.equal(f.size,g.frames[i%30].size);
      assert.equal(f.ceiling,g.frames[i%30].ceiling);
      assert.equal(f.cost,f.size*3);
      const valid=[0,1].filter(k=>{
        const n=f.bids[k].bid;
        return Number.isInteger(n)&&n>f.cost&&n<=f.ceiling&&free[k]>=f.size;
      }).sort((k,j)=>f.bids[k].bid-f.bids[j].bid||(k===f.firstSeat?-1:1));
      const w=valid[0]??null;
      assert.equal(f.winner,w);
      assert.equal(f.profit,w===null?0:f.bids[w].bid-f.cost);
      if(w!==null){free[w]-=f.size;totals[w]+=f.profit;}
      assert.deepEqual(f.capacity,free);
      assert.deepEqual(f.score,totals);
    });
    assert.deepEqual(g.score,totals);
    const audit = reviewDuel(g,60);
    assert.equal(audit.open + audit.won[0] + audit.won[1],60);
    assert.equal(audit.ties,matchingFrames(g,'ties').length);
    assert.equal(audit.open,matchingFrames(g,'empty').length);
    assert.equal(audit.won[1],matchingFrames(g,'left').length);
    assert.equal(audit.won[0],matchingFrames(g,'right').length);
    assert.equal(matchingFrames(g,'swap').length % 2,0);
    assert.equal(audit.seatWins[0]+audit.seatWins[1],60-audit.open);
    for (const k of [0,1]) {
      const used = 48 - g.frames[29].capacity[k] - g.frames[59].capacity[k];
      assert.equal(audit.spent[k],used);
    }
    assert.equal(g.result,totals[0]===totals[1]?'Draw':totals[0]>totals[1]?a:b);
  }
}
const compare=compareVersions('Pace v1','Pace v2',[317,712,2048]);
assert.equal(compare.rivals.length,3);
assert.equal(compare.matches.length,9);
assert.equal(compare.totals[1]-compare.totals[0],compare.changes.reduce((n,c)=>n+c.delta,0));
for(const {pair:[a,b]} of compare.matches){
  assert.equal(a.seed,b.seed);
  assert.equal(a.players[1],b.players[1]);
}
assert.equal(compareVersions('Dash','Dash',[0]).changes.length,0);
const sample=duel('Pace v2','Dice',2048);
assert.equal(logHash(sample),'40BB7508');
assert.equal(sample.frames[9].rule,'Tie · seat 1 wins');
assert.equal(sample.frames[9].winner,0);
sample.frames[9].winner=1;
assert.throws(()=>importDuelLog(exportDuelLog(sample)));
for (const [value,reason] of [[null,'Passed'],[1.5,'Invalid integer'],[3,'At or below cost'],[4,'Valid'],[9,'Valid'],[10,'Above ceiling']]) {
  assert.equal(sealedBid({bid:()=>value},{capacity:1,size:1,cost:3,ceiling:9}).reason,reason);
}
assert.throws(()=>duel('Dash','Dice',-1));
assert.throws(()=>duel('Dash','Dice',2**32));
console.log(count+' duels, '+count*60+' decisions verified. Replay, league, comparison, bid validation and import checks passed.');
