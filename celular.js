const m_ = /^#([A-Z]{5})-(\d)$/.exec(location.hash);
const sala = m_ && m_[1], broker = m_ && BROKERS[+m_[2]] ? +m_[2] : 0;
let eu = null; try { eu = localStorage.getItem("showfini-eu"); } catch {}
if (!PESSOAS[eu]) eu = null;
let E = null, cli = null, ligado = false, chegou = 0, tinhaSinal = true, ultimo = "";
function manda(o){ if (cli && ligado && eu) cli.publish("showdafini/"+sala+"/acao", JSON.stringify({...o, p:eu, seq:E?E.seq:0})); }
function escolheNome(p){ eu=p; try { p ? localStorage.setItem("showfini-eu",p) : localStorage.removeItem("showfini-eu"); } catch {} if (p) manda({t:"oi"}); desenha(true); }

let faseAnt=null, faseVez=null, textoAnt="";
function desenha(forca){
  const t = $("tela");
  const sinal = ligado && Date.now()-chegou < 14000;
  const chave = JSON.stringify([E, eu, sinal]);
  if (!forca && chave===ultimo) return; ultimo = chave;
  let h = "";
  if (!sala) h = `<h1>SHOW DA FINI</h1><p>Abra este link pelo código QR que aparece na TV.</p>`;
  else if (!eu) h = `<h1>SHOW DA FINI</h1><h2>Quem é você?</h2><div class="grade">${IDS.map(i=>`<button data-eu="${i}"><img class="avatar" src="${PESSOAS[i].foto}">${PESSOAS[i].nome}</button>`).join("")}</div>`;
  else {
    h = `<div class="topo"><img class="avatar" src="${PESSOAS[eu].foto}"><b>${PESSOAS[eu].nome}</b><button data-eu="">Trocar</button></div>`;
    if (!E || !sinal) h += `<p>📡 Procurando a TV... deixe a tela do jogo aberta no computador.</p>`;
    if (E) h += corpo();
  }
  t.innerHTML = h;
  const texto = E&&E.perg ? E.perg.texto : "";
  t.classList.toggle("entra", texto!==textoAnt); textoAnt=texto;
  if (E && E.fase!==faseAnt) {
    document.body.dataset.fase=E.fase;
    if (faseAnt!==null && E.fase==="certo") { confete(90); navigator.vibrate?.(150); }
    if (faseAnt!==null && E.fase==="errado") { repete(t,"treme"); navigator.vibrate?.([200,80,200]); }
    if (E.fase==="podio") confete(200);
    faseAnt=E.fase;
  }
  if (E && faseVez==="lobby" && E.fase==="pergunta") apresenta(PESSOAS[E.atual]);
  if (E) faseVez=E.fase;
  t.querySelectorAll("[data-eu]").forEach(b=>b.onclick=()=>escolheNome(b.dataset.eu||null));
  t.querySelectorAll("[data-a]").forEach(b=>b.onclick=()=>{ const [a,v]=b.dataset.a.split(":");
    manda(a==="ajuda" ? {t:a,k:v} : v===undefined ? {t:a} : {t:a,i:+v}); });
}
function corpo(){
  const j = E.jog[eu], vez = E.atual===eu, q = E.perg;
  let h = `<div class="fala"><img class="avatar" src="img/fini.jpg"><span>${esc(E.fala)}</span></div>`;
  if (E.fase==="podio") return h + `<h2>Fim de jogo! Olhe para a TV 📺</h2><p>Você fez ${j.acertos} acerto(s).</p>`;
  if (E.fase==="lobby") return h + (j.fim ? `<h2>Você fez ${j.acertos} acerto(s)!</h2><p>Aguarde os outros jogarem.</p>` : `<button class="principal grande" data-a="comecar">Começar a minha vez</button>`);
  const rev = E.fase==="certo"||E.fase==="errado";
  const votando = E.fase==="univ" && !vez, jaVotou = E.votou.includes(eu);
  const n = Math.min(E.jog[E.atual].acertos - (E.fase==="certo"?1:0), TOTAL-1);
  if (!vez) h += `<p class="ouro">${votando ? "🎓 Você é universitário! Vote:" : "Vez de "+PESSOAS[E.atual].nome}</p>`;
  h += `<p class="conta">${n===TOTAL-1?"🍫 ":""}Pergunta <b>${n+1}</b> de ${TOTAL}</p>`;
  if (!vez && !votando) return h + `<p class="olhe">📺<br>Olhe para a TV!</p>`;
  h += `<p>📺 Leia a pergunta na TV</p><div class="letras">` + LETRAS.map((l,i)=>{
    const cls = E.removidas.includes(i)?"fora": rev&&i===q.certa?"certa": E.fase==="errado"&&i===E.sel?"errada": !rev&&i===E.sel?"sel":"";
    const acao = vez && E.fase==="pergunta" ? `data-a="escolher:${i}"` : votando && !jaVotou ? `data-a="voto:${i}"` : "disabled";
    return `<button class="letra l${i} ${cls}" ${acao} aria-label="Alternativa ${l}">${l}</button>`; }).join("") + `</div>`;
  if (votando && jaVotou) h += `<p>✅ Voto enviado!</p>`;
  if (!vez) return h;
  if (E.fase==="pergunta") {
    if (E.sel!==null) h += `<button class="principal grande" data-a="confirmar">✔ Confirmar letra ${LETRAS[E.sel]}</button>`;
    if (j.acertos<TOTAL-1) h += `<div class="aj">
      <button data-a="ajuda:cartas" ${j.cartas?"":"disabled"}>🃏 Cartas</button>
      <button data-a="ajuda:univ" ${j.univ?"":"disabled"}>🎓 Universitários</button>
      <button data-a="ajuda:ia" ${j.ia?"":"disabled"}>🤖 FiniIA</button>
      <button data-a="ajuda:pulo" ${j.pulos?"":"disabled"}>⏭ Pular (${j.pulos})</button></div>`;
  }
  if (E.fase==="cartas") h += `<div class="cartas">${[0,1,2,3].map(i=> E.cartas.escolhida===i ? `<div class="carta virada">${["K","A","2","3"][E.cartas.valor]}</div>` : `<button class="carta" data-a="carta:${i}" ${E.cartas.escolhida===null?"":"disabled"}>?</button>`).join("")}</div>`;
  if (E.fase==="univ") h += `<p>Esperando os votos (${E.votou.length}/3)...</p><button data-a="fimvoto">Encerrar votação</button>`;
  if (rev) h += `<button class="principal grande" data-a="proxima">${E.fase==="certo"&&!j.fim?"Próxima pergunta ▶":"Continuar ▶"}</button>`;
  return h;
}
if (sala) cli = conectar(broker, c => { ligado=true; c.subscribe("showdafini/"+sala+"/estado"); manda({t:"oi"}); desenha(); },
  (t,m) => { if (!m.jog || !Array.isArray(m.votou)) return; E=m; chegou=Date.now(); desenha(); }, () => { ligado=false; desenha(); });
setInterval(()=>{ manda({t:"ping"}); desenha(); }, 4000);
addEventListener("hashchange", ()=>location.reload());
desenha(true);
