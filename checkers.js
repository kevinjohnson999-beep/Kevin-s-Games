globalThis.CheckersUI=(()=>{
  const el=id=>document.getElementById(id), R=CheckersRules, limit=72*60*60*1000;
  const hub=el("ckHub"), table=el("ckTable"), dialog=el("ckDialog"), board=el("ckBoard");
  const date=new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
  let cfg=null,match=null,pick=[],remote=[],pending=[],timer=null,epoch=0,read=0,busy=false,listKey="",prompt="";
  const current=n=>n===epoch && !!cfg;
  const online=m=>m.mode==="online";
  const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
  const button=(label,fn,cls="secondary-btn")=>{const b=node("button",label,cls);b.type="button";b.onclick=fn;return b;};
  const prefix=()=>"kevins-games-checkers:"+JSON.stringify([cfg.request?"online":"device",cfg.name.normalize("NFKC").toLowerCase()])+":";
  const write=m=>localStorage.setItem(prefix()+m.table.id,JSON.stringify(m));
  function readLocal(id) {
    const raw=localStorage.getItem(prefix()+id);
    if(!raw)return null;
    const m=JSON.parse(raw),t=m.table;
    if(!m.game||!t||!["cpu","shared"].includes(m.mode))return null;
    if(R.forfeitOverdueTurn(m.game,t.turnDeadline,Date.now())){
      t.status="finished";t.resultPending=true;t.updated=t.turnDeadline;t.turnDeadline=null;t.version++;write(m);
    }
    return m;
  }
  function locals() {
    const entries=[],p=prefix();
    for(let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i);if(!k?.startsWith(p))continue;
      try{const m=readLocal(k.slice(p.length));if(m)entries.push(m);}catch{/* Ignore an unreadable individual record. */}
    }
    return entries.sort((a,b)=>b.table.updated-a.table.updated);
  }
  function localStart(mode,other) {
    const id=globalThis.crypto?.randomUUID?.()||"local-"+Date.now()+"-"+Math.random().toString(36).slice(2);
    const g=R.newGame([cfg.name,other]),now=Date.now();
    const m={mode,game:g,table:{id,seat:0,current:0,version:1,status:"playing",players:g.players.map(p=>({name:p.name})),
      updated:now,turnDeadline:now+limit,resultPending:false}};
    write(m);return m;
  }
  function saveLocal(m) {
    const t=m.table,g=m.game;t.current=g.current;t.updated=Date.now();t.version++;
    t.status=g.started?"playing":g.quitBy?"quit":"finished";t.resultPending=!g.started;
    t.turnDeadline=g.started && (m.mode!=="cpu"||g.current===0)?t.updated+limit:null;write(m);
  }
  const wrapped=r=>({...r,mode:"online"});
  function clearView() {
    clearTimeout(timer);timer=null;epoch++;read++;busy=false;pick=[];match=null;listKey="";
    if(dialog.open)dialog.close();
    hub.classList.add("hidden");table.classList.add("hidden");
  }
  function hide() {
    clearView();cfg=null;remote=[];pending=[];
    board.replaceChildren();el("ckPlayers").replaceChildren();el("ckGames").replaceChildren();el("ckPast").replaceChildren();
    el("ckMoves").replaceChildren();el("ckName").value="";shelfCount(0);
  }
  function shelfCount(n){el("ckShelfNote").textContent=n?(n===1?"1 new challenge":n+" new challenges"):"Two players";}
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
    timer=setTimeout(tick,document.hidden?12000:match?.mode==="cpu"&&match.game.current===1&&match.game.started?540:match?2200:4500);
  }
  async function tick() {
    const n=epoch;if(!cfg)return;
    try{
      if(busy||document.hidden)return;
      if(!match){await loadList();return;}
      const id=match.table.id;
      if(online(match)){
        const seq=++read,r=await cfg.request("/"+id);
        if(current(n)&&seq===read&&!busy&&r.table.version>match.table.version){match=wrapped(r);pick=[];status("");paintBoard();}
      }else{
        const m=readLocal(id);
        if(!m)throw Error("This saved game is no longer on this device.");
        if(m.table.version!==match.table.version){match=m;pick=[];paintBoard();}
        if(m.mode==="cpu"&&m.game.started&&m.game.current===1){
          await action(async stamp=>{
            const move=await R.botMove(m.game);
            if(!current(stamp))return;
            const latest=readLocal(id);
            if(latest?.table.version!==m.table.version)return;
            R.act(latest.game,1,move);saveLocal(latest);match=latest;pick=[];status("");
          });
        }
      }
    }catch(e){if(current(n))status(e.message);}finally{if(current(n))schedule();}
  }
  document.addEventListener("visibilitychange",()=>{if(cfg&&!document.hidden)tick();});
  window.addEventListener("storage",e=>{if(cfg&&e.key?.startsWith(prefix()))tick();});
  function showHub() {
    clearView();hub.classList.remove("hidden");el("ckChallenge").hidden=!cfg.request;
    el("ckHubStatus").textContent="";loadList();schedule();
  }
  function open(options){hide();cfg=options;showHub();}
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
  function showBoard(m) {
    clearView();match=m;table.classList.remove("hidden");el("ckLog").open=false;
    status("");paintBoard();schedule();
  }
  async function openTable(id,mode,n) {
    const m=mode==="online"?wrapped(await cfg.request("/"+id)):readLocal(id);
    if(!current(n))return;
    if(!m?.game)throw Error("This match is not ready to play.");
    showBoard(m);
  }
  const opponent=t=>t.players[1-t.seat].name;
  const summary=m=>m.mode==="cpu"?"Computer · This device":m.mode==="shared"?"Two players · This device":"Online match";
  function listRow(t,mode,review=false) {
    if(t.status==="pending"){
      const row=node("div",null,"invite-row");
      row.append(node("strong",t.reply==="pending"?"Challenge from "+opponent(t):"Waiting for "+opponent(t)));
      if(t.reply==="pending"){
        const actions=node("div",null,"dialog-actions");
        for(const [label,accept] of [["Accept",true],["Decline",false]])actions.append(button(label,()=>action(async n=>{
          const r=await cfg.request("/"+t.id+"/reply",{accept});if(!current(n))return;
          if(accept)showBoard(wrapped(r));else await loadList();
        })));
        row.append(actions);
      }
      return row;
    }
    const mine=mode==="shared"||t.seat===t.current;
    const b=button("",()=>action(n=>openTable(t.id,mode,n)),"open-game"+(mine&&!review?" my-turn":""));
    const turn=review?"View result":mode==="shared"?t.players[t.current].name+"'s turn":mine?"Your turn":"Their turn";
    const due=!review&&t.turnDeadline?" · Due "+date.format(t.turnDeadline):"";
    b.append(node("strong",opponent(t)),node("small",turn,"turn-label"),node("span",summary({mode})+due));return b;
  }
  function paintList() {
    const local=locals(),rows=[...pending.map(t=>[t,"online",true]),...local.filter(m=>m.table.resultPending).map(m=>[m.table,m.mode,true]),
      ...remote.map(t=>[t,"online",false]),...local.filter(m=>m.game.started).map(m=>[m.table,m.mode,false])];
    const key=JSON.stringify(rows);
    if(listKey===key)return;listKey=key;
    el("ckGames").replaceChildren(...(rows.length?rows.map(args=>listRow(...args)):[node("p","No open Checkers games.","hub-status")]));
  }
  const rank=s=>Math.floor(s/4),file=s=>s%4*2+(1-rank(s)%2);
  const mid=(from,to)=>((rank(from)+rank(to))/2)*4+Math.floor((file(from)+file(to))/4);
  const tail=a=>a[a.length-1];
  const follows=(path,part)=>part.every((s,i)=>s===path[i]);
  let paths=[],next=[];
  function piece(p) {
    const disk=node("span",null,"ck-piece"+(p.seat?" ivory":""));disk.setAttribute("aria-hidden","true");
    if(p.king)disk.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 6l5 4 4-7 4 7 5-4-3 12H6zM6 20h12v2H6z"/></svg>';
    return disk;
  }
  function myTurn(){return match?.game.started && (match.mode==="shared"||match.game.current===match.table.seat);}
  function outcome(m) {
    const {winner,reason}=m.game.roundResult||{};
    if(winner==null)return reason==="repetition"?"Draw by repetition":"Draw by no progress";
    return m.game.players[winner].name+" won"+(reason==="timeout"?" on time":reason==="resigned"?" by resignation":"");
  }
  function paintBoard() {
    if(!match)return;
    const g=match.game,t=match.table,{pieces,paths:legal}=R.inspect(g);paths=legal;
    if(!paths.some(p=>follows(p,pick)))pick=[];
    const sources=new Set(paths.map(p=>p[0]));
    next=pick.length?[...new Set(paths.filter(p=>follows(p,pick)).map(p=>p[pick.length]).filter(Number.isInteger))]:[];
    el("ckPlayers").replaceChildren(...g.players.map((p,i)=>{
      const row=node("div",null,"ck-player"+(g.started&&g.current===i?" active":""));
      const count=pieces.filter(x=>x?.seat===i).length;
      row.append(node("i",null,"ck-color"+(i?" ivory":"")),node("strong",p.name),node("small",(i?"Ivory":"Red")+" · "+count+(count===1?" piece":" pieces")));return row;
    }));
    const jumped=pick.length>1,forced=paths.length&&Math.abs(rank(paths[0][0])-rank(paths[0][1]))===2;
    el("ckTurn").textContent=!g.started?outcome(match):jumped?"Continue jumping":
      (match.mode!=="shared"&&myTurn()?"Your turn":g.players[g.current].name+"'s turn")+(forced?" · Jump required":"");
    el("ckDue").hidden=!g.started||!t.turnDeadline;
    el("ckDue").textContent=el("ckDue").hidden?"":"Turn due "+date.format(t.turnDeadline);
    el("ckCancelMove").hidden=!pick.length;el("ckQuit").hidden=!g.started;el("ckRematch").hidden=g.started;
    if(jumped){
      const moving=pieces[pick[0]];pieces[pick[0]]=null;
      for(let i=1;i<pick.length;i++)pieces[mid(pick[i-1],pick[i])]=null;
      pieces[tail(pick)]=moving;
    }
    const last=tail(g.moves)?.path||[],cells=[],focused=board.contains(document.activeElement)?document.activeElement.dataset.square:null;
    for(let k=0;k<64;k++){
      const xy=t.seat===1?k:63-k, y=Math.floor(xy/8),x=xy%8;
      if((x+y)%2===0){cells.push(node("div",null,"ck-light"));continue;}
      const s=y*4+Math.floor(x/2),p=pieces[s],dest=next.includes(s);
      const b=button("",()=>tap(s),"ck-square"+(dest?" destination":"")+(tail(pick)===s?" picked":"")
        +(!pick.length&&(s===last[0]||s===tail(last))?" last":""));
      b.dataset.square=s;b.disabled=busy||!myTurn()||!(dest||(!jumped&&sources.has(s)));
      b.setAttribute("aria-label",R.squareLabel(s)+", "+(p?(p.seat?"Ivory":"Red")+(p.king?" king":" piece"):"empty")+(dest?", legal landing":""));
      if(p)b.append(piece(p));cells.push(b);
    }
    board.replaceChildren(...cells);
    if(focused!=null)(board.querySelector('[data-square="'+focused+'"]:not(:disabled)')||board.querySelector(".destination")||board.querySelector("button:enabled"))?.focus({preventScroll:true});
    const log=el("ckMoves");log.replaceChildren(...g.moves.slice().reverse().map(m=>node("li",g.players[m.seat].name+" · "+m.path.map(s=>s+1).join(m.captures?"x":"-")+(m.crowned?" · King":""))));
    if(!g.moves.length)log.append(node("li","No moves yet."));
  }
  function tap(s) {
    if(!myTurn()||busy)return;
    if(next.includes(s)){
      const attempt=[...pick,s],complete=paths.some(p=>p.length===attempt.length&&follows(p,attempt));
      if(complete){
        const m=match;pick=[];status("");
        action(async n=>{
          const move={type:"move",path:attempt};let result;
          if(online(m))result=wrapped(await cfg.request("/"+m.table.id+"/action",{...move,version:m.table.version}));
          else {result=readLocal(m.table.id);if(result.table.version!==m.table.version)throw Error("The board has changed. Select your piece again.");
            R.act(result.game,result.game.current,move);saveLocal(result);}
          if(current(n))match=result;
        });
      }else{pick=attempt;paintBoard();}
    }else if(pick.length<=1&&paths.some(p=>p[0]===s)){pick=pick[0]===s?[]:[s];paintBoard();}
  }
  async function seen(m) {
    if(!m.table.resultPending)return;
    if(online(m))await cfg.request("/"+m.table.id+"/seen",{});
    else{const latest=readLocal(m.table.id);latest.table.resultPending=false;write(latest);}
    m.table.resultPending=false;
  }
  function ask(type) {
    prompt=type;const name=type==="challenge"||type==="shared";
    el("ckNameLabel").hidden=!name;el("ckName").required=name;el("ckName").value=type==="shared"?"Player 2":"";
    el("ckNameCaption").textContent=type==="shared"?"Second player's name":"Opponent's player name";
    el("ckError").textContent="";el("ckPast").replaceChildren();
    el("ckDialogTitle").textContent={challenge:"Challenge a friend",shared:"Play on one device",quit:"Resign this game?",history:"Checkers game history"}[type];
    el("ckPrompt").textContent=type==="quit"?(match.mode==="shared"?match.game.players[match.game.current].name+" will resign.":"Your opponent will win this game."):"";
    el("ckClose").textContent=type==="history"?"Done":"Cancel";el("ckSubmit").hidden=type==="history";
    el("ckSubmit").textContent={challenge:"Send challenge",shared:"Start game",quit:"Resign game"}[type]||"";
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
    if(type==="challenge"){
      await cfg.request("",{opponents:[name]});if(!current(n))return;
      dialog.close();await loadList();if(current(n))status("Challenge sent to "+name+".");
    }else if(type==="shared"){if(!name)throw Error("Enter the second player's name.");showBoard(localStart("shared",name));}
    else if(type==="quit"){
      const m=match;let result;
      if(online(m))result=wrapped(await cfg.request("/"+m.table.id+"/quit",{}));
      else {result=readLocal(m.table.id);if(result.game.started){R.quit(result.game,m.mode==="shared"?result.game.current:0);saveLocal(result);}}
      if(current(n)){dialog.close();showBoard(result);}
    }
  });};
  el("ckClose").onclick=()=>dialog.close();
  el("ckShelf").onclick=()=>cfg.back();el("ckQr").onclick=()=>cfg.invite();
  el("ckChallenge").onclick=()=>ask("challenge");el("ckShared").onclick=()=>ask("shared");el("ckQuit").onclick=()=>ask("quit");
  el("ckHistory").onclick=()=>ask("history");
  el("ckComputer").onclick=()=>action(()=>showBoard(locals().find(m=>m.mode==="cpu"&&m.game.started)||localStart("cpu",cfg.name==="Computer"?"Computer (CPU)":"Computer")));
  el("ckBack").onclick=()=>action(async n=>{await seen(match);if(current(n)){remote=[];pending=[];showHub();}});
  el("ckCancelMove").onclick=()=>{pick=[];paintBoard();};
  el("ckRematch").onclick=()=>action(async n=>{
    const m=match,other=opponent(m.table);await seen(m);if(!current(n))return;
    if(online(m)){await cfg.request("",{opponents:[other]});if(!current(n))return;remote=[];pending=[];showHub();status("Rematch challenge sent.");}
    else showBoard(localStart(m.mode,other));
  });
  return {open,hide,shelfCount};
})();
