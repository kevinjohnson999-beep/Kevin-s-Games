globalThis.Rummy500Board = (() => {
  "use strict";
  const C = globalThis.PlayingCards;
  const reduced = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
  let live = null;

  function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function group(tag, cls, label) {
    const n = node(tag, cls);
    if (tag === "div") n.setAttribute("role", "group");
    n.setAttribute("aria-label", label);
    return n;
  }
  function button(s, key, label, fn, disabled = false, cls = "r500-command") {
    const n = node("button", cls, label);
    n.type = "button"; n.dataset.r500Key = key; n.disabled = disabled;
    n.onclick = () => { if (live === s && s.root.contains(n) && !n.disabled) fn(); };
    return n;
  }
  const plural = (n, word = "card") => n + " " + word + (n === 1 ? "" : "s");
  const pname = (v, i) => v.players[i]?.name ?? "Player " + (i + 1);
  const hasSeat = s => Number.isInteger(s.seat) && !!s.v.players[s.seat];
  const active = v => v.started && !v.roundPending;
  const turn = s => hasSeat(s) && active(s.v) && s.v.current === s.seat;
  const phase = (s, p) => turn(s) && s.v.phase === p;
  const choiceKey = u => (u.meld ?? "new") + ":" + u.cards.slice().sort((a, b) => a - b).join(",");
  const exact = (cards, ids) => cards.length === ids.size && cards.every(c => ids.has(c));
  const plays = (s, ids) => phase(s, "play") ? s.v.legal.plays.filter(p => exact(p.cards, ids)) : [];
  const pickup = (s, id) => phase(s, "draw") ? s.v.legal.pickups.find(p => p.card === id) : null;
  const uses = (s, id) => pickup(s, id)?.uses.filter(u => u.cards.includes(id)) ?? [];
  const top = s => s.v.discard.at(-1);
  const destination = (v, i) => i === null ? "New meld" :
    "#" + (i + 1) + " " + pname(v, v.melds[i].seat) + "'s " + v.melds[i].kind;
  function controlFocus(s, key, scroll = false) {
    const target = key && s.body.querySelector('[data-r500-key="' + key + '"]:not(:disabled)');
    if (!target) return false;
    target.focus({preventScroll: !scroll}); return true;
  }
  function submit(s, a) {
    if (live === s && !s.opts.busy && hasSeat(s)) s.opts.submit(a);
  }
  function play(s, p) { submit(s, {type: "play", cards: p.cards.slice(), meld: p.meld}); }
  function take(s, id, target) {
    const p = pickup(s, id);
    if (p && id === top(s)) { submit(s, {type: "take", card: id}); return; }
    s.pile = id;
    const allowed = uses(s, id), preferred = allowed.filter(u => u.meld === target);
    s.use = preferred.length === 1 ? choiceKey(preferred[0]) :
      allowed.length === 1 ? choiceKey(allowed[0]) : null;
    paint(s, allowed.length ? "use" : "pile-" + id, allowed.length > 0);
  }
  function paper(id, place) {
    const n = C.face(id);
    if (place) { n.dataset.r500Card = id; n.dataset.place = place; }
    n.title = C.name(id); return n;
  }
  function seatMark(i) {
    const n = node("span", "r500-seat-mark", "P" + (i + 1));
    n.dataset.ink = i; return n;
  }
  function heading(title, detail) {
    const row = node("div", "r500-section-head");
    row.append(node("h3", null, title));
    if (detail != null) row.append(node("span", "r500-detail", detail));
    return row;
  }
  function turnText(s, seat, phase) {
    const who = seat === s.seat ? "Your turn" : pname(s.v, seat) + "'s turn";
    return who + (phase === "draw" ? " to draw" : " to meld or discard");
  }
  function phaseText(s) {
    const v = s.v;
    if (v.roundPending) return "Hand complete";
    if (!v.started) return v.roundResult ? "Match complete" : "Waiting for players";
    return turnText(s, v.current, v.phase);
  }
  function banner(s) {
    const head = node("header", "r500-banner"), left = node("div", "r500-instructions"), goal = node("div", "r500-goal");
    left.append(node("p", "r500-kicker", "Hand " + s.v.round), node("h2", null, phaseText(s)));
    // Share one grid cell with each player's longest prompt so wrapping never moves the piles.
    s.v.players.forEach((_, seat) => {
      const measure = node("span", null, turnText(s, seat, "play"));
      measure.setAttribute("aria-hidden", "true");
      left.append(measure);
    });
    goal.append(node("span", null, "First to"), node("b", null, s.v.target));
    head.append(left, goal); return head;
  }
  function usePanel(s) {
    const id = s.pile, pile = s.v.discard, n = pile.length - pile.indexOf(id);
    const panel = group("section", "r500-pickup", "Discard selection"), line = node("div", "r500-section-head");
    const close = button(s, "cancel-pick", "Cancel", () => {
      s.pile = s.use = null; paint(s, "pile-" + id);
    }, false, "r500-link");
    line.append(node("h4", null, C.name(id)), close); panel.append(line);
    const allowed = uses(s, id);
    if (!allowed.length || id === top(s)) {
      panel.append(node("p", null, phase(s, "draw") && id !== top(s) ?
        "No legal immediate play for this card." : "Discard " + (pile.indexOf(id) + 1) + " of " + pile.length + "."));
      return panel;
    }
    const label = node("label", "r500-field"), select = node("select");
    label.append(node("span", null, "Immediate play for " + C.name(id)));
    select.dataset.r500Key = "use"; select.disabled = !!s.opts.busy;
    const prompt = node("option", null, "Choose a play"); prompt.value = ""; select.append(prompt);
    for (const u of allowed) {
      const opt = node("option", null, destination(s.v, u.meld) + ": " + u.cards.map(C.name).join(", "));
      opt.value = choiceKey(u); select.append(opt);
    }
    const chosen = allowed.find(u => choiceKey(u) === s.use);
    select.value = chosen ? s.use : "";
    select.onchange = () => { s.use = select.value || null; paint(s, "use"); };
    label.append(select);
    panel.append(node("p", null, "Take this card and the " + (n - 1) + " above it together."), label);
    if (chosen) {
      const preview = node("p", "r500-preview");
      preview.append(node("strong", null, destination(s.v, chosen.meld) + ": "), chosen.cards.map(C.name).join(", "));
      panel.append(preview);
    }
    panel.append(button(s, "confirm-take", "Take " + plural(n) + " & play", () => {
      const u = uses(s, id).find(x => choiceKey(x) === s.use);
      if (u && id !== top(s)) submit(s, {type: "take", card: id, use: {cards: u.cards.slice(), meld: u.meld}});
    }, s.opts.busy || !chosen, "r500-command r500-primary"));
    return panel;
  }
  function drawArea(s) {
    const v = s.v, area = group("section", "r500-draw", "Draw piles"), stock = node("div", "r500-stock");
    stock.append(heading("Stock"));
    const canStock = phase(s, "draw") && v.legal.stock && v.stockCount > 0;
    const deck = button(s, "stock", "", () => submit(s, {type: "draw-stock"}), s.opts.busy || !canStock, "r500-deck");
    const art = v.stockCount ? C.back() : node("span", "r500-slot", "Empty");
    art.dataset.r500Stock = ""; deck.setAttribute("aria-label", v.stockCount ? "Draw from stock, " + plural(v.stockCount) : "Stock empty");
    if (canStock) deck.dataset.r500Drag = "stock";
    deck.append(art, node("span", "r500-detail", plural(v.stockCount))); stock.append(deck); area.append(stock);
    const waste = group("div", "r500-waste", "Discard pile, oldest to newest");
    waste.dataset.r500Drop = "discard"; waste.append(heading("Discard pile", plural(v.discard.length)));
    const list = node("div", "r500-river"); list.dataset.r500List = "pile";
    const start = s.pile == null ? -1 : v.discard.indexOf(s.pile);
    const markRange = start >= 0 && s.pile !== top(s) && uses(s, s.pile).length > 0;
    v.discard.forEach((id, i) => {
      const last = i === v.discard.length - 1, legal = pickup(s, id);
      const c = button(s, "pile-" + id, "", () => {
        if (s.pile === id && !(last && legal)) { s.pile = s.use = null; paint(s); } else take(s, id);
      }, s.opts.busy, "r500-pile-card");
      const action = legal && last ? "Take " : "Select ";
      c.setAttribute("aria-label", action + C.name(id) + ", " + (last ? "top discard" : "discard " + (i + 1) + " of " + v.discard.length));
      c.title = c.getAttribute("aria-label");
      if (!last || !legal) c.setAttribute("aria-pressed", String(s.pile === id));
      if (legal && (last || legal.uses.length)) c.dataset.r500Drag = "pile";
      c.dataset.id = id;
      if (markRange && i >= start) c.classList.add("r500-taking");
      c.append(paper(id, "pile"), node("span", "r500-position", last ? "Top" : String(i + 1)));
      list.append(c);
    });
    if (!v.discard.length) list.append(node("span", "r500-empty", "Empty pile"));
    waste.append(list); area.append(waste);
    if (s.pile != null) area.append(usePanel(s));
    if (turn(s) && v.legal.endStock) area.append(button(s, "end-stock", "End hand: stock empty",
      () => submit(s, {type: "end-stock"}), s.opts.busy, "r500-command r500-end-stock"));
    return area;
  }
  function ordered(s) {
    const ids = s.order.slice();
    if (s.handSort.value === "rank") ids.sort((a, b) => a % 13 - b % 13 || a - b);
    if (s.handSort.value === "suit") ids.sort((a, b) => a - b);
    return ids;
  }
  function arrange(s, id, target, after) {
    if (target === id || target == null) return;
    const list = ordered(s).filter(c => c !== id);
    list.splice(list.indexOf(target) + Number(after), 0, id); s.order = list; s.handSort.value = "manual";
    paint(s, "hand-" + id);
  }
  function selectionNote(s, available) {
    const picked = s.selected;
    if (!picked.size) return "";
    if (!turn(s)) return "Wait for your turn to meld.";
    if (phase(s, "draw")) return "Draw a card before melding.";
    if (available.length || picked.size === 1) return "";
    const remaining = s.v.hand.filter(c => !picked.has(c));
    if (remaining.length === 1 && !s.v.legal.discards.includes(remaining[0]))
      return "You can't leave the discard you just picked up as your only card.";
    return picked.size < 3 ? "A new meld needs at least three cards." :
      "A new meld needs matching ranks or consecutive cards of one suit.";
  }
  function rack(s) {
    const v = s.v, hand = group("section", "r500-hand", "Your hand"); hand.dataset.r500Drop = "hand";
    const head = heading("Your hand", plural(s.order.length)), sort = node("select", "r500-sort");
    sort.setAttribute("aria-label", "Arrange your hand"); sort.dataset.r500Key = "sort";
    for (const [value, name] of [["manual", "My order"], ["suit", "By suit"], ["rank", "By rank"]]) {
      const opt = node("option", null, name); opt.value = value; sort.append(opt);
    }
    sort.value = s.handSort.value; sort.onchange = () => { s.handSort.value = sort.value; paint(s); };
    head.append(sort); hand.append(head);
    const list = group("div", "r500-rack", "Hand cards"); list.dataset.r500List = "hand";
    for (const id of ordered(s)) {
      const c = button(s, "hand-" + id, "", () => {
        if (s.selected.has(id)) s.selected.delete(id); else s.selected.add(id);
        paint(s, "hand-" + id);
      }, s.opts.busy, "r500-hand-card");
      c.dataset.id = id; c.dataset.r500Drag = "hand"; c.dataset.r500Drop = "order-" + id;
      c.title = C.name(id); c.setAttribute("aria-label", c.title); c.setAttribute("aria-pressed", String(s.selected.has(id)));
      c.setAttribute("aria-keyshortcuts", "Alt+ArrowLeft Alt+ArrowRight");
      c.append(paper(id, "hand")); list.append(c);
    }
    hand.append(list);
    const picked = s.selected, available = plays(s, picked), one = picked.size === 1 ? [...picked][0] : null;
    const actions = node("div", "r500-selection r500-actions"), canPlay = phase(s, "play");
    actions.append(node("span", null, picked.size ? picked.size + " selected" : "No cards selected"));
    if (canPlay || picked.size) {
      const fresh = available.find(p => p.meld === null);
      const add = button(s, "new", "New meld", () => play(s, fresh), s.opts.busy || !fresh, "r500-command r500-primary");
      add.dataset.r500Drop = "new"; actions.append(add);
    }
    if (picked.size) actions.append(button(s, "clear", "Clear", () => {
      const first = [...picked][0]; picked.clear(); paint(s, "hand-" + first);
    }, s.opts.busy, "r500-link"));
    hand.append(actions);
    const note = selectionNote(s, available);
    if (note) hand.append(node("p", "r500-note", note));
    if (!canPlay) return hand;
    for (const p of available.filter(p => p.meld !== null)) {
      const lay = button(s, "lay-" + p.meld, "Lay off on " + destination(v, p.meld), () => play(s, p), s.opts.busy);
      lay.dataset.r500Drop = "meld-" + p.meld; actions.append(lay);
    }
    const toss = button(s, "discard", "Discard", () => submit(s, {type: "discard", card: one}),
      s.opts.busy || !v.legal.discards.includes(one));
    toss.dataset.r500Drop = "discard"; actions.append(toss);
    if (one !== null && !v.legal.discards.includes(one)) hand.append(node("p", "r500-note", "This card cannot be discarded this turn."));
    return hand;
  }
  function field(s) {
    const v = s.v, area = group("section", "r500-field-melds", "Public melds");
    area.append(heading("Table melds", plural(v.melds.length, "meld")));
    const targets = plays(s, s.selected);
    v.players.forEach((player, seat) => {
      const row = node("section", "r500-seat"), title = node("h4", "r500-seat-head"), mark = seatMark(seat);
      mark.dataset.r500Seat = seat;
      title.append(mark, node("span", null, player.name), node("small", null, v.counts[seat] + " held"));
      row.append(title);
      v.melds.forEach((m, index) => {
        if (m.seat !== seat) return;
        const name = destination(v, index), meld = group("div", "r500-meld", name);
        meld.dataset.r500Drop = "meld-" + index;
        const bar = node("div", "r500-meld-head"), p = targets.find(x => x.meld === index);
        bar.append(node("strong", null, "Meld " + (index + 1)), node("span", null, m.kind === "run" ? "Run" : "Set"));
        if (p) bar.append(button(s, "table-lay-" + index, "Lay off here", () => play(s, p), s.opts.busy, "r500-link"));
        const cards = node("div", "r500-exposed");
        m.cards.forEach((id, i) => {
          const owner = m.owners[i], name = C.name(id) + ", credited to " + pname(v, owner);
          const item = node("span", "r500-credit"); item.setAttribute("role", "img"); item.setAttribute("aria-label", name); item.title = name;
          const face = paper(id, "meld-" + index); face.dataset.owner = owner;
          item.append(face, seatMark(owner)); cards.append(item);
        });
        meld.append(bar, cards); row.append(meld);
      });
      if (row.childElementCount === 1) row.append(node("p", "r500-empty", "No melds yet"));
      area.append(row);
    });
    return area;
  }
  function recap(s) {
    const v = s.v, r = v.roundResult, scored = r.reason === "out" || r.reason === "stock";
    const winners = r.winners?.length ? r.winners : r.winner != null ? [r.winner] : [];
    const timeout = r.reason === "timeout", loser = r.loser == null ? null : pname(v, r.loser);
    const result = group("section", "r500-recap", "Hand result");
    const title = r.reason === "out" ? pname(v, r.out) + " went out" : r.reason === "stock" ? "Stock exhausted" :
      loser ? loser + (timeout ? " timed out" : " resigned") : timeout ? "Turn expired" : "Resignation";
    result.append(node("h3", null, title));
    if (winners.length) result.append(node("p", "r500-winner", winners.map(i => pname(v, i)).join(", ") +
      (winners.length === 1 ? " wins the match" : " win the match")));
    const table = node("table", "r500-scores"), head = table.createTHead().insertRow();
    table.createCaption().textContent = scored ? "Hand " + v.round + " scorecard" : "Match results";
    for (const col of scored ? ["Player", "Laid", "Held", "Net", "Total"] : ["Player", "Result", "Total"]) {
      const th = node("th", null, col); th.scope = "col"; head.append(th);
    }
    const body = table.createTBody(), held = node("div", "r500-held");
    v.players.forEach((p, i) => {
      const tr = body.insertRow(), th = node("th", null, p.name); th.scope = "row"; tr.append(th);
      if (scored) {
        const row = r.rows[i];
        for (const value of [row.laid, row.held, row.net > 0 ? "+" + row.net : row.net, row.total]) tr.insertCell().textContent = value;
        const entry = group("section", "r500-held-row", p.name + "'s remaining hand");
        entry.append(heading(p.name, plural(row.hand.length) + " held"));
        const faces = node("div", "r500-exposed");
        if (row.hand.length) {
          faces.setAttribute("role", "img"); faces.setAttribute("aria-label", row.hand.map(C.name).join(", "));
          for (const id of row.hand) faces.append(paper(id));
        } else faces.append(node("span", "r500-empty", "No cards held"));
        entry.append(faces); held.append(entry);
      } else {
        tr.insertCell().textContent = winners.includes(i) ? "Winner" : i === r.loser ? (timeout ? "Timed out" : "Resigned") : "Finished";
        tr.insertCell().textContent = p.score;
      }
    });
    result.append(table);
    if (v.roundPending && hasSeat(s)) {
      const ready = !!v.ready?.[s.seat], line = node("div", "r500-next");
      line.append(button(s, "next", ready ? "Waiting for players" : "Ready for next hand", () => submit(s, {type: "next"}),
        s.opts.busy || ready || !v.legal.next, "r500-command r500-primary"));
      if (v.ready) line.append(node("span", "r500-detail", v.ready.filter(Boolean).length + " of " + v.players.length + " ready"));
      result.append(line);
    }
    if (scored) result.append(held);
    return result;
  }

  function paint(s, focus, scroll = false, keepFlights = false) {
    if (!keepFlights) stopFlights(s);
    const old = document.activeElement, key = s.body.contains(old) ? old.dataset.r500Key : null;
    const river = s.body.querySelector(".r500-river"), pos = river?.scrollTop ?? 0;
    const pinned = !river || river.scrollHeight - river.clientHeight - pos < 2;
    const v = s.v, sections = [banner(s)];
    if (!active(v) && v.roundResult) sections.push(recap(s));
    else if (active(v)) {
      const layout = node("div", "r500-layout"), main = node("div", "r500-main");
      main.append(drawArea(s));
      if (hasSeat(s)) main.append(rack(s));
      layout.append(main, field(s)); sections.push(layout);
    }
    s.body.replaceChildren(...sections);
    // A busy-only redraw replaces the controls, not the movement already in progress.
    if (keepFlights) for (const flight of s.flights) flight.rebind();
    const stack = s.body.querySelector(".r500-river");
    if (stack) stack.scrollTop = pinned ? stack.scrollHeight : pos;
    const text = [phaseText(s), s.pile != null ? C.name(s.pile) + " selected" : "",
      s.selected.size ? plural(s.selected.size) + " selected" : "",
      s.body.querySelector(".r500-hand .r500-note")?.textContent ||
        (s.body.querySelector('[data-r500-key="new"]:enabled') ? "New meld available" : "")
    ].filter(Boolean).join(". ");
    if (s.status.textContent !== text) s.status.textContent = text;
    const restore = focus || key || (old === s.root && s.bookmark);
    if (restore) {
      if (controlFocus(s, restore, scroll)) s.bookmark = null;
      else {
        s.bookmark = restore; s.root.focus({preventScroll: true});
      }
    }
  }

  // Snapshots contain only cards actually on this viewer's table. Stock travel
  // uses anonymous backs; no move card (including a stock-draw payload) is read.
  function positions(s) {
    const spot = n => n && {rect: n.getBoundingClientRect(), n};
    const cards = new Map(), seats = new Map();
    for (const n of s.body.querySelectorAll("[data-r500-card]")) {
      cards.set(Number(n.dataset.r500Card), {...spot(n), place: n.dataset.place, owner: n.dataset.owner});
    }
    for (const n of s.body.querySelectorAll("[data-r500-seat]")) seats.set(Number(n.dataset.r500Seat), spot(n));
    return {cards, seats, stock: spot(s.body.querySelector("[data-r500-stock]"))};
  }
  const canMoveArt = s => !document.hidden && !reduced?.matches && typeof s.fx.animate === "function";
  function stopFlights(s) { for (const flight of s.flights) flight.stop(); }
  function fly(s, from, to, id = null, delay = 0) {
    if (!from || !to) return;
    const a = from.rect, b = to.rect, layer = s.fx.getBoundingClientRect();
    if (!a.width || !a.height || !b.width || !b.height ||
      (a.top > innerHeight && b.top > innerHeight) || (a.bottom < 0 && b.bottom < 0)) return;
    const art = id === null ? C.back() : C.face(id);
    art.classList.add("r500-flight");
    const masking = to.place != null;
    // Seat markers are destinations, not cards: keep the back in its normal proportions.
    const w = b.width, h = masking ? b.height : b.width * 1.4;
    const x = b.left, y = b.top + (b.height - h) / 2;
    Object.assign(art.style, {left: x - layer.left + "px", top: y - layer.top + "px", width: w + "px", height: h + "px"});
    s.fx.append(art);
    if (masking) to.n.classList.add("r500-arriving");
    const anim = art.animate([
      {transform: "translate(" + (a.left - x) + "px," + (a.top - y) + "px) scale(" + a.width / w + "," + a.height / h + ")"},
      {transform: "none"}
    ], {duration: 230, delay, easing: "cubic-bezier(.22,.68,.28,1)", fill: "both"});
    function clear() {
      if (!s.flights.delete(flight)) return;
      art.remove();
      if (masking) to.n.classList.remove("r500-arriving");
    }
    const flight = {
      stop() { anim.cancel(); clear(); },
      rebind() {
        if (!masking) return;
        const target = s.body.querySelector('[data-r500-card="' + to.n.dataset.r500Card + '"]');
        if (!target || target.dataset.place !== to.place) { flight.stop(); return; }
        to.n = target; target.classList.add("r500-arriving");
      }
    };
    s.flights.add(flight); anim.finished.then(clear, clear);
  }
  function motion(s, before, prior, change) {
    if (!canMoveArt(s) || !active(s.v)) return;
    const after = positions(s);
    if (change?.deal) {
      let i = 0;
      for (const p of after.cards.values()) if (p.place === "hand" || p.place === "pile") fly(s, after.stock, p, null, 14 * i++);
      for (const [seat, p] of after.seats) if (seat !== s.seat) fly(s, after.stock, p);
      return;
    }
    if (!before) return;
    const added = [];
    for (const [id, p] of after.cards) {
      const old = before.cards.get(id);
      if (old) { if (p.place !== old.place) fly(s, old, p, id); }
      else if (p.place === "hand") added.push(p);
      else fly(s, before.seats.get(p.owner == null ? prior.current : Number(p.owner)), p, id);
    }
    const taker = change?.moves?.find(m => m.type === "take")?.seat ?? prior.current;
    if (taker !== s.seat) {
      for (const [id, p] of before.cards) if (p.place === "pile" && !after.cards.has(id)) fly(s, p, after.seats.get(taker), id);
    }
    if (s.v.stockCount < prior.stock) {
      const draws = change?.moves?.filter(m => m.type === "draw-stock").map(m => m.seat);
      for (const seat of draws?.length ? draws : [prior.current]) {
        fly(s, before.stock, seat === s.seat && added.length === 1 ? added[0] : after.seats.get(seat));
      }
    }
  }

  function endDrag(s) {
    const d = s.drag;
    if (!d) return;
    s.drag = null; d.events.abort(); d.ghost?.remove();
    d.source.classList.remove("r500-lift"); d.hot?.classList.remove("r500-over");
    if (d.source.hasPointerCapture?.(d.pointer)) d.source.releasePointerCapture(d.pointer);
  }
  function drop(s, d, e) {
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-r500-drop]");
    if (!over || !s.body.contains(over) || s.opts.busy) return null;
    const zone = over.dataset.r500Drop, reorder = zone.startsWith("order-"), hand = reorder || zone === "hand";
    const meld = zone === "new" ? null : zone.startsWith("meld-") ? Number(zone.slice(5)) : undefined;
    let run;
    if (d.kind === "hand") {
      if (reorder && Number(over.dataset.id) !== d.id) {
        const r = over.getBoundingClientRect();
        run = () => arrange(s, d.id, Number(over.dataset.id), e.clientX >= r.left + r.width / 2);
      } else if (zone === "discard" && phase(s, "play") && d.ids.size === 1 && s.v.legal.discards.includes(d.id)) {
        run = () => submit(s, {type: "discard", card: d.id});
      } else if (meld !== undefined) {
        const p = d.plays.find(x => x.meld === meld);
        if (p) run = () => play(s, p);
      }
    } else if (d.kind === "stock" && hand && phase(s, "draw") && s.v.legal.stock) {
      run = () => submit(s, {type: "draw-stock"});
    } else if (d.kind === "pile" && pickup(s, d.id) &&
      (hand || (meld !== undefined && d.id !== top(s) && uses(s, d.id).some(u => u.meld === meld)))) {
      run = () => take(s, d.id, meld);
    }
    return run ? {over: hand && d.kind !== "hand" ? over.closest(".r500-hand") : over, run} : null;
  }
  function pointerDown(s, e) {
    s.skipClick = false;
    const src = e.target.closest("[data-r500-drag]");
    if (!src || !s.body.contains(src) || src.disabled || s.opts.busy || s.drag || e.isPrimary === false || e.button !== 0) return;
    if (e.pointerType === "touch" && e.target.closest(".r500-position")) return;
    stopFlights(s);
    const kind = src.dataset.r500Drag, id = kind === "stock" ? null : Number(src.dataset.id);
    const ids = kind === "hand" && s.selected.has(id) ? new Set(s.selected) : new Set([id]);
    const d = s.drag = {kind, id, ids, plays: kind === "hand" ? plays(s, ids) : [], source: src, pointer: e.pointerId,
      events: new AbortController(), rect: src.querySelector(".sol-card").getBoundingClientRect(), x: e.clientX, y: e.clientY};
    const opts = {signal: d.events.signal};
    const move = ev => {
      if (ev.pointerId !== d.pointer) return;
      if (!d.ghost) {
        if (Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 7) return;
        const ghost = d.ghost = node("span", "r500-drag");
        ghost.append(id === null ? C.back() : C.face(id));
        if (d.ids.size > 1) ghost.append(node("b", null, d.ids.size));
        Object.assign(ghost.style, {width: d.rect.width + "px", height: d.rect.height + "px"});
        s.fx.append(ghost); src.classList.add("r500-lift"); s.skipClick = true;
        try { src.setPointerCapture(ev.pointerId); } catch { /* A cancelled pointer has no capture. */ }
      }
      if (ev.cancelable) ev.preventDefault();
      const bounds = s.fx.getBoundingClientRect();
      d.ghost.style.transform = "translate(" + (d.rect.left + ev.clientX - d.x - bounds.left) + "px," +
        (d.rect.top + ev.clientY - d.y - bounds.top) + "px)";
      const hot = drop(s, d, ev)?.over;
      if (hot !== d.hot) { d.hot?.classList.remove("r500-over"); hot?.classList.add("r500-over"); d.hot = hot; }
    };
    window.addEventListener("pointermove", move, {...opts, passive: false});
    window.addEventListener("pointerup", ev => {
      if (ev.pointerId !== d.pointer) return;
      const accepted = d.ghost && drop(s, d, ev);
      endDrag(s); accepted?.run();
    }, opts);
    const cancel = ev => { if (ev.pointerId === d.pointer) endDrag(s); };
    window.addEventListener("pointercancel", cancel, opts);
    src.addEventListener("lostpointercapture", cancel, opts);
    window.addEventListener("keydown", ev => {
      if (ev.key === "Escape") { ev.preventDefault(); endDrag(s); }
    }, {...opts, capture: true});
  }
  function keyDown(s, e) {
    if (e.defaultPrevented) return;
    if (e.key === "Escape" && (s.pile != null || s.selected.size)) {
      e.preventDefault(); const key = s.pile != null ? "pile-" + s.pile : "hand-" + [...s.selected][0];
      s.pile = s.use = null; s.selected.clear(); paint(s, key); return;
    }
    const list = e.target.closest("[data-r500-list]");
    if (!list || e.ctrlKey || e.metaKey || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    const cards = [...list.querySelectorAll("button:enabled")], i = cards.indexOf(e.target);
    if (i < 0) return;
    e.preventDefault(); const right = e.key === "ArrowRight";
    const other = cards[e.key === "Home" ? 0 : e.key === "End" ? cards.length - 1 : i + (right ? 1 : -1)];
    if (!other) return;
    if (e.altKey && list.dataset.r500List === "hand" && e.key.startsWith("Arrow"))
      arrange(s, Number(e.target.dataset.id), Number(other.dataset.id), right);
    else other.focus();
  }
  function mount(board, id, round, seat, handSort = {value: "manual"}) {
    const root = group("section", "r500-surface", "Rummy 500 card table"), body = node("div", "r500-page");
    const status = node("div", "r500-sr"), fx = node("div", "r500-fx");
    status.setAttribute("role", "status"); status.setAttribute("aria-atomic", "true");
    root.tabIndex = -1; fx.inert = true; fx.setAttribute("aria-hidden", "true");
    root.append(body, status, fx); board.replaceChildren(root);
    const s = {board, id, round, seat, root, body, status, fx, selected: new Set(), order: [], handSort,
      pile: null, use: null, flights: new Set(), events: new AbortController()};
    const opts = {signal: s.events.signal};
    root.addEventListener("pointerdown", e => pointerDown(s, e), opts);
    root.addEventListener("click", e => {
      if (s.skipClick && e.detail > 0) { s.skipClick = false; e.preventDefault(); e.stopImmediatePropagation(); }
    }, {...opts, capture: true});
    root.addEventListener("keydown", e => keyDown(s, e), opts);
    const interrupt = () => { endDrag(s); stopFlights(s); };
    window.addEventListener("resize", interrupt, opts); window.addEventListener("blur", interrupt, opts);
    document.addEventListener("visibilitychange", () => { if (document.hidden) interrupt(); }, opts);
    reduced?.addEventListener?.("change", interrupt, opts);
    return s;
  }
  function reset() {
    if (!live) return;
    endDrag(live); stopFlights(live); live.events.abort(); live.root.remove(); live = null;
  }
  function render(board, v, seat, opts, change = null) {
    if (!live || live.board !== board || live.root.parentNode !== board || live.id !== opts.id || live.seat !== seat || live.round !== v.round) {
      reset(); live = mount(board, opts.id, v.round, seat, opts.handSort);
    }
    const s = live, prior = s.prior;
    const changed = !prior || (opts.version != null ? opts.version !== prior.version : !!change || s.v !== v);
    const keepFlights = !changed && active(v) && prior.current === v.current && prior.phase === v.phase && prior.stock === v.stockCount;
    endDrag(s); if (!keepFlights) stopFlights(s);
    const before = prior && changed && active(v) && canMoveArt(s) ? positions(s) : null;
    s.v = v; s.opts = opts;
    if (!active(v) || prior?.current !== v.current || prior?.phase !== v.phase) {
      const ownDraw = active(v) && prior?.current === seat && v.current === seat && prior?.phase === "draw" && v.phase === "play";
      if (!ownDraw) s.selected.clear();
      s.pile = s.use = null;
    }
    const ids = active(v) && hasSeat(s) ? v.hand : [];
    s.order = [...s.order.filter(id => ids.includes(id)), ...ids.filter(id => !s.order.includes(id))];
    for (const id of s.selected) if (!ids.includes(id)) s.selected.delete(id);
    if (!v.discard.includes(s.pile)) s.pile = s.use = null;
    if (s.use && !uses(s, s.pile).some(u => choiceKey(u) === s.use)) s.use = null;
    paint(s, null, false, keepFlights); s.prior = {current: v.current, phase: v.phase, stock: v.stockCount, version: opts.version};
    if (changed && (before || change?.deal)) motion(s, before, prior, change);
  }
  return {render, reset};
})();
