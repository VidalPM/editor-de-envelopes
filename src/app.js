/* Editor de Envelopes AD Paranaguá — aplicativo independente.
   Tudo fica guardado só neste aparelho (IndexedDB). Nenhum dado de membro sai para a internet. */
var APP_NOME="Editor de Envelopes AD Paranaguá",APP_VERSAO="1.0";
var MESES_F=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
var EDIT_GUARD_MSG="As alterações que ainda não foram salvas serão perdidas.";
IMG_PROFILES.foto={max:640,target:70000};IMG_PROFILES.logo={max:512,target:60000};

/* ---------- utilidades ---------- */
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function plain(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g," ").trim();}
function todayISO(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function fmtISO(s){var m=String(s||"").match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+"/"+m[2]+"/"+m[1]:(s||"");}
function porNome(a,b){return String(a.name).localeCompare(String(b.name),"pt-BR",{sensitivity:"base"})||String(a.code||"").localeCompare(String(b.code||""),"pt-BR",{numeric:true});}
function idTxt(t){return t.code?"Cód. "+t.code:"";}
function pessoaInfo(t){return (idTxt(t)||"Sem código")+(t.phone?" • "+t.phone:"")+(t.photo?"":" • sem foto");}
function novoId(){return "m"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);}
function ftHtml(src){return src?'<img class="ft" src="'+esc(src)+'" alt="">':'<span class="ft" aria-hidden="true">👤</span>';}
function plural(n,um,varios){return n+" "+(n===1?um:varios);}

/* ---------- dados no aparelho ---------- */
var DB=null,_salvar=null,_idb=null,canal=null;
function dbVazio(){return aplicarPadrao({v:1,church:{name:"",city:"",logo:"",pix:{key:"",ktype:"auto",pname:"",city:""}},members:[],envTpls:[],envDeliv:{items:{},hist:[]}});}
/* arte padrão nova chega a todas as igrejas: troca o modelo que a igreja não mexeu; se ela mexeu, guarda o dela e põe o novo ao lado; o que ela excluiu não volta */
function marcaModelo(t){var c=JSON.parse(JSON.stringify(t)),h=5381;delete c.id;delete c.name;c=JSON.stringify(c);for(var i=0;i<c.length;i++) h=(h*33^c.charCodeAt(i))>>>0;return h.toString(36)+c.length.toString(36);}
function aplicarPadrao(d){d.padrao=d.padrao||{};MODELOS_PADRAO.forEach(function(m){
  var h=marcaModelo(m),v=d.padrao[m.id],novo=JSON.parse(JSON.stringify(m)),i=-1;if(v&&v.h===h) return;
  d.envTpls.forEach(function(t,k){if(t.id===(v?v.id:m.id)) i=k;});if(v&&i<0) return;
  if(i>=0&&marcaModelo(d.envTpls[i])===(v?v.h:h)){novo.id=d.envTpls[i].id;d.envTpls[i]=novo;}
  else{if(i>=0){novo.id=m.id+"-"+h;novo.name=m.name+" (novo)";}d.envTpls.push(novo);}
  d.padrao[m.id]={h:h,id:novo.id};});return d;}
function db(){return DB;}
function arrumar(d){var z=dbVazio();d=d&&typeof d==="object"?d:{};d.church=Object.assign(z.church,d.church);if(!Array.isArray(d.members)) d.members=[];if(!Array.isArray(d.envTpls)){d.envTpls=z.envTpls;d.padrao=z.padrao;}if(!d.envDeliv||!d.envDeliv.items) d.envDeliv=z.envDeliv;d.v=1;return aplicarPadrao(d);}
function idb(){return _idb||(_idb=new Promise(function(ok,erro){var r=indexedDB.open("editor-envelopes",1);r.onupgradeneeded=function(){r.result.createObjectStore("kv");};r.onsuccess=function(){ok(r.result);};r.onerror=function(){_idb=null;erro(r.error);};}));}
function lerDb(){return idb().then(function(b){return new Promise(function(ok,erro){var q=b.transaction("kv").objectStore("kv").get("db");q.onsuccess=function(){ok(q.result);};q.onerror=function(){erro(q.error);};});});}
function gravar(){clearTimeout(_salvar);_salvar=null;return idb().then(function(b){return new Promise(function(ok,erro){var t=b.transaction("kv","readwrite");t.objectStore("kv").put(DB,"db");t.oncomplete=function(){if(canal) canal.postMessage("mudou");ok();};t.onerror=t.onabort=function(){erro(t.error);};});})
  .catch(function(){toast("Não foi possível salvar neste aparelho. Baixe uma cópia de segurança agora para não perder o trabalho.","error");});}
function saveDb(){if(!_salvar) _salvar=setTimeout(gravar,200);}
document.addEventListener("visibilitychange",function(){if(document.hidden&&_salvar) gravar();});
window.addEventListener("pagehide",function(){if(_salvar) gravar();});

