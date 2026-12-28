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
function ehNome(s){return /^[A-Za-zÀ-ÿ'’.\- ]{5,90}$/.test(s)&&s.trim().split(/\s+/).filter(function(p){return p.replace(/[^A-Za-zÀ-ÿ]/g,"").length>1;}).length>=2&&!NAO_NOME.test(s);}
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
async function lerPaginaPdf(lib,pg){
  var esc1=1,vp=pg.getViewport({scale:esc1}),tc=await pg.getTextContent(),T=lib.Util.transform;
  var it=tc.items.filter(function(i){return i.str&&i.str.trim();}).map(function(i){var m=T(vp.transform,i.transform),h=Math.hypot(m[2],m[3])||10;return {s:i.str,x:m[4],y:m[5],w:i.width,h:h};});
  it.sort(function(a,b){return Math.abs(a.y-b.y)>3?a.y-b.y:a.x-b.x;});
  /* linhas → trechos (um espaço grande separa colunas) */
  var linhas=[],segs=[];it.forEach(function(i){var l=linhas.filter(function(l){return Math.abs(l.y-i.y)<=3;}).pop();if(l) l.it.push(i);else linhas.push({y:i.y,it:[i]});});
  linhas.forEach(function(l){l.it.sort(function(a,b){return a.x-b.x;});var c=null;l.it.forEach(function(i){var gap=c?i.x-(c.x+c.w):0;if(c&&gap<Math.max(6,i.h*.9)){c.s+=(gap>i.h*.15&&!/\s$/.test(c.s)?" ":"")+i.s;c.w=i.x+i.w-c.x;}else{c={s:i.s,x:i.x,y:i.y,w:i.w,h:i.h};segs.push(c);}});});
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
  /* fotos: posição de cada imagem na página */
  var ops=await pg.getOperatorList(),O=lib.OPS,ctm=vp.transform.slice(),pilha=[],fig=[],area=vp.width*vp.height;
  ops.fnArray.forEach(function(f,k){var a=ops.argsArray[k];
    if(f===O.save) pilha.push(ctm.slice());else if(f===O.restore) ctm=pilha.pop()||ctm;else if(f===O.transform) ctm=T(ctm,a);
    else if(f===O.paintFormXObjectBegin){pilha.push(ctm.slice());if(a&&a[0]) ctm=T(ctm,a[0]);}else if(f===O.paintFormXObjectEnd) ctm=pilha.pop()||ctm;
    else if(f===O.paintImageXObject||f===O.paintInlineImageXObject||f===O.paintJpegXObject){var xs=[ctm[4],ctm[4]+ctm[0],ctm[4]+ctm[2],ctm[4]+ctm[0]+ctm[2]],ys=[ctm[5],ctm[5]+ctm[1],ctm[5]+ctm[3],ctm[5]+ctm[1]+ctm[3]],x=Math.min.apply(0,xs),y=Math.min.apply(0,ys),w=Math.max.apply(0,xs)-x,h=Math.max.apply(0,ys)-y;
      if(w>=14&&h>=14&&w*h<area*.3&&w/h<2.2&&h/w<2.5) fig.push({x:x,y:y,w:w,h:h});}});
  var semCod=nomes.filter(function(n){return !n.cod;});
  var C=casar(semCod,cods,function(n,c){var dy=Math.abs(n.y-c.y),dx=Math.max(0,c.x-(n.x+n.w),n.x-(c.x+c.w));if(dy<=4) return dx+(c.fraco?8:0);var ov=dx<=12;return ov&&dy<=60?200+dy*2+(c.fraco?60:0):null;});
  semCod.forEach(function(n,i){if(C[i]) n.cod=C[i].cod;});
  var F=casar(nomes,fig,function(n,f){var cy=n.y-n.h/2,dy=Math.max(0,f.y-cy,cy-(f.y+f.h)),dx=Math.max(0,f.x-(n.x+n.w),n.x-(f.x+f.w));if(dy>40||dx>160||(dy>4&&dx>10)) return null;return dx+dy*1.5;});
  var res=nomes.map(function(n){return {name:n.nome.trim(),code:n.cod||"",photo:""};}),tem=Object.keys(F);
  if(tem.length){var menor=tem.reduce(function(m,i){return Math.min(m,F[i].h);},1e9),e=Math.min(5,Math.max(1.5,640/menor)),v2=pg.getViewport({scale:e});if(v2.width*v2.height>16e6){e*=Math.sqrt(16e6/(v2.width*v2.height));v2=pg.getViewport({scale:e});}
    var cv=document.createElement("canvas");cv.width=Math.ceil(v2.width);cv.height=Math.ceil(v2.height);await pg.render({canvasContext:cv.getContext("2d"),viewport:v2}).promise;
    tem.forEach(function(i){var f=F[i],s=Math.min(1,640/(Math.max(f.w,f.h)*e)),c=document.createElement("canvas"),x0=Math.max(0,f.x),y0=Math.max(0,f.y),w=Math.min(vp.width,f.x+f.w)-x0,h=Math.min(vp.height,f.y+f.h)-y0;if(w<8||h<8) return;c.width=Math.round(w*e*s);c.height=Math.round(h*e*s);c.getContext("2d").drawImage(cv,x0*e,y0*e,w*e,h*e,0,0,c.width,c.height);res[i].photo=c.toDataURL("image/jpeg",.86);});}
  pg.cleanup();return {temTexto:!!it.length,lista:res};
}
async function lerPdf(buf,prog){
  var u=new Uint8Array(buf),e=lerListaEmbutida(u);if(e) return e;
  var lib=await carregarPdfjs(),doc=await lib.getDocument({data:u,isEvalSupported:false}).promise,L=[],txt=false;
  try{for(var p=1;p<=doc.numPages;p++){if(prog) prog(p,doc.numPages);var r=await lerPaginaPdf(lib,await doc.getPage(p));txt=txt||r.temTexto;L=L.concat(r.lista);}}finally{doc.destroy();}
  if(!txt) throw new Error("Este PDF é só imagem (foto ou escaneado), sem texto para ler. Use um PDF gerado pelo sistema da igreja, uma planilha ou cole a lista.");
  return {igreja:"",lista:L,exato:false};
}
