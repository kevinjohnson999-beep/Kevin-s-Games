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
  function bonusLabel(m){
    const parts=[];
    if(m.upperBonus)parts.push(m.upperBonus+" upper");
    if(m.fiveBonus)parts.push(m.fiveBonus+" High Five");
    if(m.bonus&&!parts.length)parts.push(m.bonus+" row");
    return parts.map(p=>" + "+p+" bonus").join("");
  }
  function moveLabel(m,v){
    const who="Round "+m.round+" \u00b7 "+v.players[m.seat].name+" \u00b7 ";
    if(m.type==="score")return who+R.categoriesFor(v.players[m.seat].card)[m.index][0]+": "+m.points+bonusLabel(m);
    return who+"Roll "+m.roll+": "+m.rolled.join(", ")+(m.held.length?" ("+m.held.length+" held)":"");
  }
  function result(v){
    const {reason,winners,loser}=v.roundResult;
    if(v.players.length===1)return reason==="score"?"Final score: "+v.players[0].score:"Game ended";
    if(reason!=="score")return v.players[loser].name+(reason==="timeout"?" timed out":" resigned");
    return winners.map(i=>v.players[i].name).join(" & ")+(winners.length>1?" tied at ":" wins with ")+v.players[winners[0]].score;
  }
  function guide(s){
    const el=document.getElementById("hfGuide");
    if(el.dataset.card===String(s.rows.length))return;
    el.dataset.card=s.rows.length;
    document.getElementById("hfOriginalRules").hidden=!s.original;
    document.getElementById("hfScoringRules").hidden=s.original;
    el.replaceChildren();
    for(const [title,rule] of s.rows)el.append(n("dt",null,title),n("dd",null,rule));
  }

  function send(s,type){
    if(s!==live||s.busy||s.opts.busy||!s.opts.canAct)return;
    const action=type==="roll"?{type,held:[...s.holds]}:{type,index:s.pick};
    if(type==="score"&&!s.original)action.boxes=s.rows.length;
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
      b.classList.toggle("hf-gain",!!option?.total||!!option?.repeat);
      b.classList.toggle("hf-blocked",!recorded&&!option&&preview.length>0);
      b.setAttribute("aria-pressed",String(active&&pick===i));
      b.lastChild.textContent=mark;
      label(b,s.rows[i][0]+(recorded?", scored "+mark:option?", "+option.points+bonusLabel(option):preview.length?", unavailable":", open"));
    });
    if(!s.original){
      const upper=R.upperTotal(card),earned=upper>=R.upperTarget;
      const extras=v.turns.reduce((sum,t)=>sum+(t.seat===viewing?t.fiveBonus??0:0),0);
      s.upper.textContent="Upper "+upper;
      s.award.textContent="+"+R.upperAward+(earned?" earned":" at "+R.upperTarget);
      s.award.classList.toggle("earned",earned);
      s.extras.textContent="Extra fives +"+extras;
      s.extras.classList.toggle("earned",extras>0);
    }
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
    let note=turn?v.players[turn.seat].name+" \u00b7 "+s.rows[turn.index][0]+" +"+turn.total:
      s.original?"Three positive scores in a row earn +8":"High Five \u00b7 Five of a kind scores 50";
    if(!active)note=v.players[viewing].name+" \u00b7 "+v.players[viewing].score+" points";
    else if(option?.bonus||option?.repeat)note=s.rows[pick][0]+": "+option.points+bonusLabel(option);
    else if(option)note=s.rows[pick][1];
    else if(preview[0]?.repeat){
      const target=preview.length===1?s.rows[preview[0].index][0]:"highlighted boxes";
      note=(preview[0].fiveBonus?"High Five +"+R.repeatAward:"Five of a kind")+" \u00b7 "+target;
    }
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
    reset();
    const root=n("div","hf-layout"),tray=n("section","hf-tray"),sheet=n("section","hf-sheet");
    const same=previous?.opts.id===opts.id;
    const viewing=!v.started?(v.roundResult.winners[0]??seat):
      same&&previous.v.current===v.current?previous.viewing:v.current;
    const card=v.players[v.current].card;
    const s=live={root,v,opts,viewing,pick:null,busy:false,holds:new Set(v.held),cells:[],bonuses:[],
      rows:R.categoriesFor(card),original:R.isOriginal(card),preview:v.started&&v.rolls?R.choices(card,v.rolled):[]};
    guide(s);
    const head=n("header","hf-head"),who=n("div","hf-who");
    const current=opts.canAct&&!opts.shared?"Your turn":v.players[v.current].name+"'s turn";
    who.append(n("span",null,v.started?"Round "+v.round+" of "+s.rows.length:"Game over"),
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
    top.append(n("h2",null,s.original?"Original card":"Scorecard"));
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
      if(row===2&&!s.original){
        const totals=n("div","hf-totals");
        s.upper=n("strong");s.award=n("span");s.extras=n("span");
        totals.append(s.upper,s.award,s.extras);sheet.append(totals);
      }
      const strip=n("div",s.original?"hf-row hf-original":row===3?"hf-row hf-last":"hf-row");
      const width=row===3&&!s.original?4:3;
      for(let col=0;col<width;col++){
        const i=s.cells.length;
        const b=button("box","hf-cell",()=>{s.pick=s.pick===i?null:i;sync(s);});
        b.dataset.box=i;b.title=s.rows[i][1];
        b.append(n("span",null,s.rows[i][0]),n("strong"));
        s.cells.push(b);strip.append(b);
      }
      if(s.original){
        const bonus=n("span","hf-bonus");
        s.bonuses.push(bonus);strip.append(bonus);
      }
      sheet.append(strip);
    }
    root.append(tray,sheet);board.replaceChildren(root);sync(s);
  }
  return {render,reset,moveLabel};
})();
