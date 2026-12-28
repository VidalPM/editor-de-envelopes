/* Lê a lista de membros de um PDF. 1º: PDF gerado por este aplicativo (dados embutidos, leitura exata).
   2º: PDF de qualquer outro programa, desde que tenha texto: acha nomes, códigos e a foto mais perto de cada nome. */
function b64(u){var s="";for(var i=0;i<u.length;i+=8192) s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);}
function lerListaEmbutida(u){
  function acha(txt,de){var a=lpBytes(txt),i=de;fora:for(;i<=u.length-a.length;i++){if(u[i]!==a[0]) continue;for(var j=1;j<a.length;j++) if(u[i+j]!==a[j]) continue fora;return i;}return -1;}
  var m="%LISTA-MEMBROS-1 ",i=acha(m,0);if(i<0) return null;var f=acha(" %FIM-LISTA",i);if(f<0) return null;
  try{var D=JSON.parse(new TextDecoder("latin1").decode(u.subarray(i+m.length,f)));
    var S=function(v,n){return String(v==null?"":v).slice(0,n);};
    var perdeu=false,L=(D.membros||[]).map(function(o){var r={ext:S(o.id,80),name:S(o.n,160).trim(),code:S(o.c,40).trim(),phone:S(o.t,40),photo:""};
      if(o.f){var a=+o.f[0],n=+o.f[1];if(u[a]===0xff&&u[a+1]===0xd8&&a+n<=u.length) r.photo="data:image/jpeg;base64,"+b64(u.subarray(a,a+n));else perdeu=true;}return r;}).filter(function(r){return r.name;});
    return perdeu||!L.length?null:{igreja:S(D.igreja,120),lista:L,exato:true};}catch(e){return null;}
}
function texto(id){return document.getElementById(id).textContent;}
var _pdfjs=null;
function carregarPdfjs(){return _pdfjs||(_pdfjs=new Promise(function(ok,erro){
  var s=document.createElement("script");s.src=URL.createObjectURL(new Blob([texto("pdfjs-lib")],{type:"text/javascript"}));
  s.onload=function(){try{pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([texto("pdfjs-worker")],{type:"text/javascript"}));ok(pdfjsLib);}catch(e){erro(e);}};
  s.onerror=function(){_pdfjs=null;erro(new Error("leitor de PDF"));};document.head.appendChild(s);}));}
var RE_COD=/^(?:c[oó]d(?:igo)?\.?(?:\s+d[eo]\s+membro)?|matr[ií]cula|mat\.|registro|reg\.|n[ºo°]\.?|n[uú]mero)\s*[:\-–]?\s*([A-Za-z]{0,4}[\-.\/]?\d[\w.\-\/]*)$/i;
var NAO_NOME=/\b(igreja|assembl[eé]ia|minist[eé]rio|congrega[cç][aã]o|lista|rela[cç][aã]o|relat[oó]rio|p[aá]gina|folha|membros?|nome|c[oó]digo|telefone|endere[cç]o|data|foto|total|cargo|matr[ií]cula|situa[cç][aã]o|ativo|inativo|batismo|carteira|secretaria|cnpj|cpf|rua|avenida)\b/i;
function ehNome(s){return /^[A-Za-zÀ-ÿ'’.\- ]{5,90}$/.test(s)&&s.trim().split(/\s+/).filter(function(p){return p.replace(/[^A-Za-zÀ-ÿ]/g,"").length>1;}).length>=2&&!NAO_NOME.test(s)&&!/\s[\-–]\s*[A-Z]{2}\s*$/.test(s);}
/* um trecho de texto pode ser só nome, só código, ou "123 - Fulano de Tal" */
function classifica(s){s=s.replace(/\s+/g," ").trim();var m;
  /* telefone, data ou CPF grudado no fim da linha não faz parte do nome */
  s=s.replace(/([A-Za-zÀ-ÿ])[\s|,;\-–]+(?:\(?\d{2}\)?\s*9?\d{4}[-\s]?\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4}|\d{3}\.\d{3}\.\d{3}-\d{2}).*$/,"$1");
  if((m=s.match(/^nome\s*[:\-]\s*(.+)$/i))) s=m[1].trim();
  if((m=s.match(RE_COD))) return {cod:m[1]};if(/^\d{1,8}$/.test(s)) return {cod:s,fraco:true};
  if((m=s.match(/^(\d{1,8})\s*[\-–.:)]?\s+(.+)$/))&&ehNome(m[2])) return {cod:m[1],nome:m[2]};
  if((m=s.match(/^(.+?)\s*[\-–(:|]?\s*(?:c[oó]d(?:igo)?\.?|matr[ií]cula|n[ºo°])\s*[:\-.]?\s*([\w.\-\/]*\d[\w.\-\/]*)\)?$/i))&&ehNome(m[1])) return {cod:m[2],nome:m[1]};
  if((m=s.match(/^(.+?)\s*[\-–]?\s+(\d{1,8})$/))&&ehNome(m[1])) return {cod:m[2],nome:m[1]};
  return ehNome(s)?{nome:s}:null;}
