// Every card. k: unit, spell, trap. c cost, a attack, h health. kw keywords. t: who it needs to point at.
// on: what a trap waits for (attack, arrive, spell, spring). fx functions get (G, me, x) where x has the target or the trigger.
export const KW = { guard: ['Guard', 'Enemies must attack this first.'], ready: ['Ready', 'Can attack the turn it arrives.'], shade: ['Shade', 'Can’t be targeted or attacked until it attacks.'], ward: ['Ward', 'Ignores the first damage it takes.'], drain: ['Drain', 'Damage it deals heals your keeper.'], venom: ['Venom', 'Destroys any unit it damages.'], titan: ['Titan', 'You may sacrifice one of your units. This costs that much less.'] };
export const KEEPERS = {
  warden: { name: 'Oona Halfgate', title: 'The Warden', col: '#2f6f8f', power: 'Light a Lantern', ptext: 'Summon a 1/1 Lantern with Guard.', blurb: 'Hold the gate until they run out of ideas.' },
  trapper: { name: 'Fenwick Snare', title: 'The Trapper', col: '#5b7a34', power: 'Rig', ptext: 'Set the top card of your deck face down.', blurb: 'The best attack is one they walk into.' },
  furnace: { name: 'Mother Kiln', title: 'The Furnace', col: '#c2452d', power: 'Spark', ptext: 'Deal 1 damage to anything.', blurb: 'Burn fast. Worry later.' },
  tide: { name: 'Captain Brine', title: 'The Tide', col: '#2a7f74', power: 'Rising Tide', ptext: 'Give one of your units +1/+1.', blurb: 'Nothing stays where you put it.' },
};
const C = {}, U = (id, n, c, a, h, text, o = {}) => C[id] = { id, k: 'unit', n, c, a, h, text, kw: o.kw || [], ...o }, S = (id, n, c, text, o) => C[id] = { id, k: 'spell', n, c, text, kw: [], ...o }, T = (id, n, c, on, text, o) => C[id] = { id, k: 'trap', n, c, on, text, kw: [], ...o };
// ---- anyone can use these
U('tin', 'Tin Soldier', 1, 2, 1, '', { fl: 'Paid in biscuits. Never late.' });
U('moth', 'Lamp Moth', 1, 1, 2, '', { fl: 'It knows which windows stay lit.', kw: ['shade'] });
U('rat', 'Gutter Rat', 1, 1, 1, 'Last words: draw a card.', { die: (G, me) => G.draw(me) });
U('toll', 'Toll Keeper', 2, 1, 4, '', { fl: 'Exact change only.', kw: ['guard'] });
U('fox', 'Paper Fox', 2, 3, 2, '', { fl: 'Folded once. Cut everyone since.' });
U('nosy', 'Nosy Neighbor', 2, 2, 3, 'Arrival: peek at an enemy face-down card.', { arrive: (G, me) => G.peek(me, 1) });
U('coat', 'Kids in a Coat', 2, 2, 1, 'Last words: summon two 1/1 Kids.', { die: (G, me) => { G.summon(me, 'kid'); G.summon(me, 'kid'); } });
U('goat', 'Bell Goat', 3, 3, 2, '', { fl: 'You hear the bell after it hits.', kw: ['ready'] });
U('baker', 'Night Baker', 3, 2, 4, 'Arrival: heal your keeper for 3.', { arrive: (G, me) => G.heal({ p: me }, 3) });
U('dragon', 'Rag Dragon', 3, 3, 4, '', { fl: 'Stitched from every coat you lost.' });
U('lock', 'Locksmith', 3, 3, 2, 'Arrival: destroy an enemy face-down card.', { arrive: (G, me) => G.pry(1 - me) });
U('gate', 'Wandering Gate', 4, 2, 7, '', { fl: 'It moved again last night.', kw: ['guard'] });
U('thief', 'Moon Thief', 4, 4, 3, 'Arrival: enemy traps cost 2 more until your next turn.', { arrive: (G, me) => { G.P[1 - me].tax = 2; } });
U('stilt', 'Stilt Walker', 4, 4, 3, '', { fl: 'She sees tomorrow a little early.', kw: ['ward'] });
U('tax', 'Tax Collector', 4, 3, 3, 'Arrival: draw a card.', { arrive: (G, me) => G.draw(me) });
U('oak', 'Grandmother Oak', 5, 3, 6, 'End of your turn: heal your side for 1.', { end: (G, me) => { G.heal({ p: me }, 1); for (const u of G.P[me].board) G.heal({ u }, 1); } });
U('dresser', 'Howling Dresser', 5, 4, 5, 'Arrival: give another ally +1/+1.', { t: 'ally?', arrive: (G, me, x) => x && x.u && G.buff(x.u, 1, 1) });
U('storm', 'Hired Storm', 5, 3, 3, 'Arrival: deal 2 damage to all enemy units.', { arrive: (G, me) => G.sweep(1 - me, 2, me) });
U('band', 'Marching Band', 5, 2, 5, 'Your other units have +1 attack.', { aura: (me, u, o) => o !== u ? 1 : 0 });
U('longdog', 'The Long Dog', 6, 5, 7, '', { fl: 'The front half is very brave.', kw: ['guard', 'titan'] });
U('whale', 'Clock Whale', 7, 7, 7, '', { fl: 'Always surfaces on the hour.', kw: ['titan'] });
U('volcano', 'Sleeping Volcano', 8, 7, 7, 'Arrival: deal 3 damage to all other units.', { kw: ['titan'], arrive: (G, me, x, u) => { G.sweep(1 - me, 3, me); G.sweep(me, 3, me, u); } });
U('crumbs', 'King of Crumbs', 9, 8, 9, 'Traps can’t touch this.', { kw: ['titan'], proof: 1 });
S('fire', 'Small Fire', 2, 'Deal 3 damage to a unit.', { t: 'unit', cast: (G, me, x) => G.dmg(x, 3, me) });
S('map', 'Good Map', 3, 'Draw 2 cards.', { cast: (G, me) => { G.draw(me); G.draw(me); } });
S('button', 'Spare Buttons', 1, 'Give one of your units +1/+2.', { t: 'ally', cast: (G, me, x) => G.buff(x.u, 1, 2) });
S('soup', 'Hot Soup', 2, 'Heal your keeper for 4. Draw a card.', { cast: (G, me) => { G.heal({ p: me }, 4); G.draw(me); } });
T('pit', 'Pitfall', 2, 'attack', 'When a unit attacks: deal 4 damage to it.', { spring: (G, me, x) => G.dmg({ u: x.u }, 4, me) });
T('glue', 'Glue Floor', 1, 'attack', 'When a unit attacks: stop the attack. It’s stuck next turn too.', { spring: (G, me, x) => { x.stop = 1; G.soak(x.u); } });
T('door', 'Wrong Door', 3, 'attack', 'When a unit attacks: it hits its own keeper instead.', { spring: (G, me, x) => { x.to = { p: 1 - me }; x.wild = 1; } });
T('wire', 'Tripwire', 1, 'arrive', 'When a unit arrives: deal 2 damage to it.', { spring: (G, me, x) => G.dmg({ u: x.u }, 2, me) });
T('copy', 'Copycat', 3, 'arrive', 'When a unit arrives: you get a copy with 2 health.', { spring: (G, me, x) => { const u = G.summon(me, x.u.id); if (u) { u.hp = u.max = Math.min(2, u.max); G.note(u); } } });
T('hush', 'Hush', 2, 'spell', 'When a spell is cast: cancel it.', { spring: (G, me, x) => { x.stop = 1; } });
T('scissors', 'Scissors', 1, 'spring', 'When a trap springs: cancel that trap. Works on your own turn.', { spring: (G, me, x) => { x.stop = 1; } });
T('floor', 'False Floor', 2, 'arrive', 'When a unit that costs 5 or more arrives: return it to their hand.', { cond: (G, me, x) => CARDS[x.u.id].c >= 5, spring: (G, me, x) => G.bounce(x.u) });
// ---- the Warden
const W = 'warden';
U('lampboy', 'Lantern Boy', 1, 1, 2, '', { fl: 'Small light. Stubborn boy.', kw: ['guard'], cl: W });
U('cat', 'Harbor Cat', 2, 2, 2, 'When you spring a trap, this gets +1/+1.', { cl: W, sprung: (G, me, u) => G.buff(u, 1, 1) });
U('nun', 'Iron Nun', 3, 2, 5, '', { fl: 'Her vows are bolted on.', kw: ['guard'], cl: W });
S('watch', 'Long Watch', 2, 'Give a unit +0/+3 and Guard. Draw a card.', { cl: W, t: 'ally', cast: (G, me, x) => { G.buff(x.u, 0, 3); x.u.kw.guard = 1; G.draw(me); } });
T('bridge', 'Raise the Bridge', 2, 'attack', 'When your keeper is attacked: stop it. Summon a 2/4 Guard.', { cl: W, cond: (G, me, x) => x.to && x.to.p === me, spring: (G, me, x) => { x.stop = 1; G.summon(me, 'drawbridge'); } });
S('shoulder', 'Shoulder to Shoulder', 4, 'Give all your units +1/+1.', { cl: W, cast: (G, me) => { for (const u of G.P[me].board) G.buff(u, 1, 1); } });
T('foghorn', 'Foghorn', 3, 'attack', 'When a unit attacks: stop it. No more attacks this turn.', { cl: W, spring: (G, me, x) => { x.stop = 1; G.P[1 - me].calm = 1; } });
U('house', 'Gatehouse', 5, 3, 7, '', { fl: 'Nobody remembers building it.', kw: ['guard'], cl: W });
U('breakwater', 'Old Breakwater', 7, 5, 8, 'Arrival: heal your keeper for 4.', { kw: ['guard', 'titan'], cl: W, arrive: (G, me) => G.heal({ p: me }, 4) });
U('lastkeeper', 'The Last Keeper', 6, 4, 6, 'Your other Guards have +1 attack.', { cl: W, leg: 1, aura: (me, u, o) => o !== u && o.kw.guard ? 1 : 0 });
// ---- the Trapper
const R = 'trapper';
U('cub', 'Snare Cub', 1, 2, 2, 'Arrival: gets +1/+1 if you have a card face down.', { cl: R, arrive: (G, me, x, u) => G.P[me].traps.length && G.buff(u, 1, 1) });
U('burrow', 'Burrower', 2, 3, 3, 'Arrival: you can set one more card this turn.', { cl: R, arrive: (G, me) => { G.P[me].sets++; } });
T('bait', 'Bait', 1, 'attack', 'When a unit attacks: a 0/5 Decoy takes the hit.', { cl: R, spring: (G, me, x) => { const u = G.summon(me, 'decoy'); if (u) x.to = { u }; } });
T('jaw', 'Spring Jaw', 2, 'attack', 'When a unit attacks: destroy it.', { cl: R, spring: (G, me, x) => G.kill(x.u) });
S('ambush', 'Ambush', 3, 'Summon two 2/1 Hounds with Ready.', { cl: R, cast: (G, me) => { G.summon(me, 'hound'); G.summon(me, 'hound'); } });
T('net', 'Whisper Net', 3, 'arrive', 'When a unit that costs 4 or less arrives: it’s yours now.', { cl: R, cond: (G, me, x) => CARDS[x.u.id].c <= 4 && G.P[me].board.length < 5, spring: (G, me, x) => G.steal(x.u, me) });
S('oldtrick', 'Old Trick', 1, 'Return your last sprung trap to your hand.', { cl: R, need: (G, me) => G.P[me].last, cast: (G, me) => { const p = G.P[me]; if (p.last) { G.give(me, p.last); p.last = null; } } });
U('hunter', 'Patient Hunter', 4, 4, 5, 'When you spring a trap, deal 2 damage to the enemy keeper.', { cl: R, sprung: (G, me) => G.dmg({ p: 1 - me }, 2, me) });
T('bigone', 'The Big One', 4, 'attack', 'When a unit attacks: deal 3 damage to all enemy units.', { cl: R, spring: (G, me) => G.sweep(1 - me, 3, me) });
U('nine', 'Old Nine Snares', 5, 5, 5, 'Your traps cost 1 less. Arrival: draw a trap.', { cl: R, leg: 1, arrive: (G, me) => G.fetch(me, c => c.k === 'trap') });
// ---- the Furnace
const F = 'furnace';
U('imp', 'Cinder Imp', 1, 3, 1, 'Arrival: deal 2 damage to your own keeper.', { cl: F, arrive: (G, me) => G.dmg({ p: me }, 2, me) });
U('match', 'Match Girl', 2, 2, 2, 'Arrival: deal 1 damage to anything.', { cl: F, t: 'any?', arrive: (G, me, x) => x && G.dmg(x, 1, me) });
S('flare', 'Flare', 1, 'Deal 2 damage to anything.', { cl: F, t: 'any', cast: (G, me, x) => G.dmg(x, 2, me) });
U('kilndog', 'Kiln Dog', 3, 4, 2, 'Arrival: deal 1 damage to your own keeper.', { kw: ['ready'], cl: F, arrive: (G, me) => G.dmg({ p: me }, 1, me) });
T('backdraft', 'Backdraft', 1, 'spell', 'When a spell is cast: deal 4 damage to the caster.', { cl: F, spring: (G, me) => G.dmg({ p: 1 - me }, 4, me) });
T('hotfloor', 'Hot Floor', 2, 'arrive', 'When a unit arrives: deal 3 damage to it and 1 to its friends.', { cl: F, spring: (G, me, x) => { for (const u of [...G.P[1 - me].board]) if (u !== x.u) G.dmg({ u }, 1, me); G.dmg({ u: x.u }, 3, me); } });
S('bonfire', 'Bonfire', 4, 'Deal 2 damage to all enemies.', { cl: F, cast: (G, me) => { G.sweep(1 - me, 2, me); G.dmg({ p: 1 - me }, 2, me); } });
S('bigburn', 'The Whole Woodpile', 5, 'Deal 6 damage to anything.', { cl: F, t: 'any', cast: (G, me, x) => G.dmg(x, 6, me) });
U('chimney', 'Chimney Giant', 6, 5, 5, 'Arrival: deal 3 damage to anything.', { cl: F, t: 'any?', arrive: (G, me, x) => x && G.dmg(x, 3, me) });
U('temper', 'Kiln’s Temper', 5, 4, 3, 'Your spells, traps and Spark deal 1 more damage.', { cl: F, leg: 1, hot: 1 });
// ---- the Tide
const D = 'tide';
U('urchin', 'Dock Urchin', 1, 1, 3, 'Arrival: an enemy unit can’t attack next turn.', { cl: D, t: 'foe?', arrive: (G, me, x) => x && x.u && G.soak(x.u) });
S('bottle', 'Message in a Bottle', 1, 'Draw a card. If a unit went back to a hand this turn, draw 2.', { cl: D, cast: (G, me) => { G.draw(me); if (G.P[me].swept) G.draw(me); } });
S('undertow', 'Undertow', 2, 'Return an enemy unit to their hand. Draw a card.', { cl: D, t: 'foe', cast: (G, me, x) => { G.bounce(x.u); G.draw(me); } });
U('netter', 'Net Thrower', 3, 3, 4, 'Arrival: an enemy unit can’t attack next turn.', { cl: D, t: 'foe?', arrive: (G, me, x) => x && x.u && G.soak(x.u) });
U('peddler', 'Tide Peddler', 2, 2, 3, 'Arrival: draw a card if you have another unit.', { cl: D, arrive: (G, me) => G.P[me].board.length > 1 && G.draw(me) });
T('riptide', 'Riptide', 2, 'attack', 'When a unit attacks: return it to their hand.', { cl: D, spring: (G, me, x) => G.bounce(x.u) });
S('coldsnap', 'Cold Snap', 3, 'Enemy units can’t attack next turn.', { cl: D, cast: (G, me) => { for (const u of G.P[1 - me].board) G.soak(u); } });
U('ferry', 'Ferry Ghost', 4, 5, 4, '', { fl: 'He only rows one way.', kw: ['shade'], cl: D });
U('barnacle', 'Barnacle King', 5, 5, 6, '', { fl: 'His crown grew there.', kw: ['drain'], cl: D });
U('deep', 'The Quiet Deep', 8, 7, 7, 'Arrival: return all other units to their hands.', { cl: D, leg: 1, arrive: (G, me, x, u) => { for (const o of [...G.P[0].board, ...G.P[1].board]) if (o !== u) G.bounce(o); } });
// ---- legends of the road (ids are older than the names, so saved decks keep working)
U('kura', 'Madame Thrice', 4, 3, 4, 'Arrival: look at your top 3 cards. Keep the one you want.', { leg: 1, arrive: (G, me) => G.sort3(me) });
U('glitch', 'Keyhole Owl', 3, 2, 4, 'Arrival: reveal every enemy face-down card.', { leg: 1, arrive: (G, me) => G.peek(me, 9) });
U('loki', 'General Bramble', 5, 4, 5, 'Arrival: give your other units +1/+1.', { leg: 1, kw: ['guard'], arrive: (G, me, x, u) => { for (const o of G.P[me].board) if (o !== u) G.buff(o, 1, 1); } });
U('wumpus', 'The Mirror Knight', 6, 5, 5, 'When its Ward breaks, deal 5 damage to whoever broke it.', { leg: 1, kw: ['ready', 'ward'], deflect: 5 });
// ---- made by other cards
U('kid', 'Kid', 1, 1, 1, '', { fl: 'Taller in the coat.', tok: 1 }); U('lantern', 'Lantern', 1, 1, 1, '', { fl: 'It is watching you back.', kw: ['guard'], tok: 1 }); U('drawbridge', 'Drawbridge', 2, 2, 4, '', { fl: 'Up means no.', kw: ['guard'], tok: 1 }); U('decoy', 'Decoy', 1, 0, 5, '', { fl: 'He loves this job.', kw: ['guard'], tok: 1 }); U('hound', 'Hound', 1, 2, 1, '', { fl: 'Runs first, thinks later.', kw: ['ready'], tok: 1 }); S('spare', 'Spare Match', 0, 'Get 1 extra mana this turn.', { tok: 1, cast: (G, me) => { G.P[me].mana++; } });
export const CARDS = C;
export const POOL = Object.values(C).filter(c => !c.tok);
export const DECKS = { // ready-made 30s
  warden: 'lampboy2 tin2 cat2 toll2 watch2 fox2 bridge2 glue2 pit2 nun2 baker1 kura1 shoulder1 foghorn1 loki1 house2 lastkeeper1 longdog1 breakwater1',
  trapper: 'cub2 rat2 bait2 wire2 burrow2 fox2 nosy1 pit2 net2 jaw2 ambush2 oldtrick1 hunter2 glitch1 nine1 tax1 bigone1 wumpus1 whale1',
  furnace: 'imp2 flare2 match2 tin2 fox2 hotfloor2 backdraft2 kilndog2 fire1 goat2 bonfire1 temper1 thief2 storm1 bigburn2 chimney2 wumpus1 pit1',
  tide: 'urchin2 bottle2 rat1 undertow2 peddler2 riptide2 floor1 netter2 dragon2 coldsnap2 glue1 ferry2 tax2 kura1 barnacle2 dresser1 whale1 deep1 hush1',
};
export const parse = s => s.split(' ').flatMap(w => { const n = +w.slice(-1), id = w.slice(0, -1); return Array(n).fill(id); });
export const HP = 25, MAXB = 5, MAXT = 3;
