/* Lanternspoon: all game content and tuning numbers live here. */
'use strict';
const COLS = 9, ROWS = 9, CELLS = COLS * ROWS;

const TUNE = {
  energyMax: 400, energySecs: 50, startCoins: 150, startGems: 60,
  storageStart: 14, storageMax: 28,
  feverMins: 30, feverRestMins: 90,
};

/* Merge chains. Each step is [name, placeholder emoji]. Value doubles per step. */
const CHAINS = {
  veg:   {name:'Vegetables', tint:'#cfe3a8', items:[['Pea sprout','🌱'],['Carrot','🥕'],['Onion','🧅'],['Sweetcorn','🌽'],['Aubergine','🍆'],['Broccoli crown','🥦'],['Festival pumpkin','🎃']]},
  herb:  {name:'Seasonings', tint:'#bfe0c4', items:[['Loose leaf','🍃'],['Thyme sprig','🌿'],['Garlic','🧄'],['Ember chilli','🌶️'],['Cap mushroom','🍄'],['Salt cellar','🧂']]},
  grain: {name:'Dry goods', tint:'#f1dca4', items:[['Wheat ear','🌾'],['Rice bowl','🍚'],['Farm loaf','🍞'],['Long loaf','🥖'],['Croissant','🥐'],['Salt pretzel','🥨']]},
  sweet: {name:'Sweet treats', tint:'#f6cddc', items:[['Boiled sweet','🍬'],['Oat cookie','🍪'],['Ring doughnut','🍩'],['Berry cupcake','🧁'],['Set custard','🍮'],['Party cake','🎂']]},
  dairy: {name:'Dairy', tint:'#f7edcf', items:[['Milk','🥛'],['Egg','🥚'],['Butter','🧈'],['Wheel cheese','🧀'],['Clotted cream','🍨']]},
  brew:  {name:'Coffee and tea', tint:'#e3cbb2', items:[['Green tea','🍵'],['Black coffee','☕'],['Milk tea','🧋'],['Gourd infusion','🧉'],['Honey cordial','🍯']]},
  fruit: {name:'Fruit', tint:'#f8c4b6', items:[['Cherries','🍒'],['Strawberry','🍓'],['Apple','🍎'],['Pear','🍐'],['Grapes','🍇'],['Pineapple','🍍'],['Mango','🥭']]},
  meat:  {name:'Meat and poultry', tint:'#efb9a7', items:[['Bacon','🥓'],['Sausage','🌭'],['Drumstick','🍗'],['Smoked rib','🍖'],['Prime steak','🥩']]},
  fish:  {name:'Fish and shellfish', tint:'#b9dbe6', items:[['Cockle','🐚'],['Shrimp','🦐'],['River fish','🐟'],['Squid','🦑'],['Crab','🦀'],['Lobster','🦞']]},
  wild:  {name:'Wild berries', tint:'#d9cdf0', items:[['Dewdrop berry','🫐'],['Bellberry','🫐'],['Stripeberry','🫐'],['Clusterberry','🫐'],['Moonberry','🫐'],['Starheart berry','🫐']]},
  moss:  {name:'Woodland keepsakes', tint:'#c9d6a4', items:[['Acorn','🌰'],['Fallen leaves','🍂'],['Pine cutting','🌲'],['Beeswax candle','🕯️'],['Paper lantern','🏮']]},
  pier:  {name:'Harbour finds', tint:'#aed3dd', items:[['Net twine','🧵'],['Brass bell','🔔'],['Anchor','⚓'],['Compass','🧭'],['Model sloop','⛵']]},
  dune:  {name:'Kiln wares', tint:'#f0cf9b', items:[['Clay brick','🧱'],['Glazed bowl','🥣'],['Tall jar','🏺'],['Oil lamp','🪔'],['Sun dish','🔆']]},
  cloud: {name:'Sky charms', tint:'#cfd6f3', items:[['Raindrop','💧'],['Wind chime','🎐'],['Kite','🪁'],['Balloon','🎈'],['Bottled rainbow','🌈']]},
  frost: {name:'Frost glass', tint:'#c9e7ee', items:[['Snowflake','❄️'],['Ice block','🧊'],['Sleigh bell','🛷'],['Glass orb','🔮'],['Frozen star','🌟']]},
  ember: {name:'Forge stones', tint:'#eeb59b', items:[['Coal','🌑'],['Hot spring','♨️'],['Live flame','🔥'],['Falling spark','☄️'],['Tiny volcano','🌋']]},
  /* helpers: tap twice to use */
  en: {name:'Energy', tint:'#fff0a8', use:[5,12,28,65], items:[['Spark','⚡'],['Double spark','⚡'],['Storm jar','⚡'],['Thunder crock','⚡']]},
  egg: {name:'Eggs', tint:'#fbe6ee', use:[0,0,0,0], items:[['Speckled egg','🥚'],['Banded egg','🥚'],['Heart egg','🥚'],['Stirring egg','🥚']]},
  co: {name:'Coins', tint:'#ffe08a', use:[15,40,95,220], items:[['Loose change','🪙'],['Coin stack','🪙'],['Coin pouch','💰'],['Strongbox','💰']]},
};
const FOOD = ['veg','herb','grain','sweet','dairy','brew','fruit','meat','fish','wild'];

