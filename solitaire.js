globalThis.SolitaireUI = (() => {
  const el = id => document.getElementById(id);
  const table = el("solTable"), board = el("solBoard"), dialog = el("solDialog");
  const quitDialog = el("solQuitDialog");
  const finishButton = el("solFinish");
  const R = globalThis.SolitaireRules, undoLimit = 64;
  const {face,back:backCard,signs,suits,name}=PlayingCards;
  const memory = new Map();
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let cfg = null, game = null, selected = null, hintTarget = null, legal = null, selectionCache = null, gesture = null, ignoreClick = false;
  let motion = null, finishSteps = [], finishing = null;
  const key = c => "kevins-games-solitaire:v1:"+c.scope+":"+encodeURIComponent(c.name.toLowerCase());
  const fresh = initial => ({v:1,initial,state:initial,count:0,undo:[]});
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
    render(); if (!saved) animateChange(null,"deal");
    announce(""); el("solBack").focus({preventScroll:true});
  }
  function hide() {
    if (!cfg) return;
    finishing=null; finishSteps=[]; board.inert=false;
    stopGesture(); stopMotion(); if (dialog.open) dialog.close();
    if (quitDialog?.open) quitDialog.close();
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
    const n=face(id,source?"button":"span");
    if (source) {
      n.type="button"; n.draggable=true; n.dataset.card=id; n.dataset.from=source.kind;
      if (source.pile!==undefined) n.dataset.pile=source.pile;
      if (source.index!==undefined) n.dataset.index=source.index;
      n.setAttribute("aria-label",label || name(id)); n.setAttribute("aria-pressed","false");
    } else { n.classList.add("sol-preview"); n.setAttribute("aria-hidden","true"); }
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
  function render() {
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
    const won=R.won(s); el("solHint").disabled=won || !!finishing; el("solResult").hidden=!won;
    if (el("solQuit")) el("solQuit").hidden=won;
    board.inert=!!finishing;
    if (finishButton) {
      if (!finishing) finishSteps=R.finishPlan?.(s) || [];
      finishButton.hidden=!finishSteps.length;
      const label=finishing?"Pause":"Auto-finish";
      if (finishButton.textContent!==label) {
        finishButton.querySelector("span").textContent=label;
        finishButton.querySelector("use").setAttribute("href",finishing?"#sol-pause":"#sol-forward");
      }
    }
    board.classList.toggle("is-won",won);
    if (won) board.querySelectorAll("button").forEach(b=>{b.disabled=true;});
    if (won) el("solResultDetail").textContent="All 52 cards home in "+game.count+" moves.";
    paintSelection();
    if (focus) {
      const p=oldPile?.pile!==undefined?pileAt(oldPile.kind,oldPile.pile):board.querySelector('.sol-pile[data-kind="'+oldPile?.kind+'"]');
      const next=(oldCard!==undefined?board.querySelector('[data-card="'+oldCard+'"]'):null) || p?.querySelector("button:last-of-type") || draw;
      if (!next.disabled) next.focus({preventScroll:true});
    }
  }

  function canAnimate() {
    return !document.hidden && !reducedMotion?.matches && typeof board.animate==="function";
  }
  // Measure in board coordinates so a flight stays with the piles when the page scrolls.
  function measureCards() {
    const s=game.state, origin=board.getBoundingClientRect(), cards=new Map();
    const spot=(element,up,stock=false)=>{
      const r=element.getBoundingClientRect();
      return {x:r.left-origin.left,y:r.top-origin.top,w:r.width,h:r.height,up,element,stock};
    };
    const stock=spot(board.querySelector("[data-draw]"),false,true);
    for (const id of s.stock) cards.set(id,stock);
    const waste=s.waste.slice(-s.draw);
    board.querySelectorAll(".sol-waste > .sol-card").forEach((n,i)=>cards.set(waste[i],spot(n,true)));
    s.foundations.forEach((pile,i)=>{
      if (pile.length) cards.set(pile.at(-1),spot(pileAt("foundation",i).firstElementChild,true));
    });
    s.tableau.forEach(({cards:ids,hidden},i)=>{
      const layers=pileAt("tableau",i).children;
      ids.forEach((id,j)=>cards.set(id,spot(layers[j].firstElementChild,j>=hidden)));
    });
    return {cards,stock,origin};
  }
  function stopMotion() {
    if (!motion) return;
    const run=motion; motion=null;
    for (const a of run.animations) a.cancel();
    for (const card of run.masked) card.classList.remove("sol-arriving");
    run.layer.remove();
  }
  function startPositions(held) {
    stopMotion(); if (!canAnimate()) return null;
    const before=measureCards();
    if (held) before.held=new Set(held.parts.map(p=>p.id));
    if (held) for (const part of held.parts) {
      const start=before.cards.get(part.id);
      before.cards.set(part.id,{...start,x:held.x-held.dx+part.x-before.origin.left,y:held.y-held.dy+part.y-before.origin.top});
    }
    return before;
  }
  function animateChange(before,kind) {
    if ((!before && kind!=="deal") || !canAnimate()) return 0;
    const after=measureCards(), changes=[];
    if (kind==="deal") {
      // A real Klondike deal proceeds across a row before moving down to the next.
      for (let row=0;row<7;row++) for (const pile of game.state.tableau) {
        const id=pile.cards[row]; if (id!==undefined) changes.push({id,a:after.stock,b:after.cards.get(id)});
      }
    } else for (const [id,b] of after.cards) {
      const a=before.cards.get(id);
      if (a && (before.held?.has(id) || a.up!==b.up || Math.abs(a.x-b.x)+Math.abs(a.y-b.y)>.6)) changes.push({id,a,b});
    }
    if (!changes.length) return 0;
    const layer=node("div","sol-flight-layer"); layer.inert=true; layer.setAttribute("aria-hidden","true");
    const run=motion={layer,masked:[],animations:[]}; board.append(layer);
    let total=0, stockOrder=0;
    try {
      changes.forEach(({id,a,b},i)=>{
        const dx=a.x-b.x,dy=a.y-b.y,dist=Math.hypot(dx,dy),flip=a.up!==b.up;
        const held=before?.held?.has(id);
        const duration=kind==="finish"?135:kind==="deal"?210:
          kind==="drop"||kind==="return"?Math.min(250,130+dist*.25):Math.min(320,205+dist*.18);
        const delay=kind==="deal"?i*11:(a.stock||b.stock)?32*stockOrder++:flip&&dist<2?55:0;
        const flight=node("div","sol-flight"); flight.dataset.card=id;
        Object.assign(flight.style,{left:b.x+"px",top:b.y+"px",width:b.w+"px",height:b.h+"px",zIndex:!held&&dist<2?"0":"1"});
        if (flip) {
          const turn=node("span","sol-turn"),face=cardFace(id,null),back=backCard("span");
          back.classList.add("sol-reverse");turn.append(face,back);flight.append(turn);
          run.animations.push(turn.animate([{transform:"rotateY("+(a.up?0:180)+"deg)"},{transform:"rotateY("+(b.up?0:180)+"deg)"}],
            {duration,delay,fill:"both",easing:"ease-in-out"}));
        } else flight.append(b.up?cardFace(id,null):backCard("span"));
        if (!b.stock) { b.element.classList.add("sol-arriving");run.masked.push(b.element); }
        layer.append(flight);
        run.animations.push(flight.animate([{transform:"translate3d("+dx+"px,"+dy+"px,0) scale("+(held?1.025:1)+")"},{transform:"translate3d(0,0,0) scale(1)"}],
          {duration,delay,fill:"both",easing:"cubic-bezier(.22,.65,.3,1)"}));
        total=Math.max(total,duration+delay);
      });
      const done=()=>{if(motion===run)stopMotion();};
      run.finished=Promise.all(run.animations.map(a=>a.finished)).then(done,done);
    } catch { stopMotion(); return 0; }
    return total;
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
  function recordMove(next) {
    game.undo.push(game.state); if (game.undo.length>undoLimit) game.undo.shift();
    game.state=next; game.count++; selected=hintTarget=legal=null;
  }
  function commit(next,text,travel,kind=travel?"drop":"move") {
    const before=travel?travel.before:startPositions();
    recordMove(next);
    save(); render();
    if (!finishing) announce(text);
    const delay=animateChange(before,kind);
    globalThis.GameAudio?.move("solitaire",delay);
    if (R.won(next)) globalThis.GameAudio?.win([cfg.name],{delay});
  }
  async function autoFinish() {
    if (!game || dialog.open || !finishSteps.length) return;
    if (finishing) { interrupt(); return; }
    stopGesture(); stopMotion(); ignoreClick=false;
    const steps=finishing=finishSteps;
    announce("Finishing hand.");
    for (const next of steps) {
      // A pause, undo or table change invalidates this sequence, even on a quick restart.
      if (finishing!==steps) return;
      const last=next===steps.at(-1);
      if (last) finishing=null;
      // With reduced motion, keep the individual undo steps but render and sound only once.
      if (!last && !canAnimate()) { recordMove(next); continue; }
      commit(next,"",null,"finish");
      if (!last && motion) await motion.finished;
    }
  }
  function transfer(from,to,travel) {
    if (!to) return false;
    const next=R.move(game.state,from,to);
    if (!next) return false;
    commit(next,name(sourceId(from))+" to "+destName(to)+".",travel); return true;
  }
  function drawStock() {
    const s=game.state, next=R.drawStock(s); if (!next) return;
    const id=next.waste.at(-1);
    commit(next,s.stock.length?"Drew "+name(id)+".":"Waste returned to stock.");
  }
  function undo() {
    if (!game?.undo.length) return;
    finishing=null;
    stopGesture(); const before=startPositions();
    globalThis.GameAudio?.stop(); game.state=game.undo.pop(); game.count--;
    selected=hintTarget=legal=null; save(); render(); animateChange(before,"undo"); announce("Last move undone.");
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
    if (!game || finishing || R.won(game.state) || ignoreClick && e.detail!==0) return;
    stopMotion();
    const p=e.target.closest(".sol-pile"); if(!p) return;
    if (p.dataset.kind==="stock") { drawStock(); return; }
    const src=sourceOn(e.target.closest("button")), to=destination(p);
    if (selected && to && (selected.kind!==to.kind || selected.pile!==to.pile) && transfer(selected,to)) return;
    if (src) choose(src);
    else if (selected && to) announce("That stack cannot move to "+destName(to)+".");
    else choose(null);
  });
  function hint() {
    if (!game || finishing || R.won(game.state)) return;
    stopMotion();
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

  function prepareDrag(card,e) {
    const src=sourceOn(card);
    if (!game || finishing || !src || card.disabled || dialog.open) return null;
    stopMotion();
    const r=card.getBoundingClientRect(),x=e.clientX,y=e.clientY;
    return gesture={id:e.pointerId,src,card,x,y,startX:x,startY:y,dx:Math.max(0,Math.min(r.width,x-r.left)),dy:Math.max(0,Math.min(r.height,y-r.top)),w:r.width,h:r.height,
      slop:e.pointerType==="mouse"?3:6,parts:[],hot:null,ghost:null,native:false};
  }
  function showUnderCard(g,head) {
    const {kind,pile,index}=g.src, s=game.state;
    let under;
    if (kind==="tableau" && index===0) under=slot("K","",false);
    if (kind==="foundation" || kind==="waste" && Math.min(s.draw,s.waste.length)===1) {
      const prev=(kind==="foundation"?s.foundations[pile]:s.waste).at(-2);
      under=prev===undefined?slot(kind==="foundation"?signs[pile]:"","",false):cardFace(prev,null);
    }
    if (!under) return;
    const rect=board.getBoundingClientRect();
    under.classList.add("sol-under-card");under.setAttribute("aria-hidden","true");under.inert=true;
    Object.assign(under.style,{left:(head.left-rect.left)+"px",top:(head.top-rect.top)+"px",width:head.width+"px",height:head.height+"px"});
    board.append(under);g.under=under;
  }
  function lift(g) {
    selected=g.src; hintTarget=null; paintSelection(); ignoreClick=true;
    g.landings=targets().map(to=>pileAt(to.kind,to.pile));
    const ghost=node("div","sol-table sol-ghost"); ghost.setAttribute("aria-hidden","true"); ghost.inert=true;
    const ids=g.src.kind==="tableau"?game.state.tableau[g.src.pile].cards.slice(g.src.index):[sourceId(g.src)];
    const head=g.card.getBoundingClientRect();
    showUnderCard(g,head);
    for (const id of ids) {
      const card=board.querySelector('[data-from][data-card="'+id+'"]'),r=card.getBoundingClientRect();
      const x=r.left-head.left,y=r.top-head.top,copy=cardFace(id,null);
      g.parts.push({id,card,x,y}); copy.style.top=y+"px";copy.style.left=x+"px";ghost.append(copy);
      card.classList.add("sol-lifted");
    }
    ghost.style.width=g.w+"px";ghost.style.height=(g.h+g.parts.at(-1).y)+"px";
    g.ghost=ghost; document.body.append(ghost);board.classList.add("sol-dragging");
    aim(g,g.x,g.y);
  }
  // Prefer the pile under the pointer. At an edge, also consider the center of the lead card.
  function targetAt(g,x,y) {
    const hit=document.elementFromPoint(x,y);
    if (!hit || !board.contains(hit)) return null;
    const cx=x-g.dx+g.w/2,cy=y-g.dy+g.h/2,slack=Math.min(18,g.w*.26);
    let best=null,nearest=Infinity;
    for (const p of g.landings) {
      const r=p.getBoundingClientRect();
      const dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom);
      if (!dx && !dy) return p;
      const centered=cx>=r.left && cx<=r.right && cy>=r.top && cy<=r.bottom;
      if (dx>(centered?g.w*.48:slack) || dy>(centered?g.h*.48:slack)) continue;
      const d=Math.hypot(dx,dy); if (d<nearest) { best=p;nearest=d; }
    }
    return best;
  }
  function aim(g,x,y) {
    g.x=x;g.y=y;
    g.ghost.style.transform="translate3d("+(x-g.dx)+"px,"+(y-g.dy)+"px,0)";
    const hot=targetAt(g,x,y);
    if (hot!==g.hot) { g.hot?.classList.remove("sol-hover");hot?.classList.add("sol-hover");g.hot=hot; }
  }
  function stopGesture() {
    const g=gesture; gesture=null;
    if (!g) return;
    if (g.scrollFrame) cancelAnimationFrame(g.scrollFrame);
    g.ghost?.remove();g.under?.remove();g.hot?.classList.remove("sol-hover");board.classList.remove("sol-dragging");
    for (const part of g.parts) part.card.classList.remove("sol-lifted");
    g.card.draggable=true;
    if (g.id!=null && g.card.hasPointerCapture?.(g.id)) g.card.releasePointerCapture(g.id);
  }
  function cancelDrag() {
    if (!gesture) return;
    const lifted=!!gesture.ghost; stopGesture();
    if (lifted) { selected=hintTarget=null; paintSelection(); }
  }
  function edgeScroll(g) {
    g.scrollFrame=0;
    if (g!==gesture || !g.ghost || g.native) return;
    const band=Math.min(50,innerHeight/8),y=g.y,scroller=document.scrollingElement;
    if (!scroller || y<0 || y>innerHeight) return;
    const speed=y<band?-Math.ceil((band-y)/5):y>innerHeight-band?Math.ceil((y-innerHeight+band)/5):0;
    if (!speed || (speed<0?scroller.scrollTop<=0:scroller.scrollTop+scroller.clientHeight>=scroller.scrollHeight-1)) return;
    scroller.scrollTop+=speed; aim(g,g.x,y);
    g.scrollFrame=requestAnimationFrame(()=>edgeScroll(g));
  }
  function releaseDrag(g,x,y) {
    aim(g,x,y); const to=destination(g.hot),before=startPositions(g);
    stopGesture(); ignoreClick=true;
    if (!transfer(g.src,to,{before})) showReturn(before);
  }
  function showReturn(before) {
    selected=hintTarget=null; paintSelection(); animateChange(before,"return"); announce("Card returned to its pile.");
  }
  window.addEventListener("pointerdown",e=>{
    if (gesture && gesture.id!==e.pointerId) cancelDrag();
    ignoreClick=false;
  },true);
  board.addEventListener("pointerdown",e=>{
    if (finishing || e.button!==0 || e.isPrimary===false || gesture) return;
    stopMotion();
    const g=prepareDrag(e.target.closest("[data-from]"),e);
    if (!g) return;
    // Keep touch capture on the original card for the whole gesture. Transferring it
    // mid-drag makes Safari dispatch a bubbling lostpointercapture from the old owner.
    g.card.draggable=false;
    try { g.card.setPointerCapture(g.id); } catch { /* Window events can still complete the drag. */ }
  });
  function track(e,up) {
    const g=gesture;if (!g || g.native || g.id!==e.pointerId) return;
    if (!up && e.pointerType==="mouse" && !e.buttons) {cancelDrag();return;}
    if (!g.ghost) {
      if (Math.hypot(e.clientX-g.startX,e.clientY-g.startY)<g.slop) {if(up)stopGesture();return;}
      lift(g);
    }
    if (e.cancelable) e.preventDefault();
    if (up) releaseDrag(g,e.clientX,e.clientY);
    else {
      aim(g,e.clientX,e.clientY);
      if (!g.scrollFrame && e.pointerType!=="mouse") edgeScroll(g);
    }
  }
  window.addEventListener("pointermove",e=>track(e,false),{passive:false});
  window.addEventListener("pointerup",e=>track(e,true));
  window.addEventListener("pointercancel",e=>{if (gesture && !gesture.native && gesture.id===e.pointerId) cancelDrag();});
  board.addEventListener("lostpointercapture",e=>{
    const g=gesture;
    if (g && !g.native && g.id===e.pointerId && e.target===g.card && !g.card.hasPointerCapture?.(g.id)) cancelDrag();
  });
  // Desktop drag services can start HTML drag-and-drop without a pointer stream.
  board.addEventListener("dragstart",e=>{
    const card=e.target.closest("[data-from]");
    if (!card || !e.dataTransfer?.setDragImage || gesture && gesture.card!==card) {e.preventDefault();return;}
    const g=gesture || prepareDrag(card,e);
    if (!g) {e.preventDefault();return;}
    g.native=true; if (!g.ghost) lift(g);
    e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("application/x-kevins-games-card",card.dataset.card);
    // The OS dims native drag images. Draw the same solid stack used for touch instead.
    const blank=document.createElement("canvas");blank.width=blank.height=1;
    g.ghost.append(blank);e.dataTransfer.setDragImage(blank,0,0);
  });
  window.addEventListener("dragover",e=>{
    const g=gesture;if (!g?.native) return;
    aim(g,e.clientX,e.clientY);
    if (board.contains(e.target)) {e.preventDefault();e.dataTransfer.dropEffect=g.hot?"move":"none";}
  });
  window.addEventListener("drop",e=>{
    const g=gesture;if (!g?.native) return;
    e.preventDefault();releaseDrag(g,e.clientX,e.clientY);
  });
  board.addEventListener("dragend",()=>{
    if (gesture?.native) { const before=startPositions(gesture);stopGesture();ignoreClick=true;showReturn(before); }
  });
  board.addEventListener("click",e=>{
    if(ignoreClick && e.detail>0){ignoreClick=false;e.preventDefault();e.stopImmediatePropagation();}
  },true);
  board.addEventListener("contextmenu",e=>{if (e.target.closest("[data-from]")) e.preventDefault();});
  function interrupt() {
    cancelDrag(); stopMotion();
    if (finishing) {
      finishing=null; globalThis.GameAudio?.stop();
      render(); announce("Auto-finish paused.");
    }
  }
  window.addEventListener("blur",interrupt);window.addEventListener("pagehide",interrupt);
  window.addEventListener("resize",interrupt);
  document.addEventListener("visibilitychange",()=>{if (document.hidden) interrupt();});
  reducedMotion?.addEventListener?.("change",()=>{if(reducedMotion.matches)stopMotion();});

  function newDeal() {
    if (!game || dialog.open) return;
    interrupt(); dialog.querySelector('input[value="'+game.state.draw+'"]').checked=true;
    el("solRestart").hidden=!game.count; dialog.showModal();
  }
  function replaceHand(restart) {
    if (!game) return;
    const draw=Number(dialog.querySelector("input:checked").value);
    game=fresh(restart?game.initial:R.deal(draw)); selected=hintTarget=legal=null;
    dialog.close(); globalThis.GameAudio?.stop(); save(); render(); animateChange(null,"deal"); announce(restart?"Original deal restored.":"New hand dealt.");
  }
  function returnToShelf() {
    if (!cfg) return;
    cfg.back();
    el("chooseSolitaireBtn").focus({preventScroll:true});
  }
  el("solBack").addEventListener("click",returnToShelf);
  el("solQuit")?.addEventListener("click",()=>{
    if (!game || R.won(game.state) || dialog.open || quitDialog.open) return;
    interrupt();
    el("solQuitError").hidden=true;
    quitDialog.showModal();
  });
  el("solKeep")?.addEventListener("click",()=>quitDialog.close());
  el("solConfirmQuit")?.addEventListener("click",()=>{
    if (!game || !quitDialog.open || R.won(game.state)) return;
    const k=key(cfg);
    try { localStorage.removeItem(k); }
    catch {
      if (!memory.has(k)) {
        el("solQuitError").textContent="Couldn't clear this saved hand. Please try again.";
        el("solQuitError").hidden=false;
        return;
      }
    }
    memory.delete(k);
    returnToShelf();
  });
  el("solUndo").addEventListener("click",undo); el("solHint").addEventListener("click",hint);
  finishButton?.addEventListener("click",autoFinish);
  for (const id of ["solNew","solAgain"]) el(id).addEventListener("click",newDeal);
  el("solRestart").addEventListener("click",()=>replaceHand(true));
  el("solCancel").addEventListener("click",()=>dialog.close());
  el("solDealForm").addEventListener("submit",e=>{e.preventDefault();replaceHand(false);});
  table.addEventListener("keydown",e=>{
    if (!game || dialog.open) return;
    if ((e.ctrlKey||e.metaKey) && !e.shiftKey && e.key.toLowerCase()==="z") { e.preventDefault(); undo(); }
    else if (e.key==="Escape") { interrupt(); selected=hintTarget=null; paintSelection(); announce(""); }
  });
  window.addEventListener("storage",e=>{
    if (!cfg || (e.key!==key(cfg) && e.key!==null)) return;
    const saved=load(cfg);
    if (!saved) { cfg.back(); return; }
    interrupt(); if (dialog.open) dialog.close();
    if (quitDialog?.open) quitDialog.close();
    game=saved; selected=hintTarget=legal=null;
    render(); announce("Hand updated from another tab.");
  });
  return {open,hide,shelf};
})();
