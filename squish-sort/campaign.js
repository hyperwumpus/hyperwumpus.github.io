// Each stack reads bottom to top. Lowercase letters are sleeping blobs.
window.SquishCampaign = (() => {
  const regions = ["Sprout Cay", "Ember Reef", "Moon Marsh"];
  const coast = [4, 0, 6, 2, 8, 1];
  const grove = [3, 9, 10, 4];
  const reef = [5, 1, 11, 7, 2];
  const stages = [
    ["Dock Buddies", ["AAAB","BBBA"], "Tap a jar, then an empty jar to send its top blob hopping."],
    ["Split Peas", ["AABB","BBAA"], "Neighbors of the same color hop together."],
    ["Three's Company", ["AAAB","BBBC","CCCA"], "Bring four friends of one color together."],
    ["Picnic Shuffle", ["AABC","BBCA","CCAB"], "An empty jar gives a crowd somewhere to hop."],
    ["Fern Crossing", ["ABBA","BCCB","CAAC"], "Look one blob below the group you want to move."],
    ["The Greenhouse", ["AABC","BBCD","CCDA","DDAB"], "Gather the four families resting by the ferry."],
    ["Dozing Cove", ["aaAB","bbBC","ccCA"], "Uncover a sleeping blob to reveal its color."],
    ["Warm Pebbles", ["aABB","bbCC","ccAA"], "Clear the top group to wake a friend."],
    ["Coral Chorus", ["aaBC","bbCD","ccDA","ddAB"], "Wake the crews tucked into the coral."],
    ["Crater Lake", ["aBcD","bCdA","cDaB","dAbC"], "A spare jar makes room to uncover another color."],
    ["Cinder Steps", ["aaBC","bbCD","ccDE","ddEA","eeAB"], "Pick a crew and uncover its scattered members."],
    ["Ember Bloom", ["aBcD","bCdE","cDeA","dEaB","eAbC"], "Five sleepy crews need a ride."],
    ["Moon Gate", ["AAAB","BBAC","CCCB"], "Finish the green crew to open the sealed jar.", "A"],
    ["Firefly Ferry", ["ABBA","BCCB","CAAC"], "Gather the pink crew to lift the seal.", "B"],
    ["Lantern Pool", ["aABC","bBCD","cCDA","dDAB"], "The blue crew holds the seal key.", "C"],
    ["Silver Reeds", ["aBcD","bCdA","cDaB","dAbC"], "Wake the yellow crew to open the spare jar.", "D"],
    ["Tidal Echo", ["aABC","bBCD","cCDE","dDEA","eEAB"], "The purple crew opens the moon gate.", "E"],
    ["Last Light", ["aBcD","bCdE","cDeF","dEfA","eFaB","fAbC"], "Gather the orange crew beneath the last lantern.", "F"]
  ];
  function get(n) {
    if (!Number.isInteger(n) || n < 1 || n > stages.length) return null;
    const [title, stacks, guidance, key] = stages[n - 1];
    const palette = n >= 7 && n <= 12 ? reef : n >= 4 && n <= 6 ? grove : coast;
    const color = letter => palette[letter.toUpperCase().charCodeAt(0) - 65];
    const jars = stacks.map(stack => Array.from(stack, letter => ({c:color(letter), z:letter !== letter.toUpperCase()})));
    jars.push([], []);

    const regionIndex = Math.floor((n - 1) / 6);
    return {title, guidance, region:regions[regionIndex], regionIndex, jars,
      lock:key ? {index:jars.length - 1, color:color(key)} : null};
  }
  return {get, regions, length:stages.length};
})();
