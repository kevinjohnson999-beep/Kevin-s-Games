globalThis.GameAudio = (() => {
  const key = "kevins-games-sound", controls = document.querySelectorAll("[data-game-sound]");
  const buffers = new Map(), playing = new Set(), timers = new Set();
  let enabled = true, interacted = false, context = null, speech = null;
  try { enabled = localStorage.getItem(key) !== "off"; } catch { /* Private browsing. */ }
  const sync = () => { for (const input of controls) input.checked = enabled; };
  const audible = () => enabled && interacted && !document.hidden;

  function unlock() {
    if (!enabled || document.hidden) return;
    if (!interacted) {
      interacted = true;
      try { window.speechSynthesis?.getVoices(); } catch { /* Speech is optional. */ }
    }
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      if (!context || context.state === "closed") context = new Audio();
      if (context.state !== "running") context.resume().catch(() => {});
    } catch { /* Playback must never prevent a turn. */ }
  }
  for (const event of ["pointerdown", "pointerup", "keydown", "click"])
    window.addEventListener(event, e => { if (e.isTrusted) unlock(); }, {capture:true, passive:true});

  function stop() {
    for (const id of timers) clearTimeout(id);
    timers.clear();
    for (const source of playing) {
      try { source.stop(); source.disconnect(); } catch { /* Already ended. */ }
    }
    playing.clear();
    if (speech) {
      speech = null;
      try { window.speechSynthesis?.cancel(); } catch { /* No active voice. */ }
    }
  }
  function setEnabled(value) {
    enabled = value; sync(); if (!value) stop();
  }
  for (const input of controls) input.addEventListener("change", () => {
    setEnabled(input.checked);
    try { localStorage.setItem(key, enabled ? "on" : "off"); } catch { /* Keep the session preference. */ }
    if (enabled) unlock();
  });
  sync();
  window.addEventListener("storage", e => { if (e.key === key || e.key === null) setEnabled(e.newValue !== "off"); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  window.addEventListener("pagehide", stop);

  const rate = 24000, tau = 2 * Math.PI;
  const impacts = {
    sonar: {length:.72,hits:[[0,.8],[.23,.38]],modes:[[1080,.24,.115],[2160,.06,.08]],brush:0},
    splash: {length:.32,hits:[[.04,.7],[.09,.48],[.14,.23]],modes:[[320,.16,.04],[710,.12,.047]],brush:.34},
    hull: {length:.42,hits:[[0,1],[.056,.56]],modes:[[110,.46,.075],[208,.24,.05],[715,.13,.07]],brush:0},
    dice: {length:.24, hits:[[0,.55],[.045,.9],[.094,.65],[.16,.45]], modes:[[810,.22,.014],[1680,.17,.009],[2380,.08,.008]], brush:0},
    solitaire: {length:.105, hits:[[.034,.45]], modes:[[540,.13,.016],[1620,.08,.009]], brush:.27},
    // Two hard contacts, a light hollow disc, and a felt slide with a heavier wooden landing.
    dominoes: {length:.16, hits:[[0,1],[.033,.56]], modes:[[935,.31,.026],[2170,.24,.017],[3185,.14,.009]], brush:0},
    checkers: {length:.14, hits:[[.012,1]], modes:[[615,.28,.022],[1250,.17,.016],[1840,.08,.009]], brush:.06},
    connectfour: {length:.18, hits:[[.005,1],[.052,.35]], modes:[[680,.32,.032],[1310,.18,.018],[2100,.09,.011]], brush:.035},
    chess: {length:.23, hits:[[.055,1]], modes:[[385,.38,.038],[770,.21,.025],[1430,.09,.013]], brush:.14},
  };
  function impact(kind) {
    const {length,hits,modes,brush} = impacts[kind], b = context.createBuffer(1, Math.ceil(length*rate), rate);
    const samples = b.getChannelData(0);
    let seed = 38121, soft = 0;
    for (let i=0; i<samples.length; i++) {
      const t=i/rate; seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/2147483648-1; soft+=.32*(noise-soft);
      const slide=hits[0][0];
      let out=brush && t<slide ? brush*soft*Math.sin(Math.PI*t/slide) : 0;
      for (const [at,strength] of hits) {
        const age=t-at;if(age<0)continue;
        let body=.17*(noise-soft)*Math.exp(-age/.005);
        for(const [hz,volume,decay] of modes) body+=volume*Math.sin(tau*hz*age)*Math.exp(-age/decay);
        out+=strength*Math.min(1,age/.0015)*body;
      }
      samples[i]=out*.72*Math.min(1,(samples.length-i)/96);
    }
    return b;
  }
  function fanfare(round) {
    const notes=round ? [[0,659,.2],[.13,880,.33]] :
      [[0,523,.19],[.13,659,.20],[.26,784,.21],[.42,523,.40],[.42,784,.40],[.42,1047,.43]];
    const b=context.createBuffer(1, Math.ceil((round ? .48 : .87)*rate), rate), samples=b.getChannelData(0);
    for(const [at,hz,length] of notes) {
      const first=Math.round(at*rate), n=Math.floor(length*rate);
      for(let i=0;i<n;i++){
        const t=i/rate, env=Math.min(1,t/.012)*Math.exp(-3.4*t/length)*Math.min(1,(n-i)/240);
        samples[first+i]+=.14*env*(Math.sin(tau*hz*t)+.22*Math.sin(tau*2*hz*t));
      }
    }
    return b;
  }
  function later(fn, ms) {
    if (!audible()) return;
    if (ms<=0) { fn(); return; }
    const id=setTimeout(()=>{timers.delete(id);if(audible())fn();},ms);
    timers.add(id);
  }
  function play(kind) {
    if (!audible() || context?.state!=="running") return;
    try {
      if (!buffers.has(kind)) buffers.set(kind, impacts[kind] ? impact(kind) : fanfare(kind==="round"));
      const source=context.createBufferSource();source.buffer=buffers.get(kind);
      source.connect(context.destination);playing.add(source);
      source.onended=()=>{playing.delete(source);source.disconnect();};
      source.start();
    } catch { /* The device may have lost its audio output. */ }
  }
  function announce(names,round) {
    try {
      const synth=window.speechSynthesis, Utterance=window.SpeechSynthesisUtterance;
      if(!synth || !Utterance)return;
      const local=synth.getVoices().filter(v=>v.localService && /^en\b/i.test(v.lang));
      const voice=local.find(v=>v.default)||local[0];
      // Do not send player names to a cloud voice. A generic cheer still works there.
      const who=names.length===1?names[0]:new Intl.ListFormat("en",{type:"conjunction"}).format(names);
      const line=who+(names.length>1?" share the win!":round?" wins the round!":" wins the game!");
      const u=new Utterance(voice?line+" Congratulations!":round?"Round won!":"Congratulations on the win!");
      u.lang=voice?.lang||"en-US";if(voice)u.voice=voice;
      u.volume=.82;u.rate=1.03;
      if(speech)synth.cancel();speech=u;
      u.onend=u.onerror=()=>{if(speech===u)speech=null;};
      synth.speak(u);
    } catch { /* The fanfare and on-screen result stand on their own. */ }
  }
  function move(kind, delay=0) {
    if(Object.hasOwn(impacts,kind))later(()=>play(kind),Math.max(0,delay-impacts[kind].hits[0][0]*1000));
  }
  function win(names, {round=false,delay=0}={}) {
    const winners=names.filter(name=>typeof name==="string" && name.trim());
    if(!winners.length || !audible())return;
    later(()=>play(round?"round":"win"),delay+100);
    later(()=>announce(winners,round),delay+(round?450:760));
  }
  return {move,win,stop};
})();