/* junta os pares mais próximos primeiro; cada item é usado uma vez só */
function casar(A,B,dist){var P=[];A.forEach(function(a,i){B.forEach(function(b,j){var d=dist(a,b);if(d!=null) P.push([d,i,j]);});});P.sort(function(x,y){return x[0]-y[0];});var ua={},ub={},R={};P.forEach(function(p){if(ua[p[1]]||ub[p[2]]) return;ua[p[1]]=ub[p[2]]=1;R[p[1]]=B[p[2]];});return R;}
/* 1º passo, por página: trechos de texto com a posição e imagens já recortadas */
async function lerPaginaPdf(lib,pg){
  var vp=pg.getViewport({scale:1}),tc=await pg.getTextContent(),T=lib.Util.transform;
  var it=tc.items.filter(function(i){return i.str&&i.str.trim();}).map(function(i){var m=T(vp.transform,i.transform),h=Math.hypot(m[2],m[3])||10;return {s:i.str,x:m[4],y:m[5],w:i.width,h:h};});
  it.sort(function(a,b){return Math.abs(a.y-b.y)>3?a.y-b.y:a.x-b.x;});
  /* linhas → trechos (um espaço grande separa colunas) */
  var linhas=[],segs=[];it.forEach(function(i){var l=linhas.filter(function(l){return Math.abs(l.y-i.y)<=3;}).pop();if(l) l.it.push(i);else linhas.push({y:i.y,it:[i]});});
  linhas.forEach(function(l){l.it.sort(function(a,b){return a.x-b.x;});var c=null;l.it.forEach(function(i){var gap=c?i.x-(c.x+c.w):0;if(c&&gap<Math.max(6,i.h*.9)){c.s+=(gap>i.h*.15&&!/\s$/.test(c.s)?" ":"")+i.s;c.w=i.x+i.w-c.x;}else{c={s:i.s,x:i.x,y:i.y,w:i.w,h:i.h};segs.push(c);}});});
  var figs=await figurasPdf(lib,pg,vp);
  pg.cleanup();return {segs:segs,figs:figs};
}
/* imagens da página, no tamanho em que aparecem (o recorte da página vale: foto redonda ou cortada) */
async function figurasPdf(lib,pg,vp){
  var ops=await pg.getOperatorList(),O=lib.OPS,T=lib.Util.transform,area=vp.width*vp.height,ctm=vp.transform.slice(),corte=[0,0,vp.width,vp.height],cam=null,pad=false,pilha=[],fig=[];
  function caixa(a){var xs=[],ys=[];[[a[0],a[1]],[a[2],a[1]],[a[0],a[3]],[a[2],a[3]]].forEach(function(p){xs.push(ctm[0]*p[0]+ctm[2]*p[1]+ctm[4]);ys.push(ctm[1]*p[0]+ctm[3]*p[1]+ctm[5]);});return [Math.min.apply(0,xs),Math.min.apply(0,ys),Math.max.apply(0,xs),Math.max.apply(0,ys)];}
  function caminho(a){var c=a[1],i=0,X=[],Y=[];function pt(n){for(;n>0;n--){X.push(c[i++]);Y.push(c[i++]);}}
    a[0].forEach(function(o){if(o===O.rectangle){X.push(c[i],c[i]+c[i+2]);Y.push(c[i+1],c[i+1]+c[i+3]);i+=4;}else pt(o===O.curveTo?3:o===O.curveTo2||o===O.curveTo3?2:o===O.closePath?0:1);});
    return X.length?caixa([Math.min.apply(0,X),Math.min.apply(0,Y),Math.max.apply(0,X),Math.max.apply(0,Y)]):null;}
  function comum(a,b){return [Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];}
  function guarda(){pilha.push([ctm.slice(),corte,pad]);}function volta(){var p=pilha.pop();if(p){ctm=p[0];corte=p[1];pad=p[2];}}
  ops.fnArray.forEach(function(f,k){var a=ops.argsArray[k];
    if(f===O.save) guarda();else if(f===O.restore) volta();else if(f===O.transform) ctm=T(ctm,a);
    else if(f===O.constructPath)cam=caminho(a);
    else if((f===O.clip||f===O.eoClip)&&cam) corte=comum(corte,cam);
    else if(f===O.paintFormXObjectBegin){guarda();if(a&&a[0]) ctm=T(ctm,a[0]);}else if(f===O.paintFormXObjectEnd) volta();
    else if(f===O.setFillColorN) pad=!!a&&a[0]==="TilingPattern";else if(f===O.setFillRGBColor||f===O.setFillGray||f===O.setFillCMYKColor||f===O.setFillColor) pad=false;
    /* imagem comum, ou imagem usada como fundo de um quadro (vem como preenchimento) */
    else if(f===O.paintImageXObject||f===O.paintInlineImageXObject||f===O.paintJpegXObject||((f===O.fill||f===O.eoFill)&&pad&&cam)){var c=comum(corte,f===O.fill||f===O.eoFill?cam:caixa([0,0,1,1])),w=c[2]-c[0],h=c[3]-c[1];
      if(w>=14&&h>=14&&w*h<area*.3&&w/h<2.2&&h/w<2.5) fig.push({x:c[0],y:c[1],w:w,h:h});}});
  if(!fig.length) return fig;
  var menor=fig.reduce(function(m,f){return Math.min(m,f.h);},1e9),e=Math.min(5,Math.max(1.5,640/menor)),v2=pg.getViewport({scale:e});if(v2.width*v2.height>16e6){e*=Math.sqrt(16e6/(v2.width*v2.height));v2=pg.getViewport({scale:e});}
  var cv=document.createElement("canvas");cv.width=Math.ceil(v2.width);cv.height=Math.ceil(v2.height);await pg.render({canvasContext:cv.getContext("2d"),viewport:v2}).promise;
  var mini=document.createElement("canvas");mini.width=mini.height=8;var mx=mini.getContext("2d",{willReadFrequently:true});mx.imageSmoothingQuality="high";
  fig.forEach(function(f){var s=Math.min(1,640/(Math.max(f.w,f.h)*e)),c=document.createElement("canvas");c.width=Math.round(f.w*e*s);c.height=Math.round(f.h*e*s);c.getContext("2d").drawImage(cv,f.x*e,f.y*e,f.w*e,f.h*e,0,0,c.width,c.height);
    f.src=c.toDataURL("image/jpeg",.86);var g=c;while(g.width>32&&g.height>32){var m=document.createElement("canvas");m.width=g.width>>1;m.height=g.height>>1;m.getContext("2d").drawImage(g,0,0,m.width,m.height);g=m;}
    mx.drawImage(g,0,0,8,8);f.marca=mx.getImageData(0,0,8,8).data;});
  cv.width=cv.height=0;return fig;
}
/* junta as imagens iguais em grupos; quadro todo branco não é foto */
function agruparIguais(figs){
  function igual(a,b){if(Math.abs(a.w/a.h-b.w/b.h)>.05) return false;var d=0;for(var i=0;i<256;i++) d+=Math.abs(a.marca[i]-b.marca[i]);return d<256*1.5;}
  var G=[];figs.forEach(function(f){var mn=255;for(var i=0;i<256;i++) mn=Math.min(mn,f.marca[i]);if(mn>248){f.fora=true;return;}
    var g=G.filter(function(g){return igual(g[0],f);})[0];if(g) g.push(f);else G.push([f]);});return G;
}
/* logotipo: imagem ao lado do nome da igreja no cabeçalho, antes de qualquer pessoa (endereço e cidade, centrados embaixo do nome da igreja, não contam) */
var RE_IGREJA=/^(IGREJA|ASSEMBL[ÉE]IA)\b/i;
function semLogotipo(pagina){var topo=pagina.segs.filter(function(s){return RE_IGREJA.test(s.s.trim());})[0],pn=pagina.segs.filter(function(s){return s!==topo&&ehNome(s.s.trim())&&!(topo&&s.y<topo.y+70&&Math.abs(s.x+s.w/2-topo.x-topo.w/2)<25);}).reduce(function(m,s){return Math.min(m,s.y-s.h);},1e9);
  return pagina.figs.filter(function(f){return !f.fora&&!(topo&&f.y<=topo.y&&f.y+f.h>=topo.y-14&&f.y+f.h<pn+6);});}