/* Generators. Two alike merge into a better one. Steps 1 and 2 are parts and cannot make food yet. */
const GENS = {
  garden:  {name:'Garden basket',  icon:'🧺', day:1,  out:{veg:65,herb:35}},
  pantry:  {name:'Pantry cart',    icon:'🛒', day:2,  out:{grain:60,sweet:40}},
  dairy:   {name:'Dairy churn',    icon:'🐄', day:4,  out:{dairy:55,brew:45}},
  bramble: {name:'Bramble patch', icon:'🌿', day:5, out:{wild:100}},
  orchard: {name:'Orchard tree',   icon:'🌳', day:7,  out:{fruit:100}},
  smoke:   {name:'Smokehouse',     icon:'🏕️', day:10, out:{meat:100}},
  tide:    {name:'Tide net',       icon:'🎣', day:13, out:{fish:100}},
  moss:    {name:'Hollow stump',   icon:'🍁', stage:0, out:{moss:100}},
  pier:    {name:'Salvage buoy',   icon:'🚤', stage:1, out:{pier:100}},
  dune:    {name:'Clay kiln',      icon:'🐫', stage:2, out:{dune:100}},
  cloud:   {name:'Cloud catcher',  icon:'☁️', stage:3, out:{cloud:100}},
  frost:   {name:'Ice grotto',     icon:'🏔️', stage:4, out:{frost:100}},
  ember:   {name:'Ember forge',    icon:'⚒️', stage:5, out:{ember:100}},
};
const GEN_MAX = 8, GEN_MIN = 3;

const WARES = {
  pot:   {name:'Stew pot',  day:2,  verb:'Simmering'},
  oven:  {name:'Clay oven', day:4,  verb:'Baking'},
  press: {name:'Fruit press', day:7, verb:'Pressing'},
  grill: {name:'Fire grill', day:10, verb:'Grilling'},
};

