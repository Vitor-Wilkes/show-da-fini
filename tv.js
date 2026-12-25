const CHAVE = "showfini-v2";
const sorteia = a => { a = a.slice(); for (let i=a.length-1;i>0;i--){ const j=Math.random()*(i+1)|0; [a[i],a[j]]=[a[j],a[i]]; } return a; };
const novaSala = () => Array.from({length:5},()=>"ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.random()*24|0]).join("");
const novoJogador = () => ({acertos:0, fim:false, cartas:true, univ:true, ia:true, pulos:3, facil:false});
// assuntos fortes (F) e fracos (D) de cada um; o resto é geral (G)
const PERFIL = {
  edihone:{F:["biblia","matematica","ingles","industria","futebol"], D:["linguagens","feminino"]},
  jessica:{F:["transito","pedagogia","humanas"], D:["matematica","jogos","ti"]},
  sofia:{F:["internet","musica","biblia"], D:["matematica","ingles","ti"]},
  vitor:{F:["ti","matematica","internet"], D:["ciencias","musica","antigamente"]}
};
const PADRAO = "FGFDFGFDFGFDFGDG";
const NOMES = {biblia:"Bíblia",matematica:"Matemática",ingles:"Inglês",industria:"Indústria",futebol:"Futebol",linguagens:"Linguagens",feminino:"Universo feminino",transito:"Trânsito",pedagogia:"Pedagogia",humanas:"Humanas",jogos:"Jogos",ti:"Informática",internet:"Internet",musica:"Música",ciencias:"Ciências",chocolate:"Pergunta final",antigamente:"Antigamente",geral:"Conhecimentos gerais"};
let usadas = new Set(); try { usadas = new Set(JSON.parse(localStorage.getItem("showfini-usadas"))||[]); } catch {}
function sortear(p){
  const j=G.jog[p], n=j.acertos; let tier=faixa(n); if (j.facil) tier = n<8 ? 1 : n<13 ? 2 : 3;
  if (n===TOTAL-1 && !j.facil) tier = 4;
  const tipo=PADRAO[n], cats = n===TOTAL-1 && !j.facil ? ["chocolate"] : tipo==="G" ? ["geral"] : PERFIL[p][tipo];
  const livres = lista => lista.flatMap(c=>BANCO[c][tier].filter(q=>!usadas.has(q[0])).map(q=>[c,q]));
  let l = livres(cats); if (!l.length) l = livres(Object.keys(BANCO).filter(c=>c!=="chocolate"));
  if (!l.length) { Object.values(BANCO).forEach(c=>c[tier].forEach(q=>usadas.delete(q[0]))); l = livres(cats); }
  const porCat = sorteia([...new Set(l.map(x=>x[0]))])[0];
  const [c,q] = sorteia(l.filter(x=>x[0]===porCat))[0];
  usadas.add(q[0]); try { localStorage.setItem("showfini-usadas", JSON.stringify([...usadas])); } catch {}
  return [NOMES[c], ...q];
}
const novoJogo = sala => ({sala, seq:1, fase:"lobby", atual:null, perg:null, sel:null, removidas:[], cartas:null, votos:{}, resultado:null, dica:null,
  fala:"Au au! Eu sou a Fini. Quem vai primeiro?", jog:Object.fromEntries(IDS.map(i=>[i,novoJogador()]))});
let G; try { G = JSON.parse(localStorage.getItem(CHAVE)); } catch {}
if (!G || !G.jog) G = novoJogo(novaSala());
let cli = null, broker = 0, ligado = false, relogio = null;
const visto = {};
const topo = () => "showdafini/" + G.sala;

/* ---------- som ---------- */
let ac = null;
$("bSom").onclick = () => { if (ac) { ac.close(); ac=null; $("bSom").textContent="🔇 Ligar som"; return; }
  ac = new (window.AudioContext||window.webkitAudioContext)(); $("bSom").textContent="🔊 Som ligado"; toca("certo"); };
function toca(tipo){
  if (!ac) return;
  const notas = {certo:[523,659,784,1047], errado:[300,220,150], suspense:[110,110,117,117,123,123], ajuda:[660,880], latido:[420,300], voto:[990], carta:[500,750,1000], abre:[392,523,659], festa:[523,523,523,698,880,784,880,1047]}[tipo];
  const passo = tipo==="suspense" ? .45 : .14;
  notas.forEach((f,i)=>{ const o=ac.createOscillator(), g=ac.createGain(), t=ac.currentTime+i*passo;
    o.type = tipo==="errado"?"sawtooth":"triangle"; o.frequency.value=f;
    g.gain.setValueAtTime(.18,t); g.gain.exponentialRampToValueAtTime(.001,t+passo*1.6);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t+passo*1.7); });
}
$("bTela").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
let pedindoReset = 0;
$("bReset").onclick = () => {
  if (Date.now()-pedindoReset > 3000) { pedindoReset = Date.now(); $("bReset").textContent="Clique de novo para zerar"; setTimeout(()=>$("bReset").textContent="↺ Novo jogo",3000); return; }
  clearTimeout(relogio); const seq = G.seq+1, faceis = IDS.filter(i=>G.jog[i].facil); G = novoJogo(G.sala); G.seq = seq; faceis.forEach(i=>G.jog[i].facil=true); $("bReset").textContent="↺ Novo jogo"; muda();
};

