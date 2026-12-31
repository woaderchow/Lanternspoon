/* Snacklings: small kitchen spirits that hatch from merged eggs, grow up and lend a hand. */
'use strict';
const PERKS = {
  cook:  {text:n => `Dishes cook ${n}% faster`, by:[10,20,35]},
  coins: {text:n => `Customers pay ${n}% more`, by:[5,10,18]},
  free:  {text:n => `${n}% of taps cost no energy`, by:[4,8,14]},
  lucky: {text:n => `${n}% of picked food comes one step bigger`, by:[5,10,18]},
  cap:   {text:n => `Holds ${n} more energy`, by:[30,60,120]},
  gems:  {text:n => `${n}% chance of a gem from each customer`, by:[6,12,20]},
};
/* The most each bonus can reach when many snacklings share it */
const PERK_CAP = { cook: 150, coins: 90, free: 50, lucky: 60, cap: 600, gems: 60 };
/* Places in the kitchen: this many to begin with, one more for every three finished restaurants */
const CREW = { start: 6, every: 3, most: 12 };
/* Filled from the creature collection by road.js */
const HELPERS = [], HELPER = {};
/* The first twelve snacklings have retired. Saves that hold them trade each for one from the same region. */
const RETIRED = {
  butterbun: { name: "Butterbun", region: 'fern', perk: 'coins' },
  ladlewing: { name: "Ladlewing", region: 'fern', perk: 'cook' },
  mopsel: { name: "Mopsel", region: 'pier', perk: 'free' },
  tinclaw: { name: "Tinclaw", region: 'pier', perk: 'lucky' },
  peppermoth: { name: "Peppermoth", region: 'dune', perk: 'lucky' },
  crockodile: { name: "Crockle", region: 'dune', perk: 'cap' },
  whiskit: { name: "Whiskit", region: 'sky', perk: 'cook' },
  plumple: { name: "Plumple", region: 'sky', perk: 'gems' },
  sipling: { name: "Sipling", region: 'frost', perk: 'free' },
  frostle: { name: "Napkin Owlet", region: 'frost', perk: 'gems' },
  cindle: { name: "Cindle", region: 'ridge', perk: 'coins' },
  grillo: { name: "Grumble Pan", region: 'ridge', perk: 'cap' },
};
const GROW = [0, 40, 140];