/* Six restaurants. Recipe: [id, name, emoji, cookware, [[chain, step], ...], seconds] */
const STAGES = [
 {id:'moss', name:'The Mossy Ladle', place:'Fernhollow Wood', blurb:'A soup house under an old oak.', sky:['#2f5d50','#9cc08b'], recipes:[
  ['m1','Carrot broth','🍲','pot',[['veg',2],['herb',1]],15],
  ['m2','Thyme porridge','🥣','pot',[['grain',2],['herb',2]],20],
  ['m3','Buttered loaf','🍞','oven',[['grain',3],['dairy',3]],30],
  ['m4','Acorn cookies','🍪','oven',[['sweet',2],['moss',1]],30],
  ['m5','Onion and cheese pie','🥧','oven',[['veg',3],['dairy',4]],45],
  ['m6','Hedge berry juice','🧃','press',[['fruit',2],['fruit',1]],20],
  ['m7','Mushroom stew','🥘','pot',[['herb',5],['veg',3]],60],
  ['m8','Lantern pumpkin feast','🎃','oven',[['veg',6],['herb',3],['moss',3]],90]]},
 {id:'pier', name:'The Salted Oar', place:'Gullwater Pier', blurb:'A ferry hull turned upside down, with a stove in it.', sky:['#2b6f8a','#f3c9a0'], recipes:[
  ['p1','Cockle chowder','🍲','pot',[['fish',1],['dairy',1],['veg',2]],30],
  ['p2','Grilled shrimp','🍤','grill',[['fish',2],['herb',3]],30],
  ['p3','Harbour fish roll','🥪','grill',[['fish',3],['grain',3]],40],
  ['p4','Pear fizz','🥂','press',[['fruit',4],['herb',1]],30],
  ['p5','Squid rice','🍛','pot',[['fish',4],['grain',2]],60],
  ['p6','Captain\u2019s biscuit','🍘','oven',[['grain',4],['pier',2]],50],
  ['p7','Chilli crab','🦀','grill',[['fish',5],['herb',4]],80],
  ['p8','Lighthouse platter','🍱','oven',[['fish',5],['veg',4],['pier',3]],110]]},
 {id:'dune', name:'The Ninth Kiln', place:'Amber Dunes', blurb:'A bakery the wind buries twice a year.', sky:['#a4502f','#f6c877'], recipes:[
  ['d1','Kiln flatbread','🫓','oven',[['grain',1],['herb',3]],30],
  ['d2','Spiced skewers','🍢','grill',[['meat',2],['herb',4]],40],
  ['d3','Mango cooler','🥤','press',[['fruit',6],['dairy',1]],45],
  ['d4','Clay pot lentils','🥘','pot',[['veg',4],['herb',4],['dune',1]],60],
  ['d5','Honey twists','🥨','oven',[['grain',5],['brew',5]],70],
  ['d6','Stuffed aubergine','🍆','oven',[['veg',5],['dairy',4]],75],
  ['d7','Drumstick rice','🍛','pot',[['meat',3],['grain',2]],80],
  ['d8','Caravan banquet','🍽️','grill',[['meat',4],['veg',5],['dune',3]],120]]},
 {id:'cloud', name:'The Drifting Plum', place:'Highbough Orchard', blurb:'A dessert parlour moored to a hilltop.', sky:['#5a6fb0','#f5cfdc'], recipes:[
  ['c1','Strawberry whip','🍧','press',[['fruit',2],['dairy',1]],40],
  ['c2','Apple turnover','🥟','oven',[['fruit',3],['grain',3]],50],
  ['c3','Cloud pancakes','🥞','grill',[['grain',2],['dairy',2]],50],
  ['c4','Milk tea pudding','🍮','pot',[['brew',3],['dairy',5]],70],
  ['c5','Chime waffles','🧇','grill',[['grain',4],['cloud',2]],70],
  ['c6','Pineapple sundae','🍨','press',[['fruit',6],['dairy',5]],80],
  ['c7','Orchard tart','🥧','oven',[['fruit',5],['sweet',5]],100],
  ['c8','Rainbow layer cake','🍰','oven',[['sweet',5],['dairy',5],['cloud',4]],130]]},
 {id:'frost', name:'The Quiet Kettle', place:'Hushwind Pass', blurb:'A tea house where the snow is polite.', sky:['#314a78','#cfe6ee'], recipes:[
  ['f1','Snow dumplings','🥟','pot',[['grain',1],['meat',1]],50],
  ['f2','Pass noodles','🍜','pot',[['grain',4],['herb',5]],70],
  ['f3','Frosted cocoa','☕','press',[['brew',2],['sweet',3]],60],
  ['f4','Toasted cheese','🫕','grill',[['dairy',4],['grain',4]],70],
  ['f5','Winter pear bake','🍐','oven',[['fruit',4],['dairy',3]],80],
  ['f6','Ice glass jelly','🍡','press',[['fruit',5],['frost',2]],80],
  ['f7','Slow rib stew','🍲','pot',[['meat',4],['veg',5]],120],
  ['f8','Midwinter table','🍱','oven',[['meat',5],['veg',6],['frost',3]],150]]},
 {id:'ember', name:'The Last Cinder', place:'Smoulder Ridge', blurb:'A grill house on a volcano that mostly behaves.', sky:['#4b2036','#ef7f4d'], recipes:[
  ['e1','Cinder toast','🍞','grill',[['grain',3],['herb',4]],50],
  ['e2','Lava noodles','🍝','pot',[['grain',5],['herb',4]],80],
  ['e3','Smoked corn','🌽','grill',[['veg',4],['dairy',3]],70],
  ['e4','Ridge burger','🍔','grill',[['meat',5],['grain',3]],100],
  ['e5','Molten cake','🍫','oven',[['sweet',6],['ember',2]],110],
  ['e6','Fire grape punch','🍷','press',[['fruit',5],['herb',4]],90],
  ['e7','Lobster boil','🦞','pot',[['fish',6],['veg',4]],130],
  ['e8','The long supper','🍽️','grill',[['fish',6],['meat',5],['ember',4]],180]]},
];
const RECIPES = {};
STAGES.forEach((s, si) => s.recipes.forEach((r, i) => RECIPES[r[0]] = {id:r[0], name:r[1], icon:r[2], ware:r[3], needs:r[4], secs:r[5], stage:si, order:i}));

const RENOS = [
  ['path','Clear the path'],['walls','Mend the walls'],['roof','Raise the roof'],['windows','Fit the windows'],
  ['door','Hang the door'],['tables','Set out tables'],['garden','Plant the garden'],['lights','Light the lanterns'],
];
const renoCost = (stage, i) => Math.round((200 + i * 90) * (1 + stage * 1.1) / 10) * 10;