/* relatório em tabela com a coluna "Nome": só ela tem nomes (cargo, cidade e cônjuge não viram pessoas).
   "tab" passa de uma folha para a outra, porque o cabeçalho pode vir só na primeira */
var RE_COLNOME=/^nome(\s+(do\s+)?membro|\s+completo)?$/i,RE_COLCOD=/^(c[oó]d(igo)?\.?|matr[ií]cula|registro|rol|n[º°])(\s+(d[eo]\s+)?membro)?$/i;
function soDaColunaNome(segs,tab){
  var hn=segs.filter(function(s){return RE_COLNOME.test(s.s.trim());})[0];if(hn){var hs=segs.filter(function(s){return Math.abs(s.y-hn.y)<=3;});if(hs.length>1){tab.cols=hs;tab.nome=hn;}}
  if(!tab.cols) return segs;var y0=hn&&tab.nome===hn?hn.y+3:-1;
  function coluna(s){var m=null,mv=-1e9;tab.cols.forEach(function(h){var v=Math.min(s.x+s.w,h.x+h.w)-Math.max(s.x,h.x);if(v>mv){mv=v;m=h;}});return m;}
  var R=segs.filter(function(s){if(s.y<=y0) return false;var c=coluna(s),h=tab.nome;return c===h||Math.min(s.x+s.w,h.x+h.w)>Math.max(s.x,h.x)||(RE_COLCOD.test(c.s.trim())&&/^\d{1,8}$/.test(s.s.trim()));});
  return R.some(function(s){return ehNome(s.s.trim())||(classifica(s.s)||{}).nome;})?R:segs;
}
/* lista ou cartões: cada nome com o código e a foto mais perto dele */
function pessoasDaPagina(pagina,tab){
  var segs=soDaColunaNome(pagina.segs,tab),fig=semLogotipo(pagina);
  /* nome quebrado em duas linhas dentro da mesma coluna: junta a sobra (uma palavra ou mais, mesma letra, logo abaixo) */
  var nomes=[],cods=[];segs.sort(function(a,b){return a.y-b.y;});
  segs.forEach(function(s){if(s.usado) return;var c=classifica(s.s);if(c&&c.nome){
      for(var volta=0;volta<2&&!c.cod;volta++){var base=s,p=segs.filter(function(z){return !z.usado&&z!==s&&Math.abs(z.x-s.x)<2&&Math.abs(z.h-s.h)<.6&&z.y-(s.yf||base.y)>2&&z.y-(s.yf||base.y)<s.h*1.35;})[0];
        if(!p||!/^[A-Za-zÀ-ÿ'’.\- ]+$/.test(p.s.trim())||NAO_NOME.test(p.s)) break;
        /* só é continuação se a linha de cima já ocupava a largura da coluna; senão é outra pessoa */
        var maisLargo=segs.reduce(function(m,z){return Math.abs(z.x-s.x)<2?Math.max(m,z.w):m;},0),pl=p.s.trim().split(/\s+/)[0].length*s.h*.55;
        if(s.w+pl<maisLargo||ehNome(p.s)&&p.s.trim().split(/\s+/).length>2) break;
        c.nome+=" "+p.s.trim();p.usado=true;s.yf=p.y;}
      s.nome=c.nome;if(c.cod) s.cod=c.cod;nomes.push(s);}
    else if(c&&c.cod){s.cod=c.cod;s.fraco=c.fraco;cods.push(s);}});
  var semCod=nomes.filter(function(n){return !n.cod;});
  var C=casar(semCod,cods,function(n,c){var dy=Math.abs(n.y-c.y),dx=Math.max(0,c.x-(n.x+n.w),n.x-(c.x+c.w));if(dy<=4) return dx+(c.fraco?8:0);var ov=dx<=12;return ov&&dy<=60?200+dy*2+(c.fraco?60:0):null;});
  semCod.forEach(function(n,i){if(C[i]) n.cod=C[i].cod;});
  function vaos(n,f){var cy=n.y-n.h/2;return {dy:Math.max(0,f.y-cy,cy-(f.y+f.h)),dx:Math.max(0,f.x-(n.x+n.w),n.x-(f.x+f.w))};}
  var F=casar(nomes,fig,function(n,f){var v=vaos(n,f);if(v.dy>40||v.dx>160||(v.dy>4&&v.dx>10)) return null;return v.dx+v.dy*1.5;});
  /* sobrou foto longe do nome: na mesma linha da tabela, ou a única foto da folha com um nome só */
  var livres=fig.filter(function(f){return !Object.keys(F).some(function(i){return F[i]===f;});}),sem=nomes.filter(function(n,i){return !F[i];});
  var G=casar(sem,livres,function(n,f){var v=vaos(n,f);return v.dy<=4||(nomes.length===1&&fig.length===1&&v.dy<200)?v.dx+v.dy:null;});
  sem.forEach(function(n,i){if(G[i]) F[nomes.indexOf(n)]=G[i];});
  return nomes.map(function(n,i){return {name:n.nome.trim(),code:n.cod||"",photo:F[i]?F[i].src:"",fig:F[i]};});
}
/* "Ficha Cadastro Membro" do SIGLOC: o nome vem logo acima de "Dados Pessoais"; a foto é a da ficha, esteja onde estiver.
   Cônjuge, pastor e outros nomes de dentro da ficha não viram pessoas. */
function fichasSigloc(paginas){
  var L=[];paginas.forEach(function(pagina,p){var ls=[];pagina.segs.slice().sort(function(a,b){return a.y-b.y;}).forEach(function(s){var l=ls[ls.length-1];if(l&&Math.abs(l.y-s.y)<=3) l.segs.push(s);else ls.push({p:p,y:s.y,segs:[s]});});
    ls.forEach(function(l){l.segs.sort(function(a,b){return a.x-b.x;});l.t=l.segs.map(function(s){return s.s.trim();}).join(" ").replace(/\s+/g," ").trim();
      if(/^IGREJA EVANG[ÉE]LICA ASSEMBL/i.test(l.t)) return;if(/^(Emiss[ãa]o:|Ficha (de )?Cadastr|\d+\s*\/\s*\d+$)/i.test(l.t)) return;L.push(l);});});
  var ini=[];L.forEach(function(l,i){if(/^Dados Pessoais\b/i.test(l.t)&&i>0) ini.push(i-1);});if(!ini.length) return null;
  var R=ini.map(function(st,k){var l=L[st],t=L.slice(st+1,k+1<ini.length?ini[k+1]:L.length).map(function(x){return x.t;}).join("\n"),m,
      n=l.segs.map(function(s){return s.s.replace(/\s+/g," ").trim().replace(/^nome\s*:\s*/i,"");}).filter(ehNome).sort(function(a,b){return b.length-a.length;})[0]||l.t.replace(/^nome\s*:\s*/i,"");
    var r={name:n,code:(m=t.match(/Matr[ií]cula:\s*(\d+)/i))&&+m[1]?m[1]:"",phone:(m=t.match(/Celular:\s*([\d() +\-]{8,})/i)||t.match(/Telefone:\s*([\d() +\-]{8,})/i))?m[1].trim():"",photo:""};
    return {r:r,p:l.p,y:l.y,h:l.segs[0].h};});
  paginas.forEach(function(pagina,p){
    var aqui=R.filter(function(x){return x.p===p;}),fig=semLogotipo(pagina);
    /* a foto pode ficar ao lado do nome, um pouco acima ou no corpo da ficha; vale para a ficha que começa mais perto */
    var F=casar(aqui,fig,function(x,f){var k=aqui.indexOf(x),prox=aqui[k+1],cy=f.y+f.h/2;if(prox&&cy>=prox.y-prox.h) return null;if(cy<x.y-x.h-f.h) return null;return Math.max(0,f.y-x.y,x.y-x.h-(f.y+f.h))+(f.w>f.h*1.3?60:0);});
    aqui.forEach(function(x,i){if(F[i]){x.r.photo=F[i].src;x.r.fig=F[i];}});
    /* ficha que continua na folha seguinte com a foto lá */
    if(!aqui.length&&fig.length===1){var u=R.filter(function(x){return x.p===p-1;}).pop();if(u&&!u.r.photo){u.r.photo=fig[0].src;u.r.fig=fig[0];}}});
  return R.map(function(x){return x.r;}).filter(function(r){return r.name;});
}
async function lerPdf(buf,prog){
  var u=new Uint8Array(buf),e=lerListaEmbutida(u);if(e) return e;
  var lib=await carregarPdfjs(),doc=await lib.getDocument({data:u,isEvalSupported:false}).promise,P=[];
  try{for(var p=1;p<=doc.numPages;p++){if(prog) prog(p,doc.numPages);P.push(await lerPaginaPdf(lib,await doc.getPage(p)));}}finally{doc.destroy();}
  if(!P.some(function(x){return x.segs.length;})) throw new Error("Este PDF é só imagem (foto ou escaneado), sem texto para ler. Use um PDF gerado pelo sistema da igreja, uma planilha ou cole a lista.");
  var figs=[].concat.apply([],P.map(function(x){return x.figs;})),G=agruparIguais(figs);
  function ligar(){var tab={};return fichasSigloc(P)||[].concat.apply([],P.map(function(x){return pessoasDaPagina(x,tab);}));}
  var L=ligar(),de=new Map(),repetiu=false;L.forEach(function(r){if(r.fig) de.set(r.fig,plain(r.name));});
  /* a mesma imagem só pode ser foto se todas as vezes for da mesma pessoa; senão é logotipo ou o boneco de "sem foto" */
  G.forEach(function(g){if(g.length>1&&!g.every(function(f){return de.get(f)&&de.get(f)===de.get(g[0]);})){repetiu=true;g.forEach(function(f){f.fora=true;});}});
  if(repetiu) L=ligar();L.forEach(function(r){delete r.fig;});
  /* a mesma pessoa em várias linhas do relatório entra uma vez só */
  var ja={};L=L.filter(function(r){var k=plain(r.name)+"|"+r.code,o=ja[k];if(!o){ja[k]=r;return true;}if(!o.photo) o.photo=r.photo;if(!o.phone&&r.phone) o.phone=r.phone;return false;});
  return {igreja:"",lista:L,exato:false,imagens:P.reduce(function(n,x){return n+semLogotipo(x).length;},0)};
}
