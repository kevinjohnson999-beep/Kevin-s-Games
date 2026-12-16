globalThis.ConnectFourBoard=(()=>{
  const colors=["Red","Yellow"];
  const part=(cls,tag="span")=>{const e=document.createElement(tag);e.className=cls;return e;};
  function render(board,g,{pieces,columns},canMove,drop){
    const last=g.moves.at(-1),line=new Set(g.roundResult?.line||[]),active=document.activeElement;
    const focused=board.contains(active)?active.dataset.column:null;
    const buttons=Array.from({length:7},(_,column)=>{
      const b=part("cf-column","button"),label=part("cf-label"),stack=[];
      b.type="button";b.dataset.column=column;label.textContent=String(column+1);b.append(label);
      b.disabled=!canMove||!columns.includes(column);
      let landing=-1;
      for(let row=0;row<6;row++){
        const index=row*7+column,seat=pieces[index]?.seat,pocket=part("cf-pocket");
        if(seat!=null){
          const disc=part("cf-disc"+(seat?" yellow":" red"));disc.dataset.cell=index;
          if(line.has(index))disc.classList.add("connected");
          if(last?.column===column&&last.row===row)disc.classList.add("latest");
          pocket.append(disc);stack.unshift(colors[seat]);
        }else landing=row;
        b.append(pocket);
      }
      if(landing>=0)b.children[landing+1].classList.add("cf-landing",g.current?"yellow":"red");
      b.setAttribute("aria-label","Column "+(column+1)+". "+(stack.length?"Bottom to top: "+stack.join(", ")+".":"Empty.")+
        (landing<0?" Full.":canMove?" Drop "+colors[g.current].toLowerCase()+" in row "+(6-landing)+" from the bottom.":""));
      for(const child of b.children)child.setAttribute("aria-hidden","true");
      b.onclick=()=>drop(column);
      b.onkeydown=e=>{
        if(!["ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
        const legal=buttons.filter(btn=>!btn.disabled);if(!legal.length)return;e.preventDefault();
        const i=legal.indexOf(b);legal[e.key==="Home"?0:e.key==="End"?legal.length-1:(i+(e.key==="ArrowRight"?1:-1)+legal.length)%legal.length].focus();
      };
      return b;
    });
    board.replaceChildren(...buttons);
    if(focused!=null)(buttons[focused]&&!buttons[focused].disabled?buttons[focused]:buttons.find(b=>!b.disabled))?.focus({preventScroll:true});
  }
  function animateDrop(board,{row,column}){
    const runner=board.querySelector('[data-cell="'+(row*7+column)+'"]');
    if(!runner?.animate)return null;
    const h=runner.parentElement.getBoundingClientRect().height,duration=155+row*38;
    if(!h)return null;
    const animation=runner.animate([
      {transform:"translateY(-"+((row+1)*h)+"px)",offset:0,easing:"ease-in"},
      {transform:"translateY(0)",offset:.83,easing:"ease-out"},
      {transform:"translateY(-3px)",offset:.91,easing:"ease-in"},{transform:"translateY(0)"}
    ],{duration,fill:"both"});
    return {runner,duration,animations:[animation]};
  }
  return {render,animateDrop};
})();
