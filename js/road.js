/* Joins the Bell Road collection (world.js) to the game's tables. Older ids stay exactly as they were, so saves keep working. */
'use strict';
const LEGACY_STAGE = STAGES.map(s => s.id), LEGACY_RECIPES = Object.fromEntries(STAGES.map(s => [s.id, s.recipes]));
const REGION = Object.fromEntries(WORLD.regions.map(r => [r.id, r])), TOOL = Object.fromEntries(WORLD.tools.map(([id, name, kind, region, effect]) => [id, { id, name, kind, region, effect }]));
Object.assign(CHAINS, WORLD.chains); Object.keys(CHAINS).filter(c => CHAINS[c].use).forEach(c => { const x = CHAINS[c]; delete CHAINS[c]; CHAINS[c] = x; });

/* Thirty restaurants in road order */
STAGES.length = 0;
WORLD.venues.forEach(v => STAGES.push({ ...v, place: REGION[v.region].name, recipes: [...(v.legacy ? LEGACY_RECIPES[v.legacy] : []), ...WORLD.recipes.filter(r => r[0] === v.id).map(r => r.slice(1))] }));
const VENUE = Object.fromEntries(STAGES.map((s, i) => [s.id, i]));
Object.keys(RECIPES).forEach(k => delete RECIPES[k]);
STAGES.forEach((s, si) => s.recipes.forEach((r, i) => RECIPES[r[0]] = { id: r[0], name: r[1], ware: r[2], needs: r[3], secs: r[4], tool: TOOL[r[5]] ? r[5] : null, method: r[6] || '', art: WORLD.creatures && r.length > 5 ? r[0] : 'dish_' + r[0], stage: si, order: i }));
const menuGoal = i => Math.min(8, STAGES[i].recipes.length);

/* Baskets: the old regional ones belong to one restaurant, the new ones to a whole region */
LEGACY_STAGE.forEach((old, i) => { delete GENS[old].stage; GENS[old].venue = Object.keys(VENUE).find(v => STAGES[VENUE[v]].legacy === old); });
Object.keys(WORLD.gens).forEach(k => GENS[k] = { ...WORLD.gens[k], out: Object.fromEntries(WORLD.gens[k].out.map(c => [c, 10])) });

/* Snacklings. The first twelve grow through three ages; Bell Road families change species. */
const LEGACY_HOME = ['fern', 'pier', 'dune', 'sky', 'frost', 'ridge'];
HELPERS.forEach(h => { h.region = LEGACY_HOME[h.home]; h.legacy = true; h.rarity = 'Common'; });
const CREATURES = {}; Object.entries(WORLD.creatures).forEach(([id, [name, family, age, next, rarity, region, element, skill, entry, habitat, height, weight, mood]]) => CREATURES[id] = { id, name, family, age, next, rarity, region, element, skill, entry, habitat, height, weight, mood });
{ const kinds = Object.keys(PERKS); let n = 0;
  Object.values(CREATURES).filter(c => c.age === 1).forEach(c => { const h = { id: c.id, name: c.name, region: c.region, rarity: c.rarity, about: c.entry, perk: kinds[n++ % kinds.length] }; HELPERS.push(h); HELPER[c.id] = h; }); }
const FAMILY = id => Object.values(CREATURES).filter(c => c.family === CREATURES[id].family);
const PERK_BOOST = { Legendary: 1.4, Mythical: 1.6 };
const RARE_ODDS = [1 / 64, 1 / 24]; /* first meeting, later meetings */

/* Travellers */
FOLK.length = 0;
const OLD_FOLK = { posy: 'posy_thimble', burdock: 'old_burdock', nell: 'nell_copperpot', maud: 'auntie_maud', grum: 'grumbold', isolde: 'isolde_fen', pim: 'pim_half', tansy: 'tansy_reed' };
WORLD.folk.forEach(([, id, name, job, home, mood, story, dish, pal, faces]) => FOLK.push({ id, name, job, home, mood, story, dish, pal, faces }));
const folkOf = id => FOLK.find(f => f.id === (OLD_FOLK[id] || id)) || FOLK[0];

/* Cards: six postcard sets, then one gallery for each region */
CARDS.forEach((x, s) => x[2] = x[1].map((n, c) => ({ id: `card_${s + 1}_${c + 1}`, name: n, rarity: 'Common' })));
WORLD.regions.forEach(r => { const k = WORLD.cards[r.id].map(([id, name, rarity, caption]) => ({ id, name, rarity, caption })); CARDS.push([r.name + ' gallery', k.map(x => x.name), k, r.id]); });
const CARD_ODDS = { Common: 10, Uncommon: 6, Rare: 3, Legendary: 1.2, Mythical: .6 };

/* Repairs get dearer as more restaurants are finished */
const repairCost = (done, i) => Math.round((200 + i * 90) * (1 + done * .55) / 10) * 10;
