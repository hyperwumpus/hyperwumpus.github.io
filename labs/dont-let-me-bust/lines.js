// Ten cans, one per life. Color = what the can leaves behind when it dies.
// [name, color, dark color, line, power, recording file in voice/ (optional)]
export const CANS = [
  ['Greg', '#e2433c', '#a32530', "Hi, I'm Greg. First day.", 'step'],
  ['Dennis', '#9ccc4f', '#64922a', "I'm Dennis. Where's Greg?", 'bounce'],
  ['Carol', '#f08a2c', '#b35a14', 'Carol. I was told there would be training.', 'blast'],
  ['Kevin', '#8a5bd6', '#5b3899', 'Kevin. Why is the floor sticky?', 'sticky'],
  ['Linda', '#4fb77a', '#2c8050', 'Linda. The floor is Kevin.', 'bounce'],
  ['Steve', '#e8c22e', '#ab8712', 'Steve. I have a plan.', 'copy'],
  ['Also Steve', '#e8c22e', '#ab8712', 'Also Steve. Same plan.', 'copy'],
  ['Barb', '#ffb45e', '#c47a2a', 'Barb. Two days from retirement.', 'blast'],
  ['Tim', '#b896f0', '#8261bd', 'Tim. The ad said "fun team."', 'sticky'],
  ['Diet Greg', '#f29a94', '#bd625c', 'Diet Greg. Greg was my dad.', 'step'],
];
// if the joke needs someone dead and they aren't: [who has to be dead, other line]
export const ALT = { Dennis: ['Greg', "I'm Dennis. Greg said I could go first."], Linda: ['Kevin', 'Linda. Kevin looks nervous.'], 'Also Steve': ['Steve', 'Also Steve. Steve usually goes first.'], 'Diet Greg': ['Greg', "Diet Greg. Greg's my dad. Hi, Dad."] };
export const POWER = { step: 'a step', bounce: 'a bounce', blast: 'a blast', sticky: 'sticky walls', copy: 'a copy' };
export const EVENTS = { still: "If I don't move, it can't see me.", crateHi: 'A crate. Finally, a friend.', crate: 'Not a friend.', exit: 'The exit. Easy.', sealed: 'Of course.', home: 'My six-pack!', run: 'They ran.' };
export const CAUSE = { fork: 'a fork', pan: 'a pan', knife: 'a knife', pin: 'a rolling pin', block: 'his friend', flat: 'the ceiling', fall: 'the sink', you: 'you' };
