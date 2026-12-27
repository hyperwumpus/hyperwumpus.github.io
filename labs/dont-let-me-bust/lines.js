// Ten cans, one per life. Each gets one line, then only speaks when something happens.
// [name, color, dark color, line, recording file in voice/ (optional)]
export const CANS = [
  ['Greg', '#e2433c', '#a32530', "Hi, I'm Greg. First day."],
  ['Dennis', '#4a90e2', '#2b5fa8', "I'm Dennis. Where's Greg?"],
  ['Carol', '#f08a2c', '#b35a14', 'Carol. I was told there would be training.'],
  ['Kevin', '#8a5bd6', '#5b3899', 'Kevin. Why is the floor sticky?'],
  ['Linda', '#4fb79a', '#2c8069', 'Linda. The floor is Kevin.'],
  ['Steve', '#e8c22e', '#ab8712', 'Steve. I have a plan.'],
  ['Also Steve', '#e8c22e', '#ab8712', 'Also Steve. Same plan.'],
  ['Barb', '#ec6fa8', '#b23f76', 'Barb. Two days from retirement.'],
  ['Tim', '#8bc34a', '#5b8a26', 'Tim. The ad said "fun team."'],
  ['Diet Greg', '#c9d2dc', '#8b97a6', 'Diet Greg. Greg was my dad.'],
];
export const EVENTS = { still: "If I don't move, it can't see me.", crateHi: 'A crate. Finally, a friend.', crate: 'Not a friend.', exit: 'The exit. Easy.', sealed: 'Of course.', home: 'My six-pack!', run: 'They ran.' };
export const CAUSE = { fork: 'a fork', pan: 'a pan', knife: 'a knife', pin: 'a rolling pin', block: 'his friend', flat: 'the ceiling', fall: 'the sink', you: 'you' };
