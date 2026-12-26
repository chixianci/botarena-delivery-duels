// An articulated courier badge for each strategy, drawn directly in its team colour.
function courier(name,flip=false) {
  const n=Object.keys(strategies).indexOf(name);
  const crown=[
    '<path d="M26 49 4 19l40 10 22 21M128 49l22-30-40 10-22 21"/>',
    '<path d="M50 35 44 6l27 14L86 4l20 19 17-8-3 25Z"/>',
    '<path d="M58 34 47 12m52 20 11-18"/><circle cx="46" cy="11" r="7"/><circle cx="111" cy="11" r="7"/>',
    '<path d="M78 38V11"/><circle cx="78" cy="11" r="7"/>',
    '<path d="M46 32 49 9h51l12 24Z"/><path stroke="#fff" d="M54 15h26"/>'
  ][n%5];
  const accessory=n===4?'<path d="M35 46 5 34l7 21 20 9M118 46l30-12-7 21-20 9"/>':'';
  return `<svg class="bot" viewBox="0 0 156 148" aria-hidden="true"><g transform="${flip?'translate(156) scale(-1 1)':''}" fill="currentColor" stroke="#0d1119" stroke-linejoin="round" stroke-width="5">
  <ellipse cx="78" cy="138" rx="53" ry="6" fill="#090b10" stroke="none" opacity=".5"/>
  <path fill="#505569" d="M48 88h57l11 42H40Z"/>
  <rect x="39" y="101" width="73" height="34" rx="12"/>
  <path d="M58 107h39l-7 20H65Z" fill="#1c2130"/><path d="m70 117 7-5 7 5-7 5Z" stroke="none"/>
  <rect x="16" y="98" width="26" height="33" rx="11" transform="rotate(12 29 114)"/>
  <rect x="112" y="98" width="26" height="33" rx="11" transform="rotate(-12 125 114)"/>
  ${crown}
  <rect x="10" y="52" width="134" height="34" rx="8" fill="#586074"/>
  <path d="M22 49Q25 24 52 23h50q24 0 30 26l3 32q0 22-25 24H46Q21 104 20 82Z"/>
  ${accessory}
  <path d="M26 78q8 21 31 21h48q22 0 28-21l-2 15-16 11H40L25 92Z" stroke="none" fill="#15192f" opacity=".35"/>
  <rect x="36" y="44" width="90" height="48" rx="${n===2?13:21}" fill="#171a27"/>
  <path d="M35 41Q42 29 57 30h27" fill="none" stroke="white" opacity=".72" stroke-linecap="round"/>
  <path d="M45 66q0-14 12-14h54" fill="none" stroke="#333a52" stroke-linecap="round"/>
  <g stroke="none">${n===2?'<circle cx="66" cy="69" r="8"/><circle cx="104" cy="69" r="8"/><circle cx="85" cy="79" r="4"/>':
  '<path d="M52 57l22 8v10l-19-5ZM114 57l-20 8v10l18-5Z"/>'}</g>
  <path stroke="#fff" d="M24 107h8m89 0h8" stroke-linecap="round"/></g></svg>`;
}
function parcel(size) {
  return `<svg width="100" viewBox="0 0 110 90" aria-hidden="true">
  <g stroke="#251d16" stroke-width="2.7" stroke-linejoin="round">
  <path fill="#ffc778" d="M13 23 53 5l44 17-41 20Z"/><path fill="#ed9e48" d="M13 23v43l43 20V42Z"/>
  <path fill="#b86a32" d="M56 42v44l41-21V22Z"/>
  <path fill="#ffe2af" d="m28 16 42 19v20l12-6V29L41 10Z"/>
  <path fill="#fff6e5" d="m20 41 25 11v18L20 59Z"/>
  <path d="M26 49v8m5-6v8m3-7v8m5-6v8"/>
  </g><text x="68" y="102" transform="skewY(-24)" font-size="21" fill="#fff0cf" font-weight="900">${size}</text></svg>`;
}
const iconPaths={
  play:'M6 4v16l14-8Z', pause:'M5 4h5v16H5zm9 0h5v16h-5z',
  back:'M4 5h2v14H4zm15 0L8 12l11 7Z', next:'M18 5h2v14h-2zM5 5l11 7-11 7Z',
  start:'M2 5h2v14H2zm10 0-8 7 8 7zm10 0-9 7 9 7Z',
  end:'M20 5h2v14h-2zM12 5l8 7-8 7zM2 5l9 7-9 7Z'
};
function icon(id){return `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${iconPaths[id]}"/></svg>`}