/* ---------- regras ---------- */
const eu = () => G.jog[G.atual];
// perguntas 1-4 fáceis, 5-7 médias, 8-10 difíceis, 11-15 muito difíceis, 16 a do Chocolate
const faixa = n => n < 4 ? 1 : n < 7 ? 2 : n < 10 ? 3 : 4;
function monta(q){ const ops = sorteia(q.slice(2)); return {assunto:q[0], texto:q[1], ops, certa:ops.indexOf(q[2])}; }
function proximaPergunta(){
  G.perg = monta(sortear(G.atual));
  G.sel=null; G.removidas=[]; G.cartas=null; G.votos={}; G.resultado=null; G.dica=null; G.fase="pergunta"; G.seq++;
  const n = eu().acertos, nome = PESSOAS[G.atual].nome;
  G.fala = n===TOTAL-1 ? nome+", é a pergunta do CHOCOLATE! Aqui não vale ajuda." : nome+", "+nomeNivel(n).toLowerCase()+". Assunto: "+G.perg.assunto+".";
}
function comecar(p){
  if (G.fase!=="lobby" || !G.jog[p] || G.jog[p].fim) return;
  G.atual = p; proximaPergunta(); toca("latido");
}
function revela(){
  const certo = G.sel === G.perg.certa, nome = PESSOAS[G.atual].nome;
  if (certo) { eu().acertos++; G.fase="certo";
    if (eu().acertos>=TOTAL) { eu().fim=true; G.fala="AU AU AU! "+nome+" zerou o Show da Fini!"; }
    else G.fala = "Certa resposta! Muito bem, "+nome+"!";
    toca("certo");
  } else { eu().fim=true; G.fase="errado"; G.fala="Que pena, "+nome+"... Você acertou "+eu().acertos+" pergunta(s)."; toca("errado"); }
  G.seq++; muda();
}
function proximo(){
  if (G.fase==="certo" && !eu().fim) proximaPergunta();
  else if (G.fase==="certo" || G.fase==="errado") {
    G.atual=null; G.perg=null; G.seq++;
    G.fase = IDS.every(i=>G.jog[i].fim) ? "podio" : "lobby";
    G.fala = G.fase==="podio" ? "E o chocolate vai para..." : "Quem é o próximo?";
    if (G.fase==="podio") toca("festa");
  }
}
function ajuda(k){
  if (G.fase!=="pergunta" || eu().acertos===TOTAL-1) return;
  const j = eu(); G.sel = null;
  if (k==="pulo") { if (j.pulos<1) return; j.pulos--; proximaPergunta(); G.fala="Pulou! Restam "+j.pulos+" pulo(s)."; carimbo("PULOU! ⏭", "duvida"); }
  else if (k==="cartas") { if (!j.cartas) return; chuva(["🃏"], 18); j.cartas=false; G.fase="cartas"; G.cartas={baralho:sorteia([0,1,2,3]), escolhida:null}; G.fala="Escolha uma carta no seu celular!"; }
  else if (k==="univ") { if (!j.univ) return; chuva(["🎓"], 18); j.univ=false; G.fase="univ"; G.votos={}; G.resultado=null; G.fala="Universitários, votem no celular! Sem falar, hein?"; }
  else if (k==="ia") { if (!j.ia) return; carimbo("🤖 FiniIA farejando... 🐽", "duvida"); chuva(["🤖","🐾","💡"], 24); j.ia=false; G.dica=G.perg.certa; G.fala="🤖 FiniIA: farejei todas as opções... a resposta é a letra "+LETRAS[G.dica]+", "+G.perg.ops[G.dica]+"!"; }
  else return;
  G.seq++; toca("ajuda");
}
function escolheCarta(i){
  if (G.fase!=="cartas" || G.cartas.escolhida!==null || !(i>=0&&i<4)) return;
  G.cartas.escolhida=i; toca("carta"); const v=G.cartas.baralho[i];
  G.fala = v===0 ? "Ih, saiu o REI! Não elimina nada." : "Saiu "+(v===1?"o ÁS":"o "+v)+"! Elimina "+v+" errada(s).";
  G.seq++; toca("ajuda"); relogio = setTimeout(fimCartas, 3000);
}
function fimCartas(){
  if (G.fase!=="cartas") return;
  const v = G.cartas.baralho[G.cartas.escolhida];
  G.removidas = sorteia([0,1,2,3].filter(i=>i!==G.perg.certa && !G.removidas.includes(i))).slice(0,v);
  if (G.dica===null) G.fala="E agora, qual é a resposta?";
  G.fase="pergunta"; G.seq++; muda();
}
function fimVoto(){
  if (G.fase!=="univ") return;
  G.resultado = {...G.votos}; G.fase="pergunta"; G.fala="Os universitários falaram. A decisão é sua!"; G.seq++; toca("ajuda");
}

