/* Placeholder art, drawn in code. Every picture has an id that a painted file can replace. */
'use strict';
const artSrc = id => (window.ART_PACK || {})[id];
const pic = (id, fallback, cls = '') => artSrc(id)
  ? `<img class="pic ${cls}" src="${artSrc(id)}" alt="" draggable="false">` : fallback;
const emo = (e, cls = '') => `<span class="emo ${cls}">${e}</span>`;

const icon = {
  energy: () => pic('ui_energy', '<svg viewBox="0 0 24 24" class="ic"><path d="M14 1 4 14h7l-2 9 11-14h-7z" fill="#ffd34d" stroke="#8a5a00" stroke-width="1.4" stroke-linejoin="round"/></svg>'),
  coins: () => pic('ui_coin', '<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="10" fill="#f2b632" stroke="#8a5a00" stroke-width="1.4"/><path d="M8 7v4a4 4 0 0 0 8 0V7M12 15v3" fill="none" stroke="#8a5a00" stroke-width="1.8" stroke-linecap="round"/></svg>'),
  gems: () => pic('ui_gem', '<svg viewBox="0 0 24 24" class="ic"><path d="M7 3h10l5 7-10 12L2 10z" fill="#e2557f" stroke="#7d1f44" stroke-width="1.4" stroke-linejoin="round"/><path d="M2 10h20M9 10l3 12 3-12-3-7z" fill="none" stroke="#ffd0de" stroke-width="1"/></svg>'),
  tickets: () => pic('ui_ticket', '<svg viewBox="0 0 24 24" class="ic"><path d="M2 6h20v4a2 2 0 0 0 0 4v4H2v-4a2 2 0 0 0 0-4z" fill="#7cc0ae" stroke="#22594c" stroke-width="1.4"/><path d="m8 9 4 3-4 3zm5 0 4 3-4 3z" fill="#22594c"/></svg>'),
  thread: () => pic('ui_thread', '<svg viewBox="0 0 24 24" class="ic"><path d="M6 3h12v3H6zM6 18h12v3H6z" fill="#8a5b3a"/><path d="M7 6h10v12H7z" fill="#c95d7c"/><path d="m7 9 10-2M7 12l10-2M7 15l10-2" stroke="#7d2545" stroke-width="1"/></svg>'),
  chest: () => pic('ui_chest', '<svg viewBox="0 0 24 24" class="ic"><path d="M3 11V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v3z" fill="#b9713c" stroke="#532c12" stroke-width="1.3"/><path d="M3 11h18v10H3z" fill="#9a5a2c" stroke="#532c12" stroke-width="1.3"/><rect x="10" y="9" width="4" height="6" rx="1" fill="#ffd34d" stroke="#532c12"/></svg>'),
  pack: () => pic('ui_pack', '<svg viewBox="0 0 24 24" class="ic"><rect x="3" y="5" width="18" height="14" rx="2" fill="#f5e6c4" stroke="#6b4a2a" stroke-width="1.4"/><path d="m3 7 9 7 9-7" fill="none" stroke="#6b4a2a" stroke-width="1.4"/><circle cx="12" cy="14" r="3" fill="#b53a4c"/></svg>'),
  part: () => pic('ui_part', '<svg viewBox="0 0 24 24" class="ic"><path d="M4 10h16l-2 11H6z" fill="#c98d4a" stroke="#5a3513" stroke-width="1.4"/><path d="M6 10a6 6 0 0 1 12 0M8 13v5m4-5v5m4-5v5" fill="none" stroke="#5a3513" stroke-width="1.4"/></svg>'),
  egg: () => pic('ui_egg', eggSVG(3).replace('class="pic"', 'class="ic"')),
  hammer: () => pic('ui_hammer', '<svg viewBox="0 0 24 24" class="ic"><path d="M11 9 3 18l3 3 8-9z" fill="#b9713c" stroke="#4d2a12" stroke-width="1.2"/><path d="m9 6 6-4 7 7-3 3-3-2-3 3-4-4z" fill="#c5ced2" stroke="#3a4650" stroke-width="1.2" stroke-linejoin="round"/></svg>'),
};

