globalThis.BackgammonBoard = (() => {
  "use strict";
  const BAR = -1, OFF = 24, colors = ["Ivory", "Red"];
  const pips = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  let active = null, drag = null, eatClick = false;

  function node(tag, cls, text) {
    const n = document.createElement(tag);
    n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function button(cls, key, text) {
    const b = node("button", cls, text);
    b.type = "button";
    b.dataset.bgKey = key;
    return b;
  }
  function art(cls, text) {
    const n = node("span", cls, text);
    n.setAttribute("aria-hidden", "true");
    return n;
  }
  const label = (n, s) => n.setAttribute("aria-label", s);
  const flag = (n, attr, on) => n.toggleAttribute("data-bg-" + attr, !!on);
  const unique = xs => [...new Set(xs)];
  const nearSeat = m => m.mode === "shared" ? 0 : m.table.seat;
  const localTurn = m => m.game.started && (m.mode === "shared" || m.table.seat === m.game.current);
  const pointNo = (v, i) => v.near ? 24 - i : i + 1;
  const place = (v, i) => i === BAR ? "bar" : i === OFF ? "off" : "point " + pointNo(v, i);
  const short = (v, i) => i === BAR ? "Bar" : i === OFF ? "Off" : String(pointNo(v, i));
  const locKey = (i, seat) => i === BAR ? "bar-" + seat : i === OFF ? "off-" + seat : "point-" + i;
  const gameKey = m => JSON.stringify([m.table.id, m.mode, m.table.seat]);
  function stamp(m) {
    const g = m.game;
    return JSON.stringify([gameKey(m), m.table.version, g.started, g.current, g.phase, g.points,
      g.bar, g.off, g.dice, g.remaining, g.moves?.length]);
  }
  function legalNow(g) {
    if (g.phase !== "move" || !g.started) return [];
    const legal = globalThis.BackgammonRules?.inspect(g)?.legal;
    // A missing inspector is not a forced pass.
    return Array.isArray(legal) ? legal.filter(m => g.remaining.includes(m.die)) : null;
  }
  function enabled(v) {
    return v === active && v.canMove && !v.sent && localTurn(v.match) && typeof v.send === "function";
  }
  function fresh(v) {
    return enabled(v) && v.root.parentNode === v.board && v.board.isConnected &&
      !v.board.closest("[inert],[hidden]") && stamp(v.match) === v.stamp;
  }
  const filtered = v => (v.legal || []).filter(m => v.die == null || m.die === v.die);
  const routes = (v, to) => filtered(v).filter(m => m.from === v.from && m.to === to);
  const slotFor = (v, i, seat) => v.slots.get(locKey(i, seat));
  const focus = n => n?.focus({preventScroll: true});
  function restoreFocus(v, key) {
    if (!key) return;
    const allowed = [...v.root.querySelectorAll("button:enabled")];
    focus(allowed.find(b => b.dataset.bgKey === key) || allowed.find(b => b.hasAttribute("data-bg-target")) ||
      allowed.find(b => b.hasAttribute("data-bg-source")) || allowed[0] || v.root);
  }

  function checker(seat, count) {
    const n = art("bg-checker bg-" + colors[seat].toLowerCase());
    if (count > 5) n.append(art("bg-total", count));
    return n;
  }
  function makeSlot(v, i, seat, count, near, col) {
    const point = i >= 0 && i < OFF, kind = point ? "point" : i === BAR ? "bar" : "off";
    const key = locKey(i, seat), b = button("bg-slot bg-" + kind + (near ? " bg-near" : " bg-far"), key);
    b.dataset.bgLoc = i;
    b.dataset[point ? "bgPoint" : i === BAR ? "bgBar" : "bgOff"] = point ? i : seat;
    b.dataset.bgCount = count;
    if (seat != null) b.dataset.bgSeat = seat;
    b.style.gridColumn = col;
    b.style.gridRow = near ? 3 : 1;
    if (point) {
      b.dataset.bgNumber = pointNo(v, i);
      b.append(art("bg-spear" + (pointNo(v, i) % 2 ? " bg-sand" : " bg-copper")));
    }
    const edge = i === OFF, stack = art("bg-stack");
    const visible = edge ? count : Math.min(5, count);
    for (let j = 0; j < visible; j++) {
      const layer = art("bg-layer");
      layer.append(edge ? art("bg-edge bg-" + colors[seat].toLowerCase()) : checker(seat, j === visible - 1 ? count : 0));
      stack.append(layer);
    }
    b.append(stack, art("bg-index", point ? pointNo(v, i) : count), art("bg-hint"));
    const contents = count ? count + " " + colors[seat] + " checker" + (count === 1 ? "" : "s") : "empty";
    const name = point ? "Point " + pointNo(v, i) : colors[seat] + (edge ? " bear-off tray" : " bar");
    v.slots.set(key, {b, i, seat, col, near, desc: name + ", " + contents, top: stack.lastElementChild?.firstElementChild});
    v.field.append(b);
  }
  function cube(face, uncast = false) {
    const n = art("bg-cube" + (uncast ? " bg-uncast" : ""));
    for (const p of pips[face] || []) {
      const pip = art("bg-pip");
      pip.style.gridArea = (1 + Math.floor(p / 3)) + " / " + (1 + p % 3);
      n.append(pip);
    }
    return n;
  }
  function makeField(v) {
    const g = v.match.game, field = v.field;
    const spine = art("bg-spine"), trough = art("bg-trough");
    field.append(spine, trough, art("bg-hinge", "BAR"), art("bg-tray-mark", "OFF"));
    for (const near of [false, true]) {
      const home = near ? v.near : 1 - v.near;
      for (let x = 0; x < 12; x++) {
        const i = home === 0 ? 11 - x : 12 + x, signed = g.points[i];
        makeSlot(v, i, signed > 0 ? 0 : signed < 0 ? 1 : null, Math.abs(signed), near, x < 6 ? x + 1 : x + 2);
        if (x === 5) makeSlot(v, BAR, home, g.bar[home], near, 7);
      }
      makeSlot(v, OFF, home, g.off[home], near, 14);
    }
    const pair = (g.dice || []).slice(0, 2);
    if (g.phase === "roll") {
      v.roll = button("bg-roll", "roll");
      v.roll.dataset.bgAction = "roll";
      label(v.roll, "Roll dice");
      const cast = art("bg-roll-pair");
      for (let i = 0; i < 2; i++) cast.append(cube(pair[i], !pair[i]));
      v.roll.append(cast, art("bg-command bg-roll-label", "Roll dice"));
      field.append(v.roll);
      return;
    }
    const left = node("div", "bg-well bg-west"), right = node("div", "bg-well bg-east");
    field.append(left, right);
    const faces = pair.length === 2 && pair[0] === pair[1] ? pair.concat(pair) : pair;
    const remaining = [...g.remaining];
    faces.forEach((face, idx) => {
      const pos = remaining.indexOf(face), spent = pos < 0;
      if (!spent) remaining.splice(pos, 1);
      const b = button("bg-die", "die-" + idx);
      b.dataset.bgDie = face;
      b.dataset.bgSlot = idx;
      flag(b, "spent", spent);
      b.append(cube(face));
      (idx < 2 ? left : right).append(b);
      v.dice.push({b, face, spent});
    });
    if (faces.length <= 2) {
      const tally = node("span", "bg-tally", g.remaining.length + " left");
      label(tally, g.remaining.length + " dice moves remaining");
      right.append(tally);
    }
  }

  function makeRail(v, sources, targets, can) {
    const g = v.match.game, r = v.rail;
    r.hidden = !localTurn(v.match) || g.phase !== "move" || v.legal === null;
    if (r.hidden) return;
    const faces = v.to == null ? [] : unique(routes(v, v.to).map(m => m.die));
    const order = i => i === BAR ? 0 : i === OFF ? 25 : pointNo(v, i);
    const sort = list => [...list].sort((a, b) => order(a) - order(b));
    const items = v.from == null ? sort(sources) : sort(targets);
    const key = JSON.stringify([v.from, v.to, items, faces]);
    if (v.railKey !== key) {
      v.railKey = key;
      const children = [];
      const chip = (kind, value, text, name) => {
        const b = button("bg-chip", kind + "-" + value, text);
        b.dataset.bgPick = kind;
        b.dataset.bgValue = value;
        label(b, name);
        children.push(b);
      };
      if (!v.legal.length) {
        const b = button("bg-command", "pass", "Pass turn");
        b.dataset.bgAction = "pass";
        children.push(b);
        r.setAttribute("aria-label", "No legal moves");
      } else {
        children.push(node("span", "bg-legend", "From"));
        if (v.from != null) {
          chip("clear", v.from, short(v, v.from), "Change source, currently " + place(v, v.from));
          children.push(node("span", "bg-legend", faces.length ? "Use die" : "To"));
        }
        if (faces.length) {
          for (const die of faces) chip("die", die, die, "Use die " + die + " to move to " + place(v, v.to));
        } else {
          for (const i of items) chip(v.from == null ? "from" : "to", i, short(v, i),
            (v.from == null ? "Select source, " : "Move to ") + place(v, i));
        }
        label(r, faces.length ? "Choose a die" : v.from == null ? "Choose a source" : "Choose a destination");
      }
      r.replaceChildren(...children);
    }
    for (const b of r.querySelectorAll("button")) b.disabled = !can;
  }
  function sync(v) {
    const g = v.match.game, can = enabled(v), moves = filtered(v);
    const sources = new Set(moves.map(m => m.from));
    const targets = new Set(moves.filter(m => m.from === v.from).map(m => m.to));
    const here = v.root.contains(document.activeElement) ? document.activeElement.dataset.bgKey : null;
    for (const s of v.slots.values()) {
      const own = s.i !== BAR && s.i !== OFF || s.seat === g.current;
      const source = own && sources.has(s.i), target = own && targets.has(s.i);
      s.b.disabled = !(can && (source || target));
      flag(s.b, "source", can && source);
      flag(s.b, "target", can && target);
      if (source) s.b.setAttribute("aria-pressed", String(v.from === s.i));
      else s.b.removeAttribute("aria-pressed");
      const hit = g.points[s.i] === (g.current === 0 ? -1 : 1);
      label(s.b, s.desc + (can && target ? ". Legal destination, die " + unique(routes(v, s.i).map(m => m.die)).join(" or ") +
        (hit ? ", hits " + colors[s.seat] : "") :
        can && source ? v.from === s.i ? ". Selected source" : ". Legal source" : ""));
    }
    if (v.roll) v.roll.disabled = !can;
    for (const {b, face, spent} of v.dice) {
      const available = !spent && (v.legal || []).some(m => m.die === face &&
        (v.from == null || m.from === v.from) && (v.to == null || m.to === v.to));
      b.disabled = !can || !available;
      flag(b, "blocked", !spent && !available);
      b.setAttribute("aria-pressed", String(!spent && face === v.die));
      label(b, "Die " + face + (spent ? ", used" : !available ? ", no legal move" :
        v.to != null ? ", confirm move to " + place(v, v.to) : ", select to filter moves"));
    }
    makeRail(v, sources, targets, can);
    const message = !can || g.phase !== "move" ? "" : v.to != null ? "Choose a die to move to " + place(v, v.to) + "." :
      v.from != null ? "Selected " + place(v, v.from) + ". Destinations: " + [...targets].map(i => place(v, i)).join(", ") + "." :
      !v.legal?.length ? "No legal moves." : (v.die == null ? "" : "Die " + v.die + ". ") + "Choose a source.";
    if (v.status.textContent !== message) v.status.textContent = message;
    if (here && (!v.root.contains(document.activeElement) || document.activeElement.disabled)) restoreFocus(v, here);
  }
  function clearTicket(v) {
    const p = v.sent?.preview;
    if (p) { p.ghost.remove(); p.slot.top.classList.remove("bg-lifted"); }
    v.sent = null;
  }
  function submit(v, action, dropped) {
    if (!fresh(v)) return;
    const g = v.match.game;
    if (action.type === "roll") {
      if (g.phase !== "roll") return;
    } else {
      const legal = legalNow(g);
      if (g.phase !== "move" || !legal || (action.type === "pass" ? legal.length !== 0 :
        !legal.some(m => m.from === action.from && m.to === action.to && m.die === action.die))) return;
    }
    const ticket = v.sent = {};
    if (dropped) {
      const {ghost, slot} = dropped;
      ghost.classList.remove("bg-native-ghost");
      slot.top.classList.add("bg-lifted");
      v.air.append(ghost);
      ticket.preview = {ghost, slot, action, seat: g.current};
    }
    v.from = v.to = v.die = null;
    sync(v);
    const retry = () => { if (active === v && v.sent === ticket) { clearTicket(v); sync(v); } };
    try {
      const result = v.send(action);
      if (result?.then) {
        ticket.pending = true;
        result.then(() => { ticket.pending = false; }, retry);
      }
    } catch (err) { retry(); throw err; }
  }
  function land(v, to, dropped) {
    const faces = unique(routes(v, to).map(m => m.die));
    if (faces.length === 1) submit(v, {type: "move", from: v.from, to, die: faces[0]}, dropped);
    else if (faces.length) { v.to = to; sync(v); }
  }
  function useDie(v, face) {
    if (v.to != null) {
      if (routes(v, v.to).some(m => m.die === face)) submit(v, {type: "move", from: v.from, to: v.to, die: face});
    } else {
      v.die = v.die === face ? null : face;
      sync(v);
    }
  }
  function click(v, e) {
    if (eatClick && e.detail !== 0) { e.preventDefault(); return; }
    const b = e.target.closest("button");
    if (drag || !b || b.disabled || !v.root.contains(b) || !fresh(v)) return;
    const d = b.dataset;
    if (d.bgAction) { submit(v, {type: d.bgAction}); return; }
    if (d.bgDie || d.bgPick === "die") { useDie(v, Number(d.bgDie || d.bgValue)); return; }
    const i = Number(d.bgLoc ?? d.bgValue);
    if (d.bgPick === "to" || b.hasAttribute("data-bg-target")) {
      land(v, i);
      if (e.detail === 0 && v.to != null) focus(v.rail.querySelector('[data-bg-pick="die"]'));
    } else if (d.bgPick === "clear" || d.bgPick === "from" || b.hasAttribute("data-bg-source")) {
      v.from = v.from === i ? null : i;
      v.to = null;
      sync(v);
      if (e.detail === 0 && v.from != null) focus(d.bgPick ? v.rail.querySelector('[data-bg-pick="to"]') :
        v.field.querySelector("[data-bg-target]"));
    }
  }
  function keys(v, e) {
    if (e.defaultPrevented) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (drag) { stopDrag(true); return; }
      const source = slotFor(v, v.from, v.match.game.current)?.b;
      v.from = v.to = v.die = null;
      sync(v);
      if (source && !source.disabled) focus(source);
      return;
    }
    const s = v.slots.get(e.target.closest("button")?.dataset.bgKey);
    if (!s || !["Home", "End", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const slots = [...v.slots.values()].filter(a => !a.b.disabled);
    const row = slots.filter(a => a.near === s.near).sort((a, b) => a.col - b.col);
    const at = row.indexOf(s);
    if (e.key === "Home" || e.key === "End") focus((e.key === "Home" ? row[0] : row.at(-1))?.b);
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight") focus(row[(at + (e.key === "ArrowLeft" ? -1 : 1) + row.length) % row.length]?.b);
    else if ((e.key === "ArrowUp") === s.near) focus(slots.filter(a => a.near !== s.near)
      .sort((a, b) => Math.abs(a.col - s.col) - Math.abs(b.col - s.col))[0]?.b);
  }

  function stopDrag(restore) {
    if (!drag) return;
    const d = drag;
    drag = null;
    d.abort.abort();
    if (d.capture?.hasPointerCapture?.(d.id)) d.capture.releasePointerCapture(d.id);
    d.slot.b.removeAttribute("draggable");
    d.ghost?.remove();
    d.slot.top?.classList.remove("bg-lifted");
    d.hot?.removeAttribute("data-bg-over");
    d.v.root.classList.remove("bg-dragging");
    if (restore && d.moved && active === d.v) {
      d.v.from = d.beforeFrom; d.v.to = d.beforeTo;
      sync(d.v);
    }
  }
  function dropTarget(d, x, y) {
    const v = d.v;
    const el = document.elementFromPoint?.(x, y);
    if (!el || !v.root.contains(el)) return null;
    const control = el.closest("button");
    if (control && !control.hasAttribute("data-bg-loc")) return control.dataset.bgPick === "to" ? control : null;
    if (!v.field.parentElement.contains(el)) return null;
    const field = v.field.getBoundingClientRect();
    x -= field.left; y -= field.top;
    const under = d.bounds.find(r => x >= r.left && x < r.right && y >= r.top && y < r.bottom);
    if (under?.target) return under.b;
    if (under && (under.b === d.slot.b || under.i === BAR || under.i === OFF || Number(under.b.dataset.bgCount))) return null;
    // The visible checker sits above a finger. Accept its edge, but never cross
    // an entire point or guess between two equally close legal destinations.
    let best = null, distance = Infinity, next = Infinity;
    for (const r of d.bounds) {
      if (!r.target) continue;
      const dx = Math.max(r.left - x, x - r.right, 0);
      const dy = Math.max(r.top - y, y - d.lift - r.bottom, 0);
      if (dx > Math.min(d.touch ? 14 : 7, (r.right - r.left) * .38) || dy > (d.touch ? 14 : 8)) continue;
      const delta = Math.hypot(dx, dy);
      if (delta < distance) { next = distance; distance = delta; best = r.b; }
      else next = Math.min(next, delta);
    }
    return next - distance > 2 ? best : null;
  }
  function pointerDown(v, e) {
    if (drag || e.isPrimary === false || e.button !== 0) return;
    eatClick = false;
    const handle = e.target.closest('[data-bg-source],[data-bg-pick="from"]');
    if (!handle || handle.disabled || !fresh(v)) return;
    const slot = slotFor(v, Number(handle.dataset.bgLoc ?? handle.dataset.bgValue), v.match.game.current);
    if (!slot?.top) return;
    const d = drag = {v, slot, id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === "touch", abort: new AbortController(),
      beforeFrom: v.from, beforeTo: v.to, moved: false};
    const opts = {signal: d.abort.signal, capture: true};
    slot.b.draggable = handle === slot.b && e.pointerType === "mouse";
    function capture(n) {
      try { n.setPointerCapture(d.id); d.capture = n; } catch { /* Window still tracks the pointer. */ }
    }
    capture(handle);
    function lift() {
      if (d.moved) return;
      d.moved = eatClick = true;
      stopMotion(v);
      // Selecting a From chip replaces it with To chips. Keep capture on the board.
      if (handle !== slot.b) capture(slot.b);
      v.from = slot.i; v.to = null;
      sync(v);
      const field = v.field.getBoundingClientRect();
      d.bounds = [...v.slots.values()].map(({b, i}) => {
        const r = b.getBoundingClientRect();
        return {b, i, target: b.hasAttribute("data-bg-target"), left: r.left - field.left,
          right: r.right - field.left, top: r.top - field.top, bottom: r.bottom - field.top};
      });
      d.size = Math.max(slot.top.getBoundingClientRect().width, d.touch ? 28 : 0);
      d.lift = d.touch ? Math.min(18, d.size * .5) : 0;
      d.ghost = checker(v.match.game.current);
      d.ghost.classList.add("bg-ghost");
      d.ghost.style.width = d.size + "px";
      slot.top.classList.add("bg-lifted");
      v.air.append(d.ghost);
      v.root.classList.add("bg-dragging");
    }
    function aim(ev) {
      const r = v.air.getBoundingClientRect(), hot = dropTarget(d, ev.clientX, ev.clientY);
      d.ghost.style.transform = "translate(" + (ev.clientX - r.left - d.size / 2) + "px," + (ev.clientY - r.top - d.size / 2 - d.lift) + "px)";
      if (hot !== d.hot) {
        d.hot?.removeAttribute("data-bg-over");
        if (hot) flag(hot, "over", true);
        d.hot = hot;
      }
    }
    function finish() {
      const hot = d.hot;
      stopDrag(!hot);
      if (hot && fresh(v)) land(v, Number(hot.dataset.bgLoc ?? hot.dataset.bgValue), d);
    }
    function cancel() { if (drag === d) { eatClick = true; stopDrag(true); } }
    function pointer(ev) {
      if (ev.pointerId !== d.id || d.native || drag !== d) return;
      const up = ev.type === "pointerup";
      if (!fresh(v) || (!up && ev.pointerType === "mouse" && !ev.buttons)) { cancel(); return; }
      if (!d.moved && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < (d.touch ? 5 : 3)) {
        if (up) {
          if (!handle.contains(document.elementFromPoint(ev.clientX, ev.clientY))) eatClick = true;
          stopDrag(false);
        }
        return;
      }
      lift(); aim(ev);
      if (ev.cancelable) ev.preventDefault();
      if (up) finish();
    }
    window.addEventListener("pointermove", pointer, {...opts, passive: false});
    window.addEventListener("pointerup", pointer, opts);
    const interrupted = ev => { if (!d.native && ev.pointerId === d.id) cancel(); };
    window.addEventListener("pointercancel", interrupted, opts);
    window.addEventListener("pointerdown", ev => { if (ev.pointerId !== d.id) cancel(); }, opts);
    handle.addEventListener("contextmenu", ev => ev.preventDefault(), opts);
    // Desktop browsers may switch from pointer events to native drag events mid-gesture.
    handle.addEventListener("dragstart", ev => {
      if (!slot.b.draggable || !ev.dataTransfer || !fresh(v)) { ev.preventDefault(); return; }
      d.native = true; lift();
      slot.top.classList.remove("bg-lifted");
      d.ghost.classList.add("bg-native-ghost");
      ev.dataTransfer.effectAllowed = "move";
      ev.dataTransfer.setData("application/x-kevins-games-backgammon", slot.b.dataset.bgKey);
      ev.dataTransfer.setDragImage(slot.top, d.size / 2, d.size / 2);
    }, opts);
    window.addEventListener("dragover", ev => {
      if (!d.native) return;
      if (!fresh(v)) { cancel(); return; }
      aim(ev);
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = d.hot ? "move" : "none";
      if (d.hot) ev.preventDefault();
    }, opts);
    window.addEventListener("drop", ev => {
      if (!d.native || !fresh(v)) { if (d.native) cancel(); return; }
      ev.preventDefault(); aim(ev); finish();
    }, opts);
    window.addEventListener("dragend", cancel, opts);
    for (const n of new Set([handle, slot.b])) n.addEventListener("lostpointercapture", ev => {
      if (n === d.capture) interrupted(ev);
    }, opts);
    window.addEventListener("keydown", ev => {
      if (ev.key === "Escape") { ev.preventDefault(); eatClick = true; stopDrag(true); }
    }, opts);
  }

  function stopMotion(v) { for (const stop of [...v.motion]) stop(); }
  function play(v, n, frames, duration, clean = () => {}) {
    let a;
    try { a = n.animate(frames, {duration, easing: "cubic-bezier(.24,.72,.3,1)"}); }
    catch { clean(); return; }
    const stop = () => { if (v.motion.delete(stop)) { a.cancel(); clean(); } };
    v.motion.add(stop);
    a.finished.then(stop, stop);
  }
  const motionOK = v => !document.hidden && !v.reduced?.matches && typeof v.air.animate === "function";
  function departure(v, i, seat) {
    const s = slotFor(v, i, seat);
    if (!s?.top || s.seat !== seat) return null;
    const r = s.top.getBoundingClientRect();
    return r.width && r.height ? r : null;
  }
  function flight(v, a, i, seat) {
    const s = slotFor(v, i, seat);
    if (!s?.top || s.seat !== seat) return;
    const b = s.top.getBoundingClientRect(), base = v.air.getBoundingClientRect();
    if (!b.width || !b.height) return;
    if (!a) {
      play(v, s.top, [{opacity: .45}, {opacity: 1}], 170);
      return;
    }
    const n = checker(seat);
    n.classList.add("bg-flight");
    Object.assign(n.style, {left: (b.left - base.left) + "px", top: (b.top - base.top) + "px",
      width: a.width + "px", height: a.height + "px"});
    v.air.append(n);
    s.top.classList.add("bg-lifted");
    play(v, n, [{transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px)"},
      {transform: "scale(" + b.width / a.width + "," + b.height / a.height + ")"}], 235,
    () => { n.remove(); s.top.classList.remove("bg-lifted"); });
  }
  function animateChange(v, last, start, hit) {
    if (!last || v.animated || !motionOK(v)) return;
    v.animated = true;
    if (last.type === "move") {
      flight(v, start, last.to, last.seat);
      if (last.hit && hit) flight(v, hit, BAR, 1 - last.seat);
    } else if (last.type === "roll" || last.type === "opening") {
      [...v.field.querySelectorAll(".bg-cube")].slice(0, 2).forEach((n, i) =>
        play(v, n, [{transform: "translateY(-5px) rotate(" + (i ? 28 : -32) + "deg)"},
          {transform: "translateY(1px) rotate(" + (i ? -6 : 5) + "deg)", offset: .74},
          {transform: "none"}], i ? 270 : 230));
    }
  }
  function dispose(v) {
    stopDrag(false);
    clearTicket(v);
    v.abort.abort();
    stopMotion(v);
    v.root.remove();
  }
  function reset() {
    if (active) dispose(active);
    active = null; eatClick = false;
  }
  function render({board, match, canMove, send, change}) {
    const key = stamp(match), old = active, last = change?.moves?.at(-1);
    if (old && old.board === board && old.stamp === key && old.root.parentNode === board) {
      if (!canMove && old.canMove) { eatClick = true; stopDrag(true); }
      // A fresh enabled host paint re-arms a void callback, including after a rejected action.
      if (!old.sent?.pending || !old.canMove && canMove) clearTicket(old);
      Object.assign(old, {match, canMove, send});
      sync(old);
      if (enabled(old) && document.activeElement === old.root) restoreFocus(old, "board");
      animateChange(old, last);
      return;
    }
    const sameTable = old && old.board === board && old.gameKey === gameKey(match);
    const here = old?.root.contains(document.activeElement) ? document.activeElement.dataset.bgKey || "board" : null;
    const travel = sameTable && last?.type === "move" && motionOK(old);
    const p = old?.sent?.preview;
    const ownDrop = travel && p && last.seat === p.seat && last.from === p.action.from &&
      last.to === p.action.to && last.die === p.action.die;
    const start = travel ? (ownDrop ? p.ghost.getBoundingClientRect() : departure(old, last.from, last.seat)) : null;
    const hit = travel && last.hit ? departure(old, last.to, 1 - last.seat) : null;
    if (old) { eatClick = true; dispose(old); }
    const v = active = {board, match, send, canMove, stamp: key, gameKey: gameKey(match), near: nearSeat(match),
      slots: new Map(), dice: [], legal: legalNow(match.game), from: null, to: null, die: null, motion: new Set(),
      root: node("div", "bg-game"), field: node("div", "bg-field"), rail: node("div", "bg-rail"),
      status: node("span", "bg-status"), air: art("bg-air"), abort: new AbortController(),
      reduced: window.matchMedia?.("(prefers-reduced-motion: reduce)")};
    const lid = node("div", "bg-case");
    v.root.tabIndex = -1;
    v.root.dataset.bgView = v.near;
    v.root.setAttribute("role", "group");
    label(v.root, "Backgammon board, " + colors[v.near] + " perspective");
    v.rail.setAttribute("role", "group");
    v.status.setAttribute("role", "status");
    v.status.setAttribute("aria-live", "polite");
    v.status.setAttribute("aria-atomic", "true");
    makeField(v);
    lid.append(v.field);
    v.root.append(lid, v.rail, v.status, v.air);
    board.replaceChildren(v.root);
    sync(v);
    const opts = {signal: v.abort.signal};
    v.root.addEventListener("click", e => click(v, e), opts);
    v.root.addEventListener("keydown", e => keys(v, e), opts);
    v.root.addEventListener("pointerdown", e => pointerDown(v, e), opts);
    const interrupt = () => { if (drag) { eatClick = true; stopDrag(true); } stopMotion(v); };
    for (const evt of ["blur", "resize", "pagehide"]) window.addEventListener(evt, interrupt, opts);
    document.addEventListener("visibilitychange", () => { if (document.hidden) interrupt(); }, opts);
    v.reduced?.addEventListener?.("change", () => { if (v.reduced.matches) stopMotion(v); }, opts);
    restoreFocus(v, here);
    animateChange(v, last, start, hit);
  }
  return {render, reset};
})();
