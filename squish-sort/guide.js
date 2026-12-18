(() => {
  "use strict";
  const voices = [
    "A bright berry chirp", "A low, warm trill", "A tiny bell tone", "A rising whistle",
    "A round little croak", "A falling water drop", "A soft hollow knock", "A dusk coo",
    "A mellow flute note", "A petal-light peep", "A low burbling hum", "A deep ocean sigh"
  ];
  let guide, instruction, lastCall = -Infinity;
  function buildGuide() {
    guide = document.createElement("dialog");
    guide.className = "fieldGuide";
    guide.setAttribute("aria-labelledby", "fieldGuideTitle");
    guide.innerHTML = '<header><h2 id="fieldGuideTitle">Field guide</h2><button type="button" aria-label="Close field guide" autofocus>×</button></header><p class="guideInstruction"></p><div class="guideGrid"></div>';
    instruction = guide.querySelector(".guideInstruction");
    guide.querySelector("header button").onclick = () => guide.close();
    const grid = guide.querySelector(".guideGrid");
    SquishCritters.names.forEach((name, ci) => {
      const card = document.createElement("button");
      card.className = "guideCard";
      card.type = "button";
      const portrait = document.createElement("canvas");
      portrait.width = 144;
      portrait.height = 100;
      portrait.setAttribute("aria-hidden", "true");
      const g = portrait.getContext("2d");
      g.fillStyle = "#c4d1b9";
      g.beginPath();
      g.ellipse(72, 85, 40, 5, 0, 0, Math.PI * 2);
      g.fill();
      SquishCritters.draw(g, 72, 51, 40, ci, 1, ci * .23);
      const label = document.createElement("strong");
      label.textContent = name;
      const voice = document.createElement("span");
      voice.textContent = voices[ci];
      card.append(portrait, label, voice);
      card.onclick = () => {
        if (!S.snd || performance.now() - lastCall < 240) return;
        lastCall = performance.now();
        SquishCritters.call(ci, "hop", tone);
      };
      grid.append(card);
    });
    document.body.append(guide);
  }
  window.openFieldGuide = () => {
    if (!guide) buildGuide();
    if (guide.open) return;
    instruction.textContent = S.snd ? "Tap a creature to hear its call." : "Sound is off. Turn it on in Settings to hear the calls.";
    guide.querySelectorAll(".guideCard").forEach(card => { card.disabled = !S.snd; });
    guide.showModal();
    guide.scrollTop = 0;
  };
})();
