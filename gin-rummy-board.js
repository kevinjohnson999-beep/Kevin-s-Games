globalThis.GinRummyBoard=(()=>{
  const C=PlayingCards,R=GinRummyRules,el=id=>document.getElementById(id);
  const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  const button=(text,fn,cls)=>{const n=node("button",cls,text);n.type="button";n.onclick=fn;return n;};
  let key="",order=[],sort="meld",chosen=null,drag=null,lastHand=[],lastDraw=null;
  const ranking=(a,b)=>a%13-b%13||a-b;
  function stopDrag() {
    if(!drag)return;
    const d=drag;drag=null;d.ghost?.remove();d.hot?.classList.remove("gin-over");d.source.style.opacity="";
    if(d.source.hasPointerCapture?.(d.pointer))d.source.releasePointerCapture(d.pointer);
    d.abort.abort();
  }
  function reset(){stopDrag();key="";order=[];sort="meld";chosen=lastDraw=null;lastHand=[];}
  function arrange(g) {
    const ids=g.hand;
    if(sort==="suit")order=ids.slice().sort((a,b)=>a-b);
    else if(sort==="rank")order=ids.slice().sort(ranking);
    else if(sort==="meld")order=[...g.analysis.groups.flat(),...g.analysis.unmatched.slice().sort(ranking)];
    else order=[...order.filter(c=>ids.includes(c)),...ids.filter(c=>!order.includes(c))];
  }
  function shift(id,target,after) {
    if(id===target||!order.includes(id)||!order.includes(target))return;
    const rest=order.filter(c=>c!==id);rest.splice(rest.indexOf(target)+Number(after),0,id);order=rest;sort="manual";
  }
  function startDrag(e,source,board,g,submit,repaint) {
    if(drag||!e.isPrimary||e.button!==0)return;
    const rect=source.getBoundingClientRect(),id=Number(source.dataset.ginId);
    const d=drag={source,id,pointer:e.pointerId,x:e.clientX,y:e.clientY,abort:new AbortController()};
    const opts={signal:d.abort.signal};
    try{source.setPointerCapture(d.pointer);}catch{}
    const aim=ev=>{
      if(ev.pointerId!==d.pointer)return;
      if(!d.ghost){
        if(Math.hypot(ev.clientX-d.x,ev.clientY-d.y)<6)return;
        const ghost=d.ghost=source.cloneNode(true);ghost.className=source.className+" gin-drag-ghost";ghost.inert=true;ghost.setAttribute("aria-hidden","true");
        Object.assign(ghost.style,{position:"fixed",left:"0",top:"0",width:rect.width+"px",height:rect.height+"px",pointerEvents:"none",zIndex:"5000"});
        document.body.append(ghost);source.style.opacity="0";
      }
      if(ev.cancelable)ev.preventDefault();
      d.ghost.style.transform="translate3d("+(ev.clientX-d.x+rect.left)+"px,"+(ev.clientY-d.y+rect.top)+"px,0)";
      const over=document.elementFromPoint(ev.clientX,ev.clientY)?.closest("[data-gin-id],[data-gin-pile]");
      const hot=board.contains(over)&&over!==source&&(over.dataset.ginId!==undefined||
        over.dataset.ginPile==="discard"&&g.legal.discards.includes(id))?over:null;
      if(hot!==d.hot){d.hot?.classList.remove("gin-over");hot?.classList.add("gin-over");d.hot=hot;}
    };
    window.addEventListener("pointermove",aim,{...opts,passive:false});
    window.addEventListener("pointerup",ev=>{
      if(ev.pointerId!==d.pointer)return;
      if(!d.ghost){stopDrag();return;}
      aim(ev);const hot=d.hot;stopDrag();
      if(hot?.dataset.ginPile==="discard"){submit({type:"discard",card:id});return;}
      if(hot){const r=hot.getBoundingClientRect();shift(id,Number(hot.dataset.ginId),ev.clientX>=r.left+r.width/2);}
      repaint();
    },opts);
    const cancel=ev=>{if(ev.pointerId===d.pointer)stopDrag();};
    window.addEventListener("pointercancel",cancel,opts);source.addEventListener("lostpointercapture",cancel,opts);
    window.addEventListener("blur",stopDrag,opts);window.addEventListener("keydown",ev=>{if(ev.key==="Escape")stopDrag();},opts);
  }
  function recap(g) {
    const r=g.roundResult,section=node("section","gin-recap");section.setAttribute("aria-label","Hand result");
    const label=({draw:"Stock exhausted",gin:"Gin",knock:"Knock",undercut:"Undercut",timeout:"Turn expired",resigned:"Resignation"})[r.reason];
    section.append(node("h3",null,label+(r.winner==null?" · No score":" · "+g.players[r.winner].name+" wins")));
    if(r.hands){
      section.append(node("p",null,(r.points?r.points+" points":"0 points")+(r.reason==="gin"||r.reason==="undercut"?" (includes 25 bonus)":"")));
      r.hands.forEach((hand,i)=>{
        const box=node("div","gin-recap-player"),plan=r.plans[i],line=node("div","gin-mini-hand");
        box.append(node("strong",null,g.players[i].name+" · "+plan.deadwood+" deadwood"));
        const laid=(r.knocker!==null&&i!==r.knocker)?r.laidOff:[];
        for(const id of [...plan.groups.flat(),...laid,...plan.unmatched]){
          const c=C.face(id);c.title=C.name(id)+(laid.includes(id)?" (laid off)":"");line.append(c);
        }
        line.setAttribute("role","img");line.setAttribute("aria-label",hand.map(C.name).join(", "));box.append(line);
        if(laid.length)box.append(node("small",null,"Laid off: "+laid.map(C.name).join(", ")));
        section.append(box);
      });
    }
    return section;
  }
  function moveText(m,players) {
    const card=m.card==null?"":C.name(m.card);
    const verb=({"draw-stock":"drew from stock","take-discard":"took "+card,"pass-opening":"passed on the upcard",
      discard:"discarded "+card,knock:"knocked, discarding "+card})[m.type];
    return "Hand "+m.round+" · "+players[m.seat].name+" "+verb;
  }
  function render(board,g,seat,opts) {
    stopDrag();
    const roundKey=opts.id+":"+seat+":"+g.round;
    if(roundKey!==key){reset();key=roundKey;}
    if(!g.hand.includes(chosen))chosen=null;
    if(lastHand.length===10&&g.hand.length===11)lastDraw=g.hand.find(id=>!lastHand.includes(id));
    if(g.hand.length!==11)lastDraw=null;lastHand=g.hand.slice();
    const {legal}=g,can=!opts.busy&&g.started,other=g.players[1-seat].name;
    const send=a=>{if(can)opts.submit(a);},repaint=()=>render(board,g,seat,opts);
    const play=node("div","gin-play");
    el("ckPlayers").replaceChildren(...g.players.map((p,i)=>{
      const row=node("div","ck-player"+(g.started&&!g.roundPending&&g.current===i?" active":""));
      row.append(node("strong",null,p.name),node("small",null,p.score+" / "+g.target));return row;
    }));
    const phase=!g.started?"Match finished":g.roundPending?"Hand complete":g.current!==seat?"Waiting for "+other:
      legal.pass?"Take the upcard or pass":legal.discards.length?"Choose a discard":legal.take?"Draw from stock or discard":"Draw from stock";
    el("ckTurn").textContent=phase;
    const log=el("ckMoves");
    log.replaceChildren(...(g.moves.length?g.moves.slice().reverse().map(m=>node("li",null,moveText(m,g.players))):[node("li",null,"No plays yet.")]));
    if(g.roundResult&&(g.roundPending||!g.started)){
      play.append(recap(g));
      if(g.roundPending){
        const go=button(g.ready[seat]?"Waiting for "+other:"Ready for next hand",()=>send({type:"next"}),"primary-btn");
        go.disabled=!can||g.ready[seat];const actions=node("div","gin-actions");actions.append(go);play.append(actions);
      }
      board.replaceChildren(play);return;
    }
    const opp=node("div","gin-opponent"),fan=node("div","gin-fan");fan.setAttribute("aria-hidden","true");
    for(let i=0;i<4;i++){const c=C.back();c.classList.add("gin-back");fan.append(c);}
    opp.append(node("strong",null,other),fan,node("span",null,g.opponentCount+" cards"));
    const center=node("div","gin-center");
    const pile=(kind,label,art,allowed,action)=>{
      const p=button("",()=>{if(allowed)send({type:action});},"gin-pile");p.dataset.ginPile=kind;
      // The discard remains a pointer destination even when it cannot be picked up.
      p.setAttribute("aria-disabled",String(!can||!allowed));p.setAttribute("aria-label",kind==="stock"?"Draw from stock, "+g.stockCount+" cards":
        g.discard==null?"Discard pile empty":"Take "+C.name(g.discard)+" from discard");
      p.append(art,node("span","gin-pile-label",label));return p;
    };
    center.append(pile("stock","Stock · "+g.stockCount,C.back(),legal.stock,"draw-stock"),
      pile("discard",legal.pass?"Upcard":"Discard",g.discard==null?node("span","gin-empty",""):C.face(g.discard),legal.take,"take-discard"));
    const head=node("div","gin-hand-head"),sorter=node("select","gin-sort");sorter.setAttribute("aria-label","Arrange your hand");
    for(const [value,text] of [["meld","Melds"],["rank","Rank"],["suit","Suit"],["manual","My order"]]){
      const option=node("option",null,text);option.value=value;sorter.append(option);
    }
    sorter.value=sort;sorter.onchange=()=>{sort=sorter.value;repaint();board.querySelector(".gin-sort")?.focus({preventScroll:true});};
    head.append(node("strong",null,"Your hand"),node("span","gin-count",g.analysis.deadwood+" deadwood"),sorter);
    const rack=node("div","gin-hand");rack.setAttribute("role","group");rack.setAttribute("aria-label","Your cards");
    arrange(g);
    for(const id of order){
      const c=C.face(id,"button"),group=g.analysis.groups.findIndex(cards=>cards.includes(id));c.classList.add("gin-card");
      c.dataset.ginId=id;if(group>=0)c.dataset.meld=group;
      c.classList.toggle("gin-picked",chosen===id);c.setAttribute("aria-pressed",String(chosen===id));c.draggable=false;
      if(id===lastDraw)c.classList.add("gin-drawn");
      const refocus=()=>board.querySelector('[data-gin-id="'+id+'"]')?.focus({preventScroll:true});
      c.onclick=()=>{chosen=chosen===id?null:id;repaint();refocus();};
      c.onpointerdown=e=>{if(!opts.busy)startDrag(e,c,board,g,send,repaint);};
      c.onkeydown=e=>{if(!e.altKey||!["ArrowLeft","ArrowRight"].includes(e.key))return;e.preventDefault();
        const dir=e.key==="ArrowLeft"?-1:1,target=order[order.indexOf(id)+dir];if(target!=null){shift(id,target,dir===1);repaint();refocus();}};
      rack.append(c);
    }
    const actions=node("div","gin-actions");
    if(legal.pass){const pass=button("Pass",()=>send({type:"pass-opening"}),"secondary-btn");pass.disabled=!can;actions.append(pass);}
    if(legal.discards.length){
      const discard=button("Discard",()=>send({type:"discard",card:chosen}),"primary-btn");discard.disabled=!can||!legal.discards.includes(chosen);
      const knockable=legal.knocks.includes(chosen),points=knockable?R.analyze(g.hand.filter(n=>n!==chosen)).deadwood:null;
      const knock=button(knockable?(points===0?"Go gin":"Knock · "+points):"Knock",()=>send({type:"knock",card:chosen}),"secondary-btn");
      knock.disabled=!can||!knockable;actions.append(discard,knock);
    }
    play.append(opp,center,head,rack,actions,node("p","gin-last","Hand "+g.round+" · "+phase));board.replaceChildren(play);
  }
  return {render,reset};
})();