/* ---------- cookware ---------- */
function wareSVG(k) {
  const s = {
    pot: '<path d="M18 40h64v26a20 20 0 0 1-20 20H38a20 20 0 0 1-20-20z" fill="#4c5a78"/><path d="M18 40h64v8H18z" fill="#6c7da0"/><path d="M10 46h10v10H10zM80 46h10v10H80z" fill="#35405a"/><ellipse cx="50" cy="40" rx="33" ry="8" fill="#2e374d"/><ellipse cx="50" cy="41" rx="27" ry="5" fill="#d98a4a"/>',
    oven: '<path d="M10 88V54a40 38 0 0 1 80 0v34z" fill="#c4714a"/><path d="M10 88V78h80v10z" fill="#8d4a2d"/><path d="M28 78V60a22 20 0 0 1 44 0v18z" fill="#3a1c14"/><path d="M38 78c-4-10 6-12 6-20 8 5 6 9 9 12 1-3 3-4 3-7 7 6 7 11 4 15z" fill="#ffb03a"/><rect x="60" y="6" width="14" height="18" rx="2" fill="#a55b3a"/>',
    press: '<rect x="20" y="80" width="60" height="9" rx="3" fill="#6b4328"/><path d="M26 42h48l-5 38H31z" fill="#e9d2a2"/><path d="M29 60h42l-2 20H31z" fill="#d95d6b"/><path d="M26 50h48M28 66h44" stroke="#8d6236" stroke-width="4"/><rect x="46" y="12" width="8" height="30" fill="#7d8b97"/><rect x="26" y="9" width="48" height="8" rx="4" fill="#59646f"/><rect x="33" y="36" width="34" height="8" rx="3" fill="#8d6236"/>',
    grill: '<path d="M12 48h76a38 30 0 0 1-76 0z" fill="#46424c"/><path d="M30 72 22 92M70 72l8 20M50 77v13" stroke="#2c2930" stroke-width="6" stroke-linecap="round"/><path d="M22 47c0-12 9-12 8-24 9 6 8 12 11 17 2-6 6-9 5-17 11 8 9 15 12 18 2-4 4-6 4-11 9 8 9 13 8 17z" fill="#ff8f36"/><path d="M10 47h80" stroke="#8b8794" stroke-width="5" stroke-linecap="round"/><path d="M24 47v5M37 47v5M50 47v5M63 47v5M76 47v5" stroke="#8b8794" stroke-width="3"/>',
  }[k];
  return pic('ware_' + k, `<svg viewBox="0 0 100 100" class="pic">${s}</svg>`);
}