/* ---------- janelas e avisos ---------- */
function toast(msg,type){
  var ds=document.querySelectorAll("dialog.dlg[open]"),pai=ds[ds.length-1]||document.body,c=[].slice.call(pai.children).filter(function(x){return x.classList.contains("toast-container");})[0];
  if(!c){c=document.createElement("div");c.className="toast-container";c.setAttribute("role","status");c.setAttribute("aria-live","polite");pai.appendChild(c);}
  var t=document.createElement("div");t.className="toast-item";if(type==="error") t.style.background="#9f1239";else if(type==="success") t.style.background="#065f46";t.textContent=msg;c.appendChild(t);c.classList.add("show");
  setTimeout(function(){t.remove();if(!c.children.length) c.classList.remove("show");},type==="error"?6000:3200);
}
function guardedClose(d){
  if(!d._guard){d._allowClose=true;d.close();return;}if(d._asking) return;d._asking=true;
  openDialog('<div class="dw"><h2>Sair sem salvar?</h2><p class="help" style="margin:0;font-size:.85rem">'+esc(d._guard)+'</p><div class="linha" style="justify-content:flex-end"><button class="btn-main" data-close>Continuar editando</button><button class="btn-danger" data-leave>Sair sem salvar</button></div></div>',function(c){
    c.querySelector("[data-leave]").addEventListener("click",function(){d._guard=null;d._allowClose=true;c.close();d.close();});}).addEventListener("close",function(){d._asking=false;});
}
function openDialog(html,onOpen){
  var d=document.createElement("dialog");d.className="dlg";
  d.innerHTML='<div class="dlg-panel"><div class="sheet-handle" aria-hidden="true"></div><button type="button" class="dialog-close-btn" data-close aria-label="Fechar">✕</button>'+html+"</div>";
  document.body.appendChild(d);
  d.addEventListener("close",function(){if(d._guard&&!d._allowClose){try{d.showModal();}catch(x){}setTimeout(function(){guardedClose(d);},0);return;}d.remove();if(!document.querySelector("dialog.dlg[open]")) inicio();});
  var baixo=null;d.addEventListener("pointerdown",function(e){baixo=e.target;});
  d.addEventListener("click",function(e){if((e.target===d&&baixo===d)||e.target.closest("[data-close]")){e.preventDefault();guardedClose(d);}});
  d.addEventListener("cancel",function(e){if(d._guard){e.preventDefault();guardedClose(d);}});
  d.showModal();if(onOpen) onOpen(d);return d;
}
function openConfirm(msg,sim){openDialog('<div class="dw"><h2>Confirmar</h2><p class="help" style="margin:0;font-size:.85rem">'+esc(msg)+'</p><div class="linha" style="justify-content:flex-end"><button class="btn-soft" data-close>Cancelar</button><button class="btn-danger" data-sim>Sim, continuar</button></div></div>',function(d){d.querySelector("[data-sim]").addEventListener("click",function(){d.close();sim();});});}
function fechar(d){d._guard=null;d._allowClose=true;d.close();}
function escolher(accept,cb,opt){var i=document.createElement("input");i.type="file";if(accept) i.accept=accept;if(opt&&opt.varios) i.multiple=true;if(opt&&opt.pasta) i.webkitdirectory=true;i.style.display="none";document.body.appendChild(i);i.onchange=function(){var f=[].slice.call(i.files||[]);i.remove();if(f.length) cb(opt&&(opt.varios||opt.pasta)?f:f[0]);};i.oncancel=function(){i.remove();};i.click();}
function pickFile(cb,perfil){escolher("image/*",function(f){compressFile(f,perfil,cb);});}
/* imprime um relatório simples */
function printReport(h){var fr=document.createElement("iframe");fr.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";document.body.appendChild(fr);var w=fr.contentWindow;w.document.open();
  w.document.write('<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>'+esc(APP_NOME)+'</title><style>@page{size:A4;margin:14mm}body{font:11pt Arial,sans-serif}h1{font-size:15pt;margin:0}table{width:100%;border-collapse:collapse}th,td{border:1px solid #bbb;padding:4px 6px;text-align:left}tr{break-inside:avoid}</style></head><body><p style="margin:0">'+esc(db().church.name)+"</p>"+h+"</body></html>");w.document.close();
  setTimeout(function(){w.focus();w.print();},250);setTimeout(function(){fr.remove();},120000);}

/* ---------- tela inicial ---------- */
function inicio(){
  var c=DB.church,P=envPeople(),sem=P.filter(function(m){return !m.photo;}).length,n=P.length;
  document.getElementById("app").innerHTML='<header class="topo"><div class="topo-in">'+(c.logo?'<img src="'+esc(c.logo)+'" alt="">':"")+'<div class="topo-t"><small>'+APP_NOME+"</small><b>"+esc(c.name||"Coloque o nome da sua igreja")+"</b>"+(c.city?"<small>"+esc(c.city)+"</small>":"")+'</div><button class="btn-soft" data-go="igreja">✏️ Dados da igreja</button></div></header>'+
    '<main class="corpo">'+(!c.name||!n?'<div class="aviso"><b>Para começar:</b> 1) preencha os dados da igreja; 2) coloque a lista de membros; 3) gere os envelopes.</div>':"")+
    (n&&!pixPayload({})?'<div class="aviso">⚠️ A chave PIX da igreja não está preenchida: os envelopes saem sem o QR do PIX. <button class="btn-soft btn-sm" data-go="igreja">Preencher</button></div>':"")+
    '<div class="blocos">'+[
      ["membros","👥","Lista de membros",n?plural(n,"membro","membros")+(sem?" • "+sem+" sem foto":""):"Importar PDF, pasta de fotos ou planilha",""],
      ["editor","✉️","Editor de envelope","Arte, nome, código, foto e QR do PIX",""],
      ["todos","📚","Gerar todos os envelopes",n?"Um PDF com "+plural(n,"envelope","envelopes"):"Primeiro coloque a lista de membros","forte"],
      ["varios","☑️","Escolher alguns membros","Marque os nomes e gere só esses",""],
      ["um","👤","Envelope individual","Escolha um membro",""],
      ["entrega","📋","Entrega dos envelopes","Prontos, entregues e os que faltam",""],
      ["copia","💾","Cópia de segurança e modelos","Guardar, trocar de aparelho, passar a arte",""],
      ["compartilhar","📤","Compartilhar o aplicativo","Enviar para outra igreja, sem os seus dados",""]
    ].map(function(b){return '<button class="bloco '+b[4]+'" data-go="'+b[0]+'"><i aria-hidden="true">'+b[1]+"</i><span><b>"+b[2]+"</b><small>"+b[3]+"</small></span></button>";}).join("")+
    '</div><p class="help" style="text-align:center">Os dados ficam só neste aparelho. Faça a cópia de segurança de vez em quando. • Versão '+APP_VERSAO+"</p></main>";
}
function modeloAtual(){var id="";try{id=localStorage.getItem("ede_last")||"";}catch(e){}var L=envTpls();return L.filter(function(x){return x.id===id;})[0]||L[0]||envNewTpl();}
/* com mais de um modelo, pergunta qual usar */
function comModelo(cb){var L=envTpls();if(L.length<2){if(!L.length){L.push(envNewTpl());saveDb();}cb(L[0]);return;}var at=modeloAtual();
  openDialog('<div class="dw"><h2>Qual modelo de envelope?</h2>'+L.map(function(t){return '<button class="mb-row" data-m="'+esc(t.id)+'"><span><b>'+esc(t.name)+"</b><small>"+String(t.w).replace(".",",")+" x "+String(t.h).replace(".",",")+" mm"+(t.id===at.id?" • usado por último":"")+"</small></span></button>";}).join("")+"</div>",function(d){d.addEventListener("click",function(e){var b=e.target.closest("[data-m]");if(!b) return;var t=L.filter(function(x){return x.id===b.getAttribute("data-m");})[0];try{localStorage.setItem("ede_last",t.id);}catch(x){}fechar(d);cb(t);});});}
