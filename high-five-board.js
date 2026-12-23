globalThis.HighFiveBoard=(()=>{
  "use strict";
  const R=HighFiveRules;
  const n=(tag,cls,text)=>{
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!=null)e.textContent=text;
    return e;
  };
  const label=(e,text)=>e.setAttribute("aria-label",text);
  function button(key,cls,fn){
    const b=n("button",cls);
    b.type="button";b.dataset.hf=key;b.onclick=fn;
    return b;
  }
  let live=null;
  function reset(){live?.root.remove();live=null;}
  function moveLabel(m,v){
    const who="Round "+m.round+" \u00b7 "+v.players[m.seat].name+" \u00b7 ";
    if(m.type==="score")return who+R.categories[m.index][0]+": "+m.points+(m.bonus?" + 8 row bonus":"");
    return who+"Roll "+m.roll+": "+m.rolled.join(", ")+(m.held.length?" ("+m.held.length+" held)":"");
  }
  function result(v){
    const {reason,winners,loser}=v.roundResult;
    if(v.players.length===1)return reason==="score"?"Final score: "+v.players[0].score:"Game ended";
    if(reason!=="score")return v.players[loser].name+(reason==="timeout"?" timed out":" resigned");
    return winners.map(i=>v.players[i].name).join(" & ")+(winners.length>1?" tied at ":" wins with ")+v.players[winners[0]].score;
  }
  function guide(){
    const el=document.getElementById("hfGuide");
    if(el.childElementCount)return;
    for(const [title,rule] of R.categories)el.append(n("dt",null,title),n("dd",null,rule));
  }

  function send(s,type){
    if(s!==live||s.busy||s.opts.busy||!s.opts.canAct)return;
    const action=type==="roll"?{type,held:[...s.holds]}:{type,index:s.pick};
    s.busy=true;
    sync(s);
    s.opts.submit(action);
  }
  function sync(s){
    const {v,opts,pick,holds,viewing}=s;
    const locked=!v.started||!opts.canAct||opts.busy||s.busy;
    const canHold=v.rolls>0 && v.rolls<3;
    s.dice.forEach((b,i)=>{
      const held=holds.has(i);
      b.disabled=locked||!canHold;
      b.setAttribute("aria-pressed",String(held));
      b.lastChild.textContent=held?"Held":canHold&&opts.canAct?"Hold":"";
      label(b,"Die "+(i+1)+(v.rolls?": "+v.rolled[i]+(held?", held":""):", not rolled"));
    });
    const active=viewing===v.current&&v.started;
    const preview=active&&v.rolls?s.preview:[];
    const card=v.players[viewing].card;
    s.cells.forEach((b,i)=>{
      const recorded=card[i]!==null;
      const option=preview.find(c=>c.index===i);
      const mark=recorded?String(card[i]):option?(option.points?"+"+option.points:"0"):"\u2014";
      b.disabled=locked||!option;
      b.classList.toggle("hf-used",recorded);
      b.classList.toggle("hf-gain",!!option?.points);
      b.setAttribute("aria-pressed",String(active&&pick===i));
      b.lastChild.textContent=mark;
      label(b,R.categories[i][0]+(recorded?", scored "+mark:option?", "+option.total+" points"+(option.bonus?", including row bonus":""):", open"));
    });
    for(const [row,tag] of s.bonuses.entries()){
      const three=card.slice(row*3,row*3+3);
      const earned=three.every(x=>x>0),lost=three.includes(0);
      tag.textContent=lost?"\u2013":"+"+R.rowBonus;
      tag.className="hf-bonus"+(earned?" earned":lost?" missed":preview.some(c=>Math.floor(c.index/3)===row&&c.bonus)?" ready":"");
      tag.title="Row "+(row+1)+" bonus: "+(earned?"earned":lost?"missed":"available");
      label(tag,tag.title);
    }
    if(!v.started)return;
    const option=preview.find(c=>c.index===pick);
    const count=5-holds.size;
    s.roll.disabled=locked||!count||v.rolls===3;
    s.roll.textContent=!v.rolls?"Roll 5 dice":v.rolls===3?"Rolls used":!count?"All held":"Roll "+count+(count===1?" die":" dice");
    s.score.disabled=locked||!option;
    s.score.textContent=!option?"Score":option.total?"Score +"+option.total:"Take 0";
    const turn=v.turns.at(-1);
    let note=turn?v.players[turn.seat].name+" \u00b7 "+R.categories[turn.index][0]+" +"+turn.total:"Three positive scores in a row earn +8";
    if(!active)note=v.players[viewing].name+" \u00b7 "+v.players[viewing].score+" points";
    else if(option)note=R.categories[pick][1]+(option.bonus?" +8 row bonus":"");
    else if(v.rolls)note=v.rolls===3?"Final roll":holds.size+" held \u00b7 "+count+" free";
    s.note.textContent=note;
  }

  function render(board,v,seat,opts,change){
    // Updating the same turn must not clear the player's draft or restart a roll animation.
    if(live?.opts.id===opts.id&&live.opts.version===opts.version){
      live.opts=opts;
      if(!opts.busy)live.busy=false;
      sync(live);return;
    }
    const previous=live;
    reset();guide();
    const root=n("div","hf-layout"),tray=n("section","hf-tray"),sheet=n("section","hf-sheet");
    const same=previous?.opts.id===opts.id;
    const viewing=!v.started?(v.roundResult.winners[0]??seat):
      same&&previous.v.current===v.current?previous.viewing:v.current;
    const s=live={root,v,opts,viewing,pick:null,busy:false,holds:new Set(v.held),cells:[],bonuses:[],
      preview:v.rolls?R.choices(v.players[v.current].card,v.rolled):[]};
    const head=n("header","hf-head"),who=n("div","hf-who");
    const current=opts.canAct&&!opts.shared?"Your turn":v.players[v.current].name+"'s turn";
    who.append(n("span",null,v.started?"Round "+v.round+" of "+R.categories.length:"Game over"),
      n("h2",null,v.started?current:result(v)));
    head.append(who);
    if(v.started)head.append(n("strong",null,"Roll "+v.rolls+" / 3"));
    tray.append(head);
    const dice=n("div","hf-dice");
    const recent=change?.moves?.at(-1);
    s.dice=Array.from({length:5},(_,i)=>{
      const b=button("die","hf-die",()=>{
        if(s.holds.has(i))s.holds.delete(i);else s.holds.add(i);
        sync(s);
      });
      const value=v.rolled[i]||[2,4,5,3,6][i];
      const face=MidnightBoard.face(value);
      if(!v.rolls)b.classList.add("hf-ready");
      else if(recent?.type==="roll"&&!v.held.includes(i)){
        face.dataset.mnMotion="roll";
        face.style.setProperty("--mn-delay",i*22+"ms");
      }
      b.append(face,n("span","hf-hold"));dice.append(b);return b;
    });
    tray.append(dice);
    s.note=n("div","hf-note");s.note.setAttribute("role","status");
    tray.append(s.note);
    if(v.started){
      const actions=n("div","hf-actions");
      s.roll=button("roll","hf-act",()=>send(s,"roll"));
      s.score=button("score","hf-act",()=>send(s,"score"));
      if(opts.canAct)actions.append(s.roll,s.score);
      else actions.append(n("span",null,"Waiting for "+v.players[v.current].name));
      tray.append(actions);
    }else{
      const last=v.turns.at(-1);
      s.note.textContent=v.roundResult.reason!=="score"?"Match closed":last?moveLabel({type:"score",...last},v):"";
    }
    const top=n("header","hf-card-head");
    top.append(n("h2",null,"Scorecard"));
    if(v.players.length>1){
      const picker=n("select","hf-select");label(picker,"View scorecard");
      for(const [i,p] of v.players.entries()){
        const option=n("option",null,p.name+" \u00b7 "+p.score);option.value=i;picker.append(option);
      }
      picker.value=viewing;
      picker.onchange=()=>{s.viewing=Number(picker.value);s.pick=null;sync(s);};
      top.append(picker);
    }else top.append(n("strong",null,v.players[0].score+" pts"));
    sheet.append(top);
    for(let row=0;row<4;row++){
      const strip=n("div","hf-row");
      for(let col=0;col<3;col++){
        const i=row*3+col;
        const b=button("box","hf-cell",()=>{s.pick=s.pick===i?null:i;sync(s);});
        b.dataset.box=i;b.title=R.categories[i][1];
        b.append(n("span",null,R.categories[i][0]),n("strong"));
        s.cells.push(b);strip.append(b);
      }
      const bonus=n("span","hf-bonus");
      s.bonuses.push(bonus);strip.append(bonus);sheet.append(strip);
    }
    root.append(tray,sheet);board.replaceChildren(root);sync(s);
  }
  return {render,reset,moveLabel};
})();
