// animações compartilhadas: confete, patinhas flutuando, reinício de animação
window.repete = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
(function(){
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tela = document.createElement("canvas"); tela.id="confete"; document.body.appendChild(tela);
  const x = tela.getContext("2d"); let p = [], rodando = false;
  function passo(){
    x.clearRect(0,0,tela.width,tela.height);
    p = p.filter(a => a.y < tela.height+20);
    for (const a of p) { a.x+=a.vx; a.y+=a.vy; a.vy+=.12; a.vx*=.99; a.vy*=.985; a.r+=a.vr;
      x.save(); x.translate(a.x,a.y); x.rotate(a.r); x.fillStyle=a.c; x.fillRect(-a.s/2,-a.s/4,a.s,a.s/2*Math.abs(Math.cos(a.r*2))+2); x.restore(); }
    if (p.length) requestAnimationFrame(passo); else rodando=false;
  }
  window.confete = n => {
    if (calmo) return;
    tela.width=innerWidth; tela.height=innerHeight;
    for (let i=0;i<n;i++) { const lado=i%2; p.push({x:lado?tela.width:0, y:tela.height*.75, vx:(lado?-1:1)*(2+Math.random()*tela.width/110), vy:-(5+Math.random()*tela.height/55),
      r:Math.random()*6, vr:Math.random()*.3-.15, s:7+Math.random()*9, c:["#ffd23f","#ff5d8f","#5dff8f","#4fd8ff","#fff","#b98cff"][i%6]}); }
    if (!rodando) { rodando=true; passo(); }
  };
  if (!calmo) for (let i=0;i<12;i++) { const d=document.createElement("span"); d.className="pata"; d.textContent="🐾";
    d.style.cssText=`left:${(i*8.3+Math.random()*5)%96}vw;animation-duration:${14+Math.random()*14}s;animation-delay:-${Math.random()*28}s;font-size:${16+Math.random()*26}px`; document.body.appendChild(d); }
})();

// título com letras pulando
window.letras = txt => [...txt].map((c,i)=>`<i style="animation-delay:${i*.09}s">${c===" "?"&nbsp;":c}</i>`).join("");
const solta = (el, ms) => { el.setAttribute("aria-hidden","true"); document.body.appendChild(el); setTimeout(()=>el.remove(), ms); };
// emojis caindo do céu
window.chuva = (emojis, n) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i=0;i<n;i++) { const s=document.createElement("span"); s.className="chuva"; s.textContent=emojis[i%emojis.length];
    s.style.cssText=`left:${Math.random()*95}vw;font-size:${24+Math.random()*36}px;animation-duration:${1.8+Math.random()*2}s;animation-delay:${Math.random()*1.2}s`; solta(s, 5500); }
};
// carimbo grande no meio da tela
window.carimbo = (txt, tipo) => { document.querySelectorAll(".carimbo").forEach(c=>c.remove()); const d=document.createElement("div"); d.className="carimbo "+tipo; d.textContent=txt; solta(d, 1900); };
// entrada do participante (usa só os dados fixos de PESSOAS)
window.apresenta = p => { const d=document.createElement("div"); d.className="apresenta"; d.innerHTML=`<div><span>Agora é a vez de</span><img src="${p.foto}" alt=""><b>${p.nome}</b></div>`; solta(d, 2600); };
