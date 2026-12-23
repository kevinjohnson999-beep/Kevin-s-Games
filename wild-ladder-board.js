globalThis.WildLadderBoard=(()=>{
  "use strict";
  const R=WildLadderRules,C=PlayingCards;
  const ranks=["","A","2","3","4","5","6","7","8","9","10","J","Q","K"];
  const rankNames=["","Aces","Twos","Threes","Fours","Fives","Sixes","Sevens","Eights","Nines","Tens","Jacks","Queens","Kings"];
  const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const byRank=(a,b)=>R.rank(a)-R.rank(b)||a-b;
  const node=(tag,cls,text)=>{
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!=null)e.textContent=text;
    return e;
  };
  const name=(e,label)=>e.setAttribute("aria-label",label);
  function button(key,cls,text,click){
    const b=node("button",cls,text);
    b.type="button";b.dataset.wl=key;b.onclick=click;
    return b;
  }
  const mine=s=>s.v.started&&!s.v.roundPending&&s.seat===s.v.current;
  const canDiscard=(s,id)=>mine(s)&&s.v.phase==="discard"&&id!==s.v.blocked;
  const wild=(v,id)=>R.rank(id)===v.wild;
  const cardName=(v,id)=>C.name(id)+(wild(v,id)?", wild":"");
  function face(v,id){
    const card=C.face(id);
    if(wild(v,id)){
      card.classList.add("wl-wild");
      card.append(node("b","wl-star","\u2726"));
    }
    return card;
  }
  function moveLabel(m,v){
    const player=v.players[m.seat].name;
    const prefix="Hand "+m.round+" \u00b7 ";
    if(m.type==="settle")return prefix+m.scores.map((n,i)=>v.players[i].name+" +"+n).join(", ");
    const action={
      "draw-stock":"drew from stock", take:"took "+(m.card!=null?C.name(m.card):""),
      discard:"discarded "+(m.card!=null?C.name(m.card):"")+(m.out?" and went out":""),
      choose:"chose "+rankNames[m.rank]+" as wild", resigned:"resigned", timeout:"timed out"
    };
    return prefix+player+" "+action[m.type];
  }
  let live=null;
  function send(s,action){
    if(s!==live||s.opts.busy||s.sent)return;
    s.sent=true;
    s.opts.submit(action);
  }
  function reset(){
    if(!live)return;
    cancelDrag(live);live.root.remove();live=null;
  }
  function status(s){
    const {v}=s,who=v.players[v.current].name;
    if(!v.started){
      const {winners,rows}=v.roundResult;
      const names=winners.map(i=>v.players[i].name).join(" & ");
      return names+(winners.length>1?" share the win":" wins")+(rows?" with "+rows[winners[0]].total:"");
    }
    if(v.roundPending)return "Hand "+v.round+" complete";
    if(v.phase==="choose")return mine(s)?"Choose the wild rank":who+" chooses the wild";
    if(!mine(s))return who+"'s turn";
    if(v.phase==="draw")return v.out!==null?"Last turn: draw":"Your turn to draw";
    return v.out!==null?"Last discard":"Choose a discard";
  }
  function header(s){
    const {v}=s,banner=node("header",v.started?"wl-head":"wl-head wl-finished"),info=node("div","wl-status");
    const progress=node("div","wl-progress");
    progress.append(node("span",null,v.started?"Hand "+v.round+" of "+R.rounds:"Game over"));
    for(let i=1;i<=R.rounds;i++)progress.append(node("i",i<=v.round?"on":""));
    const title=node("h2",null,status(s));title.title=title.textContent;
    info.setAttribute("role","status");info.append(progress,title);
    const badge=node("div","wl-badge");
    badge.append(node("span",null,"Wild"),node("strong",null,ranks[v.wild]||"?"));
    if(v.wild)name(badge,rankNames[v.wild]+" are wild");
    banner.append(info,badge);s.body.append(banner);
  }
  function choices(s){
    const box=node("div","wl-choices");
    for(const rank of s.v.offers){
      const b=button("choose","wl-choice",null,()=>send(s,{type:"choose",rank}));
      b.append(node("b",null,ranks[rank]),node("span",null,rankNames[rank]));
      b.disabled=!mine(s);box.append(b);
    }
    s.body.append(box);
  }
  function piles(s){
    const {v}=s,area=node("section","wl-center");
    const draw=mine(s)&&v.phase==="draw";
    for(const stock of [true,false]){
      const type=stock?"draw-stock":"take";
      const b=button(type,"wl-pile",null,()=>send(s,{type}));
      const art=stock?C.back():v.top===null?node("span","sol-slot"):face(v,v.top);
      b.append(art,node("span",null,stock?"Stock "+v.stockCount:"Discard"));
      name(b,stock?"Draw from stock, "+v.stockCount+" left":v.top===null?"Empty discard pile":"Take "+cardName(v,v.top));
      b.disabled=!draw||(!stock&&v.top===null);
      if(!b.disabled)b.dataset.drag=type;
      area.append(b);
      if(stock)s.stock=b;else s.waste=b;
    }
    s.metric=node("div","wl-metric");
    s.metric.setAttribute("aria-live","polite");
    area.append(s.metric);s.body.append(area);
  }
  function sortHand(s){
    const {hand,wild}=s.v;
    const mode=s.opts.handSort.value;
    if(mode==="manual"){
      const kept=s.order.filter(c=>hand.includes(c));
      s.order=kept.concat(hand.filter(c=>!kept.includes(c)));
    }else if(mode==="meld"&&wild){
      const {melds,loose}=R.arrange(hand,wild);
      s.order=melds.flatMap(m=>m.cards).concat(loose.sort(byRank));
    }else s.order=hand.slice().sort(mode==="suit"?(a,b)=>a-b:byRank);
  }
  function paintPreview(s){
    const {v,selected}=s;
    if(!v.wild)return;
    const rest=v.hand.filter(c=>c!==selected);
    const {melds,loose,penalty}=R.arrange(rest,v.wild);
    s.metric.replaceChildren(node("span",null,selected===null?"Loose points":"After discard"),
      node("strong",null,String(penalty)),node("small",null,melds.length===1?"1 group":melds.length+" groups"));
    for(const b of s.rack.children){
      const id=Number(b.dataset.card),idx=melds.findIndex(m=>m.cards.includes(id));
      const group=idx===-1?null:melds[idx];
      const note=selected===id?"Drop":group?(group.kind==="run"?"Run":"Set")+(melds.length>1?" "+(idx+1):""):
        id===v.blocked?"Keep":"+"+(wild(v,id)?15:Math.min(10,R.rank(id)));
      b.lastChild.textContent=note;
      b.dataset.group=idx;
      b.setAttribute("aria-pressed",String(selected===id));
      name(b,cardName(v,id)+", "+note+(id===v.blocked&&group?", keep":""));
    }
    if(s.commit){
      s.commit.disabled=selected===null;
      s.commit.textContent=selected===null?"Discard":loose.length===0&&v.out===null?"Go out":"Discard "+ranks[R.rank(selected)]+C.signs[Math.floor(selected/13)];
    }
  }
  function paintRack(s){
    s.rack.replaceChildren();
    for(const c of s.order){
      const b=button("card","wl-card",null,()=>{
        if(!canDiscard(s,c))return;
        s.selected=s.selected===c?null:c;paintPreview(s);
      });
      b.dataset.card=c;b.dataset.drag="card";
      b.append(face(s.v,c),node("span","wl-tag"));
      name(b,cardName(s.v,c));
      b.onkeydown=e=>{
        if(!e.altKey||!["ArrowLeft","ArrowRight"].includes(e.key))return;
        e.preventDefault();
        const other=s.order[s.order.indexOf(c)+(e.key==="ArrowLeft"?-1:1)];
        if(other!=null){reorder(s,c,other);s.rack.querySelector('[data-card="'+c+'"]').focus();}
      };
      s.rack.append(b);
    }
    paintPreview(s);
  }
  function hand(s){
    const section=node("section","wl-hand"),head=node("div","wl-hand-head");
    s.sort=node("select");name(s.sort,"Organize hand");
    for(const [value,label] of [["meld","Best hand"],["rank","Rank"],["suit","Suit"],["manual","My order"]]){
      const opt=node("option",null,label);opt.value=value;s.sort.append(opt);
    }
    s.sort.value=s.opts.handSort.value;
    s.sort.onchange=()=>{s.opts.handSort.value=s.sort.value;sortHand(s);paintRack(s);};
    head.append(node("h3",null,"Your hand"),s.sort);
    s.rack=node("div","wl-rack");
    section.append(head,s.rack);
    s.commit=null;
    if(mine(s)&&s.v.phase==="discard"){
      s.commit=button("discard","r500-command r500-primary wl-commit","Discard",()=>send(s,{type:"discard",card:s.selected}));
      section.append(s.commit);
    }
    sortHand(s);paintRack(s);s.body.append(section);
  }
  function reorder(s,c,target){
    const dest=s.order.indexOf(target);
    if(c===target||dest===-1)return;
    s.order.splice(s.order.indexOf(c),1);s.order.splice(dest,0,c);
    s.opts.handSort.value=s.sort.value="manual";paintRack(s);
  }

  function recap(s){
    const {v,seat}=s,{reason,out,rows}=v.roundResult,wrap=node("section","wl-recap");
    const why={out:v.players[out]?.name+" went out",stock:"Stock exhausted",limit:"Eight turns each",
      timeout:v.players[v.roundResult.loser]?.name+" timed out",resigned:v.players[v.roundResult.loser]?.name+" resigned"};
    const top=node("div","wl-recap-head");
    top.append(node("h3",null,why[reason]));
    if(v.roundPending){
      const next=button("next","r500-command r500-primary",v.ready[seat]?"Waiting for players":"Next hand",()=>send(s,{type:"next"}));
      next.disabled=v.ready[seat];top.append(next);
    }
    wrap.append(top);
    rows?.forEach((row,i)=>{
      const entry=node("div","wl-player-recap"),summary=node("div","wl-summary");
      summary.append(node("strong",null,v.players[i].name),node("span",null,"+"+row.penalty+" \u00b7 "+row.total+" total"));
      entry.append(summary);
      for(const {kind,cards} of [...row.melds,{kind:"loose",cards:row.loose}]){
        if(!cards.length)continue;
        const strip=node("div","wl-strip");
        strip.append(node("span",null,kind==="loose"?"Loose":kind==="run"?"Run":"Set"));
        for(const c of cards){
          const art=face(v,c);
          art.removeAttribute("aria-hidden");art.setAttribute("role","img");name(art,cardName(v,c));strip.append(art);
        }
        entry.append(strip);
      }
      wrap.append(entry);
    });
    s.body.append(wrap);
  }
  function scores(s){
    const {v}=s;
    if(!v.totals.length)return;
    const details=node("details","wl-results"),table=node("table");
    details.append(node("summary",null,"Scores by hand"));
    function line(values,tag){
      const row=node("tr");
      for(const val of values)row.append(node(tag,null,val));
      table.append(row);
    }
    line(["Hand",...v.players.map(p=>p.name)],"th");
    v.totals.forEach((t,i)=>line([i+1,...t.scores],"td"));
    line(["Total",...v.players.map(p=>p.score)],"th");
    details.append(table);s.body.append(details);
  }

  function cancelDrag(s){
    const d=s.drag;if(!d)return;
    d.events.abort();d.ghost?.remove();d.hot?.classList.remove("wl-hot");
    d.source.classList.remove("wl-lift");s.drag=null;
  }
  function target(s,d,e){
    const x=e.clientX,y=e.clientY;
    const near=(b,pad)=>{
      const r=b.getBoundingClientRect();
      return x>=r.left-pad&&x<=r.right+pad&&y>=r.top-pad&&y<=r.bottom+pad;
    };
    if(d.type!=="card")return near(s.rack,26)?s.rack:null;
    if(canDiscard(s,d.id)&&near(s.waste,22))return s.waste;
    return [...s.rack.children].find(b=>near(b,4));
  }
  function beginDrag(s,e){
    const source=e.target.closest("[data-drag]");
    if(!source||source.disabled||s.drag||e.button!==0||!e.isPrimary||s.sent)return;
    const d=s.drag={source,type:source.dataset.drag,id:Number(source.dataset.card),events:new AbortController()};
    const opts={signal:d.events.signal};
    function move(p){
      if(e.pointerId!==p.pointerId)return;
      if(!d.ghost){
        if(Math.hypot(p.clientX-e.clientX,p.clientY-e.clientY)<7)return;
        const art=source.firstChild;
        d.ghost=art.cloneNode(true);d.ghost.classList.add("wl-ghost");
        d.ghost.style.width=art.getBoundingClientRect().width+"px";
        document.body.append(d.ghost);source.classList.add("wl-lift");
      }
      p.preventDefault();
      d.ghost.style.transform="translate("+p.clientX+"px,"+p.clientY+"px) translate(-50%,-58%) rotate(-5deg)";
      d.hot?.classList.remove("wl-hot");d.hot=target(s,d,p);d.hot?.classList.add("wl-hot");
    }
    function up(p){
      if(e.pointerId!==p.pointerId)return;
      const dest=d.ghost&&target(s,d,p);
      if(d.ghost)s.swallow=true;
      cancelDrag(s);
      if(!dest)return;
      if(dest===s.waste)send(s,{type:"discard",card:d.id});
      else if(dest===s.rack)send(s,{type:d.type});
      else reorder(s,d.id,Number(dest.dataset.card));
    }
    window.addEventListener("pointermove",move,{...opts,passive:false});
    window.addEventListener("pointerup",up,opts);
    for(const type of ["pointercancel","blur","resize"])window.addEventListener(type,()=>cancelDrag(s),opts);
  }
  function animate(s,before,change,prior){
    if(!s.rack||document.hidden||reduced?.matches||!s.root.animate)return;
    const fly=(to,from,delay=0)=>{
      if(!to||!from)return;
      const r=to.getBoundingClientRect();
      to.animate([{transform:"translate("+(from.left-r.left)+"px,"+(from.top-r.top)+"px) rotate(-6deg)"},{transform:"none"}],
        {duration:240,delay,fill:"backwards",easing:"ease-out"});
    };
    if(change?.deal){
      const from=(s.stock||s.root.querySelector(".wl-badge")).getBoundingClientRect();
      [...s.rack.children].forEach((b,i)=>fly(b.firstChild,from,34*i));
    }
    for(const m of change?.moves||[]){
      if(m.type==="discard")fly(s.waste.firstChild,before.get(m.card)||before.get("players"));
      if((m.type==="draw-stock"||m.type==="take")&&m.seat===s.seat){
        const card=s.v.hand.find(c=>!prior.hand.includes(c));
        fly(s.rack.querySelector('[data-card="'+card+'"]')?.firstChild,before.get(m.type));
      }
    }
  }
  function render(board,v,seat,opts,change){
    if(!live||live.opts.id!==opts.id||live.seat!==seat||live.v.round!==v.round){
      reset();
      const root=node("section","r500-surface wl-surface"),body=node("div","r500-page wl-page");
      const s=live={root,body,seat,opts,v,order:[]};
      root.onpointerdown=e=>{s.swallow=false;beginDrag(s,e);};
      root.addEventListener("click",e=>{
        if(s.swallow&&e.detail){s.swallow=false;e.preventDefault();e.stopImmediatePropagation();}
      },true);
      root.append(body);board.replaceChildren(root);
    }
    const s=live,prior=s.v;
    s.opts=opts;if(!opts.busy)s.sent=false;
    if(s.version===opts.version)return;
    cancelDrag(s);
    const before=new Map();
    for(const b of s.body.querySelectorAll("[data-wl]"))before.set(b.dataset.card!=null?Number(b.dataset.card):b.dataset.wl,b.getBoundingClientRect());
    before.set("players",document.getElementById("ckPlayers").getBoundingClientRect());
    s.v=v;s.version=opts.version;s.selected=null;s.rack=s.stock=s.waste=null;
    s.body.replaceChildren();header(s);
    if(v.roundPending||!v.started)recap(s);
    else{
      if(v.phase==="choose")choices(s);else piles(s);
      hand(s);
    }
    scores(s);
    animate(s,before,change,prior);
  }
  return {render,reset,moveLabel};
})();
