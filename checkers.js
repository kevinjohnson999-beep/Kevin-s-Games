globalThis.CheckersUI=(()=>{
  const el=id=>document.getElementById(id), limit=72*60*60*1000;
  const hub=el("ckHub"), table=el("ckTable"), dialog=el("ckDialog"), board=el("ckBoard");
  const date=new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
  const reducedMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const viewedGinOpenings=new Set();
  let cfg=null,match=null,pick=[],remote=[],pending=[],timer=null,epoch=0,read=0,busy=false,listKey="",prompt="";
  let motion=null,drag=null,swallowClick=false;
  let isChess=false,isFour=false,isGin=false,isBackgammon=false,isR500=false,isMidnight=false,isSpades=false,isFarkle=false,R=CheckersRules,title="Checkers",flipped=false,promotion=null,choicesByMove={};
  const games={
    checkers:{rules:()=>CheckersRules,note:"ckShelfNote",title:"Checkers"},
    chess:{rules:()=>ChessRules,note:"chShelfNote",title:"Chess"},
    connectfour:{rules:()=>ConnectFourRules,note:"cfShelfNote",title:"Connect Four"},
    fleethunt:{rules:()=>FleetHuntRules,note:"fhShelfNote",title:"Fleet Hunt"},
    ginrummy:{rules:()=>GinRummyRules,note:"ginShelfNote",title:"Gin Rummy"},
    backgammon:{rules:()=>BackgammonRules,note:"bgShelfNote",title:"Backgammon"},
    rummy500:{rules:()=>Rummy500Rules,note:"r500ShelfNote",title:"Rummy 500",seats:"2 to 4 players"},
    wildladder:{rules:()=>WildLadderRules,note:"wlShelfNote",title:"7 Jacks",seats:"2 to 4 players"},
    colorswitch:{rules:()=>ColorSwitchRules,note:"csShelfNote",title:"Color Switch",seats:"2 to 4 players"},
    midnight:{rules:()=>MidnightRules,note:"midnightShelfNote",title:"1-4-24",seats:"2 to 4 players"},
    spades:{rules:()=>SpadesRules,note:"spShelfNote",title:"Spades",seats:"Two teams of two"},
    farkle:{rules:()=>FarkleRules,note:"fkShelfNote",title:"Farkle",seats:"2 to 4 players"},
    wordweave:{rules:()=>WordWeaveRules,note:"wwShelfNote",title:"Babble",seats:"2 to 4 players"},
    highfive:{rules:()=>HighFiveRules,note:"hfShelfNote",title:"Yaht Dice",seats:"1 to 4 players"},
  };
  const rulesFor=kind=>games[kind].rules();
  const highFive=()=>cfg?.kind==="highfive";
  const diceTable=()=>isMidnight||isFarkle||highFive();
  const wordTable=()=>cfg?.kind==="wordweave";
  const fleetTable=()=>cfg?.kind==="fleethunt";
  const colorTable=()=>cfg?.kind==="colorswitch";
  const ladder=()=>cfg?.kind==="wildladder";
  const rummyTable=()=>isR500||ladder();
  const multiSeat=()=>rummyTable()||diceTable()||isSpades||wordTable()||colorTable();
  const pieceNames={p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"};
  const computerTurn=m=>m?.mode==="cpu"&&m.game.started&&m.game.current!==m.table.seat;
  const natural=()=>isChess?(match.table.seat===0)!==flipped:match.table.seat===1;
  const current=n=>n===epoch && !!cfg;
  const online=m=>m.mode==="online";
  const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
  const button=(label,fn,cls="secondary-btn")=>{const b=node("button",label,cls);b.type="button";b.onclick=fn;return b;};
  const playerKey=options=>JSON.stringify([options.request?"online":"device",options.name.normalize("NFKC").toLowerCase()]);
  const prefix=(options=cfg)=>"kevins-games-"+options.kind+":"+playerKey(options)+":";
  // Keep the sort mode separate from saved matches and never store private cards with it.
  const unsavedSorts=new Map();
  function handSortFor(options) {
    const key="kevins-games-hand-sort:"+options.kind+":"+playerKey(options);
    const modes=options.kind==="colorswitch"?["color","number","dealt"]:
      ["ginrummy","wildladder"].includes(options.kind)?["meld","rank","suit","manual"]:options.kind==="spades"?["suit","rank","dealt"]:["manual","suit","rank"];
    let mode=unsavedSorts.get(key);
    try { mode??=localStorage.getItem(key); } catch { /* Storage may be disabled. */ }
    if(!modes.includes(mode))mode=modes[0];
    return {
      get value(){return mode;},
      set value(next){
        if(!modes.includes(next)||next===mode)return;
        mode=next;
        try { localStorage.setItem(key,mode);unsavedSorts.delete(key); }
        catch { unsavedSorts.set(key,mode); }
      }
    };
  }
  const write=m=>localStorage.setItem(prefix()+m.table.id,JSON.stringify(m));
  function readLocal(id,options=cfg) {
    const key=prefix(options)+id,raw=localStorage.getItem(key);
    if(!raw)return null;
    const m=JSON.parse(raw),t=m.table;
    if(!m.game||!t||!["cpu","shared"].includes(m.mode)&&!(m.mode==="solo"&&options.kind==="highfive"))return null;
    const rules=rulesFor(options.kind);
    if(rules.forfeitOverdueTurn(m.game,t.turnDeadline,Date.now())){
      t.status="finished";t.resultPending=true;t.updated=t.turnDeadline;t.turnDeadline=null;t.version++;localStorage.setItem(key,JSON.stringify(m));
    }
    return m;
  }
  function locals(options=cfg) {
    const entries=[],p=prefix(options);
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);if(!k?.startsWith(p))continue;
      try{const m=readLocal(k.slice(p.length),options);if(m)entries.push(m);}catch{/* Ignore an unreadable individual record. */}
    }
    return entries.sort((a,b)=>b.table.updated-a.table.updated);
  }
  function localStart(mode,other,seat=0,level=1) {
    const id=globalThis.crypto?.randomUUID?.()||"local-"+Date.now()+"-"+Math.random().toString(36).slice(2);
    const names=Array.isArray(other)?other.slice():[other];names.splice(seat,0,cfg.name);
    const g=R.newGame(names),now=Date.now();
    const m={mode,level,game:g,table:{id,seat,current:g.current,version:1,status:"playing",players:g.players.map(p=>({name:p.name})),
      updated:now,turnDeadline:mode==="solo"||mode==="cpu"&&g.current!==seat?null:now+limit,resultPending:false}};
    write(m);return m;
  }
  function saveLocal(m) {
    const t=m.table,g=m.game;t.current=g.current;t.updated=Date.now();t.version++;
    t.status=g.started?"playing":g.quitBy?"quit":"finished";t.resultPending=!g.started;
    t.round=g.round||1;t.roundPending=Boolean(g.roundPending);
    t.turnDeadline=g.started && m.mode!=="solo" && !t.roundPending && !computerTurn(m)?t.updated+limit:null;write(m);
  }
  const wrapped=r=>({...r,mode:"online"});
  function clearView() {
    if(match){cfg?.onLeave?.();globalThis.GameAudio?.stop();}
    stopDrag();stopMotion();cancelPromotion();flipped=false;
    if(isGin)GinRummyBoard.reset();
    if(isBackgammon)BackgammonBoard.reset();
    if(isR500)Rummy500Board.reset();
    if(ladder())WildLadderBoard.reset();
    if(isMidnight)MidnightBoard.reset();
    if(isFarkle)FarkleBoard.reset();
    if(highFive())HighFiveBoard.reset();
    if(wordTable())WordWeaveBoard.reset();
    if(fleetTable())FleetHuntBoard.reset();
    if(colorTable())ColorSwitchBoard.reset();
    if(isSpades)el("ckLog").ontoggle=null;
    clearTimeout(timer);timer=null;epoch++;read++;busy=false;pick=[];match=null;listKey="";
    if(dialog.open)dialog.close();
    hub.classList.add("hidden");table.classList.add("hidden");
  }
  function hide() {
    clearView();cfg=null;remote=[];pending=[];
    board.replaceChildren();el("ckPlayers").replaceChildren();el("ckGames").replaceChildren();el("ckPast").replaceChildren();
    el("ckMoves").replaceChildren();el("ckName").value="";for(const kind of Object.keys(games))shelfCount(0,kind);
  }
  function shelfCount(n,kind){const note=games[kind]&&el(games[kind].note);if(note)note.textContent=n?(n===1?"1 new challenge":n+" new challenges"):(games[kind].seats||"Two players");}
  function status(text){el(match?"ckMessage":"ckHubStatus").textContent=text;}
  async function action(fn) {
    if(!cfg||busy)return;
    const n=epoch;busy=true;
    try{await fn(n);}catch(e){if(current(n)){
      if(dialog.open)el("ckError").textContent=e.message;else status(e.message);
    }}finally{if(current(n)){busy=false;if(match)paintBoard();schedule();}}
  }
  function schedule() {
    clearTimeout(timer);if(!cfg)return;
    const pace=colorTable()?950:fleetTable()?1050:highFive()?1100:isFarkle?(match?.game.phase==="roll"?1650:1150):540;
    timer=setTimeout(tick,document.hidden?12000:computerTurn(match)?pace:match?2200:4500);
  }
  async function tick() {
    const n=epoch;if(!cfg)return;
    try{
      if(busy||motion||document.hidden)return;
      if(!match){await loadList();return;}
      const id=match.table.id;
      if(online(match)){
        const seq=++read,r=await cfg.request("/"+id);
        if(current(n)&&seq===read&&!busy&&r.table.version>match.table.version){status("");receive(wrapped(r));}
      }else{
        const m=readLocal(id);
        if(!m)throw Error("This saved game is no longer on this device.");
        if(m.table.version!==match.table.version)receive(m);
        if(!motion&&!dialog.open&&computerTurn(m)){
          await action(async stamp=>{
            const move=isChess?await ChessComputer.move(m.game,m.level):await R.botMove(m.game,m.level);
            if(!current(stamp))return;
            const latest=readLocal(id);
            if(latest?.table.version!==m.table.version)return;
            R.act(latest.game,latest.game.current,move);saveLocal(latest);status("");receive(latest);
          });
        }
      }
    }catch(e){if(current(n))status(e.message);}finally{if(current(n))schedule();}
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden){stopDrag();settleMotion();}else if(cfg)tick();});
  reducedMotion?.addEventListener?.("change",e=>{if(e.matches)settleMotion();});
  window.addEventListener("storage",e=>{if(cfg&&e.key?.startsWith(prefix()))tick();});
  function showHub() {
    clearView();hub.classList.remove("hidden");el("ckChallenge").hidden=!cfg.request;el("ckShared").hidden=isGin||rummyTable()||isSpades||wordTable()||fleetTable()||colorTable();
    el("ckChallenge").textContent=isSpades?"Play with friends":"Challenge a friend";
    el("ckComputer").textContent=isSpades?"Play with computers":"Play against computer";
    if(el("hfSolo"))el("hfSolo").hidden=!highFive();
    el("ckHubStatus").textContent="";loadList();schedule();window.scrollTo(0,0);
  }
  function open(options,selection=null){
    hide();cfg=options;isChess=options.kind==="chess";isFour=options.kind==="connectfour";isGin=options.kind==="ginrummy";isBackgammon=options.kind==="backgammon";
    isR500=options.kind==="rummy500";isMidnight=options.kind==="midnight";
    isSpades=options.kind==="spades";
    isFarkle=options.kind==="farkle";
    if(isGin||rummyTable()||isSpades||colorTable())cfg={...options,handSort:handSortFor(options)};
    R=rulesFor(options.kind);title=games[options.kind].title;
    el("ckHubName").textContent=el("ckTableName").textContent=title;
    hub.setAttribute("aria-label",title+" open games");table.setAttribute("aria-label",title+" table");board.setAttribute("aria-label",title+" board");
    table.classList.toggle("chess-table",isChess);table.classList.toggle("four-table",isFour);table.classList.toggle("gin-table",isGin);
    table.classList.toggle("bg-table",isBackgammon);el("chFlip").hidden=!isChess;
    table.classList.toggle("r500-table",rummyTable());
    table.classList.toggle("wl-table",ladder());
    const wl=el("wlRules");if(wl){wl.hidden=!ladder();wl.open=false;}
    table.classList.toggle("midnight-table",isMidnight);
    table.classList.toggle("sp-table",isSpades);
    table.classList.toggle("fk-table",isFarkle);
    table.classList.toggle("hf-table",highFive());
    const hf=el("hfRules");if(hf){hf.hidden=!highFive();hf.open=false;}
    table.classList.toggle("ww-table",wordTable());
    table.classList.toggle("fh-table",fleetTable());
    table.classList.toggle("cs-table",colorTable());
    const cs=el("csRules");if(cs){cs.hidden=!colorTable();cs.open=false;}
    const fh=el("fhRules");if(fh){fh.hidden=!fleetTable();fh.open=false;}
    const ww=el("wwRules");if(ww){ww.hidden=!wordTable();ww.open=false;}
    const fk=el("fkRules");if(fk){fk.hidden=!isFarkle;fk.open=false;}
    const sp=el("spRules");if(sp){sp.hidden=!isSpades;sp.open=false;}
    const mr=el("midnightRules");if(mr){mr.hidden=!isMidnight;mr.open=false;}
    const rr=el("r500Rules");if(rr){rr.hidden=!isR500;rr.open=false;}
    const bgRules=el("bgRules");if(bgRules){bgRules.hidden=!isBackgammon;bgRules.open=false;}
    showHub();
    if(selection)return action(n=>openTable(selection.id,selection.mode,n,true));
  }
  async function loadList() {
    const n=epoch,seq=++read;
    try{
      paintList();
      if(!cfg.request)return;
      const r=await cfg.request("/open");
      if(!current(n)||seq!==read||match)return;
      remote=r.tables;pending=r.pendingResults||[];paintList();
    }catch(e){if(current(n)&&seq===read)status(e.message);}
  }
  function showBoard(m,newDeal=false) {
    clearView();match=m;table.classList.remove("hidden");el("ckLog").open=false;
    const opening=isGin&&m.game.started&&!m.game.moves.length&&(newDeal||online(m)&&!viewedGinOpenings.has(m.table.id));
    if(opening&&online(m))viewedGinOpenings.add(m.table.id);
    status("");paintBoard(opening||(rummyTable()||isSpades)&&newDeal?{deal:true}:null);schedule();window.scrollTo(0,0);
  }
  async function openTable(id,mode,n,fromShelf=false) {
    const m=mode==="online"?wrapped(await cfg.request("/"+id)):readLocal(id);
    if(!current(n))return;
    if(fromShelf && (!m?.game?.started || m.table.current!==m.table.seat))throw Error("This game is no longer waiting for your turn.");
    if(!m?.game)throw Error("This match is not ready to play.");
    showBoard(m);
  }
  const opponents=t=>t.players.filter((_,i)=>i!==t.seat).map(p=>p.name);
  const opponent=t=>isSpades?"With "+t.players[(t.seat+2)%4].name+" vs. "+t.players.filter((_,i)=>i%2!==t.seat%2).map(p=>p.name).join(" & "):opponents(t).join(", ");
  const summary=(mode,count)=>mode==="solo"?"Solo · This device":mode==="cpu"?"Computer · This device":mode==="shared"?(count===2?"Two":count)+" players · This device":"Online match";
  function listRow(t,mode,review=false) {
    if(t.status==="pending"){
      const row=node("div",null,"invite-row");
      row.append(node("strong",t.reply==="pending"?"Challenge from "+t.players[0].name:"Waiting for "+t.players.filter(p=>p.reply==="pending").map(p=>p.name).join(", ")));
      if(t.players.length>2)row.append(node("small",isSpades?opponent(t):t.players.map(p=>p.name).join(", ")));
      if(t.reply==="pending"){
        const actions=node("div",null,"dialog-actions");
        for(const [label,accept] of [["Accept",true],["Decline",false]])actions.append(button(label,()=>action(async n=>{
          const r=await cfg.request("/"+t.id+"/reply",{accept});if(!current(n))return;
          if(accept&&r.game)showBoard(wrapped(r));else await loadList();
        })));
        row.append(actions);
      }
      return row;
    }
    const mine=mode==="shared"||t.seat===t.current;
    const b=button("",()=>action(n=>openTable(t.id,mode,n)),"open-game"+(mine&&!review?" my-turn":""));
    const turn=review?"View result":t.roundPending?"Hand recap":mode==="shared"?t.players[t.current].name+"'s turn":mine?"Your turn":"Their turn";
    const due=!review&&t.turnDeadline?" · Due "+date.format(t.turnDeadline):"";
    const name=mode==="solo"?"Solo game":opponent(t);
    b.append(node("strong",name),node("small",turn,"turn-label"),node("span",summary(mode,t.players.length)+due));return b;
  }
  function paintList() {
    const local=locals(),rows=[...pending.map(t=>[t,"online",true]),...local.filter(m=>m.table.resultPending).map(m=>[m.table,m.mode,true]),
      ...remote.map(t=>[t,"online",false]),...local.filter(m=>m.game.started).map(m=>[m.table,m.mode,false])];
    const key=JSON.stringify(rows);
    if(listKey===key)return;listKey=key;
    el("ckGames").replaceChildren(...(rows.length?rows.map(args=>listRow(...args)):[node("p","No open "+title+" games.","hub-status")]));
  }
  const rank=s=>Math.floor(s/(isChess?8:4)),file=s=>isChess?s%8:s%4*2+(1-rank(s)%2);
  const mid=(from,to)=>((rank(from)+rank(to))/2)*4+Math.floor((file(from)+file(to))/4);
  const tail=a=>a[a.length-1];
  const follows=(path,part)=>part.every((s,i)=>s===path[i]);
  let paths=[],next=[];
  const square=s=>board.querySelector('[data-square="'+s+'"]');
  const landings=part=>[...new Set(paths.filter(p=>follows(p,part)).map(p=>p[part.length]).filter(Number.isInteger))];
  function startDrag(cell,e,id) {
    if(!cell||drag||busy||motion||dialog.open||promotion||!myTurn()||cell.disabled||!cell.classList.contains("ck-movable"))return null;
    const s=Number(cell.dataset.square),part=pick.length>1?pick.slice():[s],targets=landings(part).map(square);
    if(tail(part)!==s||!targets.length)return null;
    const disk=cell.querySelector(".ck-piece"),rect=disk.getBoundingClientRect();
    return drag={cell,disk,part,targets,id,x:e.clientX,y:e.clientY,dx:e.clientX-rect.left,dy:e.clientY-rect.top,
      width:rect.width,height:rect.height,slop:e.pointerType==="touch"?7:4};
  }
  function lift(d) {
    if(!d.ghost){
      d.ghost=d.disk.cloneNode(true);d.ghost.classList.add("ck-drag-piece");
      d.ghost.style.width=d.width+"px";d.ghost.style.height=d.height+"px";
      document.body.append(d.ghost);board.classList.add("ck-dragging");
      for(const cell of d.targets)cell.classList.add("ck-drop-option");
    }
    d.cell.classList.toggle("ck-drag-origin",!d.native);
    d.ghost.hidden=!!d.native;
    swallowClick=true;
  }
  function aim(d,e) {
    d.ghost.style.transform="translate3d("+(e.clientX-d.dx)+"px,"+(e.clientY-d.dy)+"px,0)";
    const under=document.elementFromPoint(e.clientX,e.clientY);
    // Captured pointers still target the source button. Use the visible landing squares, on either player's board.
    const hot=under&&board.contains(under)&&d.targets.find(cell=>{
      const r=cell.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom;
    });
    if(d.hot!==hot){d.hot?.classList.remove("ck-drop-hot");d.hot=hot||null;d.hot?.classList.add("ck-drop-hot");}
  }
  function stopDrag() {
    if(!drag)return;
    const d=drag;drag=null;
    d.ghost?.remove();d.cell.classList.remove("ck-drag-origin");d.hot?.classList.remove("ck-drop-hot");
    for(const c of d.targets)c.classList.remove("ck-drop-option");
    board.classList.remove("ck-dragging");
    if(d.id!=null&&d.cell.hasPointerCapture?.(d.id))d.cell.releasePointerCapture(d.id);
  }
  function releasePoint(d) {
    if(!d||d!==drag||!d.released)return null;
    const r=d.ghost.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};
  }
  function dropAt(d,e) {
    aim(d,e);
    if(!d.hot){stopDrag();return;}
    d.released=true;d.ghost.hidden=false;d.cell.classList.add("ck-drag-origin");
    // Park the checker here until an online move is accepted. A rejection redraws the unchanged board.
    place(d.part,Number(d.hot.dataset.square),d);
  }
  board.addEventListener("pointerdown",e=>{
    if(e.button!==0||e.isPrimary===false)return;
    const d=startDrag(e.target.closest(".ck-square"),e,e.pointerId);if(!d)return;
    d.cell.draggable=e.pointerType==="mouse";
    try{d.cell.setPointerCapture(d.id);}catch{/* A mouse can still be tracked by the window. */}
  });
  function trackPointer(e,up=false) {
    const d=drag;if(!d||d.native||d.released||d.id!==e.pointerId)return;
    if(!up&&!e.buttons&&e.pointerType!=="touch"){stopDrag();return;}
    if(!d.ghost){
      if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<d.slop){if(up)stopDrag();return;}
      lift(d);
    }
    if(e.cancelable)e.preventDefault();
    if(up)dropAt(d,e);else aim(d,e);
  }
  window.addEventListener("pointermove",e=>trackPointer(e),{passive:false});
  window.addEventListener("pointerup",e=>trackPointer(e,true));
  const interrupted=e=>{if(drag&&!drag.native&&!drag.released&&e.pointerId===drag.id)stopDrag();};
  window.addEventListener("pointercancel",interrupted);
  board.addEventListener("lostpointercapture",interrupted);
  window.addEventListener("pointerdown",e=>{
    if(drag&&!drag.released&&drag.id!==e.pointerId){stopDrag();swallowClick=true;}
    else swallowClick=false;
  },true);
  board.addEventListener("click",e=>{
    if(swallowClick&&e.detail>0){swallowClick=false;e.preventDefault();e.stopImmediatePropagation();}
  },true);
  board.addEventListener("dragstart",e=>{
    if(isBackgammon||multiSeat())return;
    const cell=e.target.closest(".ck-square"),d=drag||startDrag(cell,e,null);
    if(!d||d.released||d.cell!==cell||!cell.draggable||!e.dataTransfer){e.preventDefault();return;}
    d.native=true;lift(d);aim(d,e);
    e.dataTransfer.effectAllowed="move";e.dataTransfer.setData(isChess?"application/x-kevins-games-chess":"application/x-kevins-games-checker",cell.dataset.square);
    e.dataTransfer.setDragImage?.(d.disk,d.dx,d.dy);
  });
  window.addEventListener("dragover",e=>{
    const d=drag;if(!d?.native||d.released)return;
    aim(d,e);e.dataTransfer.dropEffect=d.hot?"move":"none";if(d.hot)e.preventDefault();
  });
  window.addEventListener("drop",e=>{
    const d=drag;if(!d?.native||d.released)return;
    e.preventDefault();dropAt(d,e);
  });
  board.addEventListener("dragend",()=>{if(drag?.native&&!drag.released)stopDrag();});
  board.addEventListener("contextmenu",e=>{if(drag)e.preventDefault();});
  window.addEventListener("blur",()=>{if(!drag?.released)stopDrag();});
  window.addEventListener("keydown",e=>{if(e.key==="Escape"&&drag&&!drag.released){e.preventDefault();stopDrag();}});
  function stopMotion() {
    if(!motion)return;
    const old=motion;motion=null;
    if(old.stop)old.stop();
    else {for(const animation of old.animations)animation.cancel();old.runner.remove();old.rook?.remove();}
    board.removeAttribute("aria-busy");
  }
  function settleMotion() {
    if(!motion)return;
    stopMotion();paintBoard();
  }
  function animateRoute(path,release=null) {
    if(path.length<2||document.hidden||reducedMotion?.matches||typeof board.animate!=="function")return false;
    const diskAt=s=>square(s)?.querySelector(".ck-piece");
    const from=path[0],disk=diskAt(from);if(!disk)return false;
    const runner=node("div",null,"ck-traveller"),run={runner,animations:[]};
    const dir=natural()?1:-1,steps=path.length-1,jump=!isChess&&Math.abs(rank(from)-rank(path[1]))===2;
    const transform=(x,y,scale=1)=>"translate("+x+"%,"+y+"%) scale("+scale+")";
    const pose=(s,scale=1)=>transform((file(s)-file(from))*dir*100,(rank(s)-rank(from))*dir*100,scale);
    const start=disk.parentElement.getBoundingClientRect(),settling=release&&steps===1;
    const first=settling?transform((release.x-start.left)*100/start.width-50,(release.y-start.top)*100/start.height-50):pose(from);
    runner.style.left=((dir===1?file(from):7-file(from))*12.5)+"%";
    runner.style.top=((dir===1?rank(from):7-rank(from))*12.5)+"%";
    runner.setAttribute("aria-hidden","true");board.setAttribute("aria-busy","true");
    for(const b of board.querySelectorAll("button:enabled"))b.setAttribute("aria-disabled","true");
    el("ckCancelMove").disabled=true;
    runner.append(disk);board.append(runner);motion=run;
    const beat=settling?135:jump?340:240,frames=[{transform:first,offset:0,easing:settling||jump?"ease-out":"ease-in-out"}];
    try{
      if(isChess){
        const last=tail(match.game.moves),victim=last.capturedSquare==null?null:diskAt(last.capturedSquare);
        if(victim)run.animations.push(victim.animate([{opacity:1},{opacity:0}],{delay:beat*.35,duration:beat*.6,fill:"forwards"}));
        if(last.rook){
          const [a,b]=last.rook,rook=diskAt(a);
          if(rook){const r=run.rook=runner.cloneNode(false);r.style.left=((dir===1?file(a):7-file(a))*12.5)+"%";
            r.style.top=runner.style.top;r.append(rook);board.append(r);
            run.animations.push(r.animate([{transform:transform(0,0)},{transform:transform((file(b)-file(a))*dir*100,0)}],{duration:beat,easing:"ease-in-out",fill:"both"}));}
        }
      }
      for(let i=0;i<steps;i++){
        const to=path[i+1];
        if(jump){
          const over=mid(path[i],to),victim=diskAt(over);
          if(!settling)frames.push({transform:pose(over,1.12),offset:(i+0.5)/steps,easing:"ease-in"});
          if(victim)run.animations.push(victim.animate([{opacity:1},{opacity:0}],{
            delay:settling?0:(i+0.50)*beat,duration:beat*(settling?0.8:0.28),easing:"ease-out",fill:"forwards"}));
        }
        // Leave a short rest on intermediate squares so a change of direction reads as a second jump.
        if(i+1<steps)frames.push({transform:pose(to),offset:(i+0.88)/steps});
        frames.push({transform:pose(to),offset:(i+1)/steps,easing:"ease-out"});
      }
      const flight=runner.animate(frames,{duration:steps*beat,fill:"both"});
      run.duration=steps*beat;
      run.animations.push(flight);
      const done=()=>{if(motion===run)settleMotion();};
      flight.finished.then(done,done);
    }catch{stopMotion();return false;}
    return true;
  }
  function receive(result,d=null) {
    const release=releasePoint(d);stopDrag();cancelPromotion();
    const sameTable=match?.table.id===result.table.id,moves=result.game.moves,last=tail(moves);
    const single=sameTable&&moves.length===match.game.moves.length+1;
    const nextHand=(isGin||rummyTable()||isSpades)&&sameTable&&result.game.round!==match.game.round;
    const delta=isGin&&sameTable&&!nextHand?moves.length-match.game.moves.length:0;
    // A friend can draw and discard between polls. Play that pair in order, not a backlog of old turns.
    const pair=delta===2&&moves.at(-2).seat===last.seat&&["draw-stock","take-discard"].includes(moves.at(-2).type)
      &&["discard","knock"].includes(last.type);
    const ginMoves=delta===1||pair?moves.slice(-delta):[];
    const finished=sameTable&&match.game.started&&!result.game.started;
    if(finished)el("ckQuit").hidden=true;
    if(dialog.open&&prompt==="quit"&&(finished||result.mode==="shared"&&result.table.version!==match.table.version))dialog.close();
    const partial=pick.length>1?pick:[];
    const standalone=isBackgammon||multiSeat()||fleetTable();
    const canAnimate=!isGin&&!standalone&&!motion&&single&&(isFour||follows(last.path,partial));
    const recentCount=standalone&&sameTable?moves.length-match.game.moves.length:0;
    const recentMoves=recentCount>0&&recentCount<=(isSpades?10:diceTable()?7:5)?moves.slice(-recentCount):[];
    stopMotion();match=result;pick=[];
    // Local multi-jumps already showed the chosen prefix. Remote moves arrive as entire paths.
    if(standalone)paintBoard(nextHand?{deal:true}:recentMoves.length?{moves:recentMoves}:null);
    else if(isGin)paintBoard(nextHand?{deal:true}:ginMoves.some(m=>m.type!=="pass-opening")?{moves:ginMoves}:null);
    else if(isFour){
      paintBoard();
      if(canAnimate && !document.hidden && !reducedMotion?.matches){
        const run=ConnectFourBoard.animateDrop(board,last);
        if(run){motion=run;board.setAttribute("aria-busy","true");const done=()=>{if(motion===run)settleMotion();};run.animations[0].finished.then(done,done);}
      }
    }else if(!canAnimate||!animateRoute(last.path.slice(Math.max(0,partial.length-1)),release))paintBoard();
    const delay=motion?.duration||0;
    if(isBackgammon){
      const event=recentMoves.at(-1);
      if(event?.type==="roll")globalThis.GameAudio?.move("dice");
      if(event?.type==="move")globalThis.GameAudio?.move("checkers");
    }else if(isGin){
      if(motion?.landings?.length)for(const ms of motion.landings)globalThis.GameAudio?.move("solitaire",ms);
      else if(ginMoves.some(m=>m.type!=="pass-opening"))globalThis.GameAudio?.move("solitaire");
    }else if(colorTable()){
      if(recentMoves.some(m=>m.type==="play"||m.type==="draw"))globalThis.GameAudio?.move("solitaire");
    }else if(isSpades){
      if(recentMoves.some(m=>m.type==="play"))globalThis.GameAudio?.move("solitaire");
    }else if(rummyTable()){
      if(recentMoves.some(m=>["take","draw-stock","play","discard"].includes(m.type)))globalThis.GameAudio?.move("solitaire");
    }else if(diceTable()){
      if(recentMoves.at(-1)?.rolled?.length)globalThis.GameAudio?.move("dice");
    }else if(wordTable()){
      if(recentMoves.at(-1)?.type==="play")globalThis.GameAudio?.move("dominoes");
    }else if(fleetTable()){
      if(recentMoves.length)globalThis.GameAudio?.move(last.type==="fire"?last.hit?"hull":"splash":"sonar");
    }else if(single)globalThis.GameAudio?.move(cfg.kind,delay);
    const winner=result.game.roundResult?.winner;
    if(finished&&Number.isInteger(winner))globalThis.GameAudio?.win([result.game.players[winner].name],{delay});
    else if(finished&&multiSeat()&&result.game.roundResult?.winners?.length)globalThis.GameAudio?.win(result.game.roundResult.winners.map(i=>result.game.players[i].name),{delay});
    if(finished)cfg?.onResult?.();
  }
  function piece(p) {
    if(isChess){
      const disk=node("span",null,"ck-piece ch-piece"+(p.seat?" ch-black":""));disk.setAttribute("aria-hidden","true");
      const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),use=document.createElementNS(ns,"use");
      svg.setAttribute("viewBox","0 0 48 48");use.setAttribute("href","#ch-"+p.type);svg.append(use);disk.append(svg);return disk;
    }
    const disk=node("span",null,"ck-piece"+(p.seat?" ivory":""));disk.setAttribute("aria-hidden","true");
    if(p.king)disk.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 6l5 4 4-7 4 7 5-4-3 12H6zM6 20h12v2H6z"/></svg>';
    return disk;
  }
  function myTurn(){return match?.game.started && (match.mode==="shared"||match.game.current===match.table.seat);}
  function outcome(m) {
    const {winner,reason}=m.game.roundResult||{};
    if(m.mode==="solo")return reason==="score"?"Final score: "+m.game.players[0].score:"Game ended";
    if(multiSeat()&&m.game.roundResult?.winners?.length>1)return m.game.roundResult.winners.map(i=>m.game.players[i].name).join(", ")+" share the win";
    if(winner==null)return reason==="full"?"Draw: the board is full":"Draw by "+({repetition:"repetition",fifty:"the 50-move rule",stalemate:"stalemate",material:"insufficient material",fivefold:"fivefold repetition","seventy-five":"the 75-move rule"}[reason]||"no progress");
    const name=m.game.players[winner].name;
    if((isFarkle||highFive())&&reason==="score")return name+" won with "+m.game.players[winner].score.toLocaleString("en-US");
    if(isMidnight&&reason==="score")return name+" won with "+m.game.players[winner].score;
    if(isBackgammon&&["single","gammon","backgammon"].includes(reason)){
      const points=m.game.players[winner].score;
      return name+" won"+(reason==="single"?"":" a "+reason)+" · "+points+(points===1?" point":" points");
    }
    return name+" won"+(reason==="timeout"?" on time":reason==="resigned"?" by resignation":reason==="checkmate"?" by checkmate":reason==="four"?" with four in a row":"");
  }
  function backgammonMoveLabel(m,g) {
    const label=s=>s===-1?"bar":s===24?"off":String(m.seat===0?s+1:24-s);
    if(m.type==="opening")return g.players[m.seat].name+" won the opening roll · "+m.dice.join(" and ");
    const who=g.players[m.seat].name+" · ";
    if(m.type==="roll")return who+"Rolled "+m.dice.join(" and ");
    if(m.type==="pass")return who+"Passed (no legal move)";
    return who+label(m.from)+" to "+label(m.to)+(m.hit?" · Hit":"");
  }
  function rummy500MoveLabel(m,v) {
    const who=v.players[m.seat]?.name||"Table",card=PlayingCards.name;
    const lead="Hand "+m.round+" · "+who+" · ";
    if(m.type==="draw-stock")return lead+"Drew from stock";
    if(m.type==="discard")return lead+"Discarded "+card(m.card);
    if(m.type==="take")return lead+"Picked up "+card(m.card)+(m.count>1?" and "+(m.count-1)+" above it":"")+
      (m.cards?.length?" · Played "+m.cards.map(card).join(", "):"");
    if(m.type==="play")return lead+(m.meld==null?"Melded ":"Laid off ")+(m.cards||[]).map(card).join(", ");
    return lead+({"end-stock":"Ended the hand","next":"Ready for the next hand"}[m.type]||m.type);
  }
  function midnightMoveLabel(m,g) {
    const lead=(m.round>1?"Roll-off "+(m.round-1):"Round 1")+" · "+g.players[m.seat].name+" · ";
    if(m.type==="roll")return lead+"Rolled "+m.rolled.join(", ");
    if(m.type!=="keep")return lead+m.type;
    return lead+"Kept "+m.kept.join(", ")+(m.rolled.length?"; rolled "+m.rolled.join(", "):m.qualified?"; scored "+m.score:"; no score");
  }
  function paintBoard(change=null) {
    if(!match||motion)return;
    stopDrag();
    const g=match.game,t=match.table;
    el("ckQuit").hidden=!g.started;
    el("ckRematch").hidden=g.started;
    if(colorTable()){
      const v=online(match)?g:R.view(g,t.seat);
      const players=el("ckPlayers");
      players.style.setProperty("--cs-count",v.players.length);
      players.replaceChildren(...v.players.map((p,i)=>{
        const row=node("div",null,"ck-player"+(v.started&&v.current===i?" active":""));
        const left=v.counts[i];
        const short=match.mode==="cpu"&&v.players.length>2&&i!==t.seat;
        const label=node("strong",short?"CPU "+i:p.name);label.title=p.name;
        row.append(label,node("small",left===1?"Last card":left+" cards"));
        if(left===1)row.classList.add("cs-last");
        return row;
      }));
      const turn=v.started?(v.current===t.seat?"Your turn":v.players[v.current].name+"'s turn"):outcome(match);
      el("ckTurn").textContent=v.started?"Match details":turn;
      el("chDraw").hidden=el("ckCancelMove").hidden=true;
      el("ckDue").hidden=!v.started||!t.turnDeadline;
      el("ckDue").textContent=el("ckDue").hidden?"":"Turn due "+date.format(t.turnDeadline);
      ColorSwitchBoard.render(board,v,t.seat,{id:t.id,version:t.version,turn,canAct:!!myTurn()&&!busy,handSort:cfg.handSort,submit:a=>{
        if(!busy&&colorTable()&&myTurn()&&match?.table.id===t.id&&match.table.version===t.version)commitMove(a);
      }},change);
      el("ckMoves").replaceChildren(...v.moves.slice().reverse().map(m=>node("li",ColorSwitchBoard.moveLabel(m,v))));
      if(!v.moves.length)el("ckMoves").append(node("li","No cards played yet."));
      return;
    }
    if(fleetTable()){
      const v=online(match)?g:R.view(g,t.seat);
      el("chDraw").hidden=el("ckCancelMove").hidden=true;
      el("ckDue").hidden=!v.started||!t.turnDeadline;
      el("ckDue").textContent=el("ckDue").hidden?"":"Turn due "+date.format(t.turnDeadline);
      const turn=!v.started?outcome(match):v.current!==t.seat?v.players[v.current].name+"'s turn":
        v.phase==="deploy"?"Deploy your fleet":"Your shot";
      el("ckTurn").textContent=v.started?"Match details":turn;
      el("ckPlayers").replaceChildren(...v.players.map((p,i)=>{
        const row=node("div",null,"ck-player"+(v.started&&v.current===i?" active":""));
        const ready=v.moves.some(m=>m.type==="deploy"&&m.seat===i);
        const left=R.ships.length-v.players[1-i].score;
        row.append(node("strong",p.name),node("small",!ready?"In port":left+(left===1?" ship":" ships")));
        return row;
      }));
      // Before either side has any intelligence, a local player can correct their
      // layout without changing the computer's fleet, turn deadline or history.
      const canEdit=match.mode==="cpu"&&myTurn()&&v.phase==="hunt"&&v.moves.every(m=>m.type==="deploy");
      const saveFleet=canEdit?fleet=>action(async()=>{
        if(!fleetTable()||match?.table!==t)return;
        const saved=readLocal(t.id);
        if(!saved||saved.table.version!==t.version)throw Error("The board has changed. Reopen this game.");
        if(fleet.length!==R.ships.length||!fleet.every((s,i)=>R.fits(fleet,i,s)))throw Error("Check your ship positions.");
        saved.game.fleets[t.seat]=fleet;
        saved.table.version++;
        saved.table.updated=Date.now();
        write(saved);status("");receive(saved);
      }):null;
      FleetHuntBoard.render(board,v,t.seat,{id:t.id,turn,saveFleet,canAct:!!myTurn()&&!busy,submit:a=>{
        if(!busy&&fleetTable()&&myTurn()&&match?.table.id===t.id&&match.table.version===t.version)commitMove(a);
      }},change);
      el("ckMoves").replaceChildren(...v.moves.slice().reverse().map(m=>node("li",FleetHuntBoard.moveLabel(m,v))));
      if(!v.moves.length)el("ckMoves").append(node("li","No moves yet."));
      return;
    }
    if(wordTable()){
      const v=online(match)?g:R.view(g,t.seat);
      el("ckPlayers").replaceChildren(...v.players.map((p,i)=>{
        const row=node("div",null,"ck-player"+(v.started&&v.current===i?" active":""));
        const change=v.roundResult?.adjustments[i];
        row.append(node("strong",p.name),node("b",String(p.score)),
          node("small",change!=null?"Rack "+(change>0?"+":"")+change:v.counts[i]+(v.counts[i]===1?" tile":" tiles")));
        if(v.roundResult?.winners.includes(i))row.classList.add("ww-winner");
        return row;
      }));
      const turn=v.started?(v.current===t.seat?"Your turn":v.players[v.current].name+"'s turn"):outcome(match);
      el("ckTurn").textContent=v.started?"Match details":turn;
      el("chDraw").hidden=el("ckCancelMove").hidden=true;
      el("ckDue").hidden=!v.started||!t.turnDeadline;el("ckDue").textContent=el("ckDue").hidden?"":"Turn due "+date.format(t.turnDeadline);
      WordWeaveBoard.render(board,v,{id:t.id,version:t.version,turn,canAct:!!myTurn()&&!busy,submit:a=>{
        if(!busy&&wordTable()&&myTurn()&&match?.table.id===t.id&&match.table.version===t.version)commitMove(a);
      }},change);
      el("ckMoves").replaceChildren(...v.moves.slice().reverse().map(m=>node("li",WordWeaveBoard.moveLabel(m,v))));
      if(!v.moves.length)el("ckMoves").append(node("li","No words yet."));
      return;
    }
    if(isSpades){
      const v=online(match)?g:R.view(g,t.seat);
      el("chDraw").hidden=el("ckCancelMove").hidden=true;
      el("ckDue").hidden=!v.started||!t.turnDeadline;el("ckDue").textContent=el("ckDue").hidden?"":"Turn due "+date.format(t.turnDeadline);
      el("ckTurn").textContent=SpadesBoard.turn(v,t.seat);
      const run=SpadesBoard.render(board,v,t.seat,{busy,handSort:cfg.handSort,submit:a=>{
        if(isSpades&&!motion&&!busy&&match?.table.id===t.id&&match.table.version===t.version)commitMove(a);
      }},change);
      if(run){
        motion=run;board.setAttribute("aria-busy","true");
        run.finished.then(()=>{if(motion===run)settleMotion();});
      }
      return;
    }
    if(diceTable()){
      const seat=match.mode==="shared"?g.current:t.seat;
      const v=online(match)?g:R.view(g,seat),canAct=!!myTurn();
      el("ckPlayers").replaceChildren(...v.players.map((p,i)=>{
        const row=node("div",null,"ck-player"+(v.started&&v.current===i?" active":""));
        if(highFive()){
          row.append(node("strong",p.name),node("b",String(p.score)));
          if(v.roundResult?.winners.includes(i))row.classList.add("hf-winner");
          return row;
        }
        if(isFarkle){
          const progress=node("progress");progress.max=v.target;progress.value=Math.min(p.score,v.target);
          progress.setAttribute("aria-label",p.name+" progress to 10,000");
          row.append(node("strong",p.name),node("small",p.score.toLocaleString("en-US")+" pts"),progress);
          if(v.roundResult?.winners.includes(i))row.classList.add("fk-winner");
          return row;
        }
        const label=!v.contenders.includes(i)?"Out of roll-off":v.scores[i]!=null?v.scores[i]+" pts":
          v.started&&v.current===i?"At the dice":"Not played";
        row.append(node("strong",p.name),node("small",label));return row;
      }));
      el("ckTurn").textContent=!v.started?outcome(match):match.mode!=="shared"&&v.current===t.seat?"Your turn":v.players[v.current].name+"'s turn";
      el("chDraw").hidden=el("ckCancelMove").hidden=true;
      el("ckDue").hidden=!v.started||!t.turnDeadline;el("ckDue").textContent=el("ckDue").hidden?"":"Turn due "+date.format(t.turnDeadline);
      const dice=highFive()?HighFiveBoard:isFarkle?FarkleBoard:MidnightBoard;
      dice.render(board,v,seat,{id:t.id,version:t.version,busy,canAct,shared:match.mode==="shared",submit:a=>{
        if(!busy&&diceTable()&&myTurn()&&match?.table.id===t.id&&match.table.version===t.version)commitMove(a);
      }},change);
      const moveLabel=isMidnight?midnightMoveLabel:dice.moveLabel;
      el("ckMoves").replaceChildren(...v.moves.slice().reverse().map(m=>node("li",moveLabel(m,v))));
      if(!v.moves.length)el("ckMoves").append(node("li","No rolls yet."));
      return;
    }
    if(rummyTable()){
      const renderer=ladder()?WildLadderBoard:Rummy500Board;
      const moveLabel=ladder()?renderer.moveLabel:rummy500MoveLabel;
      const v=online(match)?g:R.view(g,t.seat);
      el("ckPlayers").replaceChildren(...v.players.map((p,i)=>{
        const row=node("div",null,"ck-player"+(v.started&&!v.roundPending&&v.current===i?" active":""));
        row.append(node("strong",p.name),node("small",p.score+" pts · "+v.counts[i]+" cards"));return row;
      }));
      el("ckTurn").textContent=!v.started?outcome(match):v.roundPending?"Hand "+v.round+" complete":
        (v.current===t.seat?"Your turn":v.players[v.current].name+"'s turn")+" · Hand "+v.round;
      el("chDraw").hidden=el("ckCancelMove").hidden=true;
      el("ckDue").hidden=!v.started||!t.turnDeadline;el("ckDue").textContent=el("ckDue").hidden?"":"Turn due "+date.format(t.turnDeadline);
      renderer.render(board,v,t.seat,{id:t.id,version:t.version,busy,handSort:cfg.handSort,submit:a=>{
        if(!busy&&rummyTable()&&match?.table.id===t.id&&match.table.version===t.version)commitMove(a);
      }},change);
      el("ckMoves").replaceChildren(...v.moves.slice().reverse().map(m=>node("li",moveLabel(m,v))));
      return;
    }
    if(isBackgammon){
      const opening=g.started&&g.moves.length===1&&g.moves[0].type==="opening";
      el("ckPlayers").replaceChildren(...g.players.map((p,i)=>{
        const row=node("div",null,"ck-player"+(g.started&&g.current===i?" active":""));
        row.append(node("i",null,"ck-color "+(i?"bg-red":"bg-ivory")),node("strong",p.name),
          node("small",(i?"Red":"Ivory")+" · "+(opening?"Rolled "+g.moves[0].dice[i]:g.off[i]+"/15 off")));return row;
      }));
      const mine=myTurn(),name=g.players[g.current].name;
      el("ckTurn").textContent=!g.started?outcome(match):(match.mode!=="shared"&&mine?"Your turn":name+"'s turn")+(opening?" · Opening roll":"");
      el("chDraw").hidden=el("ckCancelMove").hidden=true;
      el("ckDue").hidden=!g.started||!t.turnDeadline;
      el("ckDue").textContent=el("ckDue").hidden?"":"Turn due "+date.format(t.turnDeadline);
      BackgammonBoard.render({board,match,canMove:!!mine&&!busy,change,send:a=>{
        if(isBackgammon&&match?.table.id===t.id&&match.table.version===t.version&&myTurn()&&!busy)commitMove(a);
      }});
      el("ckMoves").replaceChildren(...g.moves.slice().reverse().map(m=>node("li",backgammonMoveLabel(m,g))));
      return;
    }
    if(isGin){
      el("chDraw").hidden=el("ckCancelMove").hidden=true;
      el("ckDue").hidden=!g.started||!t.turnDeadline;
      el("ckDue").textContent=el("ckDue").hidden?"":"Turn due "+date.format(t.turnDeadline);
      const run=GinRummyBoard.render(board,online(match)?g:R.view(g,t.seat),t.seat,{id:t.id,busy,handSort:cfg.handSort,submit:a=>{
        if(!busy&&!motion&&match&&isGin)commitMove(a);
      }},change);
      if(run){
        motion=run;board.setAttribute("aria-busy","true");
        run.finished.then(()=>{if(motion===run)settleMotion();});
      }
      return;
    }
    const position=R.inspect(g),{pieces,paths:legal,promotions,checked}=position;paths=legal||[];choicesByMove=promotions||{};
    if(!paths.some(p=>follows(p,pick)))pick=[];
    const sources=new Set(paths.map(p=>p[0])),canMove=!busy&&!!myTurn();
    next=pick.length?landings(pick):[];
    el("ckPlayers").replaceChildren(...g.players.map((p,i)=>{
      const row=node("div",null,"ck-player"+(g.started&&g.current===i?" active":""));
      const count=pieces.filter(x=>x?.seat===i).length;
      const color=isChess?(i?"Black":"White"):isFour?(i?"Yellow":"Red"):(i?"Ivory":"Red");
      row.append(node("i",null,"ck-color"+(i?" ivory":"")),node("strong",p.name),node("small",color+" · "+count+(isFour?(count===1?" disc":" discs"):(count===1?" piece":" pieces"))));return row;
    }));
    const jumped=pick.length>1,forced=!isChess&&paths.length&&Math.abs(rank(paths[0][0])-rank(paths[0][1]))===2;
    el("ckTurn").textContent=!g.started?outcome(match):jumped?"Continue jumping":
      (match.mode!=="shared"&&myTurn()?"Your turn":g.players[g.current].name+"'s turn")+(forced?" · Jump required":isChess&&checked!=null?" · Check":"");
    el("chDraw").hidden=!(isChess&&g.claimable&&myTurn());el("chDraw").disabled=busy;
    el("ckDue").hidden=!g.started||!t.turnDeadline;
    el("ckDue").textContent=el("ckDue").hidden?"":"Turn due "+date.format(t.turnDeadline);
    el("ckCancelMove").hidden=!pick.length;el("ckCancelMove").disabled=busy;
    if(isFour){
      ConnectFourBoard.render(board,g,position,canMove,column=>{
        if(myTurn()&&!motion&&!busy)commitMove({type:"move",column});
      });
      const entries=g.moves.map(m=>node("li",g.players[m.seat].name+" · Column "+(m.column+1))).reverse();
      el("ckMoves").replaceChildren(...(entries.length?entries:[node("li","No moves yet.")]));return;
    }
    if(jumped){
      const moving=pieces[pick[0]];pieces[pick[0]]=null;
      for(let i=1;i<pick.length;i++)pieces[mid(pick[i-1],pick[i])]=null;
      pieces[tail(pick)]=moving;
    }
    const last=tail(g.moves)?.path||[],cells=[],focused=board.contains(document.activeElement)?document.activeElement.dataset.square:null;
    for(let k=0;k<64;k++){
      const xy=natural()?k:63-k, y=Math.floor(xy/8),x=xy%8,light=(x+y)%2===0;
      if(!isChess&&light){cells.push(node("div",null,"ck-light"));continue;}
      const s=isChess?xy:y*4+Math.floor(x/2),p=pieces[s],dest=next.includes(s);
      const b=button("",()=>tap(s),"ck-square"+(dest?" destination":"")+(tail(pick)===s?" picked":"")
        +(!pick.length&&(s===last[0]||s===tail(last))?" last":"")+(isChess&&light?" ch-light":"")+(isChess&&s===checked?" in-check":""));
      const movable=canMove&&!!p&&(jumped?s===tail(pick):sources.has(s));
      b.dataset.square=s;b.disabled=!canMove||(!movable&&!dest);
      b.draggable=movable;b.classList.toggle("ck-movable",movable);
      const desc=!p?"empty":isChess?(p.seat?"Black ":"White ")+pieceNames[p.type]:(p.seat?"Ivory":"Red")+(p.king?" king":" piece");
      const label=R.squareLabel(s);b.setAttribute("aria-label",label+", "+desc+(dest?", legal landing":""));
      if(isChess){if(k%8===0)b.append(node("span",label[1],"ch-rank"));if(k>=56)b.append(node("span",label[0],"ch-file"));}
      if(p)b.append(piece(p));cells.push(b);
    }
    board.replaceChildren(...cells);
    if(focused!=null)(board.querySelector('[data-square="'+focused+'"]:not(:disabled)')||board.querySelector(".destination")||board.querySelector("button:enabled"))?.focus({preventScroll:true});
    const log=el("ckMoves");log.replaceChildren(...g.moves.map((m,i)=>node("li",isChess?(Math.floor(i/2)+1)+(m.seat?"... ":". ")+m.san+" · "+g.players[m.seat].name:g.players[m.seat].name+" · "+m.path.map(s=>s+1).join(m.captures?"x":"-")+(m.crowned?" · King":""))).reverse());
    if(!g.moves.length)log.append(node("li","No moves yet."));
  }
  function tap(s) {
    if(!myTurn()||busy||motion||drag||promotion)return;
    if(next.includes(s))place(pick,s);
    else if(pick.length<=1&&paths.some(p=>p[0]===s)){pick=pick[0]===s?[]:[s];paintBoard();}
  }
  function cancelPromotion(){promotion=null;if(el("chPromote").open)el("chPromote").close();}
  el("chCancelPromotion").onclick=cancelPromotion;
  el("chPromote").addEventListener("cancel",()=>{promotion=null;});
  function choosePromotion(move,allowed){
    stopDrag();const ref=promotion={id:match.table.id,version:match.table.version};
    el("chChoices").replaceChildren(...["q","r","b","n"].filter(p=>allowed.includes(p)).map(type=>{
      const label=pieceNames[type],b=button("",()=>{
        if(promotion!==ref||match?.table.id!==ref.id||match.table.version!==ref.version||!myTurn()){cancelPromotion();return;}
        cancelPromotion();commitMove({...move,promotion:type});
      });
      b.append(piece({type,seat:match.game.current}),node("span",label[0].toUpperCase()+label.slice(1)));return b;
    }));el("chPromote").showModal();
  }
  function commitMove(move,d=null){
    const m=match;status("");action(async n=>{
      let result;
      if(online(m))result=wrapped(await cfg.request("/"+m.table.id+"/action",{...move,version:m.table.version}));
      else {result=readLocal(m.table.id);if(result.table.version!==m.table.version)throw Error("The board has changed. Select your piece again.");
        R.act(result.game,(rummyTable()||isSpades)&&result.mode==="cpu"?result.table.seat:result.game.current,move);saveLocal(result);}
      if(!current(n))return;
      receive(result,d);
      const completedTurn=colorTable()?(!result.game.started||result.game.current!==m.table.seat):
        wordTable()||fleetTable()&&move.type!=="scan"||(diceTable()?result.game.turns.length>m.game.turns.length:
        isSpades?["bid","play"].includes(move.type)&&!result.game.roundPending&&(!result.game.started||result.game.current!==m.table.seat):
        rummyTable()?move.type!=="next"&&(!result.game.started||!result.game.roundPending&&m.game.current!==result.game.current):
        isBackgammon?(!result.game.started||m.game.current!==result.game.current):
        move.type==="move"||isGin&&["pass-opening","discard","knock"].includes(move.type)&&!result.game.roundPending);
      if(completedTurn && m.game.current===m.table.seat){
        const id=m.table.id;
        cfg.onPlayed?.({kind:cfg.kind,mode:m.mode,id,
          active:()=>current(n)&&match?.table.id===id,
          resultSlot:()=>match&&!match.game.started?el("ckNextTurnSlot"):null,
          acknowledge:async()=>{if(!match.game.started)await seen(match);return current(n);}
        },motion?.duration||0);
      }
    });
  }
  function place(part,s,d=null) {
    const attempt=[...part,s],choices=paths.filter(p=>follows(p,attempt));
    if(!myTurn()||busy||motion||!choices.length){stopDrag();return;}
    if(choices.some(p=>p.length===attempt.length)){
      const move={type:"move",path:attempt},allowed=choicesByMove[attempt.join(":")];
      if(allowed)choosePromotion(move,allowed);else commitMove(move,d);
    }else{
      const release=releasePoint(d);stopDrag();pick=attempt;
      if(!animateRoute(attempt.slice(-2),release))paintBoard();
    }
  }
  async function seen(m) {
    if(!m.table.resultPending)return;
    if(online(m))await cfg.request("/"+m.table.id+"/seen",{});
    else{const latest=readLocal(m.table.id);latest.table.resultPending=false;write(latest);}
    m.table.resultPending=false;
  }
  const tableSize=el("r500Size"),extraNames=[2,3].map(i=>el("r500Name"+i)).filter(Boolean);
  function sizeFields(){
    if(!tableSize)return;
    const shared=diceTable()&&prompt==="shared";
    const show=multiSeat()&&!isSpades&&(prompt==="computer"||prompt==="challenge"||shared);
    el("r500SizeLabel").hidden=!show;
    extraNames.forEach((field,i)=>{
      const needed=show&&(prompt==="challenge"||shared)&&Number(tableSize.value)>=i+3;
      const optional=isSpades&&prompt==="challenge";
      field.parentElement.hidden=field.disabled=!needed&&!optional;field.required=needed;
      field.placeholder=optional?"Computer":"";
      const label=field.parentElement.querySelector("span");
      if(label)label.textContent=optional?(i?"Right":"Left")+" opponent":shared?(i?"Fourth":"Third")+" player's name":(i?"Third":"Second")+" opponent";
      if(needed&&shared&&!field.value)field.value="Player "+(i+3);
    });
  }
  if(tableSize)tableSize.onchange=sizeFields;
  function quitMessage(m) {
    if(m.mode==="solo")return "This ends your solo game. You can't resume it.";
    if(isSpades)return "Your team will lose and the other team will win.";
    const shared=m.mode==="shared",seat=shared?m.game.current:m.table.seat;
    const others=m.table.players.filter((_,i)=>i!==seat);
    const outcome=others.length===1?others[0].name+" will win this game.":"The remaining players will share the win.";
    return shared?m.table.players[seat].name+" will quit. "+outcome:outcome;
  }
  function ask(type) {
    if(busy&&match||type==="quit"&&!match?.game.started)return;
    stopDrag();
    prompt=type;const name=type==="challenge"||type==="shared";
    if(tableSize)tableSize.value="2";for(const field of extraNames)field.value="";sizeFields();
    el("chSetup").hidden=type!=="computer"||isR500||isSpades;
    el("chSeat").parentElement.hidden=diceTable()||wordTable()||ladder()||fleetTable()||colorTable();
    if(type==="computer"){
      el("chSeat").options[0].text=isBackgammon?"Ivory":isFour?"Red":"White";el("chSeat").options[1].text=isBackgammon?"Red":isFour?"Yellow":"Black";
    }
    el("ckNameLabel").hidden=!name;el("ckName").required=name&&!isSpades;el("ckName").value=type==="shared"?"Player 2":"";
    el("ckName").placeholder=isSpades?"Computer":"";
    el("ckNameCaption").textContent=isSpades?"Your partner":type==="shared"?"Second player's name":"Opponent's player name";
    el("ckError").textContent="";el("ckPast").replaceChildren();
    el("ckDialogTitle").textContent={computer:"Play against computer",challenge:"Challenge a friend",shared:"Play on one device",quit:"Quit this game?",history:title+" game history"}[type];
    el("ckPrompt").textContent=type==="quit"?quitMessage(match):"";
    if(isSpades&&type==="challenge")el("ckDialogTitle").textContent="Invite Spades players";
    el("ckClose").textContent=type==="history"?"Done":type==="quit"?"Keep playing":"Cancel";el("ckSubmit").hidden=type==="history";
    el("ckSubmit").classList.toggle("quit-confirm",type==="quit");
    el("ckSubmit").textContent={computer:"Start game",challenge:"Send challenge",shared:"Start game",quit:"Quit game"}[type]||"";
    dialog.showModal();if(name)el("ckName").focus();
    if(type==="history")action(async n=>{
      const rows=locals().filter(m=>!m.game.started&&!m.table.resultPending).map(m=>[m.table,m.mode]);
      if(cfg.request){const r=await cfg.request("/history");rows.push(...r.tables.map(t=>[t,"online"]));}
      if(!current(n)||!dialog.open||prompt!==type)return;
      rows.sort((a,b)=>b[0].updated-a[0].updated);
      el("ckPast").replaceChildren(...rows.map(([t,m])=>listRow(t,m,true)));el("ckPrompt").textContent=rows.length?"":"No finished games yet.";
    });
  }
  el("ckForm").onsubmit=e=>{e.preventDefault();action(async n=>{
    const type=prompt,name=el("ckName").value.trim();
    const invited=multiSeat()?[name,...extraNames.filter(field=>!field.disabled).map(field=>field.value.trim())]:[name];
    if(type==="challenge"){
      if(isSpades?!invited.some(Boolean):invited.some(v=>!v))throw Error(isSpades?"Enter at least one friend's player name.":"Enter a player name for each opponent.");
      await cfg.request("",{opponents:invited.map(v=>v||null)});if(!current(n))return;
      dialog.close();await loadList();if(current(n))status("Challenge sent to "+invited.filter(Boolean).join(", ")+".");
    }else if(type==="computer"){const val=el("chSeat").value,seat=val==="either"?Number(Math.random()<.5):Number(val);
      if(multiSeat()){
        const count=Number(tableSize.value)-1;
        const names=Array.from({length:count},(_,i)=>count===1?cpuName():"Computer "+(i+1))
          .map(name=>name.toLowerCase()===cfg.name.toLowerCase()?name+" (CPU)":name);
        showBoard(localStart("cpu",names,0,diceTable()||wordTable()||ladder()||colorTable()?Number(el("chLevel").value):1),true);
      }else showBoard(localStart("cpu",cpuName(),fleetTable()?0:seat,Number(el("chLevel").value)));}
    else if(type==="shared"){
      if(invited.some(n=>!n))throw Error("Enter a name for each player.");
      if(diceTable()&&new Set([cfg.name,...invited].map(n=>n.normalize("NFKC").toLowerCase())).size!==invited.length+1)
        throw Error("Use a different name for each player.");
      showBoard(localStart("shared",invited));
    }
    else if(type==="quit"){
      const m=match;let result;
      if(online(m)){
        el("ckSubmit").disabled=el("ckClose").disabled=true;
        try{result=wrapped(await cfg.request("/"+m.table.id+"/quit",{}));}
        finally{el("ckSubmit").disabled=el("ckClose").disabled=false;}
      }else{
        result=readLocal(m.table.id);
        if(!result)throw Error("This saved game is no longer on this device.");
        // Never resign a different player if another tab passed the device to the next seat.
        if(result.game.started&&(m.mode!=="shared"||result.table.version===m.table.version)){
          R.quit(result.game,m.mode==="shared"?m.game.current:m.table.seat);saveLocal(result);
        }
      }
      if(current(n)){dialog.close();receive(result);}
    }
  });};
  el("ckClose").onclick=()=>dialog.close();
  dialog.addEventListener("cancel",e=>{if(el("ckClose").disabled)e.preventDefault();});
  el("ckShelf").onclick=()=>cfg.back();el("ckQr").onclick=()=>cfg.invite();
  el("ckChallenge").onclick=()=>ask("challenge");el("ckShared").onclick=()=>ask("shared");el("ckQuit").onclick=()=>ask("quit");
  el("ckHistory").onclick=()=>ask("history");
  const cpuName=()=>cfg.name==="Computer"?"Computer (CPU)":"Computer";
  if(el("hfSolo"))el("hfSolo").onclick=()=>{
    if(busy||!highFive())return;
    const active=locals().find(m=>m.mode==="solo"&&m.game.started);
    showBoard(active||localStart("solo",[]));
  };
  el("ckComputer").onclick=()=>{
    if(busy||!cfg)return;
    const active=locals().find(m=>m.mode==="cpu"&&m.game.started);
    if(isSpades){showBoard(active||localStart("cpu",R.lineup([cfg.name,null,null,null]).slice(1)),!active);return;}
    if((isChess||isFour||isBackgammon||multiSeat()||fleetTable())&&!active){ask("computer");return;}
    action(()=>showBoard(active||localStart("cpu",cpuName()),!active));
  };
  el("chFlip").onclick=()=>{if(!isChess||!match||promotion||busy)return;stopDrag();stopMotion();flipped=!flipped;paintBoard();};
  el("chDraw").onclick=()=>{if(isChess&&!motion&&myTurn()&&match.game.claimable)commitMove({type:"claim"});};
  function leaveBoard(toShelf){
    return action(async n=>{
      await seen(match);
      if(!current(n))return;
      if(toShelf){cfg.back();return;}
      remote=[];pending=[];showHub();
    });
  }
  el("ckBack").onclick=()=>leaveBoard(false);
  el("ckTableShelf")?.addEventListener("click",()=>leaveBoard(true));
  el("ckCancelMove").onclick=()=>{if(!busy&&!motion){pick=[];paintBoard();}};
  el("ckRematch").onclick=()=>action(async n=>{
    const m=match,others=opponents(m.table);await seen(m);if(!current(n))return;
    if(online(m)){
      const names=isSpades?[2,1,3].map(offset=>{
        const p=m.table.players[(m.table.seat+offset)%4];return p.cpu?null:p.name;
      }):others;
      await cfg.request("",{opponents:names});if(!current(n))return;remote=[];pending=[];showHub();status("Rematch challenge sent.");
    }
    else showBoard(localStart(m.mode,others,isChess||isFour||isBackgammon?1-m.table.seat:0,m.level),true);
  });
  function savedShelfTables(options) {
    try {return locals(options).filter(m=>m.game.started).map(({table,mode})=>({table,mode}));}
    catch {return [];} // Online turns are still available if device storage is blocked.
  }
  return {open,hide,shelfCount,savedShelfTables};
})();
