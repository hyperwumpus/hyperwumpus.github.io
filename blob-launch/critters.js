// Each silhouette is drawn in a two-unit square, with the face centered at the origin.
(() => {
  "use strict";
  const species = [
    // name, body color, symbol, silhouette, voice pitch, interval, timbre
    ["Berrybat", "#ff4d6d", "♥", "M-.9 .2 Q-1 -.1 -.84 -.28 L-.89 -.88 Q-.84 -1 -.42 -.66 Q0 -.82 .42 -.66 Q.85 -1 .89 -.88 L.84 -.28 Q1 .08 .85 .46 Q.68 .92 0 .92 Q-.76 .94 -.9 .2Z", 410, 1.5, "triangle"],
    ["Cinderfin", "#ff9f1c", "▲", "M-.9 .24 Q-.95 -.36 -.48 -.54 Q-.48 -.91 -.2 -.99 Q-.2 -.72 -.04 -.68 Q.16 -.9 .21 -1 Q.41 -.81 .39 -.58 Q.93 -.35 .9 .27 Q.85 .92 0 .91 Q-.77 .95 -.9 .24Z", 265, 1.32, "triangle"],
    ["Sunstar", "#ffd93d", "★", "M-.23 -.62 Q0 -1.24 .25 -.62 L.73 -.58 Q1.14 -.55 .82 -.14 L.65 .12 L.78 .59 Q.83 .96 .4 .81 L0 .65 L-.43 .85 Q-.84 1 -.72 .52 L-.63 .15 L-.9 -.19 Q-1.13 -.52 -.75 -.56Z", 720, 1.25, "sine"],
    ["Pipling", "#8ce03f", "✚", "M-.88 .32 Q-.98 -.32 -.38 -.52 Q-.8 -.68 -.7 -.98 Q-.24 -.98 -.09 -.63 Q.06 -1.03 .59 -.99 Q.54 -.7 .23 -.51 Q.91 -.38 .9 .28 Q.86 .94 0 .92 Q-.77 .93 -.88 .32Z", 580, 1.68, "sine"],
    ["Bogbutton", "#2ec27e", "●", "M-.91 .18 Q-1 -.13 -.82 -.39 Q-.98 -.87 -.59 -.92 Q-.36 -.96 -.24 -.62 L.24 -.62 Q.4 -.99 .66 -.9 Q.97 -.81 .83 -.38 Q1 -.07 .89 .37 Q.76 .88 0 .88 Q-.78 .88 -.91 .18Z", 165, .8, "triangle"],
    ["Tidewing", "#2bd9d9", "◆", "M-.73 -.34 Q-.46 -.8 0 -.79 Q.49 -.82 .7 -.35 Q1.15 -.66 .94 -.17 L.79 .05 Q1.14 .02 .87 .35 L.65 .51 Q.49 .91 0 .91 Q-.5 .9 -.65 .51 L-.88 .35 Q-1.12 .04 -.8 .06 L-.96 -.19 Q-1.12 -.66 -.73 -.34Z", 480, .75, "sine"],
    ["Foamblock", "#4aa8ff", "■", "M-.87 -.46 Q-.89 -.77 -.51 -.8 L.49 -.8 Q.89 -.82 .89 -.44 L.9 .51 Q.89 .91 .48 .91 L-.49 .91 Q-.91 .9 -.9 .48Z", 226, 1.12, "triangle"],
    ["Moonmoth", "#6265ff", "☾", "M-.65 .47 Q-1 .19 -.9 -.4 Q-.86 -.98 -.46 -.73 L-.1 -.4 Q0 -.58 .12 -.4 L.48 -.74 Q.93 -1.01 .92 -.36 Q.99 .15 .65 .46 Q.58 .94 .2 .78 L0 .65 L-.23 .81 Q-.58 .92 -.65 .47Z", 360, .67, "sine"],
    ["Plumcap", "#b46bff", "♣", "M-.9 .1 Q-1 -.17 -.75 -.51 Q-.47 -.94 0 -.96 Q.47 -.94 .78 -.48 Q1.08 -.09 .89 .11 Q.79 .24 .63 .19 Q.71 .92 .1 .92 L-.15 .92 Q-.71 .88 -.64 .18 Q-.83 .23 -.9 .1Z", 300, 1.2, "sine"],
    ["Petalpuff", "#ff7ad9", "✿", "M-.8 -.27 Q-.98 -.74 -.53 -.78 Q-.31 -.82 -.22 -.66 Q.02 -1.19 .32 -.82 L.41 -.66 Q.94 -.87 .89 -.36 L.81 -.18 Q1.14 .15 .83 .42 Q.71 .54 .57 .52 Q.4 1.03 .02 .81 Q-.36 1.01 -.57 .57 Q-1.04 .57 -.92 .12 Q-1.04 -.13 -.8 -.27Z", 625, 1.41, "sine"],
    ["Pebblepaw", "#a8714a", "☀", "M-.83 -.21 Q-1.08 -.73 -.72 -.85 Q-.47 -.94 -.34 -.67 Q.04 -.8 .34 -.67 Q.55 -.96 .8 -.81 Q1.06 -.64 .84 -.23 Q1 .27 .76 .63 Q.51 .94 0 .92 Q-.55 .94 -.78 .62 Q-1 .28 -.83 -.21Z", 192, .9, "triangle"],
    ["Driftwhale", "#9aa4b8", "♪", "M-.89 .23 Q-.99 -.35 -.5 -.61 Q-.29 -.76 -.04 -.67 Q-.22 -.93 -.05 -1 Q.12 -.99 .17 -.78 Q.37 -.98 .49 -.82 Q.48 -.69 .27 -.6 Q.72 -.46 .73 -.04 Q.83 -.27 .98 -.27 Q1 .11 .84 .28 Q.95 .46 .98 .49 Q.73 .62 .54 .44 Q.31 .91 -.12 .88 Q-.76 .92 -.89 .23Z", 146, 1.5, "sine"]
  ].map(([name, color, symbol, outline, pitch, interval, wave]) => ({
    name, color, symbol, outline: new Path2D(outline), pitch, interval, wave
  }));
  const sleeper = new Path2D("M-.9 .17 Q-.97 -.76 0 -.77 Q.95 -.76 .9 .2 Q.83 .9 0 .9 Q-.83 .9 -.9 .17Z");
  function oval(g, x, y, w, h, ink, tilt = 0) {
    g.fillStyle = ink;
    g.beginPath();
    g.ellipse(x, y, w, h, tilt, 0, Math.PI * 2);
    g.fill();
  }
  function draw(g, x, y, r, ci, mood, time, opt = {}) {
    const s = species[ci] || species[0];
    const asleep = !!opt.z;
    const phase = time * (1.7 + ci % 4 * .28) + ci + x * .022;
    const squash = Math.max(-.8, Math.min(1, opt.sq ?? opt.land ?? 0));
    const breath = Math.sin(phase) * (asleep ? .018 : .027);
    g.save();
    g.translate(x, y + squash * r * .13);
    g.scale(r * (1 + squash * .16 - breath), r * (1 - squash * .16 + breath));
    g.rotate(asleep ? -.035 : Math.sin(phase * .64) * (mood === 2 ? .065 : .022));
    const body = asleep ? sleeper : s.outline;
    const color = asleep ? "#8894ab" : s.color;
    g.fillStyle = color;
    g.fill(body);
    g.lineWidth = .065;
    g.strokeStyle = "rgba(25,27,51,.83)";
    g.stroke(body);
    const shine = g.createLinearGradient(-.2, -.86, .22, .88);
    shine.addColorStop(0, "rgba(255,255,233,.48)");
    shine.addColorStop(.45, "rgba(255,255,255,0)");
    shine.addColorStop(1, "rgba(44,17,55,.34)");
    g.fillStyle = shine;
    g.fill(body);
    if (!asleep) oval(g, -.37, -.45, .16, .065, "rgba(255,255,255,.71)", -.34);
    const dark = "#20213b";
    const blink = asleep || Math.sin(phase * .57) > .992;
    g.strokeStyle = dark;
    g.lineWidth = .073;
    g.lineCap = "round";
    for (const side of [-1, 1]) {
      const eye = side * .28;
      if (blink) {
        g.beginPath(); g.moveTo(eye - .11, -.055);
        g.quadraticCurveTo(eye, .06, eye + .11, -.055); g.stroke();
      } else {
        oval(g, eye, -.06, .145, .174, "#fff9e9");
        const pupil = eye + .034 * (opt.look || 0);
        oval(g, pupil, -.056, .087, .119, dark);
        oval(g, pupil - .023, -.105, .029, .029, "#fff");
      }
    }
    g.beginPath();
    if (asleep || mood === 2) {
      oval(g, 0, .235, asleep ? .054 : .124, asleep ? .046 : .129, dark);
    } else {
      g.moveTo(-.112, .22);
      g.quadraticCurveTo(0, mood === 1 ? .38 : .18, .112, .22); g.stroke();
    }
    if (asleep || opt.symbol) {
      g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "bold .51px system-ui,sans-serif"; g.fillStyle = dark;
      g.fillText(asleep ? "z" : s.symbol, 0, .59);
    }
    g.restore();
  }
  function call(ci, event, tone) {
    const s = species[ci] || species[0];
    const f = s.pitch * .86;
    if (event === "pick") tone(f, f * s.interval, .155, s.wave, .041);
    if (event === "hop") {
      tone(f * .88, f * s.interval * 1.2, .15, s.wave, .044);
      tone(f * 1.08, f * .92, .14, "sine", .025, .10);
    }
    if (event === "home") {
      [1, 1.25, 1.5].forEach((note, i) =>
        tone(f * note, f * note * 1.035, .28, s.wave, .037, i * .14));
    }
  }
  window.SquishCritters = { names: species.map(s => s.name), colors: species.map(s => s.color), draw, call };
})();