/* ---------- customers: busts of travelling animal folk ---------- */
function folkSVG(f) {
  if (artSrc('folk_' + f.id)) return pic('folk_' + f.id, '');
  const {kind, fur, belly, cloth, hat, specs} = f, ink = '#2c2230';
  const ear = {
    hare: `<path d="M34 34C22 12 24 0 31 0s13 14 13 32zM66 34C78 14 84 8 78 3S58 14 56 32z" fill="${fur}"/><path d="M36 28c-6-12-6-20-4-22s8 10 8 22z" fill="${belly}"/>`,
    fox: `<path d="M24 42 22 10l24 18zM76 42l2-32-24 18z" fill="${fur}"/><path d="m28 30-2-13 11 9zm44 0 2-13-11 9z" fill="${ink}"/>`,
    mouse: `<circle cx="24" cy="26" r="17" fill="${fur}"/><circle cx="76" cy="26" r="17" fill="${fur}"/><circle cx="24" cy="27" r="10" fill="#e3a9a9"/><circle cx="76" cy="27" r="10" fill="#e3a9a9"/>`,
    badger: `<circle cx="28" cy="26" r="9" fill="${fur}"/><circle cx="72" cy="26" r="9" fill="${fur}"/>`,
    otter: `<circle cx="25" cy="34" r="7" fill="${fur}"/><circle cx="75" cy="34" r="7" fill="${fur}"/>`,
    bear: `<circle cx="27" cy="24" r="12" fill="${fur}"/><circle cx="73" cy="24" r="12" fill="${fur}"/><circle cx="27" cy="25" r="6" fill="${belly}"/><circle cx="73" cy="25" r="6" fill="${belly}"/>`,
    frog: `<circle cx="32" cy="26" r="13" fill="${fur}"/><circle cx="68" cy="26" r="13" fill="${fur}"/>`,
    owl: `<path d="m24 34-4-24 24 14zM76 34l4-24-24 14z" fill="${fur}"/>`,
    mole: '',
    goat: `<path d="M34 26C20 20 16 8 22 2c2 10 10 12 18 18zM66 26C80 20 84 8 78 2c-2 10-10 12-18 18z" fill="#a08a6c"/><path d="M22 44 4 36l6 16zM78 44l18-8-6 16z" fill="${fur}"/>`,
  }[kind];
  const eyes = kind === 'frog'
    ? `<circle cx="32" cy="25" r="8" fill="#fff"/><circle cx="68" cy="25" r="8" fill="#fff"/><circle cx="33" cy="26" r="4.5" fill="${ink}"/><circle cx="67" cy="26" r="4.5" fill="${ink}"/>`
    : kind === 'owl'
    ? `<circle cx="37" cy="42" r="13" fill="${belly}"/><circle cx="63" cy="42" r="13" fill="${belly}"/><circle cx="38" cy="42" r="6" fill="${ink}"/><circle cx="62" cy="42" r="6" fill="${ink}"/>`
    : kind === 'mole' ? `<path d="M34 42q4-5 8 0M58 42q4-5 8 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : `<circle cx="37" cy="42" r="4.6" fill="${ink}"/><circle cx="63" cy="42" r="4.6" fill="${ink}"/><circle cx="38.4" cy="40.4" r="1.5" fill="#fff"/><circle cx="64.4" cy="40.4" r="1.5" fill="#fff"/>`;
  const face = {
    badger: `<path d="M42 22h16l4 36H38z" fill="${belly}"/><path d="M22 48q6 18 28 18t28-18q-8 8-16 6l-12 4-12-4q-8 2-16-6z" fill="${belly}"/><ellipse cx="50" cy="55" rx="6" ry="4.4" fill="${ink}"/>`,
    fox: `<path d="M20 46q14 0 30 20 16-20 30-20-4 22-30 26-26-4-30-26z" fill="${belly}"/><ellipse cx="50" cy="60" rx="5" ry="4" fill="${ink}"/>`,
    owl: `<path d="m50 46 7 8-7 11-7-11z" fill="#e3a23b"/>`,
    frog: `<path d="M30 54q20 14 40 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="66" rx="22" ry="6" fill="${belly}"/>`,
    mole: `<ellipse cx="50" cy="56" rx="17" ry="12" fill="${belly}"/><ellipse cx="50" cy="50" rx="9" ry="6.5" fill="#e8798a"/>`,
    goat: `<ellipse cx="50" cy="56" rx="14" ry="12" fill="${belly}"/><path d="M45 53h10l-5 5z" fill="${ink}"/><path d="M44 66h12l-6 14z" fill="${belly}"/>`,
  }[kind] || `<ellipse cx="50" cy="56" rx="15" ry="11" fill="${belly}"/><ellipse cx="50" cy="51" rx="5" ry="3.8" fill="${ink}"/><path d="M50 54v4m-6 2q6 5 12 0" stroke="${ink}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const top = {
    none: '', cap: `<path d="M26 28a24 17 0 0 1 48 0z" fill="${cloth}"/><path d="M58 27h26q-4 7-18 5z" fill="${cloth}"/><path d="M26 28h48" stroke="${ink}" stroke-opacity=".35" stroke-width="3"/>`,
    scarf: `<path d="M24 74q26 14 52 0v12q-26 12-52 0z" fill="#f0c25a"/><path d="M62 80h13l4 18H66z" fill="#d9a53d"/>`,
    souwester: `<path d="M26 28a24 20 0 0 1 48 0l12 7H14z" fill="${cloth}"/>`,
    bonnet: `<path d="M20 38a30 27 0 0 1 60 0q-30-18-60 0z" fill="${cloth}"/><circle cx="74" cy="22" r="6" fill="#f4dcb0"/>`,
    straw: `<ellipse cx="50" cy="15" rx="36" ry="6" fill="#dcb25e"/><path d="M34 14a16 13 0 0 1 32 0z" fill="#e9c676"/><path d="M34 13h32" stroke="${cloth}" stroke-width="4"/>`,
  }[hat];
  const sp = specs ? `<g fill="none" stroke="#d6a840" stroke-width="2.4"><circle cx="37" cy="42" r="9"/><circle cx="63" cy="42" r="9"/><path d="M46 41q4-3 8 0"/></g>` : '';
  return `<svg viewBox="0 0 100 100" class="pic"><path d="M10 100q2-28 40-28t40 28z" fill="${cloth}"/><path d="m38 74 12 13 12-13z" fill="#fff" fill-opacity=".75"/>${hat === 'straw' ? '' : ear}<ellipse cx="50" cy="46" rx="31" ry="27" fill="${fur}"/>${hat === 'straw' ? ear : ''}${face}${eyes}${sp}${top}</svg>`;
}

/* ---------- restaurant scenes: eight upgrades, each a visible layer ---------- */
function sceneSVG(stage, done) {
  const S = STAGES[stage], id = S.id, has = k => done.includes(k);
  if (artSrc(`scene_${id}_base`)) {
    return `<div class="scene-stack"><img src="${artSrc(`scene_${id}_base`)}" alt="">${RENOS.filter(r => has(r[0]) && artSrc(`scene_${id}_${r[0]}`)).map(r => `<img src="${artSrc(`scene_${id}_${r[0]}`)}" alt="">`).join('')}</div>`;
  }
  const P = {
    moss: {g:'#58793f', g2:'#3f5f34', wall:'#d9bd8b', roof:'#6b8f3f', trim:'#6a4527', leaf:'#86ad4e'},
    pier: {g:'#a07a52', g2:'#7a5836', wall:'#e8e2d0', roof:'#2f6076', trim:'#8d3f34', leaf:'#5da08c'},
    dune: {g:'#dca35a', g2:'#b97a3a', wall:'#e6b27c', roof:'#a9492f', trim:'#2f7c7c', leaf:'#6f9156'},
    cloud:{g:'#93bf84', g2:'#6b9b70', wall:'#fbeee6', roof:'#9a5f92', trim:'#c2566f', leaf:'#f0a3b8'},
    frost:{g:'#eaf3f5', g2:'#bcd4de', wall:'#7e6a60', roof:'#f4fafb', trim:'#b0413e', leaf:'#4c7f6d'},
    ember:{g:'#4b3a42', g2:'#2f242c', wall:'#8c6a62', roof:'#33262e', trim:'#e9823c', leaf:'#b65f34'},
  }[id];
  const back = {
    moss: '<g fill="#1f4a3c" opacity=".75"><path d="m20 215 34-120 34 120zM70 215l28-90 30 90zM300 215l34-130 36 130zM340 215l28-96 34 96z"/></g><g fill="#2c6048"><circle cx="150" cy="70" r="46"/><circle cx="255" cy="66" r="50"/><circle cx="205" cy="42" r="48"/></g>',
    pier: '<path d="M0 150h400v90H0z" fill="#1f5f78"/><path d="M0 168q25-8 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0M0 190q25-8 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0" stroke="#7fc0cc" stroke-width="3" fill="none" opacity=".6"/><path d="M344 150V84h22v66z" fill="#f4efe2"/><path d="M344 104h22v14h-22z" fill="#b5463a"/><path d="M340 84h30l-15-20z" fill="#b5463a"/>',
    dune: '<circle cx="320" cy="60" r="28" fill="#fff0bd"/><path d="M0 180q90-70 190-14t210-24v90H0z" fill="#d38b46"/><path d="M0 206q120-50 230-10t170-20v60H0z" fill="#e2a65c"/>',
    cloud: '<g fill="#fff" opacity=".85"><ellipse cx="70" cy="76" rx="50" ry="18"/><ellipse cx="96" cy="62" rx="30" ry="20"/><ellipse cx="330" cy="102" rx="56" ry="18"/><ellipse cx="312" cy="86" rx="28" ry="20"/></g><path d="M0 200q100-50 200-22t200-8v60H0z" fill="#7fae86"/>',
    frost: '<path d="M0 210 80 70l50 80 60-100 80 120 50-70 80 110z" fill="#8fb0c8"/><path d="m80 70 22 35-20-6-22 8zM190 50l26 39-24-7-26 9z" fill="#fff"/><g fill="#fff"><circle cx="40" cy="40" r="3"/><circle cx="130" cy="30" r="2.5"/><circle cx="260" cy="44" r="3"/><circle cx="350" cy="66" r="3"/><circle cx="300" cy="24" r="2"/></g>',
    ember: '<path d="M40 215 160 60h70l130 155z" fill="#2a1a28"/><path d="M160 60h70l-14 16-18-8-20 10z" fill="#ff9a42"/><path d="m196 70 8 40-12 34 14 40" stroke="#ff7a2e" stroke-width="6" fill="none"/><g fill="#ffcf73"><circle cx="150" cy="40" r="3"/><circle cx="236" cy="28" r="3"/><circle cx="206" cy="20" r="2"/></g>',
  }[id];
  const roofs = {
    moss: '<path d="M88 132q14-66 112-70 98 4 112 70z"/>', pier: '<path d="M82 134q8-54 40-62h156q32 8 40 62z"/>',
    dune: '<path d="M96 134h208v-16h-24a34 34 0 0 0-68 0h-24a34 34 0 0 0-68 0H96z"/>', cloud: '<path d="M86 134 140 88h28l32-50 32 50h28l54 46z"/>',
    frost: '<path d="M76 142 200 44l124 98-18 4H94z"/>', ember: '<path d="M88 134l24-44h134V48h30v42h12l24 44z"/>',
  }[id];
  const w = (x, on) => on
    ? `<rect x="${x}" y="152" width="36" height="34" rx="${id === 'dune' ? 18 : 4}" fill="#ffd979" stroke="${P.trim}" stroke-width="5"/><path d="M${x + 18} 152v34M${x} 169h36" stroke="${P.trim}" stroke-width="3"/>`
    : `<rect x="${x}" y="152" width="36" height="34" fill="#2b2429"/><path d="m${x - 3} 158 42 8M${x - 3} 180l42-10" stroke="#8a7258" stroke-width="7"/>`;
  const table = x => `<ellipse cx="${x}" cy="252" rx="26" ry="8" fill="${P.trim}"/><path d="M${x} 254v24" stroke="#4a3022" stroke-width="6"/><path d="M${x - 26} 252a26 8 0 0 1 52 0l-4 10q-22 8-44 0z" fill="#fff6e4"/><circle cx="${x - 6}" cy="250" r="5" fill="#d9734d"/><rect x="${x + 5}" y="242" width="7" height="9" rx="2" fill="#5fa3a0"/>`;
  const bush = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${P.leaf}"/><circle cx="${x + r}" cy="${y + 4}" r="${r * .8}" fill="${P.leaf}"/><circle cx="${x + r * .4}" cy="${y - 2}" r="3" fill="#fff3c4"/><circle cx="${x + r * 1.2}" cy="${y + 4}" r="3" fill="#f3728a"/>`;
  return `<svg viewBox="0 0 400 300" class="scene" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sk${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${S.sky[0]}"/><stop offset="1" stop-color="${S.sky[1]}"/></linearGradient></defs>
  <rect width="400" height="300" fill="url(#sk${id})"/>${back}<path d="M0 214q200-22 400 0v86H0z" fill="${P.g}"/><path d="M0 262q200-16 400 0v38H0z" fill="${P.g2}"/>
  ${has('path') ? '<path d="M184 222h32l46 78H138z" fill="#e6d2a8"/><g fill="#b99c70"><ellipse cx="198" cy="238" rx="11" ry="4"/><ellipse cx="208" cy="256" rx="14" ry="5"/><ellipse cx="190" cy="276" rx="16" ry="6"/></g>' : '<g fill="#7b6b55"><circle cx="176" cy="250" r="9"/><circle cx="214" cy="262" r="12"/><circle cx="194" cy="276" r="7"/><path d="m220 240 40 12-4 7-38-12z"/></g>'}
  <path d="M100 132h200v92H100z" fill="${has('walls') ? P.wall : '#80776c'}"/>${has('walls') ? `<path d="M100 214h200v10H100z" fill="${P.trim}"/><path d="M100 132h7v92h-7zM293 132h7v92h-7z" fill="${P.trim}"/>` : '<path d="m120 140 14 22-8 12 12 20M270 136l-12 26 10 14" stroke="#4c453d" stroke-width="4" fill="none"/>'}
  ${has('roof') ? `<g fill="${P.roof}" stroke="${P.trim}" stroke-width="5" stroke-linejoin="round">${roofs}</g>` : '<path d="m92 134 40-40 30 26 36-44 28 38 34-20 48 40z" fill="#5a5049"/><path d="m140 118 20-6M230 108l24 14" stroke="#2f2925" stroke-width="7"/>'}
  ${w(122, has('windows'))}${w(242, has('windows'))}
  ${has('door') ? `<path d="M180 224v-46a20 20 0 0 1 40 0v46z" fill="${P.trim}"/><path d="M186 222v-42a14 14 0 0 1 28 0v42z" fill="#fff" opacity=".18"/><circle cx="212" cy="200" r="3.4" fill="#ffd34d"/>` : '<path d="M180 224v-46a20 20 0 0 1 40 0v46z" fill="#221b1f"/><path d="m176 196 50 12" stroke="#8a7258" stroke-width="8"/>'}
  ${has('garden') ? bush(66, 226, 18) + bush(306, 226, 18) + bush(26, 270, 15) + bush(356, 272, 15) : ''}
  ${has('tables') ? table(96) + table(306) : ''}
  ${has('lights') ? `<path d="M0 74q100 60 200 40T400 66" stroke="#2c2230" stroke-width="2.5" fill="none"/>${[[40, 93], [92, 112], [146, 120], [254, 107], [308, 93], [360, 78]].map(([x, y], i) => `<circle cx="${x}" cy="${y + 12}" r="17" fill="#ffd979" opacity=".28"/><rect x="${x - 7}" y="${y + 2}" width="14" height="19" rx="6" fill="${['#ffb14a', '#f2745c', '#ffe08a'][i % 3]}"/>`).join('')}` : ''}</svg>`;
}
