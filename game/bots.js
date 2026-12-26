// Bot API: a pure strategy receives only its own state. Return an integer or null.
const strategies = {};
function registerBot(name, description, bid) {
  if (!/^[A-Za-z][a-zA-Z0-9 -]{0,16}$/.test(name) || name in strategies) throw Error('Use a unique bot name');
  strategies[name] = { description, bid };
}
registerBot('Dash', 'Low bids for volume', ({cost, size}) => cost + size);
registerBot('Vault', 'Keep most of the margin', ({cost, ceiling}) =>
  cost + Math.ceil((ceiling - cost) * 0.82));
registerBot('Dice', 'Seeded spread', ({cost, ceiling, random}) =>
  cost + 1 + Math.floor(random * (ceiling - cost)));
registerBot('Pace v1', 'Fixed profit per unit', ({cost, size}) => cost + size * 2);
registerBot('Pace v2', 'Save space for richer orders', ({cost, size, ceiling, capacity, left}) => {
  const scarce = left > capacity;
  if (scarce && ceiling - cost < size * 3) return null;
  const share = scarce ? 0.56 : (left * 2 < capacity ? 0.18 : 0.37);
  return cost + Math.max(1, Math.floor((ceiling - cost) * share));
});
