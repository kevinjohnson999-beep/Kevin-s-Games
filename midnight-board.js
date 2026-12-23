globalThis.MidnightBoard = (() => {
  "use strict";

  // QA contract: data-mn-action = roll | keep | score | all | clear. Loose dice have
  // data-mn-index (zero-based), data-mn-value and, for the actor, aria-pressed.
  // Bank: data-mn-kept-index. Preview: data-mn-qualifier, data-mn-state, data-mn-score.
  // Scorecard: [data-mn-scorecard] [data-mn-card-round] [data-mn-seat] [data-mn-points].
  const pips = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  const dash = "\u2013";
  let live = null;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  const label = (n, text) => n.setAttribute("aria-label", text);
  const named = (v, i) => v.players[i]?.name ?? "Player " + (i + 1);
  const playing = v => v.started && !v.roundResult && (v.phase === "roll" || v.phase === "keep");
  const permits = (v, o) => playing(v) && v.contenders.includes(v.current) && v.scores[v.current] == null &&
    (typeof o.canAct === "function" ? o.canAct() : o.canAct === true) && typeof o.submit === "function";
  const currentHigh = v => {
    const scores = v.contenders.map(i => v.scores[i]).filter(Number.isFinite);
    return scores.length ? Math.max(...scores) : null;
  };
  function turnKey(v) {
    return JSON.stringify([v.started, v.round, v.current, v.phase, v.kept, v.rolled,
      v.contenders, v.scores, v.moves.length, v.turns.length, v.roundResult]);
  }
  function tally(dice) {
    if (globalThis.MidnightRules?.tally) return globalThis.MidnightRules.tally(dice);
    const one = dice.includes(1), four = dice.includes(4);
    return {one, four, score: one && four ? dice.reduce((sum, d) => sum + d, -5) : 0};
  }
  function button(cls, key, text) {
    const b = el("button", cls, text);
    b.type = "button"; b.dataset.mnKey = key;
    return b;
  }
  function command(key, text, primary = false) {
    const b = button(primary ? "mn-command mn-primary" : "mn-command mn-secondary", key, text);
    b.dataset.mnAction = key;
    return b;
  }
  function face(value) {
    const n = el("span", "mn-face");
    n.setAttribute("aria-hidden", "true");
    for (const cell of pips[value]) {
      const p = el("i", "mn-pip");
      p.style.gridArea = (1 + Math.floor(cell / 3)) + " / " + (1 + cell % 3);
      n.append(p);
    }
    return n;
  }
  function group(tag, cls, description) {
    const n = el(tag, cls);
    if (tag === "div" || tag === "span") n.setAttribute("role", "group");
    label(n, description);
    return n;
  }
  function hand(v) {
    const active = playing(v), last = v.turns.at(-1);
    const interrupted = !active && v.roundResult?.reason !== "score" && !!v.players[v.current] &&
      (v.kept.length > 0 || v.rolled.length > 0) && !v.turns.some(t => t.round === v.round && t.seat === v.current);
    if (active || interrupted) {
      return {active, interrupted, seat: v.current, round: v.round, kept: v.kept, rolled: v.rolled};
    }
    return {active: false, last, seat: last?.seat, round: last?.round ?? v.round, kept: last?.dice ?? [], rolled: []};
  }
  function roundName(round) {
    return round === 1 ? "Round 1" : "Round " + round + " \u00b7 Tiebreak " + (round - 1);
  }
  function sectionHead(title, note) {
    const n = el("div", "mn-section-head");
    n.append(el("h3", null, title));
    if (note) n.append(note);
    return n;
  }
  function buildFelt(s, motion) {
    const {v, hand: h, felt} = s, actor = s.actor;
    const head = el("header", "mn-head"), who = el("div", "mn-who"), meta = el("div", "mn-meta");
    meta.append(el("span", "mn-round", roundName(h.round)));
    if (h.active) meta.append(el("span", "mn-ordinal", "Turn " + (v.contenders.indexOf(h.seat) + 1) + "/" + v.contenders.length));
    const holder = el("h2", "mn-holder", h.seat == null ? "No scored turns" : named(v, h.seat));
    holder.dataset.mnHolder = h.seat ?? "";
    const status = h.active ? (s.seat === h.seat && actor ? "Your turn" : "At the dice") :
      h.last ? "Last scored turn" : h.interrupted ? "Unscored turn" : "Table closed";
    who.append(meta, holder, el("span", "mn-holder-note", status));
    const high = currentHigh(v), best = el("div", "mn-best");
    best.dataset.mnBest = high == null ? "max" : h.active ? "beat" : "top";
    best.append(el("span", null, high == null ? "Maximum" : h.active ? "To beat" : "Top score"),
      el("strong", null, high ?? v.target));
    head.append(who, best);

    const bank = group("section", "mn-bank", "Banked dice"), rack = el("div", "mn-rack");
    bank.dataset.mnKept = "";
    bank.append(sectionHead("Banked dice", el("span", "mn-count", h.kept.length + " / 6")), rack);
    for (let i = 0; i < 6; i++) {
      const slot = el("span", "mn-well"), value = h.kept[i];
      if (value != null) {
        slot.dataset.mnKeptIndex = i; slot.dataset.mnValue = value;
        slot.setAttribute("role", "img"); label(slot, "Banked die " + (i + 1) + ": " + value);
        const die = face(value);
        if (motion.bankFrom != null && i >= motion.bankFrom) die.dataset.mnMotion = "bank";
        slot.append(die);
      } else slot.setAttribute("aria-hidden", "true");
      rack.append(slot);
    }

    s.loose = []; s.rollNote = null; s.rollNumber = 0;
    const parts = [head, bank];
    if (h.active || h.rolled.length || !h.last && !h.interrupted) {
      const cast = group("section", "mn-cast", "Rolled dice"), field = el("div", "mn-throw");
      cast.dataset.mnRolled = ""; s.rollNote = el("span", "mn-count");
      s.rollNumber = v.moves.filter(m => m.round === h.round && m.seat === h.seat && m.rolled?.length).length;
      cast.append(sectionHead("Rolled dice", s.rollNote), field);
      if (!h.rolled.length) {
        const mark = el("div", "mn-imprint");
        mark.setAttribute("aria-hidden", "true");
        mark.append(el("b", null, "1 \u00b7 4 \u00b7 24"), el("span", null, "Midnight"));
        field.append(mark); field.setAttribute("role", "img"); label(field, "No dice rolled");
      } else {
        h.rolled.forEach((value, i) => {
          const n = actor ? button("mn-loose", "die-" + i) : el("span", "mn-loose");
          n.dataset.mnIndex = i; n.dataset.mnValue = value;
          if (!actor) n.setAttribute("role", "img");
          label(n, "Rolled die " + (i + 1) + " of " + h.rolled.length + ": " + value);
          const die = face(value);
          if (motion.cast) die.dataset.mnMotion = "roll";
          n.style.setProperty("--mn-delay", (i * 24) + "ms");
          n.append(die); s.loose.push(n); field.append(n);
        });
      }
      parts.push(cast);
    }

    const tallyLine = el("div", "mn-tally"), quals = el("div", "mn-quals"), marks = el("div", "mn-marks");
    s.qualifiers = [1, 4].map(value => {
      const n = el("span", "mn-qual"); n.dataset.mnQualifier = value; marks.append(n); return n;
    });
    quals.append(el("span", "mn-label", "Qualifiers"), marks);
    const total = el("div", "mn-total"), amount = el("div", "mn-amount");
    s.scoreLabel = el("span", "mn-label"); s.score = el("b"); s.score.dataset.mnScore = "";
    s.margin = el("small", "mn-margin");
    amount.append(s.score, el("span", null, "pts")); total.append(s.scoreLabel, amount, s.margin);
    tallyLine.append(quals, total); parts.push(tallyLine);

    s.all = s.clear = s.commit = null;
    if (actor) {
      const actions = el("div", "mn-actions");
      if (v.phase === "keep") {
        s.clear = command("clear", "Clear"); s.all = command("all", "Keep all");
        actions.append(s.clear, s.all);
      }
      s.commit = command(v.phase === "roll" ? "roll" : "keep", v.phase === "roll" ? "Roll" : "Keep & roll", true);
      s.commit.dataset.mnKey = "commit"; actions.append(s.commit); parts.push(actions);
    }
    felt.replaceChildren(...parts);
  }

  function diceLine(banked, loose) {
    const n = el("span", "mn-mini-dice"); n.dataset.mnTurnDice = "";
    n.setAttribute("role", "img");
    label(n, [banked.length ? "Banked: " + banked.join(", ") : "", loose.length ? "Rolled: " + loose.join(", ") : ""]
      .filter(Boolean).join(". ") || "No dice");
    for (const [kind, values] of [["banked", banked], ["rolled", loose]]) {
      for (const value of values) {
        const die = face(value); die.dataset.mnKind = kind; die.dataset.mnValue = value; n.append(die);
      }
    }
    if (!n.childElementCount) n.append(el("span", "mn-empty-dice", dash));
    return n;
  }
  function scoreTable(s, round, records, seats) {
    const {v, hand: h} = s, now = round === v.round;
    const table = el("table", "mn-scores"), head = table.createTHead().insertRow(), body = table.createTBody();
    label(table, "Scores for round " + round);
    for (const text of ["Player", "Dice", "Pts"]) {
      const th = el("th", null, text); th.scope = "col"; head.append(th);
    }
    const result = v.roundResult, winners = result?.winners ?? [];
    for (const i of seats) {
      const rec = records.get(i), holder = now && h.round === round && h.seat === i && (h.active || h.interrupted);
      const score = rec?.score ?? (now ? v.scores[i] : null), row = body.insertRow();
      row.dataset.mnSeat = i;
      const name = el("th"), note = el("small"), pts = el("td", "mn-points");
      name.scope = "row"; name.append(el("span", "mn-name", named(v, i)), note);
      const state = rec ? (rec.qualified ? "Qualified" : "Bust") : holder ? (h.active ? "At the dice" : "Unscored") :
        score != null ? "Scored" : !v.contenders.includes(i) ? "Out of tiebreak" : playing(v) ? "Waiting" : "Not played";
      const end = now && result ? (winners.includes(i) ? (winners.length > 1 ? "Shared win" : "Winner") :
        result.loser !== i ? "" : result.reason === "resigned" ? "Resigned" : result.reason === "timeout" ? "Timed out" : "") : "";
      note.textContent = end ? end + " \u00b7 " + state : state;
      if (holder && h.active) row.dataset.mnAtDice = "";
      if (end && winners.includes(i)) row.dataset.mnWinner = "";
      const dice = el("td");
      dice.append(diceLine(rec?.dice ?? (holder ? h.kept : []), holder ? h.rolled : []));
      const display = score ?? (holder && h.active ? s.banked.score : null);
      pts.dataset.mnPoints = display ?? ""; pts.dataset.mnStanding = score != null ? "scored" : holder && h.active ? "live" : "pending";
      pts.textContent = display ?? dash;
      if (holder && h.active) label(pts, display + " points banked so far");
      row.append(name, dice, pts);
    }
    return table;
  }
  function buildCard(s) {
    const {v, sheet} = s;
    const open = new Set([...sheet.querySelectorAll("details[open]")].map(n => Number(n.dataset.mnCardRound)));
    const rounds = new Map();
    for (const t of v.turns) {
      if (!rounds.has(t.round)) rounds.set(t.round, new Map());
      rounds.get(t.round).set(t.seat, t);
    }
    const records = rounds.get(v.round) ?? new Map();
    const current = el("div", "mn-current-card"); current.dataset.mnCardRound = v.round;
    const seats = [...v.contenders, ...v.players.map((_, i) => i).filter(i => !v.contenders.includes(i))];
    const nDone = v.contenders.filter(i => records.has(i) || v.scores[i] != null).length;
    const head = el("header", "mn-card-head");
    head.append(el("span", "mn-round", roundName(v.round)), el("h2", null, "Scorecard"),
      el("span", "mn-card-count", nDone + " / " + v.contenders.length + " scored"));
    current.append(head, scoreTable(s, v.round, records, seats));
    const parts = [current];
    for (const round of [...rounds.keys()].filter(r => r < v.round).sort((a, b) => b - a)) {
      const old = rounds.get(round), details = el("details", "mn-history"), summary = el("summary");
      details.dataset.mnCardRound = round; details.open = open.has(round); summary.dataset.mnKey = "history-" + round;
      const high = Math.max(...[...old.values()].map(t => t.score));
      summary.append(el("strong", null, roundName(round)), el("span", null, "Tied at " + high));
      details.append(summary, scoreTable(s, round, old, old.keys())); parts.push(details);
    }
    sheet.replaceChildren(...parts);
  }

  function sync(s) {
    const {v, hand: h} = s, size = s.picks.size, locked = s.opts.busy || !!s.sent || !s.actor;
    const picked = h.rolled.filter((_, i) => s.picks.has(i));
    const preview = size ? tally(h.kept.concat(picked)) : s.banked;
    const score = h.last ? h.last.score : preview.score;
    const full = h.rolled.length > 0 && size === h.rolled.length;
    s.loose.forEach((n, i) => {
      if (s.actor) {
        n.disabled = locked;
        n.setAttribute("aria-pressed", String(s.picks.has(i)));
      }
    });
    if (s.rollNote) s.rollNote.textContent = [s.rollNumber ? "Roll " + s.rollNumber : "",
      size ? size + " selected" : ""].filter(Boolean).join(" \u00b7 ");
    if (s.commit) {
      const roll = v.phase === "roll", end = full || h.rolled.length === 1;
      s.commit.dataset.mnAction = roll ? "roll" : end ? "score" : "keep";
      s.commit.textContent = roll ? "Roll" : end ? "Score turn" : "Keep & roll";
      s.commit.disabled = locked || !roll && !size;
      if (s.all) { s.all.disabled = locked || full; s.clear.disabled = locked || !size; }
    }
    s.qualifiers.forEach((n, i) => {
      const key = i === 0 ? "one" : "four", val = i === 0 ? 1 : 4;
      const state = s.banked[key] ? "banked" : preview[key] ? "selected" : "missing";
      n.dataset.mnState = state;
      n.textContent = state === "missing" ? (h.last || full ? "Missing " : "Need ") + val : val + " " + state;
    });
    s.scoreLabel.textContent = h.last ? (h.last.qualified ? "Turn score" : "Bust") : h.interrupted ? "Unscored" :
      full && !(preview.one && preview.four) ? "Bust if scored" : size ? "With selection" : "Banked score";
    s.score.textContent = h.interrupted ? dash : score;
    const high = currentHigh(v), diff = score - high;
    s.margin.textContent = h.active && high != null ? (diff === 0 ? "Level with high" : Math.abs(diff) + (diff < 0 ? " behind" : " ahead")) : "";
    const summary = [roundName(h.round), h.seat != null && named(v, h.seat), h.active ? "at the dice" : h.last ? "last scored turn" : "table closed",
      h.rolled.length && "Rolled: " + h.rolled.join(", "), size && size + " selected", ...s.qualifiers.map(n => n.textContent),
      s.scoreLabel.textContent + ": " + s.score.textContent, s.margin.textContent].filter(Boolean).join(". ");
    if (s.status.textContent !== summary) s.status.textContent = summary;
  }
  function focusKey(s) {
    const a = document.activeElement;
    return a === s.root ? s.resumeFocus || "board" : s.root.contains(a) ? a.dataset.mnKey : null;
  }
  function restoreFocus(s, key) {
    s.resumeFocus = null;
    if (!key || key === "board") return;
    const exact = [...s.root.querySelectorAll("[data-mn-key]")].find(n => n.dataset.mnKey === key && !n.disabled);
    const dest = exact || (s.commit && !s.commit.disabled ? s.commit : null) || s.loose.find(n => n.matches("button:enabled")) || s.root;
    if (dest === s.root && (s.opts.busy || s.sent)) s.resumeFocus = key;
    if (document.activeElement !== dest) dest.focus({preventScroll: true});
  }
  function fresh(s, n) {
    return live === s && s.felt.contains(n) && !n.disabled && s.root.parentNode === s.board &&
      s.board.isConnected && !s.board.closest("[hidden],[inert],.hidden") && !s.sent && !s.opts.busy &&
      s.id === s.opts.id && s.version === s.opts.version && s.turn === turnKey(s.v) && permits(s.v, s.opts);
  }
  function refresh(s) {
    const key = focusKey(s); sync(s); restoreFocus(s, key);
  }
  function submit(s, action) {
    const ticket = s.sent = {pending: false}; refresh(s);
    const retry = () => { if (live === s && s.sent === ticket) { s.sent = null; refresh(s); } };
    try {
      const result = s.opts.submit(action);
      if (result?.then) {
        ticket.pending = true;
        result.then(value => { ticket.pending = false; if (value === false) retry(); }, retry);
      } else if (result === false) retry();
    } catch (err) { retry(); throw err; }
  }
  function click(s, e) {
    const b = e.target.closest("button");
    if (!b || !fresh(s, b)) return;
    if (b === s.commit) {
      if (s.v.phase === "roll") submit(s, {type: "roll"});
      else if (s.v.phase === "keep" && s.picks.size) submit(s, {type: "keep", indices: [...s.picks].sort((a, b) => a - b)});
      return;
    }
    if (s.v.phase !== "keep") return;
    if (b === s.all) s.loose.forEach((_, i) => s.picks.add(i));
    else if (b === s.clear) s.picks.clear();
    else {
      const i = s.loose.indexOf(b);
      if (i < 0) return;
      if (s.picks.has(i)) s.picks.delete(i); else s.picks.add(i);
    }
    refresh(s);
  }
  function keydown(s, e) {
    if (e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented || !fresh(s, e.target)) return;
    if (e.key === "Escape" && s.picks.size) { e.preventDefault(); s.picks.clear(); refresh(s); return; }
    const i = s.loose.indexOf(e.target);
    if (i < 0) return;
    const to = {ArrowLeft: Math.max(0, i - 1), ArrowRight: Math.min(s.loose.length - 1, i + 1), Home: 0, End: s.loose.length - 1}[e.key];
    if (to != null) { e.preventDefault(); s.loose[to].focus(); }
  }
  function mount(board, id, seat) {
    const root = group("section", "mn-board", "1-4-24 (Midnight) dice table"), layout = el("div", "mn-layout");
    const felt = group("section", "mn-tabletop", "Dice tray"), sheet = group("section", "mn-sheet", "Scorecard"), status = el("div", "mn-sr");
    root.tabIndex = -1; root.dataset.mnBoard = ""; sheet.dataset.mnScorecard = "";
    status.setAttribute("role", "status"); status.setAttribute("aria-atomic", "true");
    layout.append(felt, sheet); root.append(layout, status); board.replaceChildren(root);
    const s = {board, id, seat, root, felt, sheet, status, picks: new Set(), events: new AbortController()};
    felt.addEventListener("click", e => click(s, e), {signal: s.events.signal});
    felt.addEventListener("keydown", e => keydown(s, e), {signal: s.events.signal});
    return s;
  }
  function reset() {
    if (live) { live.events.abort(); live.root.remove(); live = null; }
  }
  function render(board, v, seat, opts, change = null) {
    const same = live && live.board === board && live.id === opts.id && live.root.parentNode === board;
    if (same && Number.isFinite(opts.version) && opts.version < live.version) return;
    const key = same ? focusKey(live) : null;
    if (!same || live.seat !== seat) { reset(); live = mount(board, opts.id, seat); }
    const s = live, turn = turnKey(v), actor = permits(v, opts);
    const frame = JSON.stringify([opts.version, turn, actor, v.players.map(p => p.name), v.turns, v.target]);
    const changed = turn !== s.turn;
    if (changed || !actor) s.picks.clear();
    if (changed || opts.version !== s.version || !opts.busy && !s.sent?.pending) s.sent = null;
    const prior = s.turn;
    Object.assign(s, {v, opts, actor, turn, version: opts.version});
    // Busy is deliberately not a frame key: the host's immediate unlock must retain the animating dice.
    if (frame !== s.frame) {
      s.hand = hand(v); s.banked = tally(s.hand.kept); s.frame = frame;
      s.root.dataset.mnRound = v.round; s.root.dataset.mnPhase = v.phase; s.root.dataset.mnCurrent = v.current;
      const last = change?.moves?.at(-1);
      const matches = last && last.round === s.hand.round && last.seat === s.hand.seat;
      const motion = {cast: changed && s.hand.active && v.phase === "keep" && (!!prior || matches),
        bankFrom: changed && matches && last.type === "keep" && last.kept?.length ? s.hand.kept.length - last.kept.length : null};
      buildFelt(s, motion); buildCard(s);
    }
    sync(s); restoreFocus(s, key);
  }
  return {render, reset, face};
})();