var IR={
  igreja:function(){igrejaForm();},membros:function(){membrosDialog();},editor:function(){openEditor();},entrega:function(){envDelivDialog();},copia:function(){copiaDialog();},compartilhar:function(){compartilhar();},
  todos:function(){var P=envPeople();if(!P.length){membrosDialog();return;}comModelo(function(t){envGenDialog(t,P);});},
  varios:function(){if(!envPeople().length){membrosDialog();return;}comModelo(function(t){envPickMany(t);});},
  um:function(){if(!envPeople().length){membrosDialog();return;}
    openDialog('<div class="dw"><h2>👤 Envelope individual</h2><input class="fld" data-q placeholder="Procurar pelo nome ou código" aria-label="Procurar"><div class="mb-list"></div></div>',function(d){var box=d.querySelector(".mb-list"),q=d.querySelector("[data-q]");listar(box,"");q.addEventListener("input",function(){listar(box,q.value);});
      box.addEventListener("click",function(e){var b=e.target.closest("[data-mb]");if(!b) return;var m=acharMembro(b.getAttribute("data-mb"));fechar(d);comModelo(function(t){envGenDialog(t,[m]);});});});}
};
document.addEventListener("click",function(e){var b=e.target.closest("[data-go]");if(b&&IR[b.getAttribute("data-go")]) IR[b.getAttribute("data-go")]();});

/* ---------- dados da igreja ---------- */
function igrejaForm(){var c=DB.church,p=pixIgreja(),logo=c.logo;
  function op(v,l){return '<option value="'+v+'"'+((p.ktype||"auto")===v?" selected":"")+">"+l+"</option>";}
  openDialog('<div class="dw"><h2>⛪ Dados da igreja</h2><div><label class="lbl" for="ig_n">Nome da igreja</label><input class="fld" id="ig_n" value="'+esc(c.name)+'" maxlength="90" placeholder="Ex.: AD Paranaguá – Congregação…"></div>'+
    '<div><label class="lbl" for="ig_c">Cidade / bairro</label><input class="fld" id="ig_c" value="'+esc(c.city)+'" maxlength="60"></div>'+
    '<div style="display:flex;gap:.6rem;align-items:center"><span data-lg></span><div class="linha"><button class="btn-soft btn-sm" data-a="logo">🖼️ Escolher logo</button><button class="btn-soft btn-sm" data-a="semlogo">Remover</button></div></div>'+
    '<div style="background:#eff6ff;border-radius:12px;padding:.7rem;display:grid;gap:.5rem"><b>💠 PIX da igreja</b><div><label class="lbl" for="ig_k">Chave PIX</label><input class="fld" id="ig_k" value="'+esc(p.key)+'" placeholder="CNPJ, telefone, e-mail ou chave aleatória" autocomplete="off"></div>'+
    '<div class="safe-grid-sm"><div><label class="lbl" for="ig_t">Tipo da chave</label><select class="fld" id="ig_t">'+op("auto","Descobrir sozinho")+op("doc","CPF ou CNPJ")+op("tel","Telefone")+op("email","E-mail")+op("aleat","Chave aleatória")+'</select></div><div><label class="lbl" for="ig_r">Nome de quem recebe</label><input class="fld" id="ig_r" value="'+esc(p.pname)+'" maxlength="40"></div></div>'+
    '<div class="help" style="margin:0">Cada igreja usa a sua própria chave. Leia o QR com o aplicativo do banco e confira o nome antes de imprimir muitos envelopes.</div></div><button class="btn-main" data-a="ok">💾 Salvar</button></div>',function(d){
    var lg=d.querySelector("[data-lg]"),v=function(i){return d.querySelector("#"+i).value.trim();};function ver(){lg.innerHTML=logo?'<img src="'+esc(logo)+'" alt="Logo" style="width:60px;height:60px;object-fit:contain">':"Sem logo";}ver();
    d.addEventListener("input",function(){d._guard=EDIT_GUARD_MSG;});
    d.addEventListener("click",function(e){var b=e.target.closest("[data-a]");if(!b) return;var a=b.getAttribute("data-a");
      if(a==="logo") pickFile(function(x){logo=x;d._guard=EDIT_GUARD_MSG;ver();},"logo");if(a==="semlogo"){logo="";d._guard=EDIT_GUARD_MSG;ver();}
      if(a==="ok"){if(!v("ig_n")){toast("Digite o nome da igreja.","error");d.querySelector("#ig_n").focus();return;}c.name=v("ig_n");c.city=v("ig_c");c.logo=logo;Object.assign(pixIgreja(),{key:v("ig_k"),ktype:v("ig_t"),pname:v("ig_r")});saveDb();fechar(d);toast("Dados da igreja salvos.","success");}});
  });}

