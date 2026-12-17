globalThis.PlayingCards=(()=>{
  const ranks=["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
  const full=["Ace","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Jack","Queen","King"];
  const signs=["\u2660\ufe0e","\u2665\ufe0e","\u2663\ufe0e","\u2666\ufe0e"],suits=["spades","hearts","clubs","diamonds"];
  const name=id=>full[id%13]+" of "+suits[Math.floor(id/13)];
  function face(id,tag="span") {
    const suit=Math.floor(id/13),r=ranks[id%13];
    const n=document.createElement(tag);n.className="sol-card"+(suit%2?" sol-red":"");
    if(tag==="button"){n.type="button";n.setAttribute("aria-label",name(id));}else n.setAttribute("aria-hidden","true");
    n.innerHTML='<span aria-hidden="true"><span class="sol-corner">'+r+'</span>'+
      '<span class="sol-suit">'+signs[suit]+'</span><span class="sol-corner mirrored">'+r+'</span></span>';
    return n;
  }
  function back(tag="span") {
    const n=document.createElement(tag);n.className="sol-card sol-backcard";
    n.innerHTML='<span class="sol-backmark" aria-hidden="true"><i>KG</i></span>';
    if(tag==="button")n.type="button";else n.setAttribute("aria-hidden","true");
    return n;
  }
  return {face,back,name,signs,suits};
})();
