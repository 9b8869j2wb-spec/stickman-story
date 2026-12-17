// Calm background music: an original, slowly wandering piano loop made in the browser
// (no audio file). Starts on the first tap or key press, because browsers block sound
// before that. The corner button turns it off and on; the choice is remembered.
(function () {
  const KEY = "stickman-music";
  let ctx, master, playing = false, timer = null, bar = 0;

  // Gentle chords (MIDI note numbers): Fmaj7, Am7, Dm9, Cadd9, Bbmaj7, Fmaj7/A, Gm7, Csus
  const CHORDS = [
    [41, 53, 57, 60, 64], [45, 52, 55, 60, 64], [38, 53, 57, 60, 64], [36, 52, 55, 62, 64],
    [46, 53, 57, 62, 65], [45, 53, 57, 60, 64], [43, 50, 53, 58, 62], [36, 53, 55, 60, 65],
  ];
  const MELODY = [65, 67, 69, 72, 74, 76, 77, 79, 81]; // F major pentatonic-ish, upper register
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  function reverb() {
    const len = ctx.sampleRate * 3.5, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
    }
    const r = ctx.createConvolver(); r.buffer = buf; return r;
  }

  function note(m, t, vel, len) {
    const g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 1800 + vel * 1200;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(vel * 0.35, t + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    [[1, 1], [2, 0.25], [3, 0.08]].forEach(([mult, amp]) => {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = mult === 1 ? "triangle" : "sine";
      o.frequency.value = hz(m) * mult; o.detune.value = (Math.random() - 0.5) * 4;
      og.gain.value = amp; o.connect(og).connect(g);
      o.start(t); o.stop(t + len + 0.1);
    });
    g.connect(f).connect(master);
  }

  const BAR = 4.8; // seconds per chord: slow and spacious
  function scheduleBar() {
    const t0 = ctx.currentTime + 0.1, ch = CHORDS[bar % CHORDS.length];
    note(ch[0], t0, 0.16, BAR + 2);                          // soft bass
    ch.slice(1).forEach((m, i) => note(m, t0 + 0.9 + i * 0.35, 0.07, BAR));   // rolled chord
    const n = 1 + Math.floor(Math.random() * 3);             // a few wandering melody notes
    for (let i = 0; i < n; i++) {
      if (Math.random() < 0.25) continue;                    // leave some silence
      const m = MELODY[Math.floor(Math.random() * MELODY.length)];
      note(m, t0 + 1.6 + i * (BAR / 3) + Math.random() * 0.3, 0.09, 3.5);
    }
    bar++;
  }

  function start() {
    if (playing) return;
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0;
      const dry = ctx.createGain(), wet = ctx.createGain(), rv = reverb();
      dry.gain.value = 0.7; wet.gain.value = 0.5;
      master.connect(dry).connect(ctx.destination);
      master.connect(rv).connect(wet).connect(ctx.destination);
    }
    ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0.5, ctx.currentTime, 1.5);  // fade in
    playing = true; scheduleBar();
    timer = setInterval(scheduleBar, BAR * 1000);
    paint();
  }

  function stop() {
    if (!playing) return;
    playing = false; clearInterval(timer);
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.4);    // fade out
    paint();
  }

  const btn = document.createElement("button");
  btn.type = "button";
  btn.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:9999;width:44px;height:44px;" +
    "border-radius:50%;border:none;background:rgba(0,0,0,.55);color:#fff;font-size:20px;" +
    "cursor:pointer;line-height:44px;padding:0;opacity:.8";
  function paint() {
    btn.textContent = playing ? "\u266B" : "\u{1F507}";
    btn.title = btn.ariaLabel = playing ? "Turn music off" : "Turn music on";
  }
  btn.addEventListener("click", e => {
    e.stopPropagation();
    if (playing) { stop(); localStorage.setItem(KEY, "off"); }
    else { localStorage.setItem(KEY, "on"); start(); }
  });

  function firstTouch() {
    removeEventListener("pointerdown", firstTouch); removeEventListener("keydown", firstTouch);
    if (localStorage.getItem(KEY) !== "off") start();
  }
  addEventListener("pointerdown", firstTouch); addEventListener("keydown", firstTouch);
  addEventListener("DOMContentLoaded", () => { paint(); document.body.appendChild(btn); });
  if (document.readyState !== "loading") { paint(); document.body.appendChild(btn); }
})();