/* ---------- membros ---------- */
function acharMembro(id){return DB.members.filter(function(m){return m.id===id;})[0];}
function listar(box,q){q=plain(q);var L=envPeople().filter(function(m){return !q||plain(m.name+" "+(m.code||"")).indexOf(q)>=0;});
  box.innerHTML=L.map(function(m){return '<button class="mb-row" data-mb="'+esc(m.id)+'">'+ftHtml(m.photo)+"<span><b>"+esc(m.name)+"</b><small>"+esc(pessoaInfo(m))+"</small></span></button>";}).join("")||'<p class="help">'+(q?"Nenhum membro encontrado.":"A lista está vazia. Use um dos botões acima para colocar os membros.")+"</p>";}
function membrosDialog(){
  openDialog('<div class="dw"><h2>👥 Lista de membros <span data-n></span></h2>'+
    '<div class="blocos" style="gap:.45rem"><button class="btn-main" data-a="pdf">📄 Importar PDF</button><button class="btn-main" data-a="pasta">📁 Importar pasta de fotos</button><button class="btn-soft" data-a="fotos">🖼️ Escolher várias fotos</button><button class="btn-soft" data-a="plan">📊 Planilha (Excel ou CSV)</button><button class="btn-soft" data-a="colar">📋 Colar uma lista</button><button class="btn-soft" data-a="novo">➕ Digitar um membro</button></div>'+
    '<div class="help" style="margin:0">Na pasta de fotos, o nome de cada arquivo deve ser o <b>nome completo da pessoa</b> (ex.: Maria José da Silva.jpg). O aplicativo mostra tudo para conferir antes de salvar.</div>'+
    '<input class="fld" data-q placeholder="Procurar pelo nome ou código" aria-label="Procurar"><div class="mb-list"></div>'+
    '<div class="linha"><button class="btn-soft" data-a="gerar">⬇️ Gerar PDF da lista (foto, nome e código)</button><button class="btn-danger" data-a="limpar">🗑 Apagar toda a lista</button></div></div>',function(d){
    d.classList.add("largo");var box=d.querySelector(".mb-list"),q=d.querySelector("[data-q]");
    function ver(){var s=box.scrollTop;listar(box,q.value);box.scrollTop=s;d.querySelector("[data-n]").textContent="("+envPeople().length+")";}ver();q.addEventListener("input",ver);
    box.addEventListener("click",function(e){var b=e.target.closest("[data-mb]");if(b) memberForm(acharMembro(b.getAttribute("data-mb")),ver);});
    d.addEventListener("click",function(e){var b=e.target.closest("[data-a]");if(!b) return;var a=b.getAttribute("data-a");
      if(a==="novo") memberForm(null,ver);
      if(a==="pdf") escolher("application/pdf,.pdf",function(f){importarPdf(f,ver);});
      if(a==="pasta") escolher("",function(L){importarFotos(L,ver);},{pasta:true});
      if(a==="fotos") escolher("image/*",function(L){importarFotos(L,ver);},{varios:true});
      if(a==="plan") escolher(".xlsx,.csv,.txt",function(f){importarPlanilha(f,ver);});
      if(a==="colar") colarLista(ver);
      if(a==="gerar") gerarListaPdf(b);
      if(a==="limpar"&&DB.members.length) openConfirm("Apagar os "+DB.members.length+" membros deste aparelho, com as fotos? Os modelos de envelope continuam. Faça antes uma cópia de segurança se ainda for precisar da lista.",function(){DB.members=[];DB.envDeliv={items:{},hist:[]};DB.envTpls.forEach(function(t){delete t.perMember;});saveDb();ver();toast("Lista apagada.","success");});
    });
  });}
