globalThis.SolitaireUI = (() => {
  const el = id => document.getElementById(id);
  const table = el("solTable"), board = el("solBoard"), dialog = el("solDialog");
  const R = globalThis.SolitaireRules, undoLimit = 64;
  const ranks = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
  const fullRank = ["Ace","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Jack","Queen","King"];
  const signs = ["\u2660\ufe0e","\u2665\ufe0e","\u2663\ufe0e","\u2666\ufe0e"], suits = ["spades","hearts","clubs","diamonds"];
  const left = 15, right = 85, mid = 50, top = 10, low = 90;
  const four = [[left,top],[right,top],[left,low],[right,low]], six = [...four,[left,mid],[right,mid]];
  const eight = [...four,[left,37],[right,37],[left,63],[right,63]];
  const pips = {2:[[mid,top],[mid,low]],3:[[mid,top],[mid,mid],[mid,low]],4:four,5:[...four,[mid,mid]],
    6:six,7:[...six,[mid,30]],8:[...six,[mid,30],[mid,70]],9:[...eight,[mid,mid]],10:[...eight,[mid,23],[mid,77]]};
  const memory = new Map();
  let cfg = null, game = null, selected = null, hintTarget = null, legal = null, selectionCache = null, gesture = null, ignoreClick = false;
  const key = c => "kevins-games-solitaire:v1:"+c.scope+":"+encodeURIComponent(c.name.toLowerCase());
  const fresh = initial => ({v:1,initial,state:initial,count:0,undo:[]});
  const name = id => fullRank[id%13]+" of "+suits[Math.floor(id/13)];
  const destName = d => d.kind==="foundation" ? suits[d.pile]+" foundation" : "column "+(d.pile+1);
  const same = (a,b) => !!a && !!b && a.kind===b.kind && a.pile===b.pile && a.index===b.index;
  const pileAt = (kind,pile) => board.querySelector('.sol-pile[data-kind="'+kind+'"][data-pile="'+pile+'"]');
  const announce = msg => { el("solStatus").textContent=msg; };

  function load(c) {
    if (memory.has(key(c))) return memory.get(key(c));
    try {
      const s=JSON.parse(localStorage.getItem(key(c)));
      if (s?.v!==1 || !Number.isSafeInteger(s.count) || s.count<0 || !R.valid(s.state) || !R.valid(s.initial)
          || s.state.draw!==s.initial.draw) return null;
      if (!Array.isArray(s.undo) || s.undo.length>Math.min(s.count,undoLimit) || !s.undo.every(u=>R.valid(u)&&u.draw===s.state.draw)) s.undo=[];
      return s;
    } catch { return null; }
  }
  function save() {
    const k=key(cfg);
    try {
      localStorage.setItem(k,JSON.stringify(game)); memory.delete(k); el("solSaveError").hidden=true;
    } catch {
      memory.set(k,game); el("solSaveError").textContent="Your browser could not save this hand. Keep this tab open to continue playing.";
      el("solSaveError").hidden=false;
    }
  }
  function shelf(c) {
    const saved=R && load(c);
    el("solShelfNote").textContent=saved ? (R.won(saved.state)?"Deal complete":"Continue your hand")+" \u00b7 Draw "+saved.state.draw : "Klondike \u00b7 One player";
  }
  function open(c) {
    cfg=c; const saved=load(c);
    game=saved || fresh(R.deal(1)); selected=hintTarget=legal=null; ignoreClick=false;
    table.classList.remove("hidden"); el("solSaveError").hidden=true;
    if (!saved || memory.has(key(c))) save();
    render(); announce(""); el("solBack").focus({preventScroll:true});
  }
  function hide() {
    if (!cfg) return;
    stopGesture(); if (dialog.open) dialog.close();
    globalThis.GameAudio?.stop();
    cfg=game=selected=hintTarget=legal=selectionCache=null; ignoreClick=false;
    table.classList.add("hidden"); el("solRail").replaceChildren(); el("solColumns").replaceChildren();
    el("solResult").hidden=true; el("solSaveError").hidden=true; announce("");
  }
  function node(tag,cls) { const n=document.createElement(tag); n.className=cls; return n; }
  function sourceId(s) {
    if (s.kind==="waste") return game.state.waste.at(-1);
    if (s.kind==="foundation") return game.state.foundations[s.pile].at(-1);
    return game.state.tableau[s.pile].cards[s.index];
  }
  function sourceOn(button) {
    if (!button?.dataset.from) return null;
    const {from,pile,index}=button.dataset, s={kind:from};
    if (pile!==undefined) s.pile=Number(pile);
    if (index!==undefined) s.index=Number(index);
    return s;
  }
  function cardFace(id,source,label) {
    const rank=id%13, suit=Math.floor(id/13), sign=signs[suit], r=ranks[rank];
    const n=node(source?"button":"span","sol-card"+(suit%2?" sol-red":""));
    if (source) {
      n.type="button"; n.dataset.card=id; n.dataset.from=source.kind;
      if (source.pile!==undefined) n.dataset.pile=source.pile;
      if (source.index!==undefined) n.dataset.index=source.index;
      n.setAttribute("aria-label",label || name(id)); n.setAttribute("aria-pressed","false");
    } else { n.classList.add("sol-preview"); n.setAttribute("aria-hidden","true"); }
    const corner=r+"<i>"+sign+"</i>";
    const center=pips[rank+1] ? '<span class="sol-pips">'+pips[rank+1].map(([x,y])=>
      '<i'+(y>50?' class="sol-invert"':'')+' style="left:'+x+'%;top:'+y+'%">'+sign+'</i>').join("")+"</span>" :
      '<span class="sol-medal'+(rank?" court":"")+'"><b>'+(rank?r:sign)+"</b>"+(rank?"<small>"+sign+"</small>":"")+"</span>";
    n.innerHTML='<span aria-hidden="true"><span class="sol-corner">'+corner+"</span>"+center+'<span class="sol-corner mirrored">'+corner+"</span></span>";
    return n;
  }
  function backCard(tag) {
    const n=node(tag,"sol-card sol-backcard");
    n.innerHTML='<span class="sol-backmark" aria-hidden="true"><i>KG</i></span>';
    if (tag==="span") n.setAttribute("aria-hidden","true"); else n.type="button";
    return n;
  }
  function slot(symbol,label,action) {
    const n=node(action?"button":"span","sol-slot"); n.setAttribute("aria-label",label);
    if (action) n.type="button"; else n.setAttribute("role","img");
    const mark=node("span","sol-empty-suit"); mark.textContent=symbol; mark.setAttribute("aria-hidden","true"); n.append(mark);
    return n;
  }
  function pile(kind,index,cls="") {
    const p=node("div","sol-pile "+cls); p.dataset.kind=kind;
    if (index!==undefined) p.dataset.pile=index;
    return p;
  }
  function render(landed) {
    const s=game.state, rail=el("solRail"), columns=el("solColumns");
    const focus=board.contains(document.activeElement)?document.activeElement:null;
    const oldCard=focus?.dataset.card, oldPile=focus?.closest(".sol-pile")?.dataset;
    const stock=pile("stock"), draw=s.stock.length?backCard("button"):slot("\u21bb",s.waste.length?"Recycle waste into stock":"Stock empty",true);
    draw.dataset.draw=""; draw.disabled=!s.stock.length&&!s.waste.length;
    if (s.stock.length) {
      draw.setAttribute("aria-label","Draw "+Math.min(s.draw,s.stock.length)+" from stock, "+s.stock.length+" remaining");
      const count=node("span","sol-stock-count"); count.textContent=s.stock.length; draw.append(count);
    }
    stock.append(draw);
    const waste=pile("waste",undefined,"sol-waste"), exposed=s.waste.slice(-s.draw);
    if (!exposed.length) waste.append(slot("","Waste empty",false));
    exposed.forEach((id,i)=>waste.append(cardFace(id,i===exposed.length-1?{kind:"waste"}:null,name(id)+", waste")));
    rail.replaceChildren(stock,waste);
    s.foundations.forEach((stack,i)=>{
      const p=pile("foundation",i), id=stack.at(-1);
      p.append(stack.length?cardFace(id,{kind:"foundation",pile:i},name(id)+", "+suits[i]+" foundation"):slot(signs[i],"Empty "+suits[i]+" foundation",true));
      rail.append(p);
    });
    columns.replaceChildren();
    s.tableau.forEach(({cards,hidden},i)=>{
      const p=pile("tableau",i,"sol-col");
      p.setAttribute("role","group"); p.setAttribute("aria-label","Column "+(i+1)+", "+hidden+" face down");
      if (!cards.length) p.append(slot("K","Empty column "+(i+1)+", Kings only",true));
      cards.forEach((id,j)=>{
        const layer=node("div","sol-layer"+(j<hidden?" is-down":""));
        layer.append(j<hidden?backCard("span"):cardFace(id,{kind:"tableau",pile:i,index:j},name(id)+", column "+(i+1)));
        p.append(layer);
      });
      columns.append(p);
    });
    el("solMoves").textContent=game.count;
    el("solProgress").textContent=s.foundations.reduce((sum,f)=>sum+f.length,0)+" / 52";
    el("solVariant").textContent="Draw "+s.draw; el("solUndo").disabled=!game.undo.length;
    const won=R.won(s); el("solHint").disabled=won; el("solResult").hidden=!won;
    board.classList.toggle("is-won",won);
    if (won) board.querySelectorAll("button").forEach(b=>{b.disabled=true;});
    if (won) el("solResultDetail").textContent="All 52 cards home in "+game.count+" moves.";
    paintSelection();
    if (landed!==undefined) board.querySelector('[data-card="'+landed+'"]')?.classList.add("sol-just-moved");
    if (focus) {
      const p=oldPile?.pile!==undefined?pileAt(oldPile.kind,oldPile.pile):board.querySelector('.sol-pile[data-kind="'+oldPile?.kind+'"]');
      const next=(oldCard!==undefined?board.querySelector('[data-card="'+oldCard+'"]'):null) || p?.querySelector("button:last-of-type") || draw;
      if (!next.disabled) next.focus({preventScroll:true});
    }
  }
  function allMoves() { return legal || (legal=R.moves(game.state)); }
  function targets() {
    if (!selected) return [];
    if (selectionCache?.state===game.state && same(selectionCache.from,selected)) return selectionCache.to;
    // Hints omit moving a whole king stack between spaces; explicit play still allows it.
    const to=[...game.state.tableau.map((_,pile)=>({kind:"tableau",pile})),{kind:"foundation",pile:Math.floor(sourceId(selected)/13)}]
      .filter(dest=>R.move(game.state,selected,dest));
    selectionCache={state:game.state,from:selected,to}; return to;
  }
  function paintSelection() {
    board.querySelectorAll(".sol-selected,.sol-legal,.sol-hint-target,.sol-hint-card").forEach(n=>n.classList.remove("sol-selected","sol-legal","sol-hint-target","sol-hint-card"));
    board.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed","false");
    if (selected) {
      const card=board.querySelector('[data-card="'+sourceId(selected)+'"]');
      card?.classList.add("sol-selected"); card?.setAttribute("aria-pressed","true");
      for (const dest of targets()) pileAt(dest.kind,dest.pile)?.classList.add("sol-legal");
    }
    if (hintTarget?.kind==="stock") board.querySelector("[data-draw]").classList.add("sol-hint-card");
    else if (hintTarget) pileAt(hintTarget.kind,hintTarget.pile)?.classList.add("sol-hint-target");
  }
  function commit(next,id,text) {
    game.undo.push(game.state); if (game.undo.length>undoLimit) game.undo.shift();
    game.state=next; game.count++; selected=hintTarget=legal=null;
    save(); render(id); announce(text);
    globalThis.GameAudio?.move("solitaire");
    if (R.won(next)) globalThis.GameAudio?.win([cfg.name]);
  }
  function transfer(from,to) {
    if (!to) return false;
    const next=R.move(game.state,from,to);
    if (!next) return false;
    const id=sourceId(from); commit(next,id,name(id)+" to "+destName(to)+"."); return true;
  }
  function drawStock() {
    const s=game.state, next=R.drawStock(s); if (!next) return;
    const id=next.waste.at(-1);
    commit(next,id,s.stock.length?"Drew "+name(id)+".":"Waste returned to stock.");
  }
  function undo() {
    if (!game?.undo.length) return;
    stopGesture(); globalThis.GameAudio?.stop(); game.state=game.undo.pop(); game.count--;
    selected=hintTarget=legal=null; save(); render(); announce("Last move undone.");
  }
  function choose(src) {
    hintTarget=null;
    if (same(src,selected)) {
      const f={kind:"foundation",pile:Math.floor(sourceId(src)/13)};
      if (src.kind!=="foundation" && transfer(src,f)) return;
      selected=null; paintSelection(); announce(""); return;
    }
    selected=src; paintSelection();
    announce(src ? name(sourceId(src))+(targets().length?" selected.":" has no legal destination.") : "");
  }
  function destination(p) {
    return p && (p.dataset.kind==="tableau"||p.dataset.kind==="foundation") ? {kind:p.dataset.kind,pile:Number(p.dataset.pile)} : null;
  }
  board.addEventListener("click",e=>{
    if (!game || R.won(game.state) || ignoreClick && e.detail!==0) return;
    const p=e.target.closest(".sol-pile"); if(!p) return;
    if (p.dataset.kind==="stock") { drawStock(); return; }
    const src=sourceOn(e.target.closest("button")), to=destination(p);
    if (selected && to && (selected.kind!==to.kind || selected.pile!==to.pile) && transfer(selected,to)) return;
    if (src) choose(src);
    else if (selected && to) announce("That stack cannot move to "+destName(to)+".");
    else choose(null);
  });
  function hint() {
    if (!game || R.won(game.state)) return;
    const s=game.state;
    function weight(m) {
      if (m.from.kind==="foundation") return 0;
      if (m.to.kind==="foundation") return 5;
      if (m.from.kind==="waste") return 3;
      const col=s.tableau[m.from.pile];
      if (m.from.index===col.hidden && col.hidden>0) return 4;
      if (m.from.index===0 && s.tableau[m.to.pile].cards.length) return 2;
      return 0;
    }
    const best=allMoves().map(m=>({m,w:weight(m)})).filter(x=>x.w).sort((a,b)=>b.w-a.w)[0]?.m;
    selected=best?.from || null;
    hintTarget=best?.to || (s.stock.length||s.waste.length?{kind:"stock"}:null);
    paintSelection();
    announce(best?"Move the "+name(sourceId(best.from))+" to "+destName(best.to)+".":
      hintTarget?(s.stock.length?"Draw from the stock.":"Recycle the waste to draw again."):"No useful move found. Try undoing a move or starting a new deal.");
  }

  // Keep the entire column available for dropping, including the felt below the last card.
  function targetAt(x,y) {
    const hit=document.elementFromPoint(x,y);
    if (hit && !board.contains(hit)) return null;
    const direct=destination(hit?.closest(".sol-pile"));
    if (direct) return direct;
    const candidates=[];
    for (const p of board.querySelectorAll(".sol-col,.sol-pile[data-kind=foundation]")) {
      const r=p.getBoundingClientRect();
      if (y<r.top-5 || y>r.bottom+8 || x<r.left-8 || x>r.right+8) continue;
      candidates.push({to:destination(p),dist:Math.abs(x-(r.left+r.right)/2)});
    }
    return candidates.sort((a,b)=>a.dist-b.dist).find(c=>targets().some(t=>same(t,c.to)))?.to || null;
  }
  function stopGesture() {
    const g=gesture; gesture=null;
    if (g) { g.ghost?.remove(); if (board.hasPointerCapture?.(g.id)) board.releasePointerCapture(g.id); }
    board.querySelector(".sol-hover")?.classList.remove("sol-hover");
  }
  board.addEventListener("pointerdown",e=>{
    if (!game || R.won(game.state) || e.button!==0 || !e.isPrimary) return;
    stopGesture(); ignoreClick=false;
    const card=e.target.closest("[data-from]"), src=sourceOn(card);
    if (!src) return;
    const r=card.getBoundingClientRect();
    gesture={id:e.pointerId,src,card,x:e.clientX,y:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top,width:r.width};
  });
  window.addEventListener("pointermove",e=>{
    const g=gesture; if (!g || g.id!==e.pointerId) return;
    if (!g.ghost) {
      if (Math.hypot(e.clientX-g.x,e.clientY-g.y)<7) return;
      selected=g.src; hintTarget=null; paintSelection();
      const ghost=node("div","sol-table sol-ghost"); ghost.setAttribute("aria-hidden","true"); ghost.inert=true;
      // Use spans, not cloned buttons, so the drag image never becomes a second control.
      const ids=g.src.kind==="tableau"?game.state.tableau[g.src.pile].cards.slice(g.src.index):[sourceId(g.src)];
      const step=parseFloat(getComputedStyle(table).getPropertyValue("--shown-step"));
      ids.forEach((id,i)=>{const card=cardFace(id,null); card.style.top=(i*step)+"px"; ghost.append(card);});
      ghost.style.width=g.width+"px"; document.body.append(ghost); g.ghost=ghost;
      try { board.setPointerCapture(e.pointerId); } catch { /* Pointer already released. */ }
    }
    e.preventDefault(); g.ghost.style.left=(e.clientX-g.dx)+"px"; g.ghost.style.top=(e.clientY-g.dy)+"px";
    const to=targetAt(e.clientX,e.clientY); board.querySelector(".sol-hover")?.classList.remove("sol-hover");
    if (to && targets().some(t=>same(t,to))) pileAt(to.kind,to.pile)?.classList.add("sol-hover");
  },{passive:false});
  window.addEventListener("pointerup",e=>{
    const g=gesture; if (!g || g.id!==e.pointerId) return;
    if (!g.ghost) { stopGesture(); return; }
    const to=targetAt(e.clientX,e.clientY); ignoreClick=true; stopGesture();
    if (!transfer(g.src,to)) { selected=hintTarget=null; paintSelection(); announce("Card returned to its pile."); }
  });
  const cancel=e=>{ if (gesture && (e.pointerId===undefined || e.pointerId===gesture.id)) {
    stopGesture(); selected=hintTarget=null; paintSelection();
  }};
  window.addEventListener("pointercancel",cancel); board.addEventListener("lostpointercapture",cancel);
  window.addEventListener("blur",cancel);
  board.addEventListener("contextmenu",e=>{if (e.target.closest("[data-from]")) e.preventDefault();});

  function newDeal() {
    if (!game || dialog.open) return;
    stopGesture(); dialog.querySelector('input[value="'+game.state.draw+'"]').checked=true;
    el("solRestart").hidden=!game.count; dialog.showModal();
  }
  function replaceHand(restart) {
    if (!game) return;
    const draw=Number(dialog.querySelector("input:checked").value);
    game=fresh(restart?game.initial:R.deal(draw)); selected=hintTarget=legal=null;
    dialog.close(); globalThis.GameAudio?.stop(); save(); render(); announce(restart?"Original deal restored.":"New hand dealt.");
  }
  el("solBack").addEventListener("click",()=>{ if (cfg) { cfg.back(); el("chooseSolitaireBtn").focus({preventScroll:true}); } });
  el("solUndo").addEventListener("click",undo); el("solHint").addEventListener("click",hint);
  for (const id of ["solNew","solAgain"]) el(id).addEventListener("click",newDeal);
  el("solRestart").addEventListener("click",()=>replaceHand(true));
  el("solCancel").addEventListener("click",()=>dialog.close());
  el("solDealForm").addEventListener("submit",e=>{e.preventDefault();replaceHand(false);});
  table.addEventListener("keydown",e=>{
    if (!game || dialog.open) return;
    if ((e.ctrlKey||e.metaKey) && !e.shiftKey && e.key.toLowerCase()==="z") { e.preventDefault(); undo(); }
    else if (e.key==="Escape") { stopGesture(); selected=hintTarget=null; paintSelection(); announce(""); }
  });
  window.addEventListener("storage",e=>{
    if (!cfg || (e.key!==key(cfg) && e.key!==null)) return;
    const saved=load(cfg);
    if (!saved) { cfg.back(); return; }
    stopGesture(); if (dialog.open) dialog.close(); game=saved; selected=hintTarget=legal=null;
    render(); announce("Hand updated from another tab.");
  });
  return {open,hide,shelf};
})();