/* The regulars. Looks are drawn by art.js until painted portraits are added. */
const FOLK = [
  {id:'posy',   name:'Posy Thimble',  job:'letter carrier', kind:'hare',   fur:'#c99b74', belly:'#f3e2cc', cloth:'#3f7c85', hat:'cap'},
  {id:'burdock',name:'Old Burdock',   job:'bell ringer',    kind:'badger', fur:'#59565f', belly:'#f1ede4', cloth:'#a5472f', hat:'none', specs:1},
  {id:'nell',   name:'Nell Copperpot',job:'tinker',         kind:'fox',    fur:'#c9683a', belly:'#fbe9d6', cloth:'#5c5a8c', hat:'scarf'},
  {id:'wendle', name:'Wendle',        job:'night fisher',   kind:'otter',  fur:'#7d5a44', belly:'#dcc0a0', cloth:'#e0a83a', hat:'souwester'},
  {id:'maud',   name:'Auntie Maud',   job:'quilter',        kind:'mouse',  fur:'#a9a2a6', belly:'#ece6e4', cloth:'#b9577a', hat:'bonnet'},
  {id:'grum',   name:'Grumbold',      job:'stone mason',    kind:'bear',   fur:'#6b4a38', belly:'#c79c77', cloth:'#4d7350', hat:'none'},
  {id:'tansy',  name:'Tansy Reed',    job:'fiddler',        kind:'frog',   fur:'#7fa556', belly:'#e4ebb9', cloth:'#8a3f58', hat:'straw'},
  {id:'orrin',  name:'Orrin',         job:'map maker',      kind:'owl',    fur:'#8d7657', belly:'#ecdcbc', cloth:'#3c5a86', hat:'none', specs:1},
  {id:'pim',    name:'Pim and a Half',job:'chimney sweep',  kind:'mole',   fur:'#4c4550', belly:'#d8a59a', cloth:'#d28a3c', hat:'cap'},
  {id:'isolde', name:'Isolde Fen',    job:'ferry captain',  kind:'goat',   fur:'#e5ddcf', belly:'#fffaf0', cloth:'#2f5f6e', hat:'none'},
];

/* Postcard album: six sets of six */
const CARDS = [
  ['Fernhollow walks',['🌲','🍄','🦉','🌉','🦋','🏕️']],['Harbour days',['⛵','🌊','🐚','🗼','🐙','🌅']],
  ['Kitchen heroes',['🍳','🔪','🥄','🧂','🍽️','🧤']],['Night market',['🏮','🎪','🎭','🎻','🌙','🎆']],
  ['Weather album',['🌈','⛈️','❄️','🌬️','☀️','🌫️']],['Long roads',['🐪','🗺️','🧭','⛺','🚂','🏔️']],
];

const GOALS = [
  {id:'login', text:'Visit on {n} days', n:2, gift:{energy:40}},
  {id:'days',  text:'Finish {n} days', n:5, gift:{gems:20}},
  {id:'serve', text:'Serve {n} customers', n:35, gift:{energy:80}},
  {id:'merge', text:'Merge {n} times', n:600, gift:{chest:1, gems:15}},
  {id:'cook',  text:'Cook {n} dishes', n:15, gift:{tickets:3}},
  {id:'tin',   text:'Match {n} buttons', n:40, gift:{pack:1}},
];

/* Supper ledger: free reward track, filled by serving customers */
const LEDGER = [
  {energy:30},{coins:120},{tickets:2},{gems:10},{chest:1},{energy:50},{pack:1},{part:1},{coins:250},{gems:15},
  {energy:60},{tickets:3},{chest:1},{pack:1},{part:2},{gems:20},{energy:80},{coins:500},{pack:2},{chest:2,gems:30},
];
const LEDGER_STEP = 8;

const BUTTONS = [['Bone button','#e9dcc3'],['Moss button','#8fae6b'],['Sea button','#5fa3b3'],['Plum button','#8d5c8f'],['Brick button','#c4603f'],['Honey button','#e2a93b'],['Pearl button','#e8e3f0'],['Moon button','#33406b']];
const TIN_PRIZES = {4:{energy:10},5:{tickets:1},6:{energy:35},7:{gems:15,pack:1},8:{chest:2,gems:30}};
const itemValue = l => Math.pow(2, l - 1);
const recipeValue = r => r.needs.reduce((a, [c, l]) => a + itemValue(l), 0) * 1.4 + 4;