function gerarListaPdf(b){var P=envPeople();if(!P.length){toast("A lista de membros está vazia.","error");return;}b.disabled=true;listaPdf(DB.church.name,P,function(blob,n){b.disabled=false;envDownload(blob,"lista-de-membros-"+envSlug(DB.church.name||"igreja")+".pdf");toast(plural(P.length,"membro","membros")+" no PDF, "+n+" com foto.","success");});}
function memberForm(m,depois){var novo=!m,foto=m?m.photo:"";
  openDialog('<div class="dw"><h2>'+(novo?"➕ Novo membro":"✏️ Editar membro")+'</h2><div style="display:grid;justify-items:center;gap:.4rem"><span data-ft></span><div class="linha"><button class="btn-soft btn-sm" data-a="foto">📸 Escolher foto</button><button class="btn-soft btn-sm" data-a="semfoto">Remover foto</button></div></div>'+
    '<div><label class="lbl" for="mf_n">Nome completo</label><input class="fld" id="mf_n" maxlength="160" value="'+esc(m?m.name:"")+'"></div><div class="safe-grid-sm"><div><label class="lbl" for="mf_c">Código de membro</label><input class="fld" id="mf_c" maxlength="40" value="'+esc(m?m.code:"")+'"></div><div><label class="lbl" for="mf_t">Telefone (opcional)</label><input class="fld" id="mf_t" maxlength="40" inputmode="tel" value="'+esc(m?m.phone:"")+'"></div></div><div class="linha"><button class="btn-main" data-mf-save data-a="ok" style="flex:1">💾 Salvar</button>'+(novo?"":'<button class="btn-danger" data-a="del">🗑 Excluir</button>')+"</div></div>",function(d){
    var ft=d.querySelector("[data-ft]"),v=function(i){return d.querySelector("#"+i).value.replace(/\s+/g," ").trim();};function ver(){ft.innerHTML='<span class="rv-c" style="border:0;padding:0">'+ftHtml(foto)+"</span>";}ver();
    d.addEventListener("input",function(){d._guard=EDIT_GUARD_MSG;});
    d.addEventListener("click",function(e){var b=e.target.closest("[data-a]");if(!b) return;var a=b.getAttribute("data-a");
      if(a==="foto") pickFile(function(x){foto=x;d._guard=EDIT_GUARD_MSG;ver();},"foto");if(a==="semfoto"){foto="";d._guard=EDIT_GUARD_MSG;ver();}
      if(a==="del") openConfirm("Excluir "+m.name+" da lista?",function(){DB.members=DB.members.filter(function(x){return x!==m;});delete DB.envDeliv.items[m.id];saveDb();fechar(d);if(depois) depois();});
      if(a==="ok"){var n=v("mf_n"),c=v("mf_c");if(!n){toast("Digite o nome.","error");return;}var dup=c&&DB.members.filter(function(x){return x!==m&&plain(x.code)===plain(c);})[0];if(dup){toast("O código "+c+" já é de "+dup.name+".","error");return;}
        if(novo){m={id:novoId()};DB.members.push(m);}
        Object.assign(m,{name:n,code:c,phone:v("mf_t"),photo:foto});saveDb();fechar(d);toast("Membro salvo.","success");if(depois) depois();}});
  });}

/* ---------- importações: tudo passa pela janela de conferência ---------- */
function ocupado(msg){var d=openDialog('<div class="dw" role="status"><h2 data-oc>'+esc(msg)+"</h2></div>");d.querySelector(".dialog-close-btn").remove();d.addEventListener("cancel",function(e){e.preventDefault();});return {t:function(x){d.querySelector("[data-oc]").textContent=x;},fim:function(){d._allowClose=true;d.close();}};}
function importarPdf(f,depois){var o=ocupado("Lendo o PDF…");f.arrayBuffer().then(function(b){return lerPdf(b,function(p,n){o.t("Lendo o PDF… folha "+p+" de "+n);});}).then(function(r){o.fim();
    if(!r.lista.length) throw new Error("Não encontrei nomes de membros neste PDF. Tente a planilha, colar a lista ou a pasta de fotos.");
    if(r.igreja&&!DB.church.name){DB.church.name=r.igreja;saveDb();}conferir(r.lista,{exato:r.exato,aviso:avisoFotos(r)},depois);})
  .catch(function(e){o.fim();toast(/password/i.test(e&&e.name||"")?"Este PDF tem senha. Salve uma cópia sem senha.":(e&&e.name==="InvalidPDFException"?"Este arquivo não é um PDF válido.":(e&&e.message)||"Não consegui ler este PDF."),"error");});}
function avisoFotos(r){if(r.lista.some(function(x){return x.photo;})) return "";
  return (r.imagens?"Este PDF tem "+plural(r.imagens,"imagem","imagens")+", mas não deu para saber de quem é cada uma.":"Este PDF veio sem as fotos dos membros dentro dele.")+" Você pode salvar os nomes agora e depois importar a pasta de fotos.";}
