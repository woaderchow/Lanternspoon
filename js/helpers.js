/* Hearthlings: small kitchen spirits that hatch from merged eggs, grow up and lend a hand. */
'use strict';
const PERKS = {
  cook:  {text:n => `Dishes cook ${n}% faster`, by:[10,20,35]},
  coins: {text:n => `Customers pay ${n}% more`, by:[5,10,18]},
  free:  {text:n => `${n}% of taps cost no energy`, by:[4,8,14]},
  lucky: {text:n => `${n}% of picked food comes one step bigger`, by:[5,10,18]},
  cap:   {text:n => `Holds ${n} more energy`, by:[30,60,120]},
  gems:  {text:n => `${n}% chance of a gem from each customer`, by:[6,12,20]},
};
/* home is the restaurant where its eggs start to appear */
const HELPERS = [
  {id:'butterbun', name:'Butterbun', home:0, perk:'coins', about:'A snail who bakes its own shell every morning.'},
  {id:'ladlewing', name:'Ladlewing', home:0, perk:'cook',  about:'A wren with a ladle for a tail. It stirs as it flies.'},
  {id:'mopsel',    name:'Mopsel',    home:1, perk:'free',  about:'All mop, no handle. Loves puddles.'},
  {id:'tinclaw',   name:'Tinclaw',   home:1, perk:'lucky', about:'A crab living in an upturned colander.'},
  {id:'peppermoth',name:'Peppermoth',home:2, perk:'lucky', about:'Shakes a little spice from its wings.'},
  {id:'crockodile',name:'Crockle',   home:2, perk:'cap',   about:'A newt that keeps warm in a clay crock.'},
  {id:'whiskit',   name:'Whiskit',   home:3, perk:'cook',  about:'Its whiskers whip cream while it naps.'},
  {id:'plumple',   name:'Plumple',   home:3, perk:'gems',  about:'Rolls downhill and calls it dancing.'},
  {id:'sipling',   name:'Sipling',   home:4, perk:'free',  about:'A teacup walrus who is always at the right temperature.'},
  {id:'frostle',   name:'Napkin Owlet', home:4, perk:'gems', about:'Folds itself into a new shape each night.'},
  {id:'cindle',    name:'Cindle',    home:5, perk:'coins', about:'A match-tailed mouse. Please do not startle.'},
  {id:'grillo',    name:'Grumble Pan', home:5, perk:'cap', about:'A tortoise with a skillet shell and strong opinions.'},
];
const HELPER = Object.fromEntries(HELPERS.map(h => [h.id, h]));
const GROW = [0, 40, 140], STAGE_NAMES = ['Little', 'Grown', 'Grand'];
