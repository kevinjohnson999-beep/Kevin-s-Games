globalThis.PlayingCards=(()=>{
  const ranks=["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
  const full=["Ace","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Jack","Queen","King"];
  const signs=["\u2660\ufe0e","\u2665\ufe0e","\u2663\ufe0e","\u2666\ufe0e"],suits=["spades","hearts","clubs","diamonds"];
  const left=15,right=85,mid=50,top=10,low=90;
  const four=[[left,top],[right,top],[left,low],[right,low]],six=[...four,[left,mid],[right,mid]];
  const eight=[...four,[left,37],[right,37],[left,63],[right,63]];
  const pips={2:[[mid,top],[mid,low]],3:[[mid,top],[mid,mid],[mid,low]],4:four,5:[...four,[mid,mid]],
    6:six,7:[...six,[mid,30]],8:[...six,[mid,30],[mid,70]],9:[...eight,[mid,mid]],10:[...eight,[mid,23],[mid,77]]};
  const name=id=>full[id%13]+" of "+suits[Math.floor(id/13)];
  function face(id,tag="span") {
    const rank=id%13,suit=Math.floor(id/13),sign=signs[suit],r=ranks[rank];
    const n=document.createElement(tag);n.className="sol-card"+(suit%2?" sol-red":"");
    if(tag==="button"){n.type="button";n.setAttribute("aria-label",name(id));}else n.setAttribute("aria-hidden","true");
    const center=pips[rank+1]?'<span class="sol-pips">'+pips[rank+1].map(([x,y])=>
      '<i'+(y>50?' class="sol-invert"':'')+' style="left:'+x+'%;top:'+y+'%">'+sign+'</i>').join("")+"</span>":
      '<span class="sol-medal'+(rank?" court":"")+'"><b>'+(rank?r:sign)+"</b>"+(rank?"<small>"+sign+"</small>":"")+"</span>";
    n.innerHTML='<span aria-hidden="true"><span class="sol-corner">'+r+"</span>"+center+'<span class="sol-corner mirrored">'+r+"</span></span>";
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