/* ---------- mensagens dos celulares ---------- */
function acao(m){
  if (!IDS.includes(m.p)) return;
  const novo = !visto[m.p] || Date.now()-visto[m.p] > 12000;
  visto[m.p] = Date.now();
  if (m.t==="oi" || m.t==="ping") { if (novo || m.t==="oi") muda(); return; }
  if (m.seq !== G.seq) return publica();
  const vez = m.p === G.atual;
  if (m.t==="comecar") comecar(m.p);
  else if (m.t==="voto") { if (G.fase!=="univ" || vez || m.p in G.votos || !(m.i>=0&&m.i<4) || G.removidas.includes(m.i)) return;
    G.votos[m.p]=m.i; toca("voto"); if (Object.keys(G.votos).length>=IDS.length-1) fimVoto(); }
  else if (!vez) return;
  else if (m.t==="escolher") { if (G.fase!=="pergunta" || !(m.i>=0&&m.i<4) || G.removidas.includes(m.i)) return; G.sel=m.i; G.fala="Posso confirmar a letra "+LETRAS[m.i]+"?"; }
  else if (m.t==="confirmar") { if (G.fase!=="pergunta" || G.sel===null) return; G.fase="suspense"; G.seq++; G.fala="Está certo disso? Vamos ver..."; toca("suspense"); relogio=setTimeout(revela,3000); }
  else if (m.t==="ajuda") ajuda(m.k);
  else if (m.t==="carta") escolheCarta(m.i);
  else if (m.t==="fimvoto") fimVoto();
  else if (m.t==="proxima") proximo();
  else return;
  muda();
}

/* ---------- envio do estado (sem a resposta certa antes da hora) ---------- */
function publica(){
  if (!cli || !ligado) return;
  const revelado = G.fase==="certo" || G.fase==="errado";
  const e = {seq:G.seq, fase:G.fase, atual:G.atual, fala:G.fala, jog:G.jog, sel:G.sel, removidas:G.removidas, dica:G.dica, resultado:G.resultado,
    votou:Object.keys(G.votos),
    perg: G.perg ? {assunto:G.perg.assunto, texto:G.perg.texto, ops:G.perg.ops, certa: revelado ? G.perg.certa : null} : null,
    cartas: G.cartas ? {escolhida:G.cartas.escolhida, valor: G.cartas.escolhida===null ? null : G.cartas.baralho[G.cartas.escolhida]} : null};
  cli.publish(topo()+"/estado", JSON.stringify(e), {retain:true});
}
function muda(){ try { localStorage.setItem(CHAVE, JSON.stringify(G)); } catch {} publica(); desenha(); }

