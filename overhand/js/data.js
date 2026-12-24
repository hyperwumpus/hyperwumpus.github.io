// Every number worth tuning lives here.
export const MOVE = { r: .4, h: 1.86, hc: 1.25, eye: 1.66, eyeC: 1.06, run: 6.9, back: 6.1, crouch: 3.2, accel: 60, air: 16, g: 15.5, jump: 7.35, step: .55 };
export const BODY = { hp: 45, sh: 70, shDelay: 4.2, shRate: 38, hpDelay: 7, hpRate: 12 };
// rps shots/s, dmg, mag, res reserve, spread (deg) base/bloom per shot/max, zoom, falloff [start,end,min]
export const GUNS = {
  rifle: { name: 'Rasp', kind: 'Auto rifle', rps: 10.5, dmg: 7.6, mag: 36, res: 144, sp: .55, bl: .26, mx: 3.2, zoom: 1.35, reload: 1.7, fall: [18, 40, .55], auto: 1, kick: .32 },
  pistol: { name: 'Clerk', kind: 'Sidearm', rps: 4.2, dmg: 20, mag: 9, res: 45, sp: .15, bl: .75, mx: 3, zoom: 2, reload: 1.25, fall: [28, 55, .7], head: 1, kick: 1.1 },
  marksman: { name: 'Verdict', kind: 'Marksman rifle', rps: 2.9, dmg: 23, mag: 14, res: 42, sp: .04, bl: .7, mx: 2.4, zoom: 3, reload: 1.8, fall: [60, 90, .8], head: 1, kick: 1.3 },
  shotgun: { name: 'Doorbell', kind: 'Shotgun', rps: 1.15, dmg: 15, pel: 11, mag: 6, res: 18, sp: 3.6, bl: 0, mx: 3.6, zoom: 1.2, reload: 2.1, fall: [4.5, 11, .1], kick: 3.2 },
  sniper: { name: 'Last Word', kind: 'Sniper rifle', rps: .95, dmg: 82, mag: 4, res: 8, sp: .01, bl: 1.5, mx: 1.5, zoom: 6, reload: 2.3, fall: [200, 300, 1], head: 1, headUp: 1, kick: 3.6 },
  rocket: { name: 'Big Idea', kind: 'Rocket launcher', rps: .8, dmg: 150, mag: 2, res: 4, sp: 0, bl: 0, mx: 0, zoom: 1.6, reload: 2.6, proj: { v: 27, rad: 4.6 }, kick: 4 },
  blade: { name: 'Quiet Edge', kind: 'Lunge blade', rps: 1.15, dmg: 150, mag: 8, res: 0, melee: 1, range: 5.2, sp: 0, bl: 0, mx: 0, zoom: 1, reload: 0, kick: 0 },
};
export const START = ['rifle', 'pistol'];
export const GREN = { start: 2, max: 3, v: 15, fuse: 1.15, dmg: 125, rad: 5 };
export const MELEE = { dmg: 72, range: 2.5, lunge: 3.1, cd: .85 };
// keep: personal and rechargeable (cd seconds to refill). throw: one big shared version (life seconds).
export const ABIL = {
  dart: { keep: 'Dash', throw: 'Dash Gate', cd: 4.2, life: 22, keepText: 'Burst in any direction, even midair.', throwText: 'A ring that fires anyone through it like a cannon.' },
  gale: { keep: 'Jetpack', throw: 'Launch Pad', cd: 5, dur: 1.9, hold: 1, life: 26, keepText: 'Hold to fly.', throwText: 'A pad that throws anyone sky high.' },
  hush: { keep: 'Decoy', throw: 'Veil', cd: 10, dur: 3.6, life: 15, keepText: 'A fake you runs ahead while you vanish.', throwText: 'A cloud that hides everyone inside it.' },
  anvil: { keep: 'Lockdown', throw: 'Dome', cd: 9, dur: 3.2, hold: 1, life: 14, keepText: 'Hold to be untouchable. Let go to break nearby shields.', throwText: 'A bubble no bullet can cross. Either way.' },
  mortar: { keep: 'Blast Jump', throw: 'Trip Mine', cd: 6, life: 60, keepText: 'Blow yourself skyward and shove everyone close.', throwText: 'Sticks anywhere. One careless step sets it off.' },
  tether: { keep: 'Yank', throw: 'Gravity Well', cd: 6.5, life: 6, keepText: 'Pull an enemy to you, or pull yourself to a wall.', throwText: 'Drags everyone and everything into one spot.' },
};
export const BACK = 18; // seconds until a thrown ability comes back by itself
export const MODES = {
  slayer: { name: 'Team Skirmish', text: 'First team to the kill target wins.', teams: 1, target: n => n >= 8 ? 40 : 25, time: 600 },
  crown: { name: 'Hold the Light', text: 'Stand in the light alone to score. It moves.', teams: 1, target: () => 120, time: 720, hill: 1 },
  ffa: { name: 'Every One for Themselves', text: 'No teams. First to 20.', teams: 0, target: () => 20, time: 600 },
};
export const BOTS = { // react (s), turn speed, aim error (deg), burst discipline
  rookie: { name: 'Rookie', react: .62, turn: 4.2, err: 5.6, lead: .3, ab: .35, gren: .2 },
  regular: { name: 'Regular', react: .38, turn: 6.5, err: 3.1, lead: .6, ab: .65, gren: .45 },
  veteran: { name: 'Veteran', react: .24, turn: 9, err: 1.75, lead: .85, ab: .9, gren: .7 },
};
export const BOT_NAMES = ['Biscuit', 'Tuesday', 'Lamp', 'Sir Reginald', 'Toast', 'Pam', 'Definitely Human', 'Gravel', 'Noodle', 'Two Socks', 'Kevin', 'Marmalade', 'Unit 12', 'Soup', 'Big Terry', 'Whoops'];
