/*!
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
var WordWeaveBoard = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc2) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc2 = __getOwnPropDesc(from, key)) || desc2.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // board.js
  var board_exports = {};
  __export(board_exports, {
    moveLabel: () => moveLabel,
    render: () => render,
    reset: () => reset
  });

  // node_modules/lucide/dist/esm/defaultAttributes.mjs
  var defaultAttributes = {
    xmlns: "http://www.w3.org/2000/svg",
    width: 24,
    height: 24,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 2,
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
  };

  // node_modules/lucide/dist/esm/createElement.mjs
  var createSVGElement = ([tag, attrs, children]) => {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(attrs).forEach((name) => {
      element.setAttribute(name, String(attrs[name]));
    });
    if (children?.length) {
      children.forEach((child) => {
        const childElement = createSVGElement(child);
        element.appendChild(childElement);
      });
    }
    return element;
  };
  var createElement = (iconNode, customAttrs = {}) => {
    const tag = "svg";
    const attrs = {
      ...defaultAttributes,
      ...customAttrs
    };
    return createSVGElement([tag, attrs, iconNode]);
  };

  // node_modules/lucide/dist/esm/icons/arrow-down.mjs
  var ArrowDown = [
    ["path", { d: "M12 5v14" }],
    ["path", { d: "m19 12-7 7-7-7" }]
  ];

  // node_modules/lucide/dist/esm/icons/arrow-right.mjs
  var ArrowRight = [
    ["path", { d: "M5 12h14" }],
    ["path", { d: "m12 5 7 7-7 7" }]
  ];

  // node_modules/lucide/dist/esm/icons/arrow-right-left.mjs
  var ArrowRightLeft = [
    ["path", { d: "m16 3 4 4-4 4" }],
    ["path", { d: "M20 7H4" }],
    ["path", { d: "m8 21-4-4 4-4" }],
    ["path", { d: "M4 17h16" }]
  ];

  // node_modules/lucide/dist/esm/icons/rotate-ccw.mjs
  var RotateCcw = [
    ["path", { d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" }],
    ["path", { d: "M3 3v5h5" }]
  ];

  // node_modules/lucide/dist/esm/icons/shopping-bag.mjs
  var ShoppingBag = [
    ["path", { d: "M16 10a4 4 0 0 1-8 0" }],
    ["path", { d: "M3.103 6.034h17.794" }],
    [
      "path",
      {
        d: "M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z"
      }
    ]
  ];

  // node_modules/lucide/dist/esm/icons/shuffle.mjs
  var Shuffle = [
    ["path", { d: "m18 14 4 4-4 4" }],
    ["path", { d: "m18 2 4 4-4 4" }],
    ["path", { d: "M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22" }],
    ["path", { d: "M2 6h1.972a4 4 0 0 1 3.6 2.2" }],
    ["path", { d: "M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45" }]
  ];

  // node_modules/lucide/dist/esm/icons/star.mjs
  var Star = [
    [
      "path",
      {
        d: "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"
      }
    ]
  ];

  // node_modules/lucide/dist/esm/icons/undo-2.mjs
  var Undo2 = [
    ["path", { d: "M9 14 4 9l5-5" }],
    ["path", { d: "M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11" }]
  ];

  // board.js
  var R = WordWeaveRules;
  var node = (tag, cls, text) => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  var icon = (art, size = 20) => createElement(art, { width: size, height: size, "aria-hidden": "true" });
  function button(label, fn, cls = "", art = null) {
    const b = node("button", "ww-btn " + cls);
    b.type = "button";
    if (art) b.append(icon(art));
    if (!art || cls.includes("ww-text")) b.append(label);
    b.title = label;
    b.setAttribute("aria-label", label);
    b.onclick = fn;
    return b;
  }
  var nameOf = (at) => String.fromCharCode(65 + at % R.size) + (Math.floor(at / R.size) + 1);
  var desc = (c) => c === "?" ? "Blank" : (c === c.toLowerCase() ? "Blank as " : "") + c.toUpperCase() + ", " + R.value(c) + (R.value(c) === 1 ? " point" : " points");
  function face(c) {
    const tile = node("span", "ww-face", c.toUpperCase());
    tile.append(node("small", "", R.value(c)));
    if (c === c.toLowerCase()) tile.classList.add("ww-blank");
    return tile;
  }
  function moveLabel(move, v) {
    const who = v.players[move.seat].name;
    if (move.type === "swap") return who + " exchanged " + move.count + (move.count === 1 ? " tile" : " tiles");
    if (move.type === "pass") return who + " passed";
    return who + " \xB7 " + move.words.join(", ") + " +" + move.points;
  }
  var game = null;
  function reset() {
    game?.close();
    game = null;
  }
  function render(root, v, opts, change) {
    if (game?.id === opts.id && game.version === opts.version) {
      game.update(opts);
      return;
    }
    reset();
    const { rack, board } = v;
    let draft = [], selected = null, cursor = -1, dir = 1, swapping = false, pending = false, drag = null;
    const exchange = /* @__PURE__ */ new Set(), order = rack.map((_, i) => i);
    const locked = () => pending || !opts.canAct;
    const prior = v.moves.at(-1);
    const active = new AbortController();
    const listen = (target, type, fn) => target.addEventListener(type, fn, { signal: active.signal });
    const modal = node("dialog", "table-dialog ww-modal");
    const panel = node("div", "table-dialog-body");
    modal.append(panel);
    const top = node("div", "ww-top");
    const turn = node("strong", "", opts.turn);
    const bag = node("span", "ww-bag");
    bag.append(icon(ShoppingBag, 17), v.remaining + " in bag");
    top.append(turn, bag);
    const grid = node("div", "ww-grid");
    const info = node("div", "ww-info");
    const status = node("span", "ww-feedback");
    status.setAttribute("role", "status");
    const recall = button("Recall all letters", () => {
      draft = [];
      clearSelection();
      paint();
    }, "ww-recall", RotateCcw);
    info.append(status, recall);
    const rail = node("div", "ww-rack");
    rail.setAttribute("aria-label", "Your letters");
    const tools = node("div", "ww-tools");
    const mix = button("Shuffle letters", () => {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      selected = null;
      paint();
    }, "", Shuffle);
    const undo = button("Undo last tile", () => {
      const tile = draft.pop();
      selected = null;
      cursor = tile.at;
      paint();
    }, "", Undo2);
    const swap = button("Swap", () => {
      swapping = !swapping;
      exchange.clear();
      clearSelection();
      paint();
    }, "ww-text ww-swap", ArrowRightLeft);
    const pass = button("Pass", () => {
      showDialog("Pass your turn?", [button("Pass turn", () => {
        modal.close();
        send({ type: "pass" });
      }, "ww-primary")]);
    });
    const play = button("Play", () => {
      if (swapping) send({ type: "swap", indices: [...exchange] });
      else send({ type: "play", tiles: draft.slice() });
    }, "ww-primary");
    [mix, undo, swap, pass, play].forEach((b, i) => b.dataset.ww = ["shuffle", "undo", "swap", "pass", "play"][i]);
    tools.append(mix, undo, swap, pass, play);
    function showDialog(title, content) {
      const h = node("h2", "", title);
      h.id = "wwTitle";
      modal.setAttribute("aria-labelledby", h.id);
      panel.replaceChildren(h, ...content, button("Cancel", () => modal.close()));
      modal.showModal();
    }
    function send(action) {
      if (locked()) return;
      pending = true;
      paint();
      opts.submit(action);
    }
    function clearSelection() {
      selected = null;
      cursor = -1;
      dir = 1;
    }
    const occupied = (at) => board[at] || draft.some((t) => t.at === at);
    function place(slot, at) {
      if (locked() || swapping || at < 0 || occupied(at)) return;
      const old = draft.find((t) => t.slot === slot);
      function add(letter) {
        draft = draft.filter((t) => t !== old);
        const prev = draft.at(-1);
        if (prev) dir = prev.at % R.size === at % R.size ? R.size : 1;
        draft.push(letter ? { slot, at, letter } : { slot, at });
        selected = null;
        cursor = R.step(at, dir);
        while (cursor !== -1 && occupied(cursor)) cursor = R.step(cursor, dir);
        if (draft.length === rack.length) cursor = -1;
        paint();
        squares[at].querySelector(".ww-face")?.classList.add("ww-placed");
      }
      if (rack[slot] !== "?" || old) {
        add(old?.letter);
        return;
      }
      const choices = node("div", "ww-alphabet");
      for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") choices.append(button(c, () => {
        modal.close();
        add(c);
      }));
      showDialog("Choose a letter", [choices]);
    }
    function takeBack(at) {
      draft = draft.filter((t) => t.at !== at);
      selected = null;
      cursor = at;
      paint();
    }
    function tapBoard(at) {
      if (locked() || swapping || board[at]) return;
      if (occupied(at)) {
        takeBack(at);
        return;
      }
      if (selected != null) {
        place(selected, at);
        return;
      }
      if (cursor === at) dir = dir === 1 ? R.size : 1;
      cursor = at;
      paint();
    }
    function tapRack(slot) {
      if (locked() || draft.some((t) => t.slot === slot)) return;
      if (swapping) {
        if (exchange.has(slot)) exchange.delete(slot);
        else if (exchange.size < v.remaining) exchange.add(slot);
      } else if (cursor !== -1) {
        place(slot, cursor);
        return;
      } else selected = selected === slot ? null : slot;
      paint();
    }
    const squares = board.map((_, at) => {
      const b = node("button", "ww-cell");
      b.type = "button";
      b.dataset.at = at;
      b.onclick = () => tapBoard(at);
      grid.append(b);
      return b;
    });
    const pieces = rack.map((c, slot) => {
      const b = node("button", "ww-letter");
      b.type = "button";
      b.dataset.slot = slot;
      b.setAttribute("aria-label", desc(c));
      b.append(face(c));
      b.onclick = () => tapRack(slot);
      return b;
    });
    function paint() {
      const can = !locked();
      for (const [at, b] of squares.entries()) {
        const temp = draft.find((t) => t.at === at);
        const c = board[at] || temp && (temp.letter?.toLowerCase() || rack[temp.slot]);
        const bonus = R.bonus(at), star = at === R.center, aimed = can && cursor === at;
        const last = prior?.cells?.includes(at);
        b.disabled = !can || swapping || !!board[at];
        b.className = "ww-cell" + (c ? temp ? " ww-draft" : last ? " ww-last" : " ww-set" : star ? " ww-center" : bonus ? " ww-bonus-" + bonus : "") + (aimed ? " ww-cursor" : "");
        b.setAttribute("aria-label", nameOf(at) + ", " + (c ? desc(c) + (temp ? ", return to rack" : "") : star ? "Center, plus 3" : bonus ? "Plus " + bonus : "empty") + (aimed ? dir === 1 ? ", across" : ", down" : ""));
        if (temp) b.dataset.slot = temp.slot;
        else delete b.dataset.slot;
        if (c) {
          if (b.dataset.tile !== c) b.replaceChildren(face(c));
          b.dataset.tile = c;
        } else {
          delete b.dataset.tile;
          b.replaceChildren(aimed ? icon(dir === 1 ? ArrowRight : ArrowDown) : star ? icon(Star) : bonus ? "+" + bonus : "");
        }
      }
      for (const [i, slot] of order.entries()) {
        const b = pieces[slot], inUse = draft.some((t) => t.slot === slot);
        b.style.order = i;
        b.disabled = !can || inUse;
        b.classList.toggle("ww-empty", inUse);
        b.setAttribute("aria-pressed", String(exchange.has(slot) || selected === slot));
      }
      const hasDraft = draft.length > 0;
      mix.disabled = !can || swapping || rack.length < 2;
      undo.disabled = recall.disabled = !can || !hasDraft;
      recall.hidden = !hasDraft;
      pass.disabled = !can || swapping || hasDraft;
      swap.disabled = !can || hasDraft || !v.remaining;
      swap.lastChild.textContent = swapping ? "Cancel" : "Swap";
      swap.setAttribute("aria-label", swap.lastChild.textContent);
      swap.title = swapping ? "Cancel exchange" : "Exchange tiles";
      let label = "Play", valid = false, msg = "";
      if (!v.started) {
        msg = { out: "Rack emptied", blocked: "No more plays", resigned: v.quitBy + " resigned", timeout: v.quitBy + " ran out of time" }[v.roundResult.reason];
      } else if (pending) msg = "Sending move...";
      else if (swapping) {
        label = "Swap " + exchange.size;
        valid = exchange.size > 0;
        msg = exchange.size + " selected \xB7 Exchange ends your turn";
      } else if (hasDraft) {
        try {
          const score = R.preview(board, rack, draft);
          msg = score.words.join(", ") + " \xB7 " + score.points + " pts";
          label = "Play +" + score.points;
          valid = true;
        } catch (e) {
          msg = e.message;
        }
      } else if (selected != null) msg = (rack[selected] === "?" ? "Blank" : rack[selected]) + " selected";
      else if (cursor !== -1) msg = nameOf(cursor) + " \xB7 " + (dir === 1 ? "Across" : "Down");
      else msg = prior ? moveLabel(prior, v) : "First word \xB7 Center star +3";
      status.textContent = msg;
      status.title = msg;
      status.classList.toggle("ww-valid", valid);
      play.textContent = label;
      play.setAttribute("aria-label", label);
      play.title = label;
      play.disabled = !can || !valid;
    }
    function stopDrag() {
      if (!drag) return;
      drag.ghost?.remove();
      drag.hot?.classList.remove("ww-hot");
      drag.source.classList.remove("ww-lifted");
      const { source, id } = drag;
      drag = null;
      if (source.hasPointerCapture?.(id)) source.releasePointerCapture(id);
    }
    let swallow = false;
    listen(root, "pointerdown", (e) => {
      swallow = false;
      if (locked() || swapping || e.button !== 0 || !e.isPrimary) return;
      const source = e.target.closest("button[data-slot]");
      if (!source || source.disabled) return;
      drag = { source, id: e.pointerId, x: e.clientX, y: e.clientY, slot: Number(source.dataset.slot) };
      source.setPointerCapture?.(e.pointerId);
    });
    function aim(e) {
      const d = drag;
      if (!d || d.id !== e.pointerId) return;
      if (!d.ghost) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
        d.ghost = d.source.querySelector(".ww-face").cloneNode(true);
        d.ghost.classList.add("ww-ghost");
        document.body.append(d.ghost);
        d.source.classList.add("ww-lifted");
        swallow = true;
      }
      const { left, top: top2, width, height } = grid.getBoundingClientRect();
      const x = e.clientX - left, y = e.clientY - top2;
      const col = Math.max(0, Math.min(R.size - 1, Math.floor(x / width * R.size)));
      const row = Math.max(0, Math.min(R.size - 1, Math.floor(y / height * R.size)));
      const at = col + row * R.size;
      const inside = x >= -9 && y >= -9 && x < width + 9 && y < height + 9;
      d.hot?.classList.remove("ww-hot");
      d.hot = inside && !occupied(at) ? squares[at] : null;
      d.hot?.classList.add("ww-hot");
      d.ghost.style.transform = "translate(" + (e.clientX - 24) + "px," + (e.clientY - (e.pointerType === "touch" ? 66 : 30)) + "px)";
    }
    listen(root, "pointermove", aim);
    listen(root, "pointerup", (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      aim(e);
      const { ghost, slot, hot, source } = drag;
      stopDrag();
      if (!ghost) return;
      if (hot) place(slot, Number(hot.dataset.at));
      else if (source.dataset.at !== void 0 && rail.contains(document.elementFromPoint(e.clientX, e.clientY))) takeBack(Number(source.dataset.at));
    });
    for (const t of ["pointercancel", "lostpointercapture"]) listen(root, t, stopDrag);
    listen(window, "blur", stopDrag);
    const suppress = (e) => {
      if (swallow && e.detail) {
        swallow = false;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    root.addEventListener("click", suppress, { capture: true, signal: active.signal });
    listen(root, "keydown", (e) => {
      if (locked() || modal.open || swapping || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === "Escape") {
        stopDrag();
        clearSelection();
        paint();
      }
      if (e.key === "Backspace" && draft.length) {
        e.preventDefault();
        undo.click();
      }
      if (cursor !== -1 && /^[a-z]$/i.test(e.key)) {
        const slot = rack.findIndex((c, s) => c === e.key.toUpperCase() && !draft.some((t) => t.slot === s));
        if (slot >= 0) place(slot, cursor);
      }
    });
    root.replaceChildren(top, grid, info, rail, tools, modal);
    rail.append(...pieces);
    tools.hidden = rail.hidden = !v.started;
    paint();
    if (change?.moves && prior?.cells) prior.cells.forEach((at, i) => {
      const tile = squares[at].firstChild;
      tile.style.animationDelay = i * 55 + "ms";
      tile.classList.add("ww-placed");
    });
    game = {
      id: opts.id,
      version: opts.version,
      update(next) {
        opts = next;
        pending = false;
        paint();
      },
      close() {
        active.abort();
        stopDrag();
        modal.close();
      }
    };
  }
  return __toCommonJS(board_exports);
})();
