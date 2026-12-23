// The five nights. ground = [x, height] points. Sea level is 0.
export const NIGHTS = [
  { name: 'Night one', sub: 'Full', phase: 1, power: 1, start: 2, goal: 87, mood: 'calm',
    pal: { top: 0x141a4a, mid: 0x3d4f9a, hor: 0xb08fb8, deep: 0x10305e, shal: 0x2f86a0, hemi: 0x8fa5ea, fog: 0x6d72a8, stars: 1 }, rock: [0x7c86a4, 0x59648c, 0x414a72],
    ground: [[-22, 15], [-13, 14], [-10, 1.4], [-5, 1], [-3.4, -4.4], [0, -5], [19, -5], [20.6, 1.3], [23, 1.3], [24.6, -5], [40, -5], [41.6, 2.7], [44.4, 2.7], [45.6, 0.4], [54, 0.4], [55.2, 3.3], [57.4, 3.3], [59.4, -5], [70, -5], [71, -1.2], [76, -1.2], [77, -5], [83, -5], [89, 0.6], [94, 1], [96, 12], [106, 15]],
    pools: [[45, 55, 1.9]], buoys: [28, 49.5, 64], stars: [[21.8, 4.6], [33, -1.5], [73.5, 4.9]], house: -7.6, harbour: [-2.2, 89.5],
    lines: [[2.5, 'moon', 'For four billion years I have moved this sea.'], [6, 'moon', 'In all that time, nobody waved.'], [9.5, 'crumb', '♥'], [10, 'moon', 'Oh.'], [27, 'moon', 'She thinks I am cheese.'], [47, 'moon', 'I should tell her.'], [62, 'moon', 'She has brought a knife and a very small fork.']],
    tips: [[-9, 'move'], [15, 'lift']], end: ['moon', 'I will tell her tomorrow.'] },
  { name: 'Night two', sub: 'A little off one side', phase: 0.8, power: 1, start: 2, goal: 104, mood: 'calm',
    pal: { top: 0x0c2a3c, mid: 0x1f6a72, hor: 0x9fc29a, deep: 0x0b3a48, shal: 0x35a08c, hemi: 0x8fd0c8, fog: 0x4f8f8c, stars: 0.8 }, rock: [0x6f8a86, 0x4a6a70, 0x34505c], moss: 0x6fa05c,
    ground: [[-22, 15], [-12, 14], [-9, 1], [-5, 0.6], [-3, -5], [0, -6], [44, -6], [48, -6], [50, 2.3], [52.4, 2.3], [54, -6], [70, -6], [72, -2], [76, -2], [77.5, -6], [96, -6], [101, 0.6], [108, 1], [110, 12], [120, 15]],
    boxes: [[15, 0.85, 20.5, 4.6], [33, 0.8, 41.5, 4.7], [84, 0.8, 91, 4.6]], gates: [{ x: 69, flower: 62 }], buoys: [26, 46, 58, 80], stars: [[17.8, -1.7], [51.2, 5.4], [87.5, -1.6]], harbour: [-3, 102],
    lines: [[3, 'moon', 'She packed crackers.'], [24, 'moon', 'When I pull here, it empties over there. I never told anyone that.'], [44, 'crumb', 'cheese?'], [45.5, 'moon', 'Hm? No. Nothing. The moon does not talk.'], [81, 'moon', 'She talks to me the whole way. Mostly about soup.']],
    tips: [[9, 'drain'], [57, 'flower']], end: ['moon', 'I meant to tell her. She looked so pleased.'] },
  { name: 'Night three', sub: 'Half', phase: 0.52, power: 0.98, start: 2, goal: 130, mood: 'calm',
    pal: { top: 0x1c1240, mid: 0x5b2f7e, hor: 0xe08a94, deep: 0x24154e, shal: 0x3f86b0, hemi: 0xb29af0, fog: 0x7a5590, stars: 1 }, rock: [0x84769c, 0x5c4f80, 0x433a66], moss: 0x57909a,
    ground: [[-22, 15], [-12, 14], [-9, 1], [-5, 0.6], [-3, -5], [0, -6], [16, -6], [18, -0.8], [22, -0.8], [24, -6], [38, -6], [40, 0.9], [46, 0.9], [48, -6], [60, -6], [63, 0.2], [76, 0.2], [79, -6], [120, -6], [126, 0.6], [134, 1], [136, 12], [146, 15]],
    lures: [[20, 2.6], [43, 4.4]], urchins: [[19, -0.5], [20.4, -0.5], [21.6, -0.5], [41, 1.2], [43, 1.2], [45, 1.2], [90, -1], [96, -0.6], [101, -1], [107, -0.4], [112, -1]], whale: 69, buoys: [30, 54], stars: [[31.5, -1.7], [43, 6.6], [100, 9.4]], harbour: [-3, 128],
    lines: [[3, 'moon', 'I am down to half. It happens. I do not make a fuss.'], [12, 'moon', 'Somebody else is glowing. Somebody with teeth.'], [28, 'moon', 'She follows whatever light is closest. I had better be closest.'], [55, 'moon', 'Oh, no. An old friend. The tide went out without her.']],
    tips: [[13, 'lure'], [57, 'whale']], end: ['moon', 'She asked if I was getting smaller. I said it was the angle.'] },
  { name: 'Night four', sub: 'Barely there', phase: 0.24, power: 0.95, start: 2, goal: 172, mood: 'sad', storm: 0.55,
    pal: { top: 0x0f1522, mid: 0x33424f, hor: 0x8c8a72, deep: 0x142a36, shal: 0x4a8088, hemi: 0x9fb0bc, fog: 0x56646c, stars: 0.1 }, rock: [0x737a80, 0x525a66, 0x3a424e], moss: 0x66796a,
    ground: [[-22, 15], [-12, 14], [-9, 1], [-5, 0.6], [-3, -5], [0, -6], [18, -6], [20, 0.6], [22, 0.6], [24, -6], [58, -6], [60, 1.2], [62, 1.2], [64, -6], [84, -6], [86, 1.7], [88.5, 1.7], [90.5, -6], [126, -6], [128, 1.6], [130, 1.6], [132, -6], [164, -6], [168, 0.6], [176, 1], [178, 12], [188, 15]],
    boxes: [[72, 1, 77, 4.7], [106, 1, 113, 4.7]], urchins: [[46, -4.9, 1], [145, -4.9, 1]], gulp: { from: 36, to: 150 }, buoys: [30, 68, 98, 120, 152], stars: [[21, 5], [61, 5], [109.5, -1.4]], harbour: [-3, 170],
    lines: [[3, 'moon', 'I am nearly gone, and she is still coming.'], [24, 'moon', 'Go home, little one.'], [27, 'crumb', '!!'], [31, 'moon', 'The sea is too quiet. Something is under it.'], [153, 'moon', 'You can stop now. You can stop. It is gone.']],
    tips: [[37, 'gulp']], end: ['moon', 'Tomorrow I will not be there at all. I did not know how to say it.'] },
  { name: 'Night five', sub: '', phase: 0, power: 1.15, start: 2, goal: 999, mood: 'sad', dark: true, storm: 0.42,
    pal: { top: 0x04060f, mid: 0x0a1024, hor: 0x141c36, deep: 0x050b1a, shal: 0x0d2438, hemi: 0x5a6c9c, fog: 0x0c1226, stars: 0.12 }, rock: [0x5d6580, 0x444b68, 0x30364f], moss: 0x4a6e66,
    ground: [[-22, 15], [-12, 14], [-9, 1], [-5, 0.6], [-3, -5], [0, -6], [28, -6], [30, -0.75], [33, -0.75], [35, -6], [50, -6], [52, -0.65], [54, -0.65], [56, -6], [120, -6], [128, 13], [140, 15]],
    lamps: [17, 41, 62, 82], buoys: [38, 60], stars: [], harbour: [-3],
    lines: [[2.2, 'crumb', 'Moon?'], [7, 'crumb', 'It is all right. I brought a light.']], tips: [[3, 'row']],
    lampLines: ['My gran said you go away sometimes.', 'She said it is not your fault.', 'She said somebody should leave a light on.', 'So.'] }
];
// ---- endless: the same pieces, shuffled forever (well, for two kilometres), with the Gulp behind you
export function endless() {
  const R = (a, b) => a + Math.random() * (b - a), ground = [[-22, 15], [-12, 14], [-9, 1], [-5, 0.6], [-3, -5], [0, -6]], boxes = [], urchins = [], stars = []; let x = 24, last = '';
  while (x < 2000) { const d = Math.min(1, x / 700); let k; do k = ['wall', 'arch', 'spikes', 'twin', 'reef'][Math.floor(R(0, x < 60 ? 2 : 5))]; while (k === last); last = k;
    if (k === 'wall') { const h = R(0.6, 1.4 + d * 1.5), w = R(1.5, 3); ground.push([x, -6], [x + 1.8, h], [x + 1.8 + w, h], [x + 3.6 + w, -6]); if (Math.random() < 0.6) stars.push([x + 1.8 + w / 2, h + 3.2]); x += 6 + w; }
    else if (k === 'twin') { for (let i = 0; i < 2; i++) { const h = R(0.4, 1 + d * 1.3); ground.push([x, -6], [x + 1.6, h], [x + 3.2, h], [x + 4.8, -6]); x += 9; } }
    else if (k === 'arch') { const w = R(4, 5 + d * 3); boxes.push([x, 1 - d * 0.15, x + w, 4.7]); if (Math.random() < 0.6) stars.push([x + w / 2, -1.4]); x += w + 1; }
    else if (k === 'spikes') { ground.push([x, -6], [x + 1.6, -0.9], [x + 5, -0.9], [x + 6.6, -6]); urchins.push([x + 2.4, -0.6], [x + 4.2, -0.6]); x += 7; }
    else { for (let i = 0; i < 3; i++) stars.length && Math.random() < 0.5 || stars.push([x + i * 3, 0.9]); x += 9; }
    x += R(15, 20 - d * 3); }
  ground.push([x, -6], [x + 6, 14], [x + 14, 15]);
  return { ...NIGHTS[3], name: 'Endless tide', sub: 'How far can you carry her?', endless: true, phase: 0.6, storm: 0.3, goal: 1e9, lines: [], tips: [[3, 'gulp']], pools: [], buoys: [], stars, urchins, boxes, ground, gulp: { from: 12, to: 1e8 }, harbour: [-3], pal: { ...NIGHTS[2].pal, top: 0x10163c, mid: 0x3a3f86, hor: 0xe0906a, shal: 0x3f9ab0, deep: 0x14305c }, rock: NIGHTS[2].rock };
}
export const TIPS = {
  move: ['Move the mouse. You are the Moon. She follows you.', 'Drag anywhere. You are the Moon. She follows you.'],
  lift: ['Come down close and the sea rises to meet you. Lift her over.', 'Drag down close and the sea rises to meet you. Lift her over.'],
  drain: ['The sea drains from beside you. Hold low, well past the arch, and she can slip under.', 'The sea drains from beside you. Hold low, well past the arch, and she can slip under.'],
  flower: ['Moonflowers open when you come near. Be quick.', 'Moonflowers open when you come near. Be quick.'],
  lure: ['That is not you. Stay closer to her than it is, and lift her over the spikes.', 'That is not you. Stay closer to her than it is, and lift her over the spikes.'],
  whale: ['Hold the sea up until the whale floats.', 'Hold the sea up until the whale floats.'],
  gulp: ['Go! Come down close to the monster to make it flinch.', 'Go! Drag down close to the monster to make it flinch.'],
  row: ['Now you are Crumb. Row toward the pointer and light the lamps.', 'Now you are Crumb. Drag right to row, and light the lamps.'],
  up: ['Come down. Bring her up.', 'Come down. Bring her up.'] };
