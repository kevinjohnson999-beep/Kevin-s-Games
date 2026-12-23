// Online accounts never use the device-only account or game-save stores.
const GamesClub = (() => {
  const el=id=>document.getElementById(id);
  let base="";
  try {
    if(window.KEVINS_GAMES_API) {
      const url=new URL(window.KEVINS_GAMES_API,location.href);
      if(url.protocol==="https:" || url.protocol==="http:" && ["127.0.0.1","localhost","[::1]"].includes(url.hostname)) base=url.href.replace(/\/?$/,"/");
    }
  } catch {}
  const storageKey="kevins-games-session:"+base;
  let deviceMode=!base, credentials=null, user=null, match=null, tables=[],timer=null,epoch=0,acting=false,resetToken="",tableVersion=0;
  let pendingResults=[];
  const params=new URL(location.href).searchParams;
  let linked=params.get("table");
  const keyForReview=id=>"kevins-games-review:"+base+":"+user?.name+":"+id;
  function storage(which,op,...args){try{return window[which][op](...args);}catch{return null;}}
  function forget(){
    for(const s of ["sessionStorage","localStorage"])storage(s,"removeItem",storageKey);
    credentials=null;
  }
  async function api(path,body,authenticated=true) {
    const headers={}; if(authenticated && credentials)headers.Authorization="Bearer "+credentials.token;
    if(body!==undefined) headers["Content-Type"]="application/json";
    let r,data;
    try {r=await fetch(base+path,{method:body===undefined?"GET":"POST",headers,
      body:body===undefined?undefined:JSON.stringify(body),cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",signal:globalThis.AbortSignal?.timeout?.(15000)});
      data=await r.json();
    } catch {throw Error("Can't reach Kevin's Games. Check your connection and try again.");}
    if(!r.ok)throw Object.assign(Error(data.error||"Please try again."),{status:r.status});
    return data;
  }
  function paintAuth() {
    el("forgotBtn").hidden=deviceMode||els.authMode.value==="signup";
    el("deviceModeBtn").hidden=!base;
    el("deviceModeBtn").textContent=deviceMode?"Use an online account":"Use a device account";
    el("accountScope").textContent=deviceMode?(base?"Device account · games stay here":"Device-only play · online accounts are not connected"):"";
  }
  function enter(u) {
    epoch++; user=u; document.body.classList.add("club-account");
    enterGameShelf(u); configureOnlineControls();
  }
  function end(clearStored=true) {
    epoch++; clearTimeout(timer); tables=[];pendingResults=[];user=null;
    if(match){leave();state.online.roomCode="";}
    if(clearStored)forget();else credentials=null;
    document.body.classList.remove("club-account"); el("shelfInvites").hidden=true;
    showAuth();configureOnlineControls();
  }
  async function signin() {
    if(els.authSubmitBtn.disabled)return;
    const generation=epoch;
    els.authSubmitBtn.disabled=true; el("deviceModeBtn").disabled=true; els.authMessage.textContent="";
    try {
      const remember=els.authRemember.checked, signup=els.authMode.value==="signup";
      const data=await api("auth/"+(signup?"signup":"login"),{name:els.authName.value,password:els.authPassword.value,
        email:signup?els.authEmail.value:undefined,remember},false);
      if(generation!==epoch)return;
      forget();credentials={token:data.token,expires:data.expires,persisted:remember};
      storage(remember?"localStorage":"sessionStorage","setItem",storageKey,JSON.stringify(credentials));
      enter(data.user);
    }catch(e){els.authMessage.textContent=e.message;}
    finally{els.authSubmitBtn.disabled=false;el("deviceModeBtn").disabled=false;}
  }
  async function signout() {
    const pending=api("logout",{}).catch(()=>null); end();
    if(!await pending && !user)els.authMessage.textContent="Signed out on this device. The service could not be reached.";
  }
  function resetScreen(token="") {
    resetToken=token;
    el("resetNameRow").hidden=!!token;el("resetPassRow").hidden=!token;
    el("resetName").required=!token;el("resetPassword").required=!!token;
    el("resetName").value=els.authName.value;el("resetPassword").value="";
    el("resetSubmit").hidden=false;el("resetSubmit").disabled=false;el("resetNotice").textContent="";
    el("resetSubmit").textContent=token?"Set new password":"Send reset link";
    el("resetDialog").showModal();
  }
  async function submitReset(e) {
    e.preventDefault();const button=el("resetSubmit"); if(button.disabled)return;
    button.disabled=true;
    try {
      if(resetToken){
        await api("auth/reset",{reset:resetToken,password:el("resetPassword").value},false);
        resetToken="";el("resetPassword").value="";el("resetDialog").close();end();
        els.authMessage.textContent="Password changed. Sign in with your new password.";
      }else{
        await api("auth/forgot",{name:el("resetName").value},false);
        el("resetNotice").textContent="If that player has a recovery email, a reset link will arrive shortly.";
        button.hidden=true;
      }
    }catch(err){el("resetNotice").textContent=err.message;}
    finally{button.disabled=false;}
  }
  function init() {
    el("forgotBtn").onclick=()=>resetScreen();
    el("resetForm").onsubmit=submitReset;el("resetClose").onclick=()=>el("resetDialog").close();
    el("resetDialog").addEventListener("close",()=>{resetToken="";el("resetPassword").value="";});
    el("shelfInvites").onclick=chooseDominoes;
    el("deviceModeBtn").onclick=()=>{deviceMode=!deviceMode;epoch++;showAuth();paintAuth();};
    document.addEventListener("visibilitychange",()=>{if(user&&!document.hidden)refresh();});
    window.addEventListener("online",()=>{if(user)refresh();});
    window.addEventListener("storage",e=>{if(user&&credentials?.persisted && (e.key===storageKey||e.key===null)){
      let saved;try{saved=JSON.parse(storage("localStorage","getItem",storageKey));}catch{}
      if(saved?.token!==credentials.token)end(false);
    }});
    paintAuth();
    if(deviceMode)return false;
    showAuth();
    const reset=new URLSearchParams(location.hash.slice(1)).get("reset");
    if(reset){
      history.replaceState(null,"",location.pathname+location.search);resetScreen(reset);return true;
    }
    try {
      const inTab=storage("sessionStorage","getItem",storageKey);
      credentials=JSON.parse(inTab||storage("localStorage","getItem",storageKey)||"null");
      if(credentials)credentials.persisted=!inTab;
    }catch{forget();}
    if(credentials?.expires>Date.now()) {
      const gen=epoch;
      api("me").then(r=>{if(gen===epoch&&!user)enter(r.user);}).catch(e=>{if(gen===epoch){if(e.status===401)forget();els.authMessage.textContent=e.message;}});
    } else forget();
    return true;
  }
  function setup() {
    const box=el("friendNames"), old=[...box.querySelectorAll("input")].map(n=>n.value);
    box.replaceChildren();box.hidden=!user||state.computerGame;
    el("challengeMessage").hidden=true;
    if(!user)return;
    els.newGameBtn.textContent=state.computerGame?"Start computer match":"Send challenge";
    if(box.hidden)return;
    for(let i=1;i<Number(els.playerCount.value);i++){
      const label=document.createElement("label"), input=document.createElement("input");
      label.textContent=Number(els.playerCount.value)===2?"Opponent's player name":"Opponent "+i;
      input.type="text";input.maxLength=32;input.autocomplete="off";input.value=old[i-1]||"";
      label.append(input);box.append(label);
    }
  }
  function timeLater() {
    clearTimeout(timer);
    if(user)timer=setTimeout(refresh,document.hidden?12000:match?(match.cpu?950:1800):4500);
  }
  let lookup=0;
  async function openLists(kinds=Object.keys(shelfGameNames)) {
    const lists={};
    const replies=await Promise.allSettled(kinds.map(k=>api((k==="dominoes"?"":k+"/")+"tables/open")));
    const denied=replies.find(r=>r.status==="rejected"&&r.reason.status===401);
    if(denied)throw denied.reason;
    let dominoes;
    replies.forEach((r,i)=>{
      if(r.status!=="fulfilled")return;
      const kind=kinds[i];lists[kind]=r.value.tables;
      if(kind==="dominoes")dominoes=r.value;
    });
    return {lists,dominoes,unavailable:replies.some(r=>r.status==="rejected")};
  }
  async function refresh() {
    if(!user)return;
    const n=++lookup,gen=epoch,id=match?.id,visit=shelfVisible()?hubVisit:null;
    clearTimeout(timer);
    try {
      let result;
      if(visit!==null && !id){
        const batch=await openLists();
        if(n!==lookup||gen!==epoch||visit!==hubVisit||!shelfVisible())return;
        for(const [kind,rows] of Object.entries(batch.lists))if(kind!=="dominoes")
          globalThis.CheckersUI?.shelfCount(rows.filter(t=>t.reply==="pending"&&t.status==="pending").length,kind);
        result=batch.dominoes;updateOnlineShelf(batch.lists,batch.unavailable);
        if(!result)return;
      }else result=await api(id?"tables/"+id:"tables/open");
      if(n!==lookup||gen!==epoch||id!==match?.id)return;
      if(id) {
        if(result.table.version>tableVersion && !acting)apply(result,true);
        else if(result.table.version===tableVersion && match.resultPending && !result.table.resultPending)match.resultPending=false;
      }
      else {
        const results=result.pendingResults||[];
        const changed=JSON.stringify(tables)!==JSON.stringify(result.tables)||JSON.stringify(pendingResults)!==JSON.stringify(results);
        tables=result.tables;pendingResults=results;
        if(changed)dashboard();
        if(linked){const t=tables.find(t=>t.id===linked);linked=null;if(t){chooseDominoes();if(t.status==="playing")await open(t.id);}}
        if(els.hubStatus.dataset.connection){els.hubStatus.textContent="";delete els.hubStatus.dataset.connection;}
      }
    }catch(e){if(n!==lookup||gen!==epoch)return;
      if(e.status===401){end();els.authMessage.textContent=e.message;return;}
      if(visit===hubVisit && shelfVisible())updateOnlineShelf({},true);
      if(id)setOnlineStatus("Reconnecting");else{els.hubStatus.dataset.connection="offline";els.hubStatus.textContent=e.message;}
    }finally{if(n===lookup&&gen===epoch)timeLater();}
  }
  function actionButton(label,fn){
    const b=document.createElement("button");b.type="button";b.className="secondary-btn";b.textContent=label;b.onclick=fn;return b;
  }
  function dashboard() {
    if(!user)return;
    const list=els.openGamesList, invites=tables.filter(t=>t.reply==="pending"&&t.status==="pending");
    el("shelfInvites").hidden=!invites.length;el("shelfInvites").textContent="Challenges ("+invites.length+")";
    const focus=list.contains(document.activeElement)?document.activeElement.dataset.focus:null;
    offerPendingResults(pendingResults,(t,visit)=>open(t.id,null,visit));
    list.replaceChildren();els.continueGameBtn.classList.add("hidden");
    if(!tables.length){const row=document.createElement("p");row.textContent=`No open ${shelfGameNames.dominoes} games.`;list.append(row);return;}
    for(const t of [...invites,...tables.filter(t=>!invites.includes(t))]){
      const names=t.players.filter((p,i)=>i!==t.seat).map(p=>p.name).join(", ");
      if(t.status==="pending"){
        const row=document.createElement("div");row.className="invite-row";
        const title=document.createElement("strong"),detail=document.createElement("span");
        title.textContent=t.reply==="pending"?"Challenge from "+t.players[0].name:"Waiting for "+t.players.filter(p=>p.reply==="pending").map(p=>p.name).join(", ");
        detail.textContent=names+" · First to "+t.target;row.append(title,detail);
        if(t.reply==="pending"){
          const actions=document.createElement("div");actions.className="dialog-actions";
          for(const [label,accept] of [["Accept",true],["Decline",false]]){
            const b=actionButton(label,()=>reply(t.id,accept,b));b.dataset.focus=t.id+label;actions.append(b);
          }
          row.append(actions);
        }
        list.append(row);continue;
      }
      const b=document.createElement("button"),name=document.createElement("strong"),turn=document.createElement("small"),detail=document.createElement("span");
      b.type="button";b.className="open-game"+(t.status==="playing" && t.seat===t.current?" my-turn":"");b.dataset.focus=t.id;b.onclick=()=>open(t.id);
      name.textContent=names;turn.className="turn-label";turn.textContent=t.roundPending?"Round recap":t.current===t.seat?"Your turn":"Waiting for "+t.players[t.current].name;
      detail.textContent="Round "+(t.roundPending?t.round-1:t.round)+" · First to "+t.target+(t.turnDeadline?" · Due "+formatDeadline(t.turnDeadline):"");b.append(name,turn,detail);list.append(b);
    }
    if(focus)[...list.querySelectorAll("button")].find(b=>b.dataset.focus===focus)?.focus({preventScroll:true});
  }
  async function reply(id,accept,button) {
    const gen=epoch;button.disabled=true;
    try{const r=await api("tables/"+id+"/reply",{accept});if(gen!==epoch)return;
      if(accept&&r.game){apply(r);timeLater();}else{await refresh();els.hubStatus.textContent=accept?"Accepted. Waiting for the other players.":"Challenge declined.";}
    }catch(e){if(gen===epoch)els.hubStatus.textContent=e.message;}finally{button.disabled=false;}
  }
  async function create(replay) {
    const button=replay?els.rematchBtn:els.newGameBtn;if(button.disabled)return;button.disabled=true;
    const gen=epoch;
    const cpu=replay?match.cpu:state.computerGame;
    const n=replay?match.players.length:Number(els.playerCount.value);
    const opponents=replay?match.players.filter((p,i)=>i!==match.seat).map(p=>p.name):[...el("friendNames").querySelectorAll("input")].map(n=>n.value.trim());
    try{
      if(!cpu && opponents.some(n=>!n))throw Error("Enter a player name for each opponent.");
      const r=await api("tables",{target:replay?match.target:Number(els.targetScore.value),...(cpu?{computerCount:n-1}:{opponents})});
      if(gen!==epoch)return;
      if(replay){closeResultDialog();clearTable();}
      if(r.game){apply(r);timeLater();}
      else{resetToSetup();els.hubStatus.textContent="Challenge sent.";await refresh();}
    }catch(e){if(gen===epoch){const box=replay?els.resultRound:el("challengeMessage");box.hidden=false;box.textContent=e.message;}}
    finally{button.disabled=false;}
  }
  async function open(id,previous=null,visit=null){
    const gen=epoch,fromShelf=shelfVisible()?hubVisit:null;
    try{const r=await api("tables/"+id);if(gen!==epoch||!user||previous!==null&&(!els.gameHistoryDialog.open||previous!==historyRequest))return;
      if(fromShelf!==null){
        if(fromShelf!==hubVisit||!shelfVisible())return;
        if(!isShelfTurn(r.table)){els.lobbyNotice.textContent="This game is no longer waiting for your turn.";await refresh();return;}
      }
      if(visit!==null && (!canOfferResult(visit)||!r.table.resultPending))return;
      if(previous!==null)els.gameHistoryDialog.close();
      if(r.game){apply(r);timeLater();}else await refresh();
    }catch(e){if(gen===epoch && (fromShelf===null||fromShelf===hubVisit))
      (fromShelf!==null?els.lobbyNotice:previous===null?els.hubStatus:els.gameHistoryStatus).textContent=e.message;}
  }
  async function computer() {
    const gen=epoch;
    try{const result=await api("tables/open");if(gen!==epoch)return;tables=result.tables;pendingResults=result.pendingResults||[];
      if(pendingResults.length){chooseDominoes();return;}
      const t=tables.find(t=>t.cpu&&t.status==="playing");if(t)await open(t.id);else showNewGameSetup(true);
    }catch(e){if(gen===epoch){els.lobbyNotice.textContent=e.message;els.hubStatus.textContent=e.message;}}
  }
  function apply(r,live=false,origin=null) {
    if(r.table.status==="finished"||r.table.status==="quit")tables=tables.filter(t=>t.id!==r.table.id);
    if(!live){stopHubUpdates();stopTableTimers();setComputerMode(false);closeResultDialog();reviewedResultId=null;epoch++;}
    match=r.table;tableVersion=match.version;state.online.roomCode=match.id;
    const g=r.game;
    const priorRack=live?state.players[match.seat]?.hand:null, next=g.players[match.seat].hand;
    // Keep the rack and its scroll position while another player moves.
    if(priorRack && priorRack.length===next.length&&priorRack.every((t,i)=>t.id===next[i].id))g.players[match.seat].hand=priorRack;
    const projected={...g,turnDeadline:match.turnDeadline,roomCode:match.cpu?"Computer table":"Friends table",
      players:g.players.map(p=>({...p,hand:p.hand||Array(p.count).fill({})})),boneyard:Array(g.stockCount).fill({})};
    applyRemoteGame(projected,live,origin);configureOnlineControls();
  }
  async function move(body,origin=null){
    if(!match||acting)return;
    const gen=epoch,id=match.id,previousResult=body.type==="next"?state.roundResult?.id:null;acting=true;
    const source=(body.type==="play"||body.type==="pass")&&match.seat===match.current?dominoOfferSource():null;
    try{const r=await api("tables/"+id+"/action",{...body,version:tableVersion});
      if(gen===epoch&&match?.id===id&&r.table.version>=tableVersion){
        if(previousResult){reviewedResultId=previousResult;storage("localStorage","setItem",keyForReview(id),previousResult);}
        apply(r,true,origin);
        if(source)offerNextTurn(source,dominoOfferDelay());
      }
    }catch(e){if(gen===epoch)els.statusTitle.textContent=e.message;}
    finally{if(gen===epoch){acting=false;refresh();}}
  }
  async function quit() {
    if(!match||match.status!=="playing")throw Error("This game is no longer in play.");
    if(acting)throw Error("Your last move is still being saved. Try again in a moment.");
    const gen=epoch,id=match.id;acting=true;
    try {
      const result=await api("tables/"+id+"/quit",{});
      if(gen===epoch && match?.id===id)apply(result,true);
    } finally {
      if(gen===epoch){acting=false;refresh();}
    }
  }
  function leave() {epoch++;lookup++;match=null;tableVersion=0;acting=false;clearTimeout(timer);if(user)timeLater();}
  async function acknowledgeResult() {
    const id=match.id,gen=epoch;
    if(match.resultPending)await api("tables/"+id+"/seen",{});
    if(gen!==epoch || match?.id!==id)return false;
    match.resultPending=false;pendingResults=pendingResults.filter(t=>t.id!==id);
    return true;
  }
  const boardApi=kind=>async (path,body)=>{
      if(!user)throw Error("Sign in to play online.");
      const gen=epoch;
      try{return await api(kind+"/tables"+path,body);}
      catch(e){if(e.status===401&&gen===epoch){end();els.authMessage.textContent=e.message;}throw e;}
  };
  return {get enabled(){return !deviceMode;},get user(){return user;},get match(){return match;},init,signin,signout,paintAuth,
    checkers:boardApi("checkers"),chess:boardApi("chess"),connectfour:boardApi("connectfour"),ginrummy:boardApi("ginrummy"),backgammon:boardApi("backgammon"),rummy500:boardApi("rummy500"),midnight:boardApi("midnight"),
    spades:boardApi("spades"),farkle:boardApi("farkle"),wordweave:boardApi("wordweave"),highfive:boardApi("highfive"),
    wildladder:boardApi("wildladder"),fleethunt:boardApi("fleethunt"),colorswitch:boardApi("colorswitch"),
    dashboard,refresh,openLists,setup,create,computer,move,quit,leave,acknowledgeResult,
    history:()=>api("tables/history").then(r=>r.tables),openTable:open,
    reviewed(){return match?storage("localStorage","getItem",keyForReview(match.id)):null;},
    review(id){if(match)storage("localStorage","setItem",keyForReview(match.id),id);}};
})();
