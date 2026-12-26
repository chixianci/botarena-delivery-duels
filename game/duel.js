// Rebuild the whole log on import. Never run strategies or markup supplied by JSON.
function importDuelLog(text) {
  const {hash, log} = JSON.parse(text);
  const actual = duel(log.players[0], log.players[1], log.seed);
  if (hash !== logHash(actual) || JSON.stringify(actual) !== JSON.stringify(log))
    throw Error('Log differs from replay');
  return actual;
}
function exportDuelLog(log) {
  return JSON.stringify({hash: logHash(log), log}, null, 2);
}
function logHash(log) {
  let h = 2166136261;
  for (const c of JSON.stringify(log)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).padStart(8,'0').toUpperCase();
}
function stream(seed) {
  let x = seed;
  return () => {
    x = (x + 0x6d2b79f5) | 0;
    let t = Math.imul(x ^ x >>> 15, 1 | x);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function deliveryOrders(seed) {
  const draw = stream(seed);
  return Array.from({length:30}, (_, i) => ({
    order:i+1, size:1+Math.floor(draw()*5), ceiling:8+Math.floor(draw()*21)
  }));
}
function sealedBid(bot, state) {
  const {capacity, size, cost, ceiling} = state;
  if (capacity < size) return {bid:null, reason:'No space'};
  if (cost >= ceiling) return {bid:null, reason:'No margin'};
  const bid = bot.bid(Object.freeze(state));
  if (bid === null) return {bid, reason:'Passed'};
  if (!Number.isSafeInteger(bid)) return {bid:null, reason:'Invalid integer'};
  if (bid <= cost) return {bid, reason:'At or below cost'};
  if (bid > ceiling) return {bid, reason:'Above ceiling'};
  return {bid, reason:'Valid'};
}
function settle(bids, firstSeat) {
  const valid = bids.map(b => b.reason === 'Valid');
  if (!valid[0] && !valid[1]) return {winner:null, rule:'No valid bids'};
  if (!valid[0] || !valid[1]) return {winner:valid[0] ? 0 : 1, rule:'Only valid bid'};
  if (bids[0].bid === bids[1].bid) return {winner:firstSeat, rule:'Tie · seat 1 wins'};
  return {winner:bids[0].bid < bids[1].bid ? 0 : 1, rule:'Lower bid'};
}
function duel(a, b, seed) {
  const players = [a,b];
  if (!players.every(k=>typeof k === 'string' && Object.hasOwn(strategies,k))
    || !Number.isInteger(seed) || seed<0 || seed>4294967295) throw Error('Unknown bot or invalid seed');
  const orders = deliveryOrders(seed);
  const frames = [], score = [0,0];
  for (const firstSeat of [0,1]) {
    const capacity = [24,24];
    const draw = stream(seed ^ 0x5deece66);
    for (const {order,size,ceiling} of orders) {
      const cost = 3 * size;
      const random = draw();
      const bids = players.map((k,i)=>sealedBid(strategies[k], {
        order, size, cost, ceiling, capacity:capacity[i], left:31-order, random
      }));
      const {winner,rule} = settle(bids, firstSeat);
      const profit = winner === null ? 0 : bids[winner].bid - cost;
      const before = capacity.slice();
      if (winner !== null) {
        capacity[winner] -= size;
        score[winner] += profit;
      }
      frames.push({leg:firstSeat+1, order, size, cost, ceiling, firstSeat, bids, winner,
        rule, profit, before, capacity:capacity.slice(), score:score.slice()});
    }
  }
  return {version:1, seed, players, frames, score, result:score[0]===score[1] ? 'Draw' : players[Number(score[1]>score[0])]};
}
