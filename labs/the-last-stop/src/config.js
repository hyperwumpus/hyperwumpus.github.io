// Every number worth tuning lives here.
export const C = {
  shift: 180, step: 1 / 60, maxGuests: 150,
  leader: { speed: 6.3, accel: 34, r: 0.36 },
  // drag: how long the tail keeps its speed. path: how hard it is pulled back to your footsteps. back: tug on the people ahead. max: top tail speed.
  rope: { gap: 0.62, drag: 0.96, path: 0.02, iters: 8, back: 0.3, max: 13 },
  guest: { k: 95, c: 13, r: 0.24, peelDist: 3.6, peelTime: 0.7 },
  touch: 0.95, hitSpeed: 7.6, cutSpeed: 7.1,
  basePay: 5, patience: 46, stay: 15,
  bonus: [[50, 3], [25, 2], [10, 1.5], [0, 1]],
  buses: [[1, 9], [32, 12], [64, 16], [98, 20], [134, 24]],
  rivalAt: 112, rivalSpeed: 5.5, lungeWarn: 0.7, stealCap: 10,
  starLost: 0.13, starBreak: 0.05, starHoused: 0.015, starStolen: 0.06,
}
// h: height in meters. pay: tip size. Each guest changes how the line behaves.
export const CAST = {
  viking:    { h: 1.95, pay: 1,   name: 'Viking',       does: 'Smashes furniture without even swinging.' },
  pharaoh:   { h: 2.05, pay: 3,   name: 'Pharaoh',      does: 'Tips triple, but waits half as long.' },
  disco:     { h: 2.1,  pay: 1,   name: 'Disco dancer', does: 'Makes the whole line swing wider.' },
  knight:    { h: 1.9,  pay: 1.2, name: 'Knight',       does: 'Stops rivals cutting your line, but slows you down.' },
  astronaut: { h: 1.75, pay: 1.2, name: 'Astronaut',    does: 'Drifts through walls and never gets stuck.' },
  grandma:   { h: 1.5,  pay: 1,   name: 'Grandma',      does: 'Keeps everyone near her patient, but slows you down.' },
  pirate:    { h: 1.95, pay: 1,   name: 'Pirate',       does: 'Grabs cash from far away and pockets some.' },
  opera:     { h: 1.95, pay: 2,   name: 'Opera singer', does: 'Her voice calls guests in, but she takes up space.' },
}
export const TYPES = Object.keys(CAST)
export const DOORS = {
  plus:  { name: 'Plus One',    get: 'Twice the guests',        cost: 'Each pays half',            color: '#e8705a' },
  first: { name: 'First Class', get: '5 guests become 1 VIP',   cost: 'Smaller mob, smaller bonus', color: '#e3b04b' },
  brew:  { name: 'Espresso',    get: 'Super fast for 14 s',     cost: 'Patience drains double',     color: '#4fa3a0' },
  hire:  { name: 'Help Wanted', get: '4 guests collect cash',   cost: 'You lose their pay',         color: '#8a6cc4' },
}
export const UPGRADES = {
  wide:   { name: 'Wide Halls',      get: 'The back hall opens up, so fewer guests get stuck', cost: 'Room 1 closes' },
  bumper: { name: 'Bumper Carpets',  get: 'Your line bounces off the walls',                   cost: 'You slide when you stop' },
  carts:  { name: 'Luggage Carts',   get: 'The tail swings much harder',                       cost: 'Broken things cost double' },
  bus:    { name: 'Second Bus',      get: 'Half again as many guests',                         cost: 'They get impatient faster' },
  night:  { name: 'Night Manager',   get: 'Cash collects itself',                              cost: 'He keeps a fifth' },
}
// What each guest finally finished before moving on.
export const NOTES = {
  viking: ['Returned the village he borrowed.', 'Finally called his mom.'],
  pharaoh: ['Carried his own bag. Once.', 'Said thank you and meant it.'],
  disco: ['Finished the dance.', 'Taught the knight one move.'],
  knight: ['Took off the armor for a nap.', 'Told someone he was scared. It helped.'],
  astronaut: ['Got to see home up close.', 'Sent the postcard.'],
  grandma: ['Made sure everybody ate.', 'Won at cards. Again.'],
  pirate: ['Gave the treasure back.', 'Admitted the map was upside down.'],
  opera: ['Sang to a full room.', 'Listened to somebody else sing.'],
}
