globalThis.GinRummyBoard=(()=>{
  const C=PlayingCards,R=GinRummyRules,el=id=>document.getElementById(id);
  const node=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  const button=(text,fn,cls)=>{const n=node("button",cls,text);n.type="button";n.onclick=fn;return n;};
  const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let key="",order=[],handSort=null,chosen=null,drag=null,parked=null,visual=null,lastHand=[],lastDraw=null,ignoreClick=false;
  const ranking=(a,b)=>a%13-b%13||a-b;
  const canAnimate=board=>!document.hidden&&!reduced?.matches&&typeof board.animate==="function";
  function spot(n,origin) {
    if(!n)return null;
    const r=n.getBoundingClientRect();
    return r.width&&r.height?{x:r.left-origin.left,y:r.top-origin.top,w:r.width,h:r.height,n}:null;
  }
  function positions(board) {
    const origin=board.getBoundingClientRect(),at=n=>spot(n,origin);
    const pile=kind=>board.querySelector('[data-gin-pile="'+kind+'"]')?.firstElementChild;
    const discard=pile("discard");
    return {stock:at(pile("stock")),discard:at(discard),top:discard?.dataset.top==null?null:Number(discard.dataset.top),
      fan:[...board.querySelectorAll(".gin-fan .gin-back")].map(at).filter(Boolean),
      hand:new Map([...board.querySelectorAll(".gin-hand [data-gin-id]")].map(n=>[Number(n.dataset.ginId),at(n)]))};
  }
  function finishDrag(hold) {
    if(!drag)return;
    const d=drag;drag=null;d.hot?.classList.remove("gin-over");
    d.abort.abort();
    if(d.source.hasPointerCapture?.(d.pointer))d.source.releasePointerCapture(d.pointer);
    if(hold){parked=d;return;}
    d.ghost?.remove();d.source.style.opacity="";
  }
  function stopDrag(){finishDrag(false);}
  function unpark(board) {
    if(!parked)return null;
    const d=parked;parked=null;
    const from=board&&spot(d.ghost,board.getBoundingClientRect());
    d.ghost.remove();d.source.style.opacity="";return from?{id:d.id,from}:null;
  }
  function reset(){visual?.stop();stopDrag();unpark();ignoreClick=false;key="";order=[];handSort=null;chosen=lastDraw=null;lastHand=[];}
  const interrupt=()=>{visual?.stop();stopDrag();unpark();};
  window.addEventListener("resize",interrupt);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)interrupt();});
  reduced?.addEventListener?.("change",e=>{if(e.matches)interrupt();});
  const surface=el("ckBoard");
  surface.addEventListener("pointerdown",()=>{ignoreClick=false;},true);
  surface.addEventListener("click",e=>{
    if(ignoreClick&&e.detail>0){ignoreClick=false;e.preventDefault();e.stopImmediatePropagation();}
  },true);

  // Only the viewer's hand and public move records enter the animation plan.
  // A stock draw to the opposite fan has no card ID, even when a later discard is already known.
  function flights(before,after,g,seat,change,held,closing) {
    const steps=[],fan=after.fan.at(-1);
    const add=(type,id,a,b,front,endFront,delay,duration,mask,z=2)=>{
      if(a&&b)steps.push({type,id,a,b,front,endFront,delay,duration,mask,z});
    };
    let under=null;
    if(change.deal){
      if(!after.stock||!fan)return null;
      const first=g.current===seat?0:1;
      g.hand.forEach((id,i)=>{
        const own=after.hand.get(id),far=after.fan[Math.min(i,after.fan.length-1)];
        add("deal",id,after.stock,own,false,true,(2*i+first)*23,220,own);
        add("deal",null,after.stock,far,false,false,(2*i+1-first)*23,220,i<after.fan.length?far:null);
      });
      if(g.discard!=null)add("deal",g.discard,after.stock,after.discard,false,true,20*23,235,after.discard);
    }else if(before?.stock&&after.stock){
      const moves=(change.moves||[]).filter(m=>m.type!=="pass-opening");
      let delay=0;
      for(const m of moves){
        const mine=m.seat===seat,draw=m.type==="take-discard"||m.type==="draw-stock";
        if(!draw&&m.type!=="discard"&&m.type!=="knock")continue;
        let id=m.card??null;
        if(m.type==="draw-stock"){
          id=null;
          if(mine){
            id=g.hand.find(n=>!before.hand.has(n))??null;
            const discard=moves.at(-1);
            if(id==null&&discard.seat===seat&&["discard","knock"].includes(discard.type)&&!before.hand.has(discard.card))id=discard.card;
          }
        }
        const rackEnd=[...after.hand.values()].at(-1);
        const dropped=!draw&&mine&&held?.id===id;
        const a=draw?(m.type==="draw-stock"?before.stock:before.discard):
          mine?(dropped?held.from:before.hand.get(id)||rackEnd):before.fan.at(-1);
        const b=draw?(mine?after.hand.get(id)||rackEnd:fan):after.discard;
        const duration=dropped?155:moves.length>1?240:300;
        const mask=draw?(closing&&m.type==="take-discard"?before.discard:mine&&after.hand.get(id)):closing?(mine&&before.hand.get(id)):after.discard;
        add(m.type,id,a,b,draw?m.type==="take-discard":mine,draw?mine&&id!=null:true,delay,duration,mask);
        if(!draw&&!closing&&!moves.some(x=>x.type==="take-discard")&&before.top!=null)under={id:before.top,at:b};
        delay+=duration+35;
      }
      if(!closing&&(moves.length||change.layout)){
        for(const [id,b] of after.hand){
          const heldHere=change.layout&&held?.id===id,a=heldHere?held.from:before.hand.get(id);
          if(!a||!b||!heldHere&&Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<1)continue;
          add(heldHere&&change.layout==="return"?"return":"arrange",id,a,b,true,true,0,heldHere?160:190,b,heldHere?2:1);
        }
      }
    }
    return steps.length?{steps,under}:null;
  }
  function animate(board,plan,block) {
    if(!plan||!canAnimate(board))return null;
    const layer=node("div","sol-flight-layer gin-flight-layer"),animations=[],masked=new Set();
    layer.inert=true;layer.setAttribute("aria-hidden","true");
    const run=visual={duration:0,landings:[],stop(){
      if(visual!==run)return;
      visual=null;for(const a of animations){a.finished.catch(()=>{});a.cancel();}
      for(const n of masked)n.classList.remove("gin-in-flight");
      layer.remove();if(block)board.inert=false;
    }};
    const position=(n,b)=>Object.assign(n.style,{left:b.x+"px",top:b.y+"px",width:b.w+"px",height:b.h+"px"});
    board.append(layer);if(block)board.inert=true;
    try{
      if(plan.under){
        const paper=C.face(plan.under.id);paper.classList.add("gin-underlay");position(paper,plan.under.at);layer.append(paper);
      }
      for(const p of plan.steps){
        const {a,b,delay,duration}=p,flight=node("span","sol-flight gin-flight");flight.dataset.travel=p.type;
        if(p.id!=null)flight.dataset.card=p.id;
        position(flight,b);flight.style.zIndex=p.z;layer.append(flight);
        const options={delay,duration,fill:"forwards",easing:"cubic-bezier(.28,.66,.34,1)"};
        if(p.front!==p.endFront&&p.id!=null){
          const turn=node("span","sol-turn"),back=C.back();back.classList.add("sol-reverse");turn.append(C.face(p.id),back);flight.append(turn);
          animations.push(turn.animate([{transform:"rotateY("+(p.front?0:180)+"deg)"},{transform:"rotateY("+(p.endFront?0:180)+"deg)"}],options));
        }else flight.append(p.front&&p.id!=null?C.face(p.id):C.back());
        if(p.mask?.n){p.mask.n.classList.add("gin-in-flight");masked.add(p.mask.n);}
        const dx=a.x-b.x,dy=a.y-b.y,sx=a.w/b.w,sy=a.h/b.h;
        const pose=(x,y,w,h,angle)=>"translate3d("+x+"px,"+y+"px,0) scale("+w+","+h+") rotate("+angle+"deg)";
        const arc=p.z===1?0:Math.min(12,Math.hypot(dx,dy)*.045);
        const frames=[{visibility:"visible",transform:pose(dx,dy,sx,sy,0)}];
        if(arc>2)frames.push({visibility:"visible",offset:.5,transform:pose(dx*.5,dy*.5-arc,(sx+1)/2,(sy+1)/2,Math.sign(dx)*2)});
        frames.push({visibility:"visible",transform:pose(0,0,1,1,0)});
        const travel=flight.animate(frames,options);animations.push(travel);
        // Finished deal cards stay at their own slots; don't keep a stack of travellers there.
        travel.finished.then(()=>{if(visual===run&&p.type==="deal"){
          p.mask?.n.classList.remove("gin-in-flight");flight.style.display="none";
        }},()=>{});
        run.duration=Math.max(run.duration,delay+duration);
        if(["take-discard","draw-stock","discard","knock"].includes(p.type))run.landings.push(delay+duration);
      }
      run.finished=Promise.all(animations.map(a=>a.finished)).then(()=>{},()=>{});
      if(!block)run.finished.then(run.stop);
      return run;
    }catch{run.stop();return null;}
  }
  function arrange(g) {
    const ids=g.hand,sort=handSort.value;
    if(sort==="suit")order=ids.slice().sort((a,b)=>a-b);
    else if(sort==="rank")order=ids.slice().sort(ranking);
    else if(sort==="meld")order=[...g.analysis.groups.flat(),...g.analysis.unmatched.slice().sort(ranking)];
    else order=[...order.filter(c=>ids.includes(c)),...ids.filter(c=>!order.includes(c))];
  }
  function shift(id,target,after) {
    if(id===target||!order.includes(id)||!order.includes(target))return;
    const rest=order.filter(c=>c!==id);rest.splice(rest.indexOf(target)+Number(after),0,id);order=rest;handSort.value="manual";
  }
  function startDrag(e,source,board,g,submit,repaint) {
    if(drag||parked||board.inert||!e.isPrimary||e.button!==0)return;
    visual?.stop();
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
        document.body.append(ghost);source.style.opacity="0";ignoreClick=true;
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
      aim(ev);const hot=d.hot;
      if(hot?.dataset.ginPile==="discard"){
        // Wait at the release point for a real acknowledgement, including if the page scrolls.
        const at=spot(d.ghost,board.getBoundingClientRect());
        if(at){
          d.ghost.removeAttribute("data-gin-id");
          Object.assign(d.ghost.style,{position:"absolute",left:at.x+"px",top:at.y+"px",transform:"none"});
          board.append(d.ghost);
        }
        finishDrag(true);submit({type:"discard",card:id});return;
      }
      const held={id,from:spot(d.ghost,board.getBoundingClientRect())};stopDrag();
      if(hot){const r=hot.getBoundingClientRect();shift(id,Number(hot.dataset.ginId),ev.clientX>=r.left+r.width/2);}
      repaint({layout:hot?"arrange":"return",held});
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
  function render(board,g,seat,opts,change=null) {
    stopDrag();visual?.stop();
    const roundKey=opts.id+":"+seat+":"+g.round;
    if(roundKey!==key){reset();key=roundKey;handSort=opts.handSort||{value:"meld"};}
    const held=change?.held||unpark(board);
    if(!change&&held)change={layout:"return"};
    const before=change&&!change.deal&&canAnimate(board)?positions(board):null;
    // Finish the knock on the felt before replacing both hands with the score recap.
    if(g.roundResult&&(g.roundPending||!g.started)&&before&&change?.moves?.length){
      const run=animate(board,flights(before,before,g,seat,change,held,true),true);
      if(run)return run;
    }
    if(!g.hand.includes(chosen))chosen=null;
    if(lastHand.length===10&&g.hand.length===11)lastDraw=g.hand.find(id=>!lastHand.includes(id));
    if(g.hand.length!==11)lastDraw=null;lastHand=g.hand.slice();
    const {legal}=g,can=!opts.busy&&g.started,other=g.players[1-seat].name;
    const send=a=>{if(can&&!board.inert)opts.submit(a);},repaint=layout=>{
      if(!board.inert&&!parked)render(board,g,seat,opts,layout);
    };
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
      if(kind==="discard"&&g.discard!=null)art.dataset.top=g.discard;
      p.append(art,node("span","gin-pile-label",label));return p;
    };
    center.append(pile("stock","Stock · "+g.stockCount,C.back(),legal.stock,"draw-stock"),
      pile("discard",legal.pass?"Upcard":"Discard",g.discard==null?node("span","gin-empty",""):C.face(g.discard),legal.take,"take-discard"));
    const head=node("div","gin-hand-head"),sorter=node("select","gin-sort");sorter.setAttribute("aria-label","Arrange your hand");
    for(const [value,text] of [["meld","Melds"],["rank","Rank"],["suit","Suit"],["manual","My order"]]){
      const option=node("option",null,text);option.value=value;sorter.append(option);
    }
    sorter.value=handSort.value;sorter.onchange=()=>{handSort.value=sorter.value;repaint({layout:"arrange"});board.querySelector(".gin-sort")?.focus({preventScroll:true});};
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
        const dir=e.key==="ArrowLeft"?-1:1,target=order[order.indexOf(id)+dir];if(target!=null){shift(id,target,dir===1);repaint({layout:"arrange"});refocus();}};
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
    if(change&&canAnimate(board)){
      const block=!change.layout,run=animate(board,flights(before,positions(board),g,seat,change,held,false),block);
      if(block)return run;
    }
  }
  return {render,reset};
})();
