window.PESSOAS = {
  edihone:{nome:"Edihone",foto:"img/edihone.jpg"}, jessica:{nome:"Jessica",foto:"img/jessica.jpg"},
  sofia:{nome:"Sofia",foto:"img/sofia.jpg"}, vitor:{nome:"Vitor",foto:"img/vitor.jpg"}
};
window.IDS = Object.keys(PESSOAS);
window.LETRAS = ["A","B","C","D"];
window.TOTAL = 16;
window.$ = id => document.getElementById(id);
window.esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
window.nomeNivel = n => n >= TOTAL ? "CHOCOLATE 🍫" : n === TOTAL-1 ? "Pergunta do Chocolate 🍫" : "Pergunta " + (n+1);
window.conectar = function(i, aoConectar, aoMensagem, aoCair){
  const c = mqtt.connect(BROKERS[i], {clientId:"fini_"+Math.random().toString(16).slice(2), reconnectPeriod:2000, connectTimeout:7000});
  c.on("connect", () => aoConectar(c));
  c.on("message", (t, m) => { let d; try { d = JSON.parse(m.toString()); } catch { return; } if (d && typeof d === "object") aoMensagem(t, d); });
  c.on("close", () => aoCair && aoCair());
  return c;
};