function nomeDoArquivo(n){return n.replace(/\.[^.]+$/,"").normalize("NFC").replace(/[_]+/g," ").replace(/\s*\(\d+\)$/,"").replace(/\s+/g," ").trim();}
function importarFotos(files,depois){
  var L=files.filter(function(f){return /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(f.name)&&!/^\./.test(f.name);});if(!L.length){toast("Não há fotos nesta pasta.","error");return;}
  var o=ocupado("Preparando as fotos…"),R=[],ruins=[],i=0;
  (function prox(){if(i>=L.length){o.fim();if(ruins.length) toast(plural(ruins.length,"foto não pôde ser aberta","fotos não puderam ser abertas")+" ("+ruins.slice(0,3).join(", ")+"). Use JPG ou PNG.","error");if(R.length) conferir(R,{fotos:true},depois);return;}
    var f=L[i++];o.t("Preparando as fotos… "+i+" de "+L.length);var u=URL.createObjectURL(f),im=new Image();
    im.onload=function(){var x=null;try{x=compressImageEl(im,"foto");}catch(e){}URL.revokeObjectURL(u);var n=nomeDoArquivo(f.name),c="",m=n.match(/^(\d{1,8})\s*[-–. ]\s*(\D.*)$/)||null;if(m){c=m[1];n=m[2].trim();}else if((m=n.match(/^(\D.*?)\s*[-–]?\s*(\d{1,8})$/))){n=m[1].trim();c=m[2];}
      if(x) R.push({name:/^\d+$/.test(n)?"":n,code:/^\d+$/.test(n)?n:c,photo:x});else ruins.push(f.name);setTimeout(prox,0);};
    im.onerror=function(){URL.revokeObjectURL(u);ruins.push(f.name);setTimeout(prox,0);};im.src=u;})();
}
function linhasParaMembros(rows){
  rows=rows.map(function(r){return [].slice.call(r||[]).map(function(c){return String(c==null?"":c).replace(/\s+/g," ").trim();});}).filter(function(r){return r.some(Boolean);});
  var col={},hi=-1;for(var i=0;i<Math.min(rows.length,15)&&hi<0;i++){var h=rows[i].map(plain),n=h.findIndex(function(x){return /^(nome|nome completo|nome do membro|membro|nome do\(a\) membro)$/.test(x);});
    if(n>=0){hi=i;col.name=n;col.code=h.findIndex(function(x){return /^(cod(igo)?\.?( d[eo] membro)?|matricula|registro|n[º°o]?\.?|numero|rol|n[º°o]?\.? (do|de) (membro|rol|registro))$/.test(x);});col.phone=h.findIndex(function(x){return /telefone|celular|whats|fone/.test(x);});}}
  if(hi>=0) rows=rows.slice(hi+1);else{var w=Math.max.apply(null,rows.map(function(r){return r.length;}).concat([1])),melhor=-1;for(var c=0;c<w;c++){var nm=rows.filter(function(r){return ehNome(r[c]||"");}).length;if(nm>melhor){melhor=nm;col.name=c;}}
    col.code=-1;for(c=0;c<w;c++) if(c!==col.name&&col.code<0&&rows.filter(function(r){return /^\d{1,8}$/.test(r[c]||"");}).length>=rows.length*.5) col.code=c;}
  return rows.map(function(r){var g=function(k){return col[k]>=0?r[col[k]]||"":"";},o={name:g("name"),code:g("code"),phone:g("phone")};
    if(hi<0&&!o.code&&r.filter(Boolean).length===1){var x=classifica(r[col.name]||"");if(x&&x.nome){o.name=x.nome;o.code=x.cod||"";}}return o;}).filter(function(o){return /[A-Za-zÀ-ÿ]{2}/.test(o.name);});
}
function importarPlanilha(f,depois){f.arrayBuffer().then(function(b){var u=new Uint8Array(b);
    if(u[0]===0x50&&u[1]===0x4b) return plXlsx(b).then(function(S){var best=[];Object.keys(S).forEach(function(k){var L=linhasParaMembros(S[k]);if(L.length>best.length) best=L;});return best;});
    if(u[0]===0xd0&&u[1]===0xcf) throw new Error("Este é um Excel antigo (.xls). Abra e salve como .xlsx ou .csv.");
    var t=new TextDecoder("utf-8").decode(u);if(t.indexOf("\ufffd")>=0) t=new TextDecoder("windows-1252").decode(u);return linhasParaMembros(plCsv(t));})
  .then(function(L){if(!L.length) throw new Error("Não encontrei nomes nesta planilha. Deixe uma coluna com o título “Nome” e outra “Código”.");conferir(L,{},depois);}).catch(function(e){toast((e&&e.message)||"Não consegui ler esta planilha.","error");});}
function colarLista(depois){openDialog('<div class="dw"><h2>📋 Colar uma lista</h2><p class="help" style="margin:0">Uma pessoa por linha. Pode ter o código junto: <b>123 - Maria José da Silva</b>, ou colunas copiadas do Excel.</p><textarea class="fld" rows="9" data-t aria-label="Lista"></textarea><button class="btn-main" data-a>Continuar</button></div>',function(d){d.querySelector("[data-a]").addEventListener("click",function(){var t=d.querySelector("[data-t]").value,L=linhasParaMembros(t.indexOf("\t")>=0||t.indexOf(";")>=0?plCsv(t):t.split(/\r?\n/).map(function(l){return [l];}));if(!L.length){toast("Cole pelo menos um nome.","error");return;}fechar(d);conferir(L,{},depois);});});}

/* liga cada linha importada ao membro que já existe */
function planejar(L){var usados={};
  return L.map(function(r){var x=Object.assign({ext:"",name:"",code:"",phone:"",photo:""},r),livre=function(m){return !usados[m.id];},M=DB.members.filter(livre),pn=plain(x.name),pc=plain(x.code),alvo=null,al="";
    if(x.ext) alvo=M.filter(function(m){return m.ext===x.ext;})[0];
    if(!alvo&&pn){var N=M.filter(function(m){return plain(m.name)===pn;});alvo=N.filter(function(m){return pc&&plain(m.code)===pc;})[0]||(N.length===1&&(!pc||!N[0].code)?N[0]:null);
      if(!alvo&&N.length) al=pc?"Já existe este nome com outro código":"Há mais de uma pessoa com este nome";}
    if(!alvo&&pc&&!al){var C=M.filter(function(m){return plain(m.code)===pc;})[0];if(C){alvo=C;if(pn&&plain(C.name)!==pn) al="Este código é de "+C.name;}}
    if(!alvo&&!al&&pn&&x.photo&&!pc){ /* foto com nome incompleto: aceita só se couber em um único membro */
      var pt=pn.split(" "),A=M.filter(function(m){var k=plain(m.name).split(" ");return pt.length>1&&pt[0]===k[0]&&pt.every(function(w){return k.indexOf(w)>=0;});});if(A.length===1){alvo=A[0];al="Nome parecido: "+A[0].name;x.manterNome=true;}}
    if(alvo) usados[alvo.id]=1;x.alvo=alvo?alvo.id:"";x.al=al;x.ok=!!x.name||!!alvo;if(!x.name&&alvo) x.name=alvo.name;return x;});}
