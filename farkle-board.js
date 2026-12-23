globalThis.FarkleBoard = (() => {
  "use strict";
  const n = (tag, cls, text) => {
    const item = document.createElement(tag);
    if (cls) item.className = cls;
    if (text != null) item.textContent = text;
    return item;
  };
  const fmt = value => value.toLocaleString("en-US");
  const face = value => MidnightBoard.face(value);
  const label = (item, value) => item.setAttribute("aria-label", value);
  let live;
  function button(text, key, handler, cls = "fk-link") {
    const b = n("button", cls, text);
    b.type = "button"; b.dataset.fk = key; b.onclick = handler;
    return b;
  }
  function moveLabel(m, v) {
    const who = "Round " + m.round + " \u00b7 " + v.players[m.seat].name + " \u00b7 ";
    const take = m.kept.length ? "Kept " + m.kept.join(", ") + " (+" + fmt(m.points) + "). " : "";
    if (m.type === "bank") return who + take + "Banked " + fmt(m.total);
    const roll = "Rolled " + m.rolled.join(", ");
    return who + take + roll + (m.bust ? ". Farkle, lost " + fmt(m.total) : "");
  }
  function reference() {
    const sheet = n("section","fk-sheet");
    sheet.append(n("h2",null,"Scoring"));
    const list = n("dl");
    for (const [pattern, points] of [
      [[1],"100"], [[5],"50"], [[1,1,1],"1,000"], ["Three 2s to 6s","Face \u00d7 100"],
      ["Four of a kind","1,000"], ["Five of a kind","2,000"], ["Six of a kind","3,000"],
      ["Straight, 1 to 6","1,500"], ["Three pairs","1,500"], ["Four and a pair","1,500"], ["Two triplets","2,500"]
    ]) {
      const entry = n("dt");
      if (Array.isArray(pattern)) {
        label(entry,pattern.join(", "));
        for (const d of pattern) entry.append(face(d));
      } else entry.textContent = pattern;
      list.append(entry,n("dd",null,points));
    }
    sheet.append(list);
    return sheet;
  }

  function heading(v, opts) {
    const head = n("header","fk-head"), info = n("div","fk-who");
    const final = v.finalSeat != null;
    const kicker = !v.started ? "Game over" : final ? "Final turns" : "Round " + v.round;
    const who = opts.canAct && !opts.shared ? "Your turn" : v.players[v.current].name + "'s turn";
    info.append(n("span","fk-tag",kicker + " \u00b7 Goal 10,000"), n("h2",null,v.started ? who : "Final scores"));
    head.append(info);
    return head;
  }

  function held(v) {
    const bar = n("div","fk-held");
    const hot = v.atRisk > 0 && !v.kept.length;
    bar.append(n("span","fk-tag",hot ? "Hot dice" : "Kept"));
    const rack = n("div","fk-rack");
    label(rack, v.kept.length ? "Kept dice: "+v.kept.join(", ") : "No dice held");
    for (let i=0;i<6;i++) {
      const slot=n("span","fk-slot");
      if (v.kept[i]) slot.append(face(v.kept[i]));
      rack.append(slot);
    }
    bar.append(rack);
    return bar;
  }

  function reset() {
    live?.root.remove();
    live = null;
  }

  function sync(s) {
    const {v, opts, selected, options, roll, bank} = s;
    const enabled = opts.canAct && !opts.busy && !s.sent;
    if (roll) roll.disabled = !enabled;
    if (v.phase !== "keep") return;
    const fitting = options.filter(c => [...selected].every(i => c.indices.includes(i)));
    const exact = fitting.find(c => c.indices.length === selected.size);
    const total = v.atRisk + (exact?.points || 0);
    for (const [i, b] of s.dice.entries()) {
      const picked = selected.has(i);
      const allowed = fitting.some(c=>c.indices.includes(i));
      b.setAttribute("aria-pressed",String(picked));
      b.disabled = !enabled || !allowed;
      b.classList.toggle("fk-miss", !allowed);
    }
    if (!opts.canAct) return;
    s.best.disabled = !enabled;
    s.clear.disabled = !enabled || !selected.size;
    if (exact) s.note.textContent = (exact.remaining === 6 ? "Hot dice" : "Selected") + "  +" + fmt(exact.points);
    else if (selected.size) {
      const left=Math.min(...fitting.map(c=>c.indices.length))-selected.size;
      s.note.textContent = left+" more needed";
    } else s.note.textContent = v.atRisk ? "At risk: " + fmt(v.atRisk) : "Choose dice";
    s.total.textContent = fmt(total);
    roll.disabled = bank.disabled = !enabled || !exact;
    bank.textContent = exact ? "Bank " + fmt(total) : "Bank";
    roll.textContent = exact ? "Roll " + exact.remaining + (exact.remaining===1 ? " die" : " dice") : "Roll again";
  }

  function send(s, type) {
    if (s !== live || !s.opts.canAct || s.opts.busy || s.sent) return;
    const action = {type};
    if (type !== "roll") action.indices = [...s.selected].sort((a,b)=>a-b);
    s.sent = true;
    sync(s);
    s.opts.submit(action);
  }

  function cast(s, tray, change) {
    const {v, opts} = s;
    s.options = FarkleRules.choices(v.rolled);
    s.dice = v.rolled.map((value,i)=>{
      const b = button("", "die", () => {
        if (s.selected.has(i)) s.selected.delete(i); else s.selected.add(i);
        sync(s);
      }, "fk-die");
      label(b, "Die " + (i+1) + ": " + value);
      const die = face(value);
      if (change?.moves?.at(-1)?.rolled.length) {
        die.dataset.mnMotion = "roll";
        die.style.setProperty("--mn-delay", i*22 + "ms");
      }
      b.append(die);
      return b;
    });
    const dice = n("div","fk-dice");
    dice.append(...s.dice);tray.append(dice);
    if (opts.canAct) {
      const bar = n("div","fk-options");
      s.note = n("span","fk-note");s.note.setAttribute("role","status");
      s.best = button("Best +" + fmt(s.options[0].points), "best", () => {
        s.selected = new Set(s.options[0].indices);
        sync(s);
      });
      s.clear = button("Clear", "clear", () => {s.selected.clear();sync(s);});
      bar.append(s.note, s.best, s.clear);
      tray.append(bar);
    } else {
      tray.append(n("div","fk-wait",v.players[v.current].name+" is choosing"));
    }
  }

  function settled(s, tray, change) {
    const {v} = s;
    const last = v.moves.at(-1);
    const done = !v.started;
    const text = n("div","fk-notice");
    if (done) {
      const {winners, reason, loser} = v.roundResult;
      const names = winners.map(i=>v.players[i].name).join(" & ");
      text.append(n("h3",null,names+(winners.length===1?" wins":" share the win")));
      if (reason !== "score") text.append(n("p",null,v.players[loser].name + (reason==="timeout" ? " timed out" : " resigned")));
      else text.append(n("p",null,fmt(v.players[winners[0]].score)+" points"));
    }
    if (!done && !last) {
      const art = n("img");art.src="./farkle-shelf.svg";art.alt="";art.width=144;art.height=112;
      text.append(art,n("h3",null,"Ready to roll"));
    } else if (last && (!done || v.roundResult.reason==="score")) {
      const who = v.players[last.seat].name;
      if (last.bust) {
        const dice = n("div","fk-bust");
        label(dice,"Rolled "+last.rolled.join(", "));
        for (const value of last.rolled) {
          const die=face(value);
          if (change?.moves?.length) die.dataset.mnMotion="roll";
          dice.append(die);
        }
        text.append(dice);
        if (!done) text.append(n("h3",null,"Farkle!"));
        text.append(n("p",null,who+(last.total?" lost "+fmt(last.total):" scored 0")));
      } else {
        if (!done) text.append(n("h3",null,"+" + fmt(last.total)));
        text.append(n("p",null,who+" banked "+fmt(last.total)));
      }
      if (!done && v.finalSeat !== null) {
        const high = Math.max(...v.players.map(p=>p.score));
        text.append(n("strong", null, fmt(high) + " to beat"));
      }
    }
    tray.append(text);
  }

  function render(board, v, seat, opts, change) {
    if (live && live.board===board && live.opts.id===opts.id && live.opts.version===opts.version) {
      // Unlock without recreating the tray halfway through a roll animation.
      live.opts=opts;
      if (!opts.busy) live.sent=false;
      sync(live);
      return;
    }
    reset();
    const root = n("div","fk-layout"), tray = n("section","fk-tray");
    const s = live = {root, board, opts, v, selected:new Set()};
    const head=heading(v,opts), amount=n("div","fk-amount");
    s.total=n("b",null,fmt(v.atRisk));
    if (v.started) {
      amount.append(n("span","fk-tag","Turn total"),s.total);
      head.append(amount);
    }
    tray.append(head);
    if (v.started) tray.append(held(v));
    if (v.phase==="keep") cast(s,tray,change);
    else settled(s,tray,change);
    if (v.started) {
      const actions=n("div","fk-actions");
      if (opts.canAct) {
        if (v.phase==="keep") {
          s.roll=button("Roll again","keep",()=>send(s,"keep"),"fk-action");
          s.bank=button("Bank","bank",()=>send(s,"bank"),"fk-action fk-gold");
          actions.append(s.roll,s.bank);
        } else {
          s.roll=button("Roll 6 dice","roll",()=>send(s,"roll"),"fk-action fk-gold");
          actions.append(s.roll);
        }
      } else actions.append(n("span",null,"Waiting for " + v.players[v.current].name));
      tray.append(actions);
    }
    root.append(tray,reference()); board.replaceChildren(root);
    sync(s);
  }
  return {render,reset,moveLabel};
})();
