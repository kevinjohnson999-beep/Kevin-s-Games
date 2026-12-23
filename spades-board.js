globalThis.SpadesBoard = (() => {
  const byId = id => document.getElementById(id);
  const node = (tag, cls, label) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (label != null) n.textContent = label;
    return n;
  };
  const label = n => n === -1 ? "Blind Nil" : n === 0 ? "Nil" : n == null ? "\u2014" : String(n);
  const signed = n => n > 0 ? "+" + n : String(n);
  const rank = c => c % 13 || 13;
  const slot = (i, seat) => (i - seat + 4) % 4;
  const compact = n => n.replace(/ \(CPU\)$/, "");
  const current = (v, seat) => v.started && !v.roundPending && v.current === seat;

  function button(text, fn, disabled = false) {
    const b = node("button", "sp-btn", text);
    b.type = "button"; b.disabled = disabled; b.onclick = fn;
    return b;
  }
  function select(name, items, value, change) {
    const select = node("select");
    select.setAttribute("aria-label", name);
    for (const [id, text] of items) select.add(new Option(text, id));
    select.value = value;
    select.onchange = () => change(select.value);
    return select;
  }
  function turn(v, seat) {
    if (!v.started) return v.roundResult.winners.includes(seat) ? "Your team won" : "Opponents won";
    if (v.roundPending) return "Hand " + v.round + " complete";
    const subject = compact(v.players[v.current].name);
    if (v.phase === "bid") return v.current === seat ? "Your bid" : subject + " is bidding";
    if (v.current !== seat) return subject + " to play";
    return v.trick.length ? "Your turn" : "Your lead";
  }
  function scores(v, seat) {
    byId("ckPlayers").replaceChildren(...[0, 1].map(other => {
      const i = (seat + other) % 2;
      const team = node("div", "sp-team" + (other ? " sp-rivals" : ""));
      const total = v.tricks[i] + v.tricks[i + 2];
      const bids = [v.bids[i], v.bids[i + 2]].filter(b => b !== null);
      const sum = bids.reduce((n, b) => n + Math.max(0, b), 0);
      const bid = bids.length ? sum + (bids.length === 1 ? "+" : "") : "\u2014";
      team.append(node("strong", "", other ? "Opponents" : "Our team"), node("b", "", v.players[i].score),
        node("small", "", "Tricks " + total + "/" + bid + " \u00b7 Bags " + v.bags[i]));
      return team;
    }));
  }
  function log(v) {
    const list = byId("ckMoves"), details = byId("ckLog");
    function display() {
      if (!details.open) return;
      list.replaceChildren(...v.moves.slice().reverse().map(m => {
        const name = v.players[m.seat]?.name;
        let text = "Hand " + m.round + " \u00b7 ";
        if (m.type === "score") text += m.totals.map((n,i) => n + " (" + signed(m.points[i]) + ")").join(" to ");
        else if (m.type === "bid") text += name + " bid " + label(m.bid);
        else if (m.type === "play") {
          text += "Trick " + m.trick + " \u00b7 " + name + ": " + PlayingCards.name(m.card);
          if (m.winner != null) text += " \u00b7 " + v.players[m.winner].name + " won";
        } else text += name + (m.type === "timeout" ? " timed out" : " resigned");
        return node("li", "", text);
      }));
    }
    details.ontoggle = display;
    display();
  }
  function player(v, seat, i) {
    const pos = slot(i, seat);
    const p = node("div", "sp-player sp-seat" + pos + (current(v,i) ? " sp-active" : ""));
    p.dataset.seat = i;
    const name = v.players[i].name;
    const who = pos === 0 ? "You" : (pos === 2 ? "Partner \u00b7 " : "") + compact(name);
    const identity = node("strong", "", who); identity.title = name;
    const tally = v.phase === "bid" ? (v.bids[i] === null ? "To bid" : "Bid " + label(v.bids[i])) :
      v.tricks[i] + " / " + label(v.bids[i]);
    const stats = node("span", "", tally);
    stats.setAttribute("aria-label", v.tricks[i] + " tricks, bid " + label(v.bids[i]));
    if (i !== seat && v.counts[i]) {
      const fan = node("span", "sp-fan");
      fan.setAttribute("aria-label", v.counts[i] + " cards");
      for (let k = 0; k < Math.min(3, v.counts[i]); k++) fan.append(PlayingCards.back());
      p.append(fan);
    }
    p.append(identity, stats);
    return p;
  }
  function bidArea(v, seat, opts) {
    const zone = node("div", "sp-bidding");
    if (!current(v, seat)) {
      zone.append(node("span","sp-emblem",PlayingCards.signs[0]), node("strong","","Bidding"));
    } else if (v.hidden) {
      const blind = button("Blind Nil", () => opts.submit({type:"bid",bid:-1}), opts.busy);
      blind.classList.add("sp-secondary");
      zone.append(button("See hand", () => opts.submit({type:"look"}), opts.busy), blind, node("small","","Blind Nil: +200 / -200"));
    } else {
      const items = Array.from({length:14}, (_, n) => [n, n === 0 ? "Nil" : n + (n === 1 ? " trick" : " tricks")]);
      const picker = select("Your bid", items, v.suggested, n => { submit.textContent = "Bid " + label(+n); });
      const submit = button("Bid " + label(v.suggested), () => opts.submit({type:"bid", bid:+picker.value}), opts.busy);
      zone.append(node("small","","Suggested: " + label(v.suggested)), picker, submit);
    }
    return zone;
  }
  function trick(plays, seat, winner) {
    const center = node("div","sp-trick");
    if (!plays.length) center.append(node("span","sp-emblem",PlayingCards.signs[0]));
    for (const p of plays) {
      const tile = PlayingCards.face(p.card);
      tile.classList.add("sp-play" + slot(p.seat, seat));
      if (winner === p.seat) tile.classList.add("sp-won");
      tile.dataset.card = p.card;
      tile.removeAttribute("aria-hidden");
      tile.setAttribute("role","img"); tile.setAttribute("aria-label",PlayingCards.name(p.card));
      center.append(tile);
    }
    return center;
  }
  function drawHand(box, v, opts) {
    const cards = v.hand.slice();
    if (opts.handSort.value === "rank") cards.sort((a,b) => rank(b) - rank(a) || a - b);
    if (opts.handSort.value === "suit") cards.sort((a,b) => Math.floor(a/13) - Math.floor(b/13) || rank(b) - rank(a));
    box.replaceChildren(...cards.map(id => {
      const b = PlayingCards.face(id, "button");
      b.dataset.card = id;
      b.disabled = opts.busy || !v.legal.includes(id);
      if (v.legal.length && !v.legal.includes(id)) b.classList.add("sp-blocked");
      b.onclick = () => opts.submit({type:"play",card:id});
      return b;
    }));
    if (v.hidden) for (let i = 0; i < 13; i++) box.append(PlayingCards.back());
  }
  function recap(v, seat, opts) {
    const box = node("section","sp-recap"), r = v.roundResult;
    if (r.teams) {
      for (const other of [0,1]) {
        const i = (seat+other)%2, team = r.teams[i], pair = [i,i+2];
        const group = node("div","sp-summary");
        const title = node("h3","",other ? "Opponents" : "Our team");
        title.append(node("strong","",signed(team.points)));
        group.append(title);
        for (const s of pair) {
          const row = node("div","sp-stat");
          row.append(node("span","",v.players[s].name), node("b","",v.tricks[s]+" / "+label(v.bids[s])));
          group.append(row);
        }
        const parts = ["Contract " + signed(team.contract), "Bags +" + team.extra];
        if (pair.some(s => v.bids[s] <= 0)) parts.push("Nil " + signed(team.nil));
        if (team.penalty) parts.push("Penalty -" + team.penalty);
        group.append(node("p","",parts.join(" \u00b7 ")));
        box.append(group);
      }
      if (v.roundPending) {
        const ready = v.ready[seat];
        const prompt = ready ? "Waiting for players" : "Ready for next hand";
        box.append(button(prompt, () => opts.submit({type:"next"}), ready || opts.busy),
          node("small","",v.ready.filter(Boolean).length+" of 4 ready"));
      }
    } else {
      box.append(node("p","",v.players[r.loser].name + (r.reason === "timeout" ? " timed out." : " resigned.")));
    }
    if (!v.started) box.append(node("h3","",r.winners.map(i => v.players[i].name).join(" & ") + " win"));
    return box;
  }
  function render(board, v, seat, opts, change) {
    const canAnimate = change && !document.hidden && typeof board.animate === "function" &&
      !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const arrivals = canAnimate ? (change.moves || []).filter(m => m.type === "play") : [];
    const origins = new Map(arrivals.map(m => {
      const from = board.querySelector(m.seat === seat ? '.sp-hand [data-card="'+m.card+'"]' : '[data-seat="'+m.seat+'"]');
      return [m.card, from?.getBoundingClientRect()];
    }));
    scores(v, seat);
    log(v);
    const surface = node("div","sp-felt");
    const top = node("div","sp-top");
    const info = node("div","sp-info");
    const caption = "Hand " + v.round + (v.phase === "play" ? " \u00b7 Trick " + v.number + " of 13" : " \u00b7 First to 500");
    info.append(node("small","",caption), node("h2","",turn(v,seat)));
    top.append(info);
    surface.append(top);
    const area = node("div","sp-area");
    const central = node("div","sp-middle");
    if (v.phase === "recap" && !arrivals.length) surface.append(recap(v,seat,opts));
    else {
      for (let i=0;i<4;i++) area.append(player(v,seat,i));
      if (v.phase === "bid") central.append(bidArea(v,seat,opts));
      else central.append(trick(v.trick,seat));
      area.append(central);
      const controls = node("div","sp-handbar"), hand = node("div","sp-hand");
      if (v.phase === "play" && v.last) {
        const last = button("Last trick", () => {
          const open = last.getAttribute("aria-pressed") !== "true";
          last.setAttribute("aria-pressed",String(open));
          last.textContent = open ? "Back to play" : "Last trick";
          central.replaceChildren(open ? trick(v.last.plays,seat,v.last.winner) : trick(v.trick,seat));
          hint.textContent = open ? compact(v.players[v.last.winner].name) + " won trick " + (v.number-1) : advice;
          hand.inert = open;
        }, opts.busy);
        last.classList.add("sp-secondary");last.setAttribute("aria-pressed","false");
        top.append(last);
      }
      let advice = "Your hand";
      if (v.hidden) advice = "Hand face down";
      else if (v.legal.length && v.trick.length) {
        const lead = Math.floor(v.trick[0].card/13);
        advice = v.hand.some(id=>Math.floor(id/13)===lead) ? "Follow " + PlayingCards.suits[lead] : "Any suit";
      } else if (v.phase === "play") advice = v.broken ? "Spades broken" : "Spades unbroken";
      const hint = node("strong","sp-hint",advice);
      const sort = select("Hand order",[["suit","By suit"],["rank","By rank"],["dealt","As dealt"]],opts.handSort.value, mode => {
        opts.handSort.value=mode;drawHand(hand,v,opts);
      });
      controls.append(hint,sort);
      drawHand(hand,v,opts);
      surface.append(area,controls,hand);
    }
    board.replaceChildren(surface);
    if (!canAnimate) return;
    if (change.deal) {
      const animations = [...surface.querySelectorAll(".sp-hand .sol-card")].map((c,i) =>
        c.animate([{transform:"translateY(-32px) rotate(-9deg)"},{transform:"none"}],
          {duration:200,delay:i*24,fill:"backwards",easing:"ease-out"}));
      if (animations.length) return {duration:500, finished:Promise.allSettled(animations.map(a=>a.finished)), stop:()=>animations.forEach(a=>a.cancel())};
    }
    if (!arrivals.length) return;
    // Computer seats can contribute several cards in one server response. Replay
    // those cards in order and hold each completed trick before the next lead.
    const plays = v.moves.filter(m=>m.type==="play" && m.round===v.round);
    const timers = [], animations = [];
    let duration=0;
    for (const move of arrivals) {
      const pile = plays.filter(m=>m.trick===move.trick);
      const index = pile.indexOf(move);
      if (index < 0) continue;
      const stage = trick(pile.slice(0,index+1),seat,move.winner);
      const animate = () => {
        central.replaceChildren(stage);
        const tile = stage.lastElementChild, to = tile.getBoundingClientRect(), from = origins.get(move.card);
        if (from && from.width && to.width) {
          const dx=from.left+from.width/2-to.left-to.width/2, dy=from.top+from.height/2-to.top-to.height/2;
          animations.push(tile.animate([{transform:"translate("+dx+"px,"+dy+"px) rotate(-9deg) scale(.85)"},{transform:"none"}],
            {duration:235,easing:"ease-out"}));
        }
        if (move.winner != null) surface.querySelector(".sp-hint").textContent = compact(v.players[move.winner].name) + " won trick " + move.trick;
      };
      if (duration) timers.push(setTimeout(animate,duration)); else animate();
      duration += move.winner == null ? 260 : 1050;
    }
    if (!duration) return;
    return {duration, finished:new Promise(resolve=>timers.push(setTimeout(resolve,duration))),
      stop(){timers.forEach(clearTimeout);animations.forEach(a=>a.cancel());}};
  }
  return {render,turn};
})();