/* ---------- desenho ---------- */
const nomeCarta = v => ["K","A","2","3"][v];
const online = i => visto[i] && Date.now()-visto[i] < 12000;
const linkCelular = () => new URL("celular.html#"+G.sala+"-"+broker, location.href).href;
function podio(){
  const usadas = j => (j.cartas?0:1)+(j.univ?0:1)+(j.ia?0:1)+(3-j.pulos);
  const r = IDS.slice().sort((a,b)=>G.jog[b].acertos-G.jog[a].acertos || usadas(G.jog[a])-usadas(G.jog[b]));
  const topo1 = r.filter(i=>G.jog[i].acertos===G.jog[r[0]].acertos && usadas(G.jog[i])===usadas(G.jog[r[0]]));
  return `<h1>🍫 ${topo1.map(i=>esc(PESSOAS[i].nome)).join(" e ")} 🍫</h1>
    <h2 style="text-align:center">${topo1.length>1?"Empate! Dividam o chocolate!":"ganhou o chocolate!"}</h2>
    <div class="linha">${r.map(i=>`<div class="cartao" ${topo1.includes(i)?'style="border-color:#ffd23f;transform:scale(1.12)"':""}><img class="avatar" src="${PESSOAS[i].foto}"><b>${PESSOAS[i].nome}</b><br>${G.jog[i].acertos} acerto(s)<br><small>${usadas(G.jog[i])} ajuda(s)</small></div>`).join("")}</div>
    <p style="text-align:center">Desempate: quem usou menos ajudas.</p>`;
}
let cenaAnt="", perguntaAnt="", faseAnt=null;
const contador = n => (n===TOTAL-1?"🍫 ":"")+`Pergunta <b>${n+1}</b> de ${TOTAL}`;
function desenha(){
  const c = $("centro");
  const cena = G.fase==="lobby"||G.fase==="podio" ? G.fase : G.perg.texto;
  const nova = cena!==cenaAnt, mudouFase = G.fase!==faseAnt, inicio = faseAnt===null, antes_ = faseAnt;
  cenaAnt=cena; faseAnt=G.fase;
  if (nova) { c.classList.remove("entra"); void c.offsetWidth; c.classList.add("entra"); if (!inicio && G.perg) toca("abre"); }
  else if (mudouFase) c.classList.remove("entra");
  if (G.fase==="lobby") {
    c.innerHTML = `<h1 class="titulo">${letras("SHOW DA FINI")}</h1>
      <div class="linha"><div id="qr"></div><div style="max-width:20em">
        <p><b class="ouro">Celulares:</b> apontem a câmera para o código, ou abram:</p>
        <p style="word-break:break-all;margin:.4em 0">${esc(linkCelular())}</p>
        <p class="${ligado?"on":"off"}">${ligado?"● TV conectada":"● conectando... confira a internet"}</p></div></div>
      <div id="cartoes">${IDS.map(i=>{const j=G.jog[i];return `<div class="cartao"><img class="avatar" src="${PESSOAS[i].foto}"><b>${PESSOAS[i].nome}</b><br>
        <small class="${online(i)?"on":"off"}">${online(i)?"● no celular":"○ aguardando"}</small><br>
        ${j.fim?`<b class="ouro">${j.acertos} acerto(s)</b>`:`<button data-p="${i}">Jogar</button><br><button class="nivel" data-f="${i}">${j.facil?"🐶 Mais fácil":"⭐ Normal"}</button>`}</div>`}).join("")}</div>`;
    const q = qrcode(0,"M"); q.addData(linkCelular()); q.make(); $("qr").innerHTML = q.createSvgTag({scalable:true, margin:1});
    c.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{const j=G.jog[b.dataset.f]; j.facil=!j.facil; muda();});
    c.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{comecar(b.dataset.p); muda();});
  } else if (G.fase==="podio") c.innerHTML = podio();
  else {
    const p = PESSOAS[G.atual], q = G.perg, rev = G.fase==="certo"||G.fase==="errado";
    let extra = "";
    if (G.fase==="cartas") extra = `<div class="cartas">${[0,1,2,3].map(i=>G.cartas.escolhida===i?`<div class="carta virada">${nomeCarta(G.cartas.baralho[i])}</div>`:`<div class="carta">${i+1}</div>`).join("")}</div>`;
    else if (G.fase==="univ") extra = `<div class="linha">${IDS.filter(i=>i!==G.atual).map(i=>`<div class="cartao"><img class="avatar" src="${PESSOAS[i].foto}">${i in G.votos?"✅ votou":"🤔 pensando"}</div>`).join("")}</div><div class="linha"><button id="bVoto">Encerrar votação</button></div>`;
    else if (G.resultado && G.fase==="pergunta") extra = `<div class="barras">${LETRAS.map((l,k)=>{const q_=Object.keys(G.resultado).filter(i=>G.resultado[i]===k);return `<div class="col"><small>${q_.map(i=>PESSOAS[i].nome).join("<br>")}</small><div class="barra" style="height:${q_.length*1.3+.15}em"></div><b>${l}</b></div>`}).join("")}</div>`;
    else if (rev) extra = `<div class="linha"><button class="principal" id="bProx">${G.fase==="certo"&&!eu().fim?"Próxima pergunta ▶":"Continuar ▶"}</button></div>`;
    c.innerHTML = `<div class="linha"><img class="avatar" src="${p.foto}" id="daVez"><h2>${p.nome}</h2><div id="contador">${contador(Math.min(eu().acertos - (G.fase==="certo"?1:0), TOTAL-1))}</div></div>
      <div class="pergunta">${esc(q.texto)}</div>
      <div id="ops">${q.ops.map((o,i)=>`<div class="op ${G.removidas.includes(i)?"fora":""} ${rev&&i===q.certa?"certa":G.fase==="errado"&&i===G.sel?"errada":!rev&&i===G.sel?"sel":""}"><b>${LETRAS[i]}</b><span>${esc(o)}</span></div>`).join("")}</div>${extra}`;
    if ($("bVoto")) $("bVoto").onclick=()=>{fimVoto(); muda();};
    if ($("bProx")) $("bProx").onclick=()=>{proximo(); muda();};
  }
  const j = G.atual ? eu() : null;
  $("fini").src = "img/" + (G.fase==="errado"?"fini_triste":G.fase==="certo"||G.fase==="podio"?"fini_feliz":G.fase==="suspense"?"fini_suspense":"fini") + ".jpg";
  const f=$("fala"); if (f.textContent!==G.fala) { f.textContent = G.fala; repete(f,"pop"); }
  if (mudouFase) {
    document.body.dataset.fase=G.fase; repete($("fini"),"pula");
    if (!inicio && G.fase==="certo") { confete(eu().fim?400:150); carimbo(eu().fim?"CAMPEÃO! 🏆":"CERTA RESPOSTA!", "bom"); chuva(["⭐","✨","🦴"], 24); }
    if (!inicio && G.fase==="errado") carimbo("QUE PENA!", "ruim");
    if (!inicio && G.fase==="suspense") carimbo("Será?... 🥁", "duvida");
    if (antes_==="lobby" && G.fase==="pergunta") apresenta(PESSOAS[G.atual]);
    if (G.fase==="podio") chuva(["🍫","🍫","🎉","🐾"], 60);
    if (!inicio && G.fase==="errado") repete($("palco"),"treme");
    if (G.fase==="podio") confete(500);
  }
  $("ajudas").innerHTML = j ? [["🃏 Cartas",j.cartas],["🎓 Universitários",j.univ],["🤖 FiniIA",j.ia]].map(([n,v])=>`<span class="ajuda ${v?"":"usada"}">${n}</span>`).join("")+`<span class="ajuda ${j.pulos?"":"usada"}">⏭ Pulos: ${j.pulos}</span>` : "";
}

/* ---------- conexão ---------- */
function ligar(){
  cli = conectar(broker, c => { ligado=true; c.subscribe(topo()+"/acao"); muda(); }, (t,m)=>acao(m), () => { if (ligado) { ligado=false; desenha(); } });
  const este = cli;
  setTimeout(()=>{ if (!ligado && cli===este) { este.end(true); broker=(broker+1)%BROKERS.length; ligar(); desenha(); } }, 8000);
}
desenha(); ligar();
if (G.fase==="suspense") relogio=setTimeout(revela,1500);
if (G.fase==="cartas" && G.cartas.escolhida!==null) relogio=setTimeout(fimCartas,1500);
let antes = "";
setInterval(()=>{ publica(); const agora = IDS.map(online).join(); if (agora!==antes) { antes=agora; if (G.fase==="lobby") desenha(); } }, 4000);
