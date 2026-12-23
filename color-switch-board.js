/*!
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

---

The following Lucide icons are derived from the Feather project:

airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

The MIT License (MIT) (for the icons listed above)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
var ColorSwitchBoard=(()=>{var b=Object.defineProperty;var ae=Object.getOwnPropertyDescriptor;var re=Object.getOwnPropertyNames;var te=Object.prototype.hasOwnProperty;var oe=(r,e)=>{for(var t in e)b(r,t,{get:e[t],enumerable:!0})},fe=(r,e,t,a)=>{if(e&&typeof e=="object"||typeof e=="function")for(let o of re(e))!te.call(r,o)&&o!==t&&b(r,o,{get:()=>e[o],enumerable:!(a=ae(e,o))||a.enumerable});return r};var le=r=>fe(b({},"__esModule",{value:!0}),r);var xe={};oe(xe,{moveLabel:()=>j,render:()=>_,reset:()=>pe});var H=[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{d:"M3 3v5h5"}]];var U=[["path",{d:"M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"}],["path",{d:"M21 3v5h-5"}]];var v=[["path",{d:"M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"}],["path",{d:"M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"}],["path",{d:"M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"}],["path",{d:"M4 22h16"}],["path",{d:"M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"}],["path",{d:"M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"}]];var I=ColorSwitchRules,N=["#cf254e","#175ac4","#007a60","#ffbd33","#8244b8"],K="http://www.w3.org/2000/svg";function Z(r){let e=document.createElementNS(K,"svg");return e.setAttribute("viewBox",r),e.setAttribute("aria-hidden","true"),e}function J(r){let e=Z("0 0 24 24");e.classList.add("cs-icon");for(let[t,a]of r){let o=document.createElementNS(K,t);for(let[f,p]of Object.entries(a))o.setAttribute(f,p);e.append(o)}return e}var X=(r,e,t,a)=>N.map((o,f)=>'<rect x="'+(r+f*t)+'" y="'+e+'" width="'+(t+.25)+'" height="'+a+'" fill="'+o+'"/>').join(""),O=new Map;function P(r){let e=r===null,t=e?null:I.color(r),a=e?"back":I.face(r),o=a+":"+t;if(O.has(o))return O.get(o).cloneNode(!0);let f=Z("0 0 100 140"),p="#fffef6",x="#153736";f.classList.add("cs-art");let d=N[t]||x,i=t===3?"#492b09":p,C='<rect x="7" y="7" width="86" height="126" rx="6" fill="none" stroke="'+i+'" stroke-width="1.25" opacity=".6"/>',m='<rect x="1" y="1" width="98" height="138" rx="9" fill="'+p+'"/><rect x="4" y="4" width="92" height="132" rx="7" fill="'+d+'"/>'+C;if(e)f.innerHTML=m+X(15,43,14,6)+X(15,91,14,6)+'<text x="50" y="81" font-size="32" font-weight="850" text-anchor="middle" fill="'+p+'">KG</text>';else{let l=a===10?58:84;f.innerHTML=m+'<text x="50" y="'+(70+l*.35)+'" font-size="'+l+'" font-weight="850" text-anchor="middle" fill="'+i+'">'+a+"</text>"}return O.set(o,f),f.cloneNode(!0)}var c=ColorSwitchRules,se=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches,s=(r,e="",t)=>{let a=document.createElement(r);return a.className=e,t!=null&&(a.textContent=t),a};function Q(r,e,t){let a=s("button",r);return a.type="button",a.setAttribute("aria-label",e),a.onclick=t,a}function ue(r){return r.type==="draw"?"drew a card":r.type==="end"?"ended the turn":r.type==="pass"?"passed":c.name(r.card)}function j(r,e){return e.players[r.seat].name+" \xB7 "+ue(r)}function de(r,e){let t=(o,f)=>c.color(o)-c.color(f),a=(o,f)=>c.face(o)-c.face(f);return e==="dealt"?r:r.slice().sort((o,f)=>e==="color"?t(o,f)||a(o,f):a(o,f)||t(o,f))}var L,q=new Set;function pe(){L?.();for(let r of q)r.remove();q.clear()}function $(r,e){let t=s("div","cs-float");return Object.assign(t.style,{width:e.width+"px",height:e.height+"px",left:e.left+"px",top:e.top+"px"}),t.append(r),document.body.append(t),t}function Y(r,e,t){if(se()||!e?.width||!t)return;let a=t.getBoundingClientRect();if(!a.width)return;let o=$(r,a),f=Math.max(.46,Math.min(1.3,e.width/a.width)),p=e.left+e.width/2-a.left-a.width/2,x=e.top+e.height/2-a.top-a.height/2;q.add(o);let d=o.animate([{transform:"translate("+p+"px,"+x+"px) scale("+f+") rotate(-9deg)"},{transform:"none"}],{duration:340,easing:"cubic-bezier(.18,.74,.25,1)"}),i=()=>{o.remove(),q.delete(o)};d.onfinish=d.oncancel=i}function me(r,e,t){if(r.button!==0||!r.isPrimary||L)return;let a=r.currentTarget,o=a.getBoundingClientRect(),{clientX:f,clientY:p,pointerId:x}=r,d;a.setPointerCapture(x);let i=l=>{let n=e.getBoundingClientRect();return l.clientX>=n.left-24&&l.clientX<=n.right+24&&l.clientY>=n.top-20&&l.clientY<=n.bottom+24};function C(l){if(l.pointerId!==x)return;let n=l.clientX-f,h=l.clientY-p;!d&&Math.hypot(n,h)<7||(d||(d=$(a.firstElementChild.cloneNode(!0),o),a.classList.add("cs-dragging")),d.style.transform="translate("+n+"px,"+h+"px) rotate(-5deg)",e.classList.add("cs-drop"),e.classList.toggle("cs-hot",i(l)))}L=()=>{d?.remove(),a.classList.remove("cs-dragging"),e.classList.remove("cs-drop","cs-hot"),a.onpointermove=a.onpointerup=a.onlostpointercapture=a.onpointercancel=null,L=null};function m(l){if(l.pointerId!==x)return;l.type==="pointerup"&&C(l);let n=i(l);if(L(),!d||l.type!=="pointerup")return;a.addEventListener("click",h,{capture:!0,once:!0});function h(g){g.stopImmediatePropagation()}setTimeout(()=>a.removeEventListener("click",h,!0),400),n&&t()}a.onpointermove=C,a.onpointerup=a.onlostpointercapture=a.onpointercancel=m}function _(r,e,t,a,o){L?.();let f=()=>_(r,e,t,a),p=e.started&&e.current===t,x=p&&a.canAct,d=e.tops[0],i=e.hand.some(u=>c.matches(u,d)),C=e.moves.at(-1),m=o?.moves?.at(-1),l=u=>document.querySelectorAll("#ckPlayers .ck-player")[u],h=(m?.type==="play"?m.seat===t?r.querySelector('[data-cs-card="'+m.card+'"]'):l(m.seat):r.querySelector(".cs-stock .cs-art"))?.getBoundingClientRect(),g=s("div","cs-scene"),R=s("div","cs-status");R.setAttribute("role","status");let E=a.turn,F=C?j(C,e):"Six cards each";e.started?p&&!i?E=e.remaining?"Draw one":"Pass":p&&C?.type==="draw"&&C.seat===t&&(F="Drew "+c.name(e.hand.at(-1))):F=e.roundResult.reason==="out"?"Hand cleared":e.roundResult.reason==="blocked"?"Fewest cards":"Game over";let G=s("div","cs-info");G.append(s("strong","",E),s("span","",F));let w=s("span","cs-order");w.append(J(e.started?e.direction===1?U:H:v)),w.title=e.started?e.direction===1?"Clockwise":"Counterclockwise":"Game over",w.setAttribute("role","img"),w.setAttribute("aria-label",w.title),R.append(G,w),g.append(R);let V=s("div","cs-field"),B=Q("cs-stock cs-pile",e.remaining?"Draw one card":"Pass",()=>a.submit({type:"draw"}));B.disabled=!x||i,B.append(s("span","cs-pile-title",e.remaining?"Draw":"Pass"),P(null),s("span","cs-under",e.remaining+" left"));let M=s("div","cs-pile cs-discard");M.append(s("span","cs-pile-title","Discard"),P(d.card),s("span","cs-under",c.name(d.card))),V.append(B,M),g.append(V);let y=s("div","cs-tray"),T=s("div","cs-tools"),A=s("div","cs-hand");A.setAttribute("role","group"),A.setAttribute("aria-label","Your cards");let W=s("h3","",e.hand.length===1?"Last card":"Your hand");if(W.append(s("small","",e.hand.length)),T.append(W),e.hand.length>1){let u=s("select","cs-sort");u.setAttribute("aria-label","Hand order");for(let[S,D]of[["color","Color"],["number","Number"],["dealt","Dealt"]])u.add(new Option(D,S));u.value=a.handSort.value,u.onchange=()=>{a.handSort.value=u.value,f()},T.append(u)}y.append(T);let z=de(e.hand,a.handSort.value);for(let u of z){let S=c.matches(u,d),D=()=>a.submit({type:"play",card:u}),k=Q("cs-card",c.name(u),D);k.dataset.csCard=u,k.disabled=!x||!S,k.classList.toggle("cs-muted",p&&!S),k.append(P(u)),x&&S&&(k.onpointerdown=ee=>me(ee,M,D)),A.append(k)}if(z.length||A.append(s("strong","cs-cleared","Hand cleared")),y.append(A),g.append(y),r.replaceChildren(g),m?.type==="play"&&Y(P(m.card),h,M.querySelector(".cs-art")),m?.type==="draw"){let u=m.seat,S=u===t?r.querySelector('[data-cs-card="'+e.hand.at(-1)+'"] .cs-art'):l(u);Y(P(null),B.querySelector(".cs-art").getBoundingClientRect(),S)}}return le(xe);})();
/*! Bundled license information:

lucide/dist/esm/icons/rotate-ccw.mjs:
lucide/dist/esm/icons/rotate-cw.mjs:
lucide/dist/esm/icons/trophy.mjs:
lucide/dist/esm/lucide.mjs:
  (**
   * @license lucide v1.95.0 - ISC
   *
   * This source code is licensed under the ISC license.
   * See the LICENSE file in the root directory of this source tree.
   *)
*/
if(typeof module==='object' && module.exports) module.exports=ColorSwitchBoard;