function conferir(lista,op,depois){
  var R=planejar(lista);
  openDialog('<div class="dw"><h2>Confira antes de salvar</h2><div data-r class="help" style="margin:0;font-size:.85rem"></div>'+(op.exato?"":'<div class="help" style="margin:0">Corrija o nome ou o código se algo saiu errado e desmarque quem não deve entrar.</div>')+(op.aviso?'<div class="help" role="status" style="margin:0;color:#9f1239;font-weight:700">⚠️ '+esc(op.aviso)+'</div>':"")+
    '<div class="linha"><button class="btn-soft btn-sm" data-a="todos">Marcar todos</button><button class="btn-soft btn-sm" data-a="nenhum">Desmarcar todos</button></div><div class="rv">'+R.map(function(x,i){var m=x.alvo&&acharMembro(x.alvo);
      return '<div class="rv-c'+(x.ok?"":" fora")+'" data-i="'+i+'">'+ftHtml(x.photo||(m&&m.photo))+'<textarea class="fld" rows="2" data-k="name" aria-label="Nome completo">'+esc(x.name)+'</textarea><input class="fld" data-k="code" aria-label="Código" placeholder="Código" value="'+esc(x.code||(m&&m.code)||"")+'">'+(x.al?'<small class="al">⚠️ '+esc(x.al)+"</small>":"")+'<label class="linha" style="align-items:center;font-size:.82rem"><input type="checkbox" data-ok'+(x.ok?" checked":"")+"> "+(m?"Atualizar":"Novo")+"</label></div>";}).join("")+
    '</div><button class="btn-main" data-a="ok">💾 Salvar</button></div>',function(d){
    d.classList.add("largo");d._guard="A lista importada ainda não foi salva.";
    function res(){var s=R.filter(function(x){return x.ok;}),n=s.filter(function(x){return !x.alvo;}).length;d.querySelector("[data-r]").innerHTML="<b>"+plural(R.length,"pessoa lida","pessoas lidas")+"</b>: "+plural(n,"nova","novas")+", "+(s.length-n)+" para atualizar, "+s.filter(function(x){return x.photo;}).length+" com foto."+(R.length>s.length?" "+(R.length-s.length)+" fora.":"");d.querySelector('[data-a="ok"]').textContent="💾 Salvar "+plural(s.length,"membro","membros");}res();
    d.addEventListener("input",function(e){var c=e.target.closest("[data-i]");if(!c) return;var x=R[+c.getAttribute("data-i")],k=e.target.getAttribute("data-k");if(k){x[k]=e.target.value;x.mudou=true;if(k==="name") x.manterNome=false;}else{x.ok=e.target.checked;c.classList.toggle("fora",!x.ok);res();}});
    d.addEventListener("click",function(e){var b=e.target.closest("[data-a]");if(!b) return;var a=b.getAttribute("data-a");
      if(a!=="ok"){R.forEach(function(x){x.ok=a==="todos";});d.querySelectorAll("[data-ok]").forEach(function(i){i.checked=a==="todos";i.closest("[data-i]").classList.toggle("fora",a!=="todos");});res();return;}
      var S=R.filter(function(x){return x.ok;});if(!S.length){toast("Marque pelo menos uma pessoa.","error");return;}
      var vazio=S.filter(function(x){return !x.name.trim();}).length;if(vazio){toast(plural(vazio,"pessoa está sem nome","pessoas estão sem nome")+". Digite o nome ou desmarque.","error");return;}
      /* um código não pode ficar em duas pessoas */
      var dono={},rep="";DB.members.forEach(function(m){if(m.code&&!S.some(function(x){return x.alvo===m.id;})) dono[plain(m.code)]=m.name;});S.forEach(function(x){var m=x.alvo&&acharMembro(x.alvo),c=plain(x.code||(m&&m.code));if(!c) return;if(dono[c]&&!rep) rep="O código "+(x.code||m.code)+" está em duas pessoas: "+dono[c]+" e "+x.name+". Corrija antes de salvar.";dono[c]=x.name;});
      if(rep){toast(rep,"error");return;}
      S.forEach(function(x){var m=x.alvo&&acharMembro(x.alvo);if(!m){m={id:novoId(),name:"",code:"",phone:"",photo:""};DB.members.push(m);}
        var nm=x.name.replace(/\s+/g," ").trim(),cd=String(x.code||"").trim();
        if(!x.manterNome&&(x.mudou||plain(m.name)!==plain(nm))) m.name=nm;if(cd) m.code=cd;["phone","photo","ext"].forEach(function(k){if(x[k]) m[k]=x[k];});});
      saveDb();fechar(d);toast(plural(S.length,"membro salvo","membros salvos")+".","success");if(depois) depois();});
  });}

/* ---------- cópia de segurança, modelos e compartilhamento ---------- */
function baixarJson(o,nome){envDownload(new Blob([JSON.stringify(o)],{type:"application/json"}),nome);}
/* modelo para outra igreja: só arte, medidas e posições; sem chave PIX, sem membros */
/* modelo antigo com "Envelope nº": no lugar do número do envelope entra o código de membro */
function textoCodigo(s){return String(s||"").replace(/(?:env(?:elope|\.)?\s*)?(?:n(?:[º°o]\.?|\.|[uú]mero)\s*)?(?:do\s+envelope\s*)?:?\s*\{envelope\}/gi,function(m){return /[a-zº°]/i.test(m.replace(/\{envelope\}/i,""))?"Código de membro: {codigo}":m.replace(/\{envelope\}/i,"{codigo}");});}
function modeloLimpo(t){var c=JSON.parse(JSON.stringify(t));delete c.perMember;delete c.perTither;(c.fields||[]).forEach(function(f){if(f.kind==="t") f.text=textoCodigo(f.text);if(f.kind==="pix"){PIX_CAMPOS.concat(["desc"]).forEach(function(k){delete f[k];});}});return c;}
function modeloValido(t){return t&&typeof t==="object"&&+t.w>=40&&+t.w<=500&&+t.h>=40&&+t.h<=500&&Array.isArray(t.fields)&&(!t.bg||/^data:image\/(jpeg|png|webp);base64,/.test(t.bg))&&t.fields.every(function(f){return f&&["t","photo","qr","pix"].indexOf(f.kind)>=0&&isFinite(f.x)&&isFinite(f.y);});}
function receberModelos(L){L=(L||[]).filter(modeloValido).map(modeloLimpo);if(!L.length) return 0;var intacto=JSON.stringify(DB.envTpls)===JSON.stringify(MODELOS_PADRAO);if(intacto) DB.envTpls=[];
  L.forEach(function(t,i){t.id="et"+Date.now()+i;t.name=String(t.name||"Envelope").slice(0,80);t.fields.forEach(function(f,j){f.id="f"+(j+1);f.x=+f.x;f.y=+f.y;});var n=t.name,k=2;while(DB.envTpls.some(function(x){return x.name===t.name;})) t.name=n+" ("+(k++)+")";DB.envTpls.push(t);});
  try{localStorage.setItem("ede_last",L[0].id);}catch(e){}saveDb();return L.length;}
