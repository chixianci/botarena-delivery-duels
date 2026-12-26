// Compute a replay audit from the recorded decisions. All indices use the two-leg timeline.
function reviewDuel(game, cursor) {
  const seatWins = [0, 0];
  const discarded = [0, 0];
  const spent = [0, 0];
  const won = [0, 0];
  let open = 0;
  let ties = 0;
  for (const f of game.frames.slice(0, cursor)) {
    for (const k of [0, 1]) {
      if (f.bids[k].reason !== 'Valid') discarded[k]++;
    }
    if (f.winner === null) {
      open++;
      continue;
    }
    if (f.bids.every(b => b.reason === 'Valid') && f.bids[0].bid === f.bids[1].bid) {
      ties++;
    }
    seatWins[Number(f.firstSeat !== f.winner)]++;
    spent[f.winner] += f.size;
    won[f.winner]++;
  }
  return {seatWins, discarded, spent, won, open, ties};
}

function frameReason(frame, k) {
  const quote = frame.bids[k];
  switch (quote.reason) {
    case 'No space':
      return 'Needs ' + frame.size + ', has ' + frame.before[k];
    case 'No margin':
      return 'Ceiling ' + frame.ceiling + ' ≤ cost ' + frame.cost;
    case 'At or below cost':
      return quote.bid + ' ≤ cost ' + frame.cost;
    case 'Above ceiling':
      return quote.bid + ' > ceiling ' + frame.ceiling;
    case 'Passed':
      return 'Strategy passed';
    case 'Valid':
      if (frame.winner === k) return 'Won +' + frame.profit;
      if (quote.bid === frame.bids[1-k].bid) return 'Lost on seat priority';
      return 'Outbid by ' + (quote.bid - frame.bids[1-k].bid);
    default:
      return 'Invalid integer';
  }
}

function matchingFrames(game, mode) {
  return game.frames.map((f, i) => ({f, n:i+1})).filter(({f}) => {
    switch (mode) {
      case 'ties':
        return f.winner !== null && f.bids.every(b => b.reason === 'Valid')
          && f.bids[0].bid === f.bids[1].bid;
      case 'empty':
        return f.winner === null;
      case 'left':
        return f.winner === 1;
      case 'right':
        return f.winner === 0;
      case 'swap': {
        const other = game.frames[f.leg === 1 ? f.order + 29 : f.order - 1];
        return f.winner !== other.winner || f.profit !== other.profit;
      }
      default:
        return true;
    }
  });
}

function reviewTable(game, cursor, mode) {
  const rows = matchingFrames(game, mode);
  const body = rows.map(({f,n}) => {
    const cells = f.bids.map((offer, k) => {
      const amount = offer.bid === null ? 'Pass' : offer.bid;
      const shade = f.winner === k ? tag(k) : '';
      return '<td class="' + shade + '">' + amount + ' · ' + frameReason(f,k) + '</td>';
    }).join('');
    const where = f.leg + ' / ' + pad(f.order);
    const state = n === cursor ? 'solid' : '';
    const jump = '<button class="' + state + '" data-jump="' + n + '">' + where + ' ↗</button>';
    return '<tr><td>' + jump + '</td><td>' + f.size + ' · ' + f.ceiling +
      '</td>' + cells + '<td>' + f.score.join(' – ') + '</td></tr>';
  }).join('');
  const empty = '<tr><td colspan="5">No orders match this filter.</td></tr>';
  return '<div class="sheet"><table><thead><tr><th>Leg / Order</th><th>Units · Ceiling</th>' +
    game.players.map(name => '<th>' + name + '</th>').join('') +
    '<th>Score</th></tr></thead><tbody>' + (body || empty) + '</tbody></table></div>';
}

function reviewPanel(game, cursor, mode) {
  const info = reviewDuel(game, cursor);
  const choices = {
    all:'All orders',
    left:game.players[0] + ' lost',
    right:game.players[1] + ' lost',
    ties:'Equal valid bids',
    empty:'No winner',
    swap:'Different after seat swap'
  };
  const filters = Object.entries(choices).map(([key,label]) =>
    '<option value="' + key + '" ' + (mode === key ? 'selected' : '') + '>' + label + '</option>'
  ).join('');
  const summary = [
    ['Orders won', info.won],
    ['Units used', info.spent],
    ['Passes or invalid bids', info.discarded]
  ].map(([label, pair]) => '<div><small>' + label + '</small><h2>' +
    '<span class="lime">' + pair[0] + '</span> / <span class="blue">' + pair[1] + '</span></h2></div>'
  ).join('');
  return '<div class="audit"><h2>Through step ' + cursor + '</h2>' +
    '<p>Seat 1 won ' + info.seatWins[0] + ' orders, including ' + info.ties +
    ' tied bids. Seat 2 won ' + info.seatWins[1] + '. Unfilled orders · ' + info.open + '</p>' +
    '<div class="stats">' + summary + '</div>' +
    '<div class="line"><h2>Full decision log</h2>' +
    '<select id="reviewFilter" aria-label="Filter decisions">' + filters + '</select></div>' +
    reviewTable(game, cursor, mode) + '</div>';
}