function copiaDialog(){
  openDialog('<div class="dw"><h2>💾 Cópia de segurança e modelos</h2><b>Tudo desta igreja</b><div class="help" style="margin:0">Leva nome da igreja, membros, fotos, chave PIX e modelos. Guarde bem: contém dados dos membros.</div><div class="linha"><button class="btn-main" data-a="baixar">⬇️ Baixar cópia</button><button class="btn-soft" data-a="restaurar">⬆️ Restaurar cópia</button></div><hr style="width:100%;border:0;border-top:1px solid #e7e5e4"><b>Só o modelo do envelope (arte e posições)</b><div class="help" style="margin:0">Para passar a arte a outra igreja. Vai sem membros e sem a chave PIX.</div><div class="linha"><button class="btn-soft" data-a="mbaixar">⬇️ Baixar modelos</button><button class="btn-soft" data-a="mabrir">⬆️ Receber modelo</button></div></div>',function(d){
    d.addEventListener("click",function(e){var b=e.target.closest("[data-a]");if(!b) return;var a=b.getAttribute("data-a"),nome=envSlug(DB.church.name||"igreja")+"-"+todayISO();
      if(a==="baixar"){baixarJson({tipo:"editor-envelopes-copia",v:1,em:new Date().toISOString(),dados:DB},"copia-envelopes-"+nome+".json");toast("Cópia baixada.","success");}
      if(a==="mbaixar"){baixarJson({tipo:"modelo-envelope",v:1,modelos:envTpls().map(modeloLimpo)},"modelo-envelope-"+nome+".json");toast("Modelo baixado, sem membros e sem chave PIX.","success");}
      if(a==="restaurar"||a==="mabrir") escolher(".json,application/json",function(f){f.text().then(function(t){var o=JSON.parse(t);
        if(o&&o.tipo==="modelo-envelope"){var n=receberModelos(o.modelos);if(!n) throw 0;fechar(d);toast(plural(n,"modelo recebido","modelos recebidos")+". Abra o Editor de envelope para ver.","success");return;}
        if(a==="mabrir"||!o||o.tipo!=="editor-envelopes-copia"||!o.dados||!Array.isArray(o.dados.members)) throw 0;
        openConfirm("Restaurar a cópia de “"+((o.dados.church&&o.dados.church.name)||"igreja sem nome")+"” com "+plural(o.dados.members.length,"membro","membros")+"? Ela substitui tudo o que está neste aparelho.",function(){DB=arrumar(o.dados);saveDb();fechar(d);toast("Cópia restaurada.","success");});
      }).catch(function(){toast(a==="mabrir"?"Este arquivo não é um modelo de envelope.":"Este arquivo não é uma cópia deste aplicativo.","error");});});
    });});}
function compartilhar(){var web=/^https?:$/.test(location.protocol),url=location.href.split(/[?#]/)[0];
  if(!web){openDialog('<div class="dw"><h2>📤 Compartilhar o aplicativo</h2><p style="margin:0">Envie o mesmo arquivo <b>'+esc(decodeURIComponent(url.split("/").pop()))+'</b> que você abriu. Os membros, as fotos e a chave PIX da sua igreja <b>não vão junto</b>: ficam só neste aparelho.</p></div>');return;}
  if(navigator.share){navigator.share({title:APP_NOME,text:APP_NOME+": cada igreja coloca o próprio nome, a própria lista de membros e a própria chave PIX.",url:url}).catch(function(){});return;}
  navigator.clipboard.writeText(url).then(function(){toast("Link copiado. Os dados da sua igreja não vão junto.","success");},function(){toast(url,"info");});}

/* ---------- versão nova ---------- */
/* aplicativo deixado aberto: ao voltar a ele, confere se saiu versão nova e recarrega, nunca no meio de uma edição */
var _versaoNova=false;
function trocarVersao(){if(!_versaoNova||_salvar||document.querySelector("dialog.dlg[open]")) return;_versaoNova=false;location.reload();}
function conferirVersao(){if(!/^https?:$/.test(location.protocol)||document.hidden) return Promise.resolve();
  return fetch("./sw.js",{cache:"no-cache"}).then(function(r){return r.ok?r.text():"";}).then(function(t){var m=t.match(/editor-envelopes-([0-9a-f]{10})/);_versaoNova=!!m&&m[1]!==VERSAO;trocarVersao();}).catch(function(){});}
document.addEventListener("visibilitychange",conferirVersao);
setInterval(conferirVersao,30*60000);setInterval(trocarVersao,5000);

/* ---------- início ---------- */
lerDb().catch(function(){return null;}).then(function(d){
  DB=arrumar(d);inicio();if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(function(){});
  if("BroadcastChannel" in window){canal=new BroadcastChannel("editor-envelopes");canal.onmessage=function(){if(document.querySelector("dialog.dlg[open]")||_salvar) toast("O aplicativo está aberto em outra janela. Feche uma delas para não misturar as alterações.","error");else lerDb().then(function(x){DB=arrumar(x);inicio();});};}
  if("serviceWorker" in navigator&&location.protocol==="https:") navigator.serviceWorker.register("./sw.js").catch(function(){});
});
