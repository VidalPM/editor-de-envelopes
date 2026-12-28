/* Editor de envelope: arte de fundo, medidas, campos arrastáveis, QR, foto e PDF no tamanho exato do envelope */
var ENV_SIZES=[{k:"a4",g:"p",t:"A4 — 210 x 297 mm",w:210,h:297},{k:"a5",g:"p",t:"A5 — 148 x 210 mm",w:148,h:210},{k:"a3",g:"p",t:"A3 — 297 x 420 mm",w:297,h:420},{k:"carta",g:"p",t:"Carta — 216 x 279 mm",w:216,h:279},{k:"oficio2",g:"p",t:"Ofício 2 — 216 x 330 mm",w:216,h:330},{k:"legal",g:"p",t:"Ofício / Legal — 216 x 356 mm",w:216,h:356},{k:"a6",g:"p",t:"A6 — 105 x 148 mm",w:105,h:148},
  {k:"c5",t:"C5 — 162 x 229 mm",w:162,h:229},{k:"oficio",t:"Envelope Ofício — 114 x 229 mm",w:114,h:229},{k:"dl",t:"DL — 110 x 220 mm",w:110,h:220},{k:"c6",t:"C6 — 114 x 162 mm",w:114,h:162},{k:"c4",t:"C4 — 229 x 324 mm",w:229,h:324}];
function envSizeMatch(w,h){return ENV_SIZES.filter(function(s){return (s.w===w&&s.h===h)||(s.w===h&&s.h===w);})[0];}
var ENV_FONTS={arial:"Arial, Helvetica, sans-serif",times:"'Times New Roman', Times, serif",georgia:"Georgia, serif",courier:"'Courier New', Courier, monospace",verdana:"Verdana, Geneva, sans-serif"};
var ENV_PT=25.4/72;
function envTpls(){var P=db();if(!Array.isArray(P.envTpls)) P.envTpls=[];return P.envTpls;}
function envNewTpl(){function t(id,text,y,pt,bold){return {id:id,kind:"t",text:text,x:81,y:y,pt:pt,bold:bold,align:"center",color:"#000000",font:"arial"};}
  return {id:"et"+Date.now(),name:"Envelope de dízimo",w:162,h:229,bg:"",offX:0,offY:0,fields:[t("f1","{igreja}",18,18,true),t("f2","DÍZIMOS E OFERTAS",30,14,false),{id:"f7",kind:"qr",x:67,y:48,size:28},{id:"f3",kind:"photo",x:66,y:92,w:30,h:40,round:true,border:false},t("f4","{nome}",140,18,true),t("f5","Código de membro: {codigo}",151,13,false),{id:"f6",kind:"pix",label:"PIX Dízimo",lpt:10,size:28,color:"#000000",x:67,y:178}]};}
function envPeople(){return (db().members||[]).filter(function(t){return !t.off;}).sort(porNome);}
function envSample(){return {id:"",name:"Nome do Membro",code:"000",phone:"(00) 00000-0000"};}
function envFill(text,t){var d=new Date(),ph="";ph=t.phone||"";
  return String(text||"").replace(/\{nome\}/gi,t.name||"").replace(/\{envelope\}/gi,t.code||"").replace(/\{c[oó]digo\}/gi,t.code||"").replace(/\{igreja\}/gi,db().church.name||"").replace(/\{cidade\}/gi,db().church.city||"").replace(/\{telefone\}/gi,ph).replace(/\{m[eê]s\}/gi,MESES_F[d.getMonth()]).replace(/\{ano\}/gi,String(d.getFullYear())).replace(/\{data\}/gi,fmtISO(todayISO()));}
/* o QR do membro leva só o código de membro, para ser escaneado */
function envQrText(t){return !t||!t.id?"000":String(t.code||"");}
function drawQr(ctx,text,x,y,size){
  var m=QRC.make(unescape(encodeURIComponent(text)),"M"),n=m.length,q=1,cell=size/(n+2*q);
  ctx.fillStyle="#fff";ctx.fillRect(x,y,size,size);ctx.fillStyle="#000";
  for(var r=0;r<n;r++) for(var c=0;c<n;c++) if(m[r][c]) ctx.fillRect(Math.floor(x+(c+q)*cell),Math.floor(y+(r+q)*cell),Math.ceil(cell),Math.ceil(cell));
}
var ENV_PH={};
function envPhotoSrc(t){return t&&t.id&&t.photo?t.photo:"";}
function envPhotoGet(src,cb){if(!src){cb(null);return;}var c=ENV_PH[src];if(c&&c.done){cb(c.img);return;}if(c){c.cbs.push(cb);return;}c=ENV_PH[src]={done:false,img:null,cbs:[cb]};
  function fin(im){c.done=true;c.img=im;var l=c.cbs;c.cbs=[];l.forEach(function(f){try{f(im);}catch(e){}});}
  var im=new Image();if(!/^data:/i.test(src)){im.crossOrigin="anonymous";im.referrerPolicy="no-referrer";}
  im.onload=function(){try{var t=document.createElement("canvas");t.width=t.height=2;t.getContext("2d").drawImage(im,0,0,2,2);t.toDataURL();fin(im);}catch(e){fin(null);}};im.onerror=function(){fin(null);};im.src=src;}
function envPhotoReady(src){var c=src&&ENV_PH[src];return c&&c.done?c.img:null;}
/* PIX copia-e-cola (BR Code estático, padrão do Banco Central) */
function pixTxt(s,max){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Za-z0-9 .\-]/g,"").trim().toUpperCase().slice(0,max);}
function pixKey(f){var k=String(f.key||"").trim(),tp=f.ktype||"auto",d=k.replace(/\D/g,"");
  if(tp==="auto"){if(/@/.test(k)) tp="email";else if(/^\+/.test(k)) tp="tel";else if(/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(k)) tp="aleat";else if(d.length===14) tp="doc";else if(d.length===11&&/[().\s-]/.test(k)&&!/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(k)) tp="tel";else if(d.length===11||d.length===14) tp="doc";else if(d.length===10) tp="tel";else tp="aleat";}
  if(tp==="email") return k.toLowerCase();if(tp==="doc") return d;if(tp==="tel") return /^\+/.test(k)?"+"+d:(d.length>11&&d.indexOf("55")===0?"+"+d:"+55"+d);return k;}
function pixCrc(s){var c=0xFFFF;for(var i=0;i<s.length;i++){c^=s.charCodeAt(i)<<8;for(var j=0;j<8;j++) c=(c&0x8000)?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF;}return ("0000"+c.toString(16).toUpperCase()).slice(-4);}
/* a chave PIX é sempre a da igreja que está usando o aplicativo; o modelo guarda só o lugar e o tamanho do QR */
function pixIgreja(){var c=db().church;if(!c.pix||typeof c.pix!=="object") c.pix={key:"",ktype:"auto",pname:"",city:""};return c.pix;}
var PIX_CAMPOS=["key","ktype","pname","city"];
function pixPayload(f){f=Object.assign({},f,pixIgreja());var key=pixKey(f);if(!key) return "";function T(id,v){v=String(v);return id+("0"+v.length).slice(-2)+v;}
  var desc=pixTxt(f.desc,40),gui=T("00","br.gov.bcb.pix")+T("01",key)+(desc?T("02",desc):""),nm=pixTxt(f.pname||(db().church.name||"IGREJA"),25)||"IGREJA",ct=pixTxt(f.city||db().church.city||"BRASIL",15)||"BRASIL";
  var p=T("00","01")+T("26",gui)+T("52","0000")+T("53","986")+T("58","BR")+T("59",nm)+T("60",ct)+T("62",T("05","***"))+"6304";return p+pixCrc(p);}
function envLoadImg(src,cb){if(!src){cb(null);return;}var im=new Image();im.onload=function(){cb(im);};im.onerror=function(){cb(null);};im.src=src;}
/* desenha o envelope: k = pixels por mm; o.bg = com a arte; o.qr = com o QR; o.print = aplica o ajuste da impressora; o.sel = campo selecionado */
function envDraw(ctx,k,tpl,t,img,o){
  o=o||{};var W=tpl.w*k,H=tpl.h*k,ox=o.print?(Number(tpl.offX)||0)*k:0,oy=o.print?(Number(tpl.offY)||0)*k:0,boxes={};
  ctx.save();ctx.fillStyle="#fff";ctx.fillRect(0,0,W,H);
  if(o.bg&&img){if(tpl.bgFree){var bx=(Number(tpl.bgX)||0)*k+ox,by=(Number(tpl.bgY)||0)*k+oy,bw=(Number(tpl.bgW)||tpl.w)*k,bh=(Number(tpl.bgH)||tpl.h)*k,rot=(Number(tpl.bgRot)||0)*Math.PI/180;ctx.save();ctx.translate(bx+bw/2,by+bh/2);ctx.rotate(rot);ctx.drawImage(img,-bw/2,-bh/2,bw,bh);if(o.sel==="__bg"){ctx.strokeStyle="#ea580c";ctx.lineWidth=Math.max(1.5,.4*k);ctx.setLineDash([1.5*k,1*k]);ctx.strokeRect(-bw/2,-bh/2,bw,bh);}ctx.restore();}else ctx.drawImage(img,0,0,W,H);}
  (tpl.fields||[]).forEach(function(f){
    if(f.kind==="photo"&&o.photo===false) return;if(f.kind==="qr"&&o.qr===false) return;
    var x=f.x*k+ox,y=f.y*k+oy,b,px=0,lines=null;
    /* caixa sem giro (mm) */
    if(f.kind==="photo") b={x:f.x,y:f.y,w:Number(f.w)||25,h:Number(f.h)||32};
    else if(f.kind==="qr") b={x:f.x,y:f.y,w:Number(f.size)||25,h:Number(f.size)||25};
    else if(f.kind==="pix"){var qs=Number(f.size)||28,lpt=(Number(f.lpt)||10)*ENV_PT,lab=String(f.label==null?"PIX Dízimo":f.label);b={x:f.x,y:f.y,w:qs,h:qs+(lab?lpt*1.35+.8:0)};}
    else{px=(Number(f.pt)||12)*ENV_PT*k;lines=envFill(f.text,t).split(/\n/);var mw=0,medir=function(){ctx.font=(f.bold?"bold ":"")+(f.italic?"italic ":"")+px+"px "+(ENV_FONTS[f.font]||ENV_FONTS.arial);mw=0;lines.forEach(function(l){mw=Math.max(mw,ctx.measureText(l).width);});};medir();
      /* nome comprido: a letra diminui até caber na largura máxima, no limite de metade do tamanho */
      if(Number(f.maxw)>0&&mw>f.maxw*k){px*=Math.max(.5,f.maxw*k/mw*.995);medir();}
      var wmm=Math.max(mw/k,3),hmm=lines.length*px*1.18/k,lx=f.align==="center"?f.x-wmm/2:(f.align==="right"?f.x-wmm:f.x);b={x:lx,y:f.y,w:wmm,h:hmm};}
    var rot=(Number(f.rot)||0)*Math.PI/180,cxp=(b.x+b.w/2)*k+ox,cyp=(b.y+b.h/2)*k+oy;
    ctx.save();if(rot){ctx.translate(cxp,cyp);ctx.rotate(rot);ctx.translate(-cxp,-cyp);}
    if(f.kind==="photo"){var pw=b.w*k,phh=b.h*k,pim=envPhotoReady(envPhotoSrc(t)),pim=pim&&f.melhorar!==false?fotoMelhorada(pim,envPhotoSrc(t)):pim,rr=f.round?Math.min(pw,phh)*.12:0;
      ctx.beginPath();if(rr&&ctx.roundRect) ctx.roundRect(x,y,pw,phh,rr);else ctx.rect(x,y,pw,phh);
      if(pim){ctx.save();ctx.clip();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";var iw=pim.naturalWidth||pim.width,ih=pim.naturalHeight||pim.height,sc=Math.max(pw/iw,phh/ih),dw=iw*sc,dh=ih*sc;ctx.drawImage(pim,x+(pw-dw)/2,y+(phh-dh)/2,dw,dh);ctx.restore();if(f.border){ctx.strokeStyle="#57534e";ctx.lineWidth=Math.max(1,.25*k);ctx.stroke();}}
      else if(!o.print){ctx.fillStyle="rgba(245,245,244,.85)";ctx.fill();ctx.strokeStyle="#a8a29e";ctx.lineWidth=Math.max(1,.25*k);ctx.stroke();ctx.fillStyle="#78716c";ctx.font=(Math.min(pw,phh)*.16)+"px Arial, Helvetica, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(t&&t.id?"SEM FOTO":"FOTO",x+pw/2,y+phh/2);ctx.textAlign="left";}}
    else if(f.kind==="qr"){var qt=envQrText(t);if(qt) drawQr(ctx,qt,x,y,b.w*k);else if(!o.print){ctx.fillStyle="rgba(245,245,244,.9)";ctx.fillRect(x,y,b.w*k,b.w*k);ctx.strokeStyle="#a8a29e";ctx.lineWidth=Math.max(1,.25*k);ctx.strokeRect(x,y,b.w*k,b.w*k);ctx.fillStyle="#78716c";ctx.font=(b.w*k*.13)+"px Arial, Helvetica, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("SEM CÓDIGO",x+b.w*k/2,y+b.w*k/2);ctx.textAlign="left";}}
    else if(f.kind==="pix"){var pq=(Number(f.size)||28)*k,pl=pixPayload(f),lb=String(f.label==null?"PIX Dízimo":f.label);
      if(pl) drawQr(ctx,pl,x,y,pq);else if(!o.print){ctx.fillStyle="rgba(245,245,244,.9)";ctx.fillRect(x,y,pq,pq);ctx.strokeStyle="#a8a29e";ctx.lineWidth=Math.max(1,.25*k);ctx.strokeRect(x,y,pq,pq);ctx.fillStyle="#78716c";ctx.font=(pq*.11)+"px Arial, Helvetica, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("Digite a chave PIX",x+pq/2,y+pq/2);ctx.textAlign="left";}
      if(lb&&(pl||!o.print)){var lp=(Number(f.lpt)||10)*ENV_PT*k;ctx.font=(f.lbold!==false?"bold ":"")+lp+"px Arial, Helvetica, sans-serif";ctx.fillStyle=f.color||"#000";ctx.textAlign="center";ctx.textBaseline="top";ctx.fillText(lb,x+pq/2,y+pq+.8*k);ctx.textAlign="left";}}
    else{ctx.fillStyle=f.color||"#000";ctx.textBaseline="top";ctx.textAlign=f.align||"left";lines.forEach(function(l,i){ctx.fillText(l,x,y+i*px*1.18);});ctx.textAlign="left";}
    if(o.sel===f.id){ctx.strokeStyle="#2563eb";ctx.lineWidth=Math.max(1.5,.35*k);ctx.setLineDash([1.2*k,.8*k]);ctx.strokeRect(b.x*k+ox-1*k,b.y*k+oy-1*k,b.w*k+2*k,b.h*k+2*k);}
    ctx.restore();
    if(rot){var ex=Math.abs(Math.cos(rot))*b.w/2+Math.abs(Math.sin(rot))*b.h/2,ey=Math.abs(Math.sin(rot))*b.w/2+Math.abs(Math.cos(rot))*b.h/2,cx=b.x+b.w/2,cy=b.y+b.h/2;boxes[f.id]={x:cx-ex,y:cy-ey,w:2*ex,h:2*ey};}else boxes[f.id]=b;
  });
  ctx.restore();return boxes;
}
function envPdf(pages,wmm,hmm){
  var enc=new TextEncoder(),parts=[],len=0,offs=[];function add(x){var u=typeof x==="string"?enc.encode(x):x;parts.push(u);len+=u.length;}
  var W=+(wmm*72/25.4).toFixed(2),H=+(hmm*72/25.4).toFixed(2),N=pages.length,objs=2+N*3;
  add("%PDF-1.4\n");offs[1]=len;add("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  var kids=[];for(var i=0;i<N;i++) kids.push((3+i*3)+" 0 R");
  offs[2]=len;add("2 0 obj\n<< /Type /Pages /Kids ["+kids.join(" ")+"] /Count "+N+" >>\nendobj\n");
  pages.forEach(function(p,i){var po=3+i*3,io=po+1,co=po+2,bin=atob(p.url.split(",")[1]),img=new Uint8Array(bin.length);for(var j=0;j<bin.length;j++) img[j]=bin.charCodeAt(j);
    offs[po]=len;add(po+" 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /XObject << /Im"+i+" "+io+" 0 R >> >> /Contents "+co+" 0 R >>\nendobj\n");
    offs[io]=len;add(io+" 0 obj\n<< /Type /XObject /Subtype /Image /Width "+p.w+" /Height "+p.h+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+img.length+" >>\nstream\n");add(img);add("\nendstream\nendobj\n");
    var cs="q "+W+" 0 0 "+H+" 0 0 cm /Im"+i+" Do Q";offs[co]=len;add(co+" 0 obj\n<< /Length "+cs.length+" >>\nstream\n"+cs+"\nendstream\nendobj\n");});
  var xref=len,x="xref\n0 "+(objs+1)+"\n0000000000 65535 f \n";for(var q=1;q<=objs;q++) x+=("0000000000"+offs[q]).slice(-10)+" 00000 n \n";
  add(x);add("trailer\n<< /Size "+(objs+1)+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
  return new Blob(parts,{type:"application/pdf"});
}
function envBuild(tpl,list,opt,cb){
  var hasPh=opt.photo!==false&&(tpl.fields||[]).some(function(f){return f.kind==="photo";}),srcs=hasPh?list.map(envPhotoSrc).filter(Boolean):[],left=srcs.length+1;
  function step(){if(--left>0) return;envBuild2(tpl,list,opt,cb);}
  srcs.forEach(function(s){envPhotoGet(s,step);});step();
}
/* envelope próprio de um membro (ajustes só dele, sem mexer no modelo) */
var ENV_OV_KEYS=["fields","bgFree","bgX","bgY","bgW","bgH","bgRot","offX","offY"];
function envOvPick(o){var r={};ENV_OV_KEYS.forEach(function(k){if(o[k]!==undefined) r[k]=JSON.parse(JSON.stringify(o[k]));});return r;}
function envTplFor(tpl,t){var ov=t&&t.id&&tpl.perMember&&tpl.perMember[t.id];if(!ov) return tpl;var c=Object.assign({},tpl);ENV_OV_KEYS.forEach(function(k){if(ov[k]!==undefined) c[k]=ov[k];});return c;}
function envBuild2(tpl,list,opt,cb){
  envLoadImg(opt.bg?tpl.bg:"",function(img){
    var k=300/25.4,pw=Math.round(tpl.w*k),ph=Math.round(tpl.h*k),pages=[],cv=document.createElement("canvas"),i=0;cv.width=pw;cv.height=ph;
    function step(){
      var t0=Date.now();
      while(i<list.length&&Date.now()-t0<120){var t=list[i++];envDraw(cv.getContext("2d"),k,envTplFor(tpl,t),t,img,{bg:!!opt.bg,qr:opt.qr!==false,photo:opt.photo!==false,print:true});pages.push({url:cv.toDataURL("image/jpeg",.92),w:pw,h:ph});}
      if(opt.prog) opt.prog(i,list.length);
      if(i<list.length) setTimeout(step,0);else cb(envPdf(pages,tpl.w,tpl.h),pages);
    }
    step();
  });
}
function envDownload(blob,name){var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){a.remove();},1500);}
function envSlug(s){return plain(s).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"envelope";}

var ENV_ED=null;
function openEditor(){
  var L=envTpls(),_lastId="";try{_lastId=localStorage.getItem("ede_last")||"";}catch(e){}var cur=JSON.parse(JSON.stringify(L.filter(function(x){return x.id===_lastId;})[0]||L[0]||envNewTpl())),sel=null,img=null,boxes={},person=null,dirty=false,isNew=!L.length;
  var people=envPeople();
  function sizeOpts(){var m=envSizeMatch(cur.w,cur.h),op=function(s){return '<option value="'+s.k+'"'+(m&&m.k===s.k?" selected":"")+">"+s.t+"</option>";};return '<optgroup label="Folhas de papel">'+ENV_SIZES.filter(function(s){return s.g==="p";}).map(op).join("")+'</optgroup><optgroup label="Envelopes">'+ENV_SIZES.filter(function(s){return s.g!=="p";}).map(op).join("")+'</optgroup><option value=""'+(m?"":" selected")+">Outra medida (digite abaixo)</option>";}
  function orientOpts(){var land=cur.w>cur.h;return '<option value="r"'+(land?"":" selected")+'>📄 Retrato (em pé)</option><option value="l"'+(land?" selected":"")+'>📄 Paisagem (deitado)</option>';}
  function tplOpts(){var arr=envTpls().slice();if(!arr.some(function(x){return x.id===cur.id;})) arr.push(cur);return arr.map(function(x){return '<option value="'+esc(x.id)+'"'+(x.id===cur.id?" selected":"")+">"+esc(x.id===cur.id?cur.name:x.name)+"</option>";}).join("");}
  var html='<div style="padding:1rem;display:grid;gap:.6rem"><div style="font-weight:900;font-size:1.08rem;padding-right:2.2rem">✉️ Editor de envelope</div>'+
    '<p class="help" style="margin:0">Coloque a arte do envelope, informe as medidas e arraste os campos sobre a arte. O PDF sai no tamanho exato do envelope, só com os dados (para imprimir sobre o envelope que você já tem) ou com a arte de fundo.</p>'+
    '<div data-ev-ov style="display:none;background:#eff6ff;border:2px solid #93c5fd;border-radius:12px;padding:.55rem;gap:.4rem"></div>'+
    '<div data-ev-retry style="display:none;background:#fef2f2;border:2px solid #fca5a5;border-radius:12px;padding:.6rem;gap:.45rem"></div>'+
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:.8rem;align-items:start">'+
      '<div style="display:grid;gap:.4rem;justify-items:center;position:sticky;top:0;z-index:2;background:#fafaf9;padding:.3rem 0"><div class="help" style="margin:0">Toque num campo para editar e arraste para posicionar.</div><canvas data-ev-cv style="touch-action:none;box-shadow:0 4px 16px rgba(0,0,0,.2);border-radius:4px;background:#fff;max-width:100%;cursor:move"></canvas><label class="vp-chip" style="width:auto"><input type="checkbox" data-ev-showbg checked> Mostrar a arte no editor</label></div>'+
      '<div style="display:grid;gap:.5rem">'+
        '<div style="display:flex;gap:.35rem;align-items:end"><div style="flex:1"><label class="lbl" for="ev_tpl">Modelo</label><select class="fld" id="ev_tpl" data-ev-tpl></select></div><button type="button" class="btn-soft btn-sm" data-ev="new" style="width:auto" title="Novo modelo">➕</button><button type="button" class="btn-soft btn-sm" data-ev="dup" style="width:auto" title="Duplicar">⧉</button><button type="button" class="btn-danger btn-sm" data-ev="del" style="width:auto" title="Excluir modelo">🗑</button></div>'+
        '<div><label class="lbl" for="ev_name">Nome do modelo</label><input class="fld" id="ev_name" data-ev-in="name"></div>'+
        '<div><label class="lbl" for="ev_size">Tamanho da prancheta (papel ou envelope)</label><select class="fld" id="ev_size" data-ev-size></select></div>'+
        '<div><label class="lbl" for="ev_orient">Orientação</label><select class="fld" id="ev_orient" data-ev-orient></select></div>'+
        '<div class="safe-grid-sm"><div><label class="lbl" for="ev_w">Largura (mm)</label><input class="fld" id="ev_w" type="number" min="40" max="500" step="0.5" data-ev-in="w"></div><div><label class="lbl" for="ev_h">Altura (mm)</label><input class="fld" id="ev_h" type="number" min="40" max="500" step="0.5" data-ev-in="h"></div></div>'+
        '<div style="display:flex;gap:.35rem;flex-wrap:wrap"><button type="button" class="btn-soft btn-sm" data-ev="bg" style="width:auto">🖼️ Arte de fundo</button><button type="button" class="btn-soft btn-sm" data-ev="bgdel" style="width:auto">Remover arte</button><button type="button" class="btn-soft btn-sm" data-ev="bgsize" style="width:auto" title="Usa a proporção da imagem para a altura">📐 Medida pela arte</button></div>'+
        '<div style="background:#fff7ed;border-radius:12px;padding:.55rem;display:grid;gap:.4rem"><label class="vp-chip" style="justify-content:flex-start;background:#fff"><input type="checkbox" data-ev-bgfree> ✋ Ajustar a arte livremente (sem esticar no papel)</label>'+
          '<div data-ev-bgbox style="display:none;gap:.4rem"><div class="safe-grid-sm"><div><label class="lbl">Largura da arte (mm)</label><input class="fld" type="number" step="0.5" min="5" data-ev-bg="bgW"></div><div><label class="lbl">Altura da arte (mm)</label><input class="fld" type="number" step="0.5" min="5" data-ev-bg="bgH"></div><div><label class="lbl">Posição X (mm)</label><input class="fld" type="number" step="0.5" data-ev-bg="bgX"></div><div><label class="lbl">Posição Y (mm)</label><input class="fld" type="number" step="0.5" data-ev-bg="bgY"></div></div>'+
          '<div style="display:flex;gap:.3rem;align-items:end;flex-wrap:wrap"><div style="flex:1;min-width:110px"><label class="lbl">Girar (graus)</label><input class="fld" type="number" step="1" data-ev-bg="bgRot"></div><button type="button" class="btn-soft btn-sm" data-ev="bgrotl" style="width:auto" title="Girar 90° para a esquerda">⟲ 90°</button><button type="button" class="btn-soft btn-sm" data-ev="bgrotr" style="width:auto" title="Girar 90° para a direita">⟳ 90°</button></div>'+
          '<label class="vp-chip" style="width:auto;justify-self:start;background:#fff"><input type="checkbox" data-ev-bgratio checked> Manter a proporção da imagem</label>'+
          '<div style="display:flex;gap:.3rem;flex-wrap:wrap"><button type="button" class="btn-soft btn-sm" data-ev="bgcenter" style="width:auto">⊕ Centralizar</button><button type="button" class="btn-soft btn-sm" data-ev="bgfitw" style="width:auto">↔ Largura do papel</button><button type="button" class="btn-soft btn-sm" data-ev="bgfith" style="width:auto">↕ Altura do papel</button></div>'+
          '<div class="help" style="margin:0">Você também pode arrastar a arte no desenho (toque fora dos campos).</div></div></div>'+
        '<div style="border-top:1px solid #e7e5e4;padding-top:.5rem"><label class="lbl" for="ev_person">Nome que vai no envelope</label><input class="fld" id="ev_person" list="ev_people" data-ev-person placeholder="Digite ou escolha na lista de membros"><datalist id="ev_people">'+people.map(function(t){return '<option value="'+esc(t.name)+'">'+esc(idTxt(t))+"</option>";}).join("")+'</datalist><div class="help" data-ev-pinfo style="margin:.2rem 0 0">'+(people.length?"":"Coloque a lista de membros da igreja para os nomes aparecerem aqui.")+'</div>'+
        '<button type="button" class="btn-soft btn-sm" data-ev="addqr" style="margin-top:.35rem;display:none">🔳 Acrescentar o QR deste membro no envelope</button></div>'+
        '<div><div class="lbl">Acrescentar campo</div><div style="display:flex;gap:.3rem;flex-wrap:wrap">'+
          [["{nome}","Nome"],["Código de membro: {codigo}","Código de membro"],["{igreja}","Nome da igreja"],["{telefone}","Telefone"],["{mes}/{ano}","Mês/ano"],["{data}","Data"],["Texto","Texto livre"]].map(function(a){return '<button type="button" class="btn-soft btn-sm" data-ev-add="'+esc(a[0])+'" style="width:auto">+ '+a[1]+"</button>";}).join("")+
          '<button type="button" class="btn-soft btn-sm" data-ev="qr" style="width:auto">+ QR do membro</button><button type="button" class="btn-soft btn-sm" data-ev="photo" style="width:auto">+ Foto</button><button type="button" class="btn-soft btn-sm" data-ev="pix" style="width:auto">+ QR do PIX</button></div></div>'+
        '<div data-ev-fbox style="display:none;background:#eff6ff;border-radius:12px;padding:.6rem;gap:.45rem"></div>'+
        '<details><summary class="lbl" style="cursor:pointer">🖨️ Ajuste da impressora</summary><p class="help" style="margin:.2rem 0">Se a impressão sair deslocada no envelope, mova tudo aqui (mm). Positivo = direita / para baixo.</p><div class="safe-grid-sm"><div><label class="lbl" for="ev_ox">Horizontal</label><input class="fld" id="ev_ox" type="number" step="0.5" data-ev-in="offX"></div><div><label class="lbl" for="ev_oy">Vertical</label><input class="fld" id="ev_oy" type="number" step="0.5" data-ev-in="offY"></div></div></details>'+
      '</div>'+
    '</div>'+
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.45rem"><button class="btn-soft" data-ev="save">💾 Salvar modelo</button><button class="btn-soft" data-ev="ovsave" style="display:none">👤 Salvar envelope deste membro</button><button class="btn-main" data-ev="pdf1">⬇️ PDF deste envelope</button><button class="btn-soft" data-ev="pdfn">📚 Vários ou todos os membros</button><button class="btn-soft" data-ev="deliv">📋 Entrega dos envelopes</button></div></div>';
  openDialog(html,function(d){
    d.classList.add("largo");ENV_ED=d;d.addEventListener("close",function(){if(ENV_ED===d) ENV_ED=null;});
    var cv=d.querySelector("[data-ev-cv]"),fbox=d.querySelector("[data-ev-fbox]"),showBg=d.querySelector("[data-ev-showbg]");
    function q(s){return d.querySelector(s);}
    function touch(){dirty=true;d._guard=EDIT_GUARD_MSG;}function clean(){dirty=false;d._guard=null;}
    function fillTop(){q("[data-ev-tpl]").innerHTML=tplOpts();q("#ev_name").value=cur.name||"";q("[data-ev-size]").innerHTML=sizeOpts();q("[data-ev-orient]").innerHTML=orientOpts();q("#ev_w").value=cur.w;q("#ev_h").value=cur.h;q("#ev_ox").value=cur.offX||0;q("#ev_oy").value=cur.offY||0;bgSync();}
    function lockArt(){if(cur.bg&&!cur.bgFree){cur.bgFree=true;cur.bgX=0;cur.bgY=0;cur.bgW=cur.w;cur.bgH=cur.h;cur.bgRot=0;toast("A arte ficou presa na posição e no tamanho atuais. Ajuste em “Ajustar a arte livremente”.","info");}}
    function bgSync(){var on=!!cur.bgFree;q("[data-ev-bgfree]").checked=on;q("[data-ev-bgbox]").style.display=on?"grid":"none";["bgW","bgH","bgX","bgY","bgRot"].forEach(function(k){var el=q('[data-ev-bg="'+k+'"]');if(el&&document.activeElement!==el) el.value=+(Number(cur[k])||0).toFixed(1);});}
    function bgRatio(){return img&&img.naturalWidth?img.naturalHeight/img.naturalWidth:(cur.bgH&&cur.bgW?cur.bgH/cur.bgW:cur.h/cur.w);}
    function bgFit(mode){var rr=bgRatio(),sw=Math.abs(Math.round((Number(cur.bgRot)||0)/90))%2===1,r=sw?1/rr:rr,dw,dh;if(mode==="h"){dh=cur.h;dw=cur.h/r;}else if(mode==="w"){dw=cur.w;dh=cur.w*r;}else{if(cur.w*r<=cur.h){dw=cur.w;dh=cur.w*r;}else{dh=cur.h;dw=cur.h/r;}}cur.bgW=+(sw?dh:dw).toFixed(1);cur.bgH=+(sw?dw:dh).toFixed(1);cur.bgX=+((cur.w-cur.bgW)/2).toFixed(1);cur.bgY=+((cur.h-cur.bgH)/2).toFixed(1);}
    function fld(id){return (cur.fields||[]).filter(function(f){return f.id===id;})[0];}
    function scale(){var avail=Math.min(560,Math.max(220,(cv.parentNode.clientWidth||320)-6)),maxH=Math.max(220,window.innerHeight*(window.innerWidth<700?.45:.62));return Math.min(avail/cur.w,maxH/cur.h);}
    function draw(){var s=scale(),dpr=Math.min(2.5,window.devicePixelRatio||1);cv.style.width=Math.round(cur.w*s)+"px";cv.style.height=Math.round(cur.h*s)+"px";cv.width=Math.round(cur.w*s*dpr);cv.height=Math.round(cur.h*s*dpr);
      var _pp=person||envSample(),_ps=envPhotoSrc(_pp);if(_ps&&!envPhotoReady(_ps)&&!(ENV_PH[_ps]&&ENV_PH[_ps].done)&&(cur.fields||[]).some(function(f){return f.kind==="photo";})) envPhotoGet(_ps,function(){draw();});
      boxes=envDraw(cv.getContext("2d"),s*dpr,cur,_pp,img,{bg:showBg.checked,qr:true,sel:sel});
      if(!showBg.checked||!img){var c=cv.getContext("2d");c.strokeStyle="#d6d3d1";c.lineWidth=1;c.strokeRect(.5,.5,cv.width-1,cv.height-1);}}
    function loadBg(){envLoadImg(cur.bg,function(im){img=im;draw();});}
    function fieldBox(){var f=sel&&fld(sel);if(!f){fbox.style.display="none";fbox.innerHTML="";return;}fbox.style.display="grid";
      var isQ=f.kind==="qr";if(f.kind==="pix"){var px=pixIgreja(),tsel=function(v,l){return '<option value="'+v+'"'+((px.ktype||"auto")===v?" selected":"")+">"+l+"</option>";},pl0=pixPayload(f);
        fbox.innerHTML='<div style="display:flex;align-items:center;gap:.4rem"><b style="flex:1">💠 QR do PIX</b><button type="button" class="btn-danger btn-sm" data-evf="del" style="width:auto">Excluir</button></div>'+
        '<div><label class="lbl">Chave PIX desta igreja</label><input class="fld" data-evf-in="key" value="'+esc(px.key||"")+'" placeholder="CPF/CNPJ, telefone, e-mail ou chave aleatória"></div>'+
        '<div class="safe-grid-sm"><div><label class="lbl">Tipo da chave</label><select class="fld" data-evf-in="ktype">'+tsel("auto","Descobrir sozinho")+tsel("doc","CPF ou CNPJ")+tsel("tel","Telefone")+tsel("email","E-mail")+tsel("aleat","Chave aleatória")+'</select></div><div><label class="lbl">Cidade</label><input class="fld" data-evf-in="city" value="'+esc(px.city||"")+'" placeholder="Ex.: São Paulo"></div></div>'+
        '<div><label class="lbl">Nome de quem recebe</label><input class="fld" data-evf-in="pname" value="'+esc(px.pname||"")+'" maxlength="40"></div>'+
        '<div><label class="lbl">Texto embaixo do QR</label><input class="fld" data-evf-in="label" value="'+esc(f.label==null?"PIX Dízimo":f.label)+'"></div>'+
        '<div class="safe-grid-sm"><div><label class="lbl">Tamanho do QR (mm)</label><input class="fld" type="number" min="15" max="120" step="1" data-evf-in="size" value="'+(f.size||28)+'"></div><div><label class="lbl">Letra do texto (pt)</label><input class="fld" type="number" min="5" max="60" step="1" data-evf-in="lpt" value="'+(f.lpt||10)+'"></div></div>'+
        '<div class="help" data-pix-st style="margin:0">'+(pl0?"✅ QR do PIX pronto. Faça um teste: leia o QR com o app do banco antes de imprimir muitos envelopes.":"Digite a chave PIX da sua igreja para gerar o QR. Sem a chave, o envelope sai sem o QR do PIX.")+'</div>'+
        '<div style="display:flex;gap:.3rem;align-items:end;flex-wrap:wrap"><div style="flex:1;min-width:110px"><label class="lbl">Girar (graus)</label><input class="fld" type="number" step="1" data-evf-in="rot" value="'+(Number(f.rot)||0)+'"></div><button type="button" class="btn-soft btn-sm" data-evf="rotl" style="width:auto">⟲ 90°</button><button type="button" class="btn-soft btn-sm" data-evf="rotr" style="width:auto">⟳ 90°</button></div>'+
        '<div class="safe-grid-sm"><div><label class="lbl">X (mm)</label><input class="fld" type="number" step="0.5" data-evf-in="x" value="'+(+f.x.toFixed(1))+'"></div><div><label class="lbl">Y (mm)</label><input class="fld" type="number" step="0.5" data-evf-in="y" value="'+(+f.y.toFixed(1))+'"></div></div>'+
        '<div style="display:flex;gap:.3rem;justify-content:center"><button type="button" class="btn-soft btn-sm" data-evf-mv="-1,0" style="width:auto">◀</button><button type="button" class="btn-soft btn-sm" data-evf-mv="0,-1" style="width:auto">▲</button><button type="button" class="btn-soft btn-sm" data-evf-mv="0,1" style="width:auto">▼</button><button type="button" class="btn-soft btn-sm" data-evf-mv="1,0" style="width:auto">▶</button></div>';return;}
      if(f.kind==="photo"){fbox.innerHTML='<div style="display:flex;align-items:center;gap:.4rem"><b style="flex:1">🖼️ Foto do membro</b><button type="button" class="btn-danger btn-sm" data-evf="del" style="width:auto">Excluir</button></div>'+
        '<div class="safe-grid-sm"><div><label class="lbl">Largura (mm)</label><input class="fld" type="number" min="8" max="150" step="1" data-evf-in="w" value="'+(f.w||25)+'"></div><div><label class="lbl">Altura (mm)</label><input class="fld" type="number" min="8" max="200" step="1" data-evf-in="h" value="'+(f.h||32)+'"></div></div>'+
        '<div style="display:flex;gap:.6rem;flex-wrap:wrap"><label class="vp-chip" style="width:auto"><input type="checkbox" data-evf-in="round"'+(f.round?" checked":"")+'> Cantos arredondados</label><label class="vp-chip" style="width:auto"><input type="checkbox" data-evf-in="border"'+(f.border?" checked":"")+'> Contorno</label><label class="vp-chip" style="width:auto"><input type="checkbox" data-evf-in="melhorar"'+(f.melhorar!==false?" checked":"")+'> ✨ Melhorar a foto para impressão</label></div>'+
        '<p class="help" style="margin:0">A foto vem do cadastro do membro (Lista de membros → tocar no nome). Quem não tem foto sai sem foto.</p>'+
        '<div class="safe-grid-sm"><div><label class="lbl">X (mm)</label><input class="fld" type="number" step="0.5" data-evf-in="x" value="'+(+f.x.toFixed(1))+'"></div><div><label class="lbl">Y (mm)</label><input class="fld" type="number" step="0.5" data-evf-in="y" value="'+(+f.y.toFixed(1))+'"></div></div>'+
        '<div style="display:flex;gap:.3rem;align-items:end;flex-wrap:wrap"><div style="flex:1;min-width:110px"><label class="lbl">Girar (graus)</label><input class="fld" type="number" step="1" data-evf-in="rot" value="'+(Number(f.rot)||0)+'"></div><button type="button" class="btn-soft btn-sm" data-evf="rotl" style="width:auto">⟲ 90°</button><button type="button" class="btn-soft btn-sm" data-evf="rotr" style="width:auto">⟳ 90°</button></div>'+'<div style="display:flex;gap:.3rem;justify-content:center"><button type="button" class="btn-soft btn-sm" data-evf-mv="-1,0" style="width:auto">◀</button><button type="button" class="btn-soft btn-sm" data-evf-mv="0,-1" style="width:auto">▲</button><button type="button" class="btn-soft btn-sm" data-evf-mv="0,1" style="width:auto">▼</button><button type="button" class="btn-soft btn-sm" data-evf-mv="1,0" style="width:auto">▶</button></div>';return;}
      fbox.innerHTML='<div style="display:flex;align-items:center;gap:.4rem"><b style="flex:1">'+(isQ?"🔳 QR do membro":"✏️ Campo de texto")+'</b><button type="button" class="btn-danger btn-sm" data-evf="del" style="width:auto">Excluir</button></div>'+
        (isQ?'<div><label class="lbl">Tamanho do QR (mm)</label><input class="fld" type="number" min="10" max="120" step="1" data-evf-in="size" value="'+(f.size||25)+'"></div><p class="help" style="margin:0">O QR leva só o código do membro. Quem escaneia lê o código. Membro sem código sai sem QR.</p>':
        '<div><label class="lbl">Texto</label><textarea class="fld" rows="2" data-evf-in="text">'+esc(f.text||"")+'</textarea><div class="help" style="margin:.15rem 0 0">Use {nome}, {codigo}, {igreja}, {cidade}, {telefone}, {mes}, {ano}, {data}.</div></div>'+
        '<div class="safe-grid-sm"><div><label class="lbl">Tamanho da letra (pt)</label><input class="fld" type="number" min="5" max="120" step="1" data-evf-in="pt" value="'+(f.pt||12)+'"></div><div><label class="lbl">Cor</label><input class="fld" type="color" data-evf-in="color" value="'+esc(f.color||"#000000")+'" style="padding:.15rem;height:42px"></div>'+
        '<div><label class="lbl">Largura máxima (mm)</label><input class="fld" type="number" min="0" max="300" step="1" data-evf-in="maxw" value="'+(f.maxw||0)+'"><div class="help" style="margin:.15rem 0 0">Texto comprido diminui para caber. 0 = sem limite.</div></div>'+
        '<div><label class="lbl">Letra</label><select class="fld" data-evf-in="font">'+[["arial","Arial"],["verdana","Verdana"],["times","Times"],["georgia","Georgia"],["courier","Courier"]].map(function(o){return '<option value="'+o[0]+'"'+((f.font||"arial")===o[0]?" selected":"")+">"+o[1]+"</option>";}).join("")+'</select></div>'+
        '<div><label class="lbl">Alinhamento</label><select class="fld" data-evf-in="align">'+[["left","À esquerda"],["center","Centralizado"],["right","À direita"]].map(function(o){return '<option value="'+o[0]+'"'+((f.align||"left")===o[0]?" selected":"")+">"+o[1]+"</option>";}).join("")+'</select></div></div>'+
        '<div style="display:flex;gap:.6rem;flex-wrap:wrap"><label class="vp-chip" style="width:auto"><input type="checkbox" data-evf-in="bold"'+(f.bold?" checked":"")+'> Negrito</label><label class="vp-chip" style="width:auto"><input type="checkbox" data-evf-in="italic"'+(f.italic?" checked":"")+'> Itálico</label></div>')+
        '<div class="safe-grid-sm"><div><label class="lbl">X (mm)</label><input class="fld" type="number" step="0.5" data-evf-in="x" value="'+(+f.x.toFixed(1))+'"></div><div><label class="lbl">Y (mm)</label><input class="fld" type="number" step="0.5" data-evf-in="y" value="'+(+f.y.toFixed(1))+'"></div></div>'+
        '<div style="display:flex;gap:.3rem;align-items:end;flex-wrap:wrap"><div style="flex:1;min-width:110px"><label class="lbl">Girar (graus)</label><input class="fld" type="number" step="1" data-evf-in="rot" value="'+(Number(f.rot)||0)+'"></div><button type="button" class="btn-soft btn-sm" data-evf="rotl" style="width:auto">⟲ 90°</button><button type="button" class="btn-soft btn-sm" data-evf="rotr" style="width:auto">⟳ 90°</button></div>'+'<div style="display:flex;gap:.3rem;justify-content:center"><button type="button" class="btn-soft btn-sm" data-evf-mv="-1,0" style="width:auto">◀</button><button type="button" class="btn-soft btn-sm" data-evf-mv="0,-1" style="width:auto">▲</button><button type="button" class="btn-soft btn-sm" data-evf-mv="0,1" style="width:auto">▼</button><button type="button" class="btn-soft btn-sm" data-evf-mv="1,0" style="width:auto">▶</button>'+(isQ?"":'<button type="button" class="btn-soft btn-sm" data-evf="hc" style="width:auto" title="Centralizar na largura">↔ centro</button>')+'</div><div class="help" style="margin:0;text-align:center">As setas movem 0,5 mm.</div>';}
    function syncXY(){var f=sel&&fld(sel);if(!f) return;var x=fbox.querySelector('[data-evf-in="x"]'),y=fbox.querySelector('[data-evf-in="y"]');if(x) x.value=+f.x.toFixed(1);if(y) y.value=+f.y.toFixed(1);}
    var ovFor=null,baseSnap=null;
    function ovRender(){var b=q("[data-ev-ov]"),sb=q('[data-ev="ovsave"]'),svb=q('[data-ev="save"]');if(sb) sb.style.display=person&&person.id?"":"none";
      if(sb) sb.textContent=ovFor?"👤 Salvar envelope de "+(person?String(person.name||"").split(" ")[0]:"")+"":"👤 Salvar envelope deste membro";
      if(svb) svb.textContent=ovFor?"💾 Salvar (só este membro)":"💾 Salvar modelo";
      if(!ovFor){b.style.display="none";b.innerHTML="";return;}var nm=person&&person.id===ovFor?person.name:"";b.style.display="grid";
      b.innerHTML='<b>👤 Envelope próprio de '+esc(nm)+'</b><div class="help" style="margin:0">O que você mudar agora (posição, tamanho, campos, arte) vale <b>só para este membro</b>. O modelo dos outros não muda.</div><div style="display:flex;gap:.35rem;flex-wrap:wrap"><button type="button" class="btn-soft btn-sm" data-evo="base" style="width:auto">↩️ Editar o modelo de todos</button><button type="button" class="btn-danger btn-sm" data-evo="del" style="width:auto">🗑 Voltar a usar o modelo</button></div>';}
    function ovLeave(){if(!ovFor) return;cur.perMember=cur.perMember||{};cur.perMember[ovFor]=Object.assign(envOvPick(cur),{at:Date.now()});Object.assign(cur,JSON.parse(JSON.stringify(baseSnap)));ovFor=null;baseSnap=null;sel=null;}
    function ovEnter(t){var ov=cur.perMember&&cur.perMember[t.id];if(!ov) return;baseSnap=envOvPick(cur);ENV_OV_KEYS.forEach(function(k){if(ov[k]!==undefined) cur[k]=JSON.parse(JSON.stringify(ov[k]));});ovFor=t.id;sel=null;}
    function setPerson(p){var was=dirty;if(ovFor&&(!p||p.id!==ovFor)) ovLeave();person=p;if(p&&p.id&&!ovFor&&cur.perMember&&cur.perMember[p.id]) ovEnter(p);dirty=was;try{fieldBox();bgSync();}catch(e){}ovRender();}
    function pickTpl(t){ovFor=null;baseSnap=null;cur=JSON.parse(JSON.stringify(t));try{localStorage.setItem("ede_last",cur.id);}catch(e){}sel=null;clean();fillTop();fieldBox();loadBg();try{ovRender();}catch(e){}}
    function addField(f){f.id="f"+Date.now()+Math.floor(Math.random()*99);cur.fields=cur.fields||[];cur.fields.push(f);sel=f.id;touch();fieldBox();draw();}
    function addQr(){var ex=(cur.fields||[]).filter(function(f){return f.kind==="qr";})[0];if(ex){sel=ex.id;fieldBox();draw();toast("O QR já está no envelope. Arraste para o lugar que preferir.","info");return;}
      var s=Math.max(14,Math.min(30,Math.round(Math.min(cur.w,cur.h)*.2)));addField({kind:"qr",x:Math.max(0,cur.w-s-8),y:Math.max(0,cur.h-s-8),size:s});toast("QR colocado. Arraste para o lugar escolhido.","success");}
    function findPerson(v){v=plain(v);if(!v) return null;return people.filter(function(t){return plain(t.name)===v;})[0]||people.filter(function(t){return plain(t.code)===v;})[0]||null;}
    function saveTpl(silent){cur.name=String(cur.name||"").trim()||"Envelope";var arr=envTpls(),i=-1;arr.forEach(function(x,j){if(x.id===cur.id) i=j;});var copy=JSON.parse(JSON.stringify(cur));if(ovFor){copy.perMember=copy.perMember||{};copy.perMember[ovFor]=Object.assign(envOvPick(cur),{at:Date.now()});cur.perMember=JSON.parse(JSON.stringify(copy.perMember));Object.assign(copy,JSON.parse(JSON.stringify(baseSnap)));}if(i>=0) arr[i]=copy;else arr.push(copy);try{localStorage.setItem("ede_last",cur.id);}catch(e){}
      saveDb();clean();isNew=false;fillTop();if(!silent) toast(ovFor?"Envelope de "+((person&&person.name)||"")+" salvo (só para ele).":"Modelo “"+cur.name+"” salvo.","success");}
    function genTpl(){if(dirty) saveTpl(true);return envTpls().filter(function(x){return x.id===cur.id;})[0]||cur;}
    fillTop();loadBg();
    /* reimpressão dos envelopes que saíram com falha */
    var retry=[],rbox=q("[data-ev-retry]");
    function retryRender(){if(!retry.length){rbox.style.display="none";rbox.innerHTML="";return;}rbox.style.display="grid";
      rbox.innerHTML='<div style="display:flex;gap:.4rem;align-items:center"><b style="flex:1">🔁 Reimpressão — '+retry.length+' envelope(s) com falha</b><button type="button" class="btn-soft btn-sm" data-evr="cancel" style="width:auto">✕ Cancelar</button></div>'+
        '<div class="help" style="margin:0">Toque no nome para ver no desenho. Ajuste a posição, o tamanho ou o ajuste da impressora; se o erro foi no nome, telefone ou nº do envelope, toque em ✏️ para corrigir o cadastro. Depois toque em Reimprimir.</div>'+
        '<div style="display:grid;gap:.3rem">'+retry.map(function(t){return '<div style="display:flex;gap:.35rem;align-items:center;background:#fff;border-radius:10px;padding:.3rem .45rem"><button type="button" class="m-more-row" data-evr-see="'+esc(t.id)+'" style="flex:1;text-align:left;padding:.25rem .35rem'+(person&&person.id===t.id?";font-weight:800;color:#b91c1c":"")+'">'+(person&&person.id===t.id?"👁 ":"")+esc(idTxt(t)?idTxt(t)+" — ":"")+esc(t.name||"")+'</button><button type="button" class="btn-soft btn-sm" data-evr-edit="'+esc(t.id)+'" style="width:auto" title="Corrigir o cadastro">✏️</button><button type="button" class="btn-soft btn-sm" data-evr-ok="'+esc(t.id)+'" style="width:auto" title="Tirar da lista">✓</button></div>';}).join("")+'</div>'+
        '<button type="button" class="btn-main" data-evr="print" style="background:linear-gradient(90deg,#dc2626,#b91c1c)">🖨️ Reimprimir '+(retry.length>1?"estes "+retry.length+" envelopes":"este envelope")+'</button>';}
    function retrySee(t){setPerson(t);var pi=q("[data-ev-person]");if(pi) pi.value=t.name||"";var info=q("[data-ev-pinfo]"),bq=q('[data-ev="addqr"]');if(info) info.textContent=pessoaInfo(t);if(bq) bq.style.display="";draw();retryRender();}
    d._retry=function(list){retry=list.slice();if(retry.length) retrySee(retry[0]);retryRender();try{rbox.scrollIntoView({behavior:"smooth",block:"start"});}catch(e){}};
    q("[data-ev-ov]").addEventListener("click",function(e){var b=e.target.closest("[data-evo]");if(!b||!ovFor) return;var a=b.getAttribute("data-evo"),id=ovFor;
      if(a==="base"){ovLeave();var pi=q("[data-ev-person]");person=null;if(pi) pi.value="";q("[data-ev-pinfo]").textContent="";fieldBox();bgSync();ovRender();draw();toast("Editando o modelo de todos.","info");return;}
      if(a==="del"){openConfirm("Apagar o envelope próprio deste membro? Ele volta a usar o modelo de todos.",function(){Object.assign(cur,JSON.parse(JSON.stringify(baseSnap)));ovFor=null;baseSnap=null;if(cur.perMember) delete cur.perMember[id];sel=null;saveTpl(true);fieldBox();bgSync();ovRender();draw();toast("Pronto: este membro usa o modelo de todos.","success");});}});
    rbox.addEventListener("click",function(e){var b;
      if((b=e.target.closest("[data-evr-see]"))){var t=retry.filter(function(x){return x.id===b.getAttribute("data-evr-see");})[0];if(t) retrySee(t);return;}
      if((b=e.target.closest("[data-evr-edit]"))){var t2=retry.filter(function(x){return x.id===b.getAttribute("data-evr-edit");})[0];if(t2){memberForm(t2);var iv=setInterval(function(){if(!document.querySelector("dialog[open] [data-mf-save]")){clearInterval(iv);retrySee(t2);}},500);}return;}
      if((b=e.target.closest("[data-evr-ok]"))){var id=b.getAttribute("data-evr-ok");retry=retry.filter(function(x){return x.id!==id;});retryRender();return;}
      if((b=e.target.closest("[data-evr]"))){var a=b.getAttribute("data-evr");if(a==="cancel"){retry=[];retryRender();return;}
        if(a==="print"&&retry.length){envGenDialog(genTpl(),retry.slice(),null,true);}}
    });
    window.addEventListener("resize",draw);d.addEventListener("close",function(){window.removeEventListener("resize",draw);});
    showBg.addEventListener("change",draw);
    /* arrastar campos */
    var drag=null;
    function mm(e){var r=cv.getBoundingClientRect(),s=r.width/cur.w;return {x:(e.clientX-r.left)/s,y:(e.clientY-r.top)/s};}
    cv.addEventListener("pointerdown",function(e){var p=mm(e),hit=null,fs=cur.fields||[];for(var i=fs.length-1;i>=0;i--){var b=boxes[fs[i].id];if(b&&p.x>=b.x-1.5&&p.x<=b.x+b.w+1.5&&p.y>=b.y-1.5&&p.y<=b.y+b.h+1.5){hit=fs[i];break;}}
      if(!hit&&cur.bgFree&&img&&showBg.checked){var bx=Number(cur.bgX)||0,by=Number(cur.bgY)||0,bw=Number(cur.bgW)||cur.w,bh=Number(cur.bgH)||cur.h,ra=(Number(cur.bgRot)||0)*Math.PI/180,cx=bx+bw/2,cy=by+bh/2,ex=Math.abs(Math.cos(ra))*bw/2+Math.abs(Math.sin(ra))*bh/2,ey=Math.abs(Math.sin(ra))*bw/2+Math.abs(Math.cos(ra))*bh/2;if(p.x>=cx-ex&&p.x<=cx+ex&&p.y>=cy-ey&&p.y<=cy+ey){e.preventDefault();if(sel!=="__bg"){sel="__bg";fieldBox();}drag={bg:true,dx:p.x-bx,dy:p.y-by,id:e.pointerId};try{cv.setPointerCapture(e.pointerId);}catch(x){}draw();return;}}
      if(!hit){if(sel){sel=null;fieldBox();draw();}return;}
      e.preventDefault();if(sel!==hit.id){sel=hit.id;fieldBox();}drag={f:hit,dx:p.x-hit.x,dy:p.y-hit.y,id:e.pointerId};try{cv.setPointerCapture(e.pointerId);}catch(x){}draw();});
    cv.addEventListener("pointermove",function(e){if(!drag||e.pointerId!==drag.id) return;e.preventDefault();var p=mm(e),f=drag.f;if(drag.bg){cur.bgX=Math.round((p.x-drag.dx)*2)/2;cur.bgY=Math.round((p.y-drag.dy)*2)/2;touch();draw();bgSync();return;}f.x=Math.round(Math.max(-5,Math.min(cur.w,p.x-drag.dx))*2)/2;f.y=Math.round(Math.max(-5,Math.min(cur.h,p.y-drag.dy))*2)/2;touch();draw();syncXY();});
    function endDrag(e){if(drag&&(!e||e.pointerId===drag.id)){drag=null;try{cv.releasePointerCapture(e.pointerId);}catch(x){}}}
    cv.addEventListener("pointerup",endDrag);cv.addEventListener("pointercancel",endDrag);
    cv.addEventListener("click",function(e){e.stopPropagation();});
    /* campos do topo */
    d.addEventListener("input",function(e){var t=e.target,k=t.getAttribute("data-ev-in"),bk=t.getAttribute("data-ev-bg");
      if(bk){var bv=parseFloat(String(t.value).replace(",","."));if(isNaN(bv)) return;if((bk==="bgW"||bk==="bgH")&&bv<5) return;if(bk==="bgRot") bv=((bv%360)+360)%360;cur[bk]=bv;if(bk==="bgRot"){touch();draw();return;}
        if(q("[data-ev-bgratio]").checked){var r=bgRatio();if(bk==="bgW") cur.bgH=+(bv*r).toFixed(1);if(bk==="bgH") cur.bgW=+(bv/r).toFixed(1);}touch();draw();bgSync();return;}
      if(k){if(k==="name") cur.name=t.value;else{var v=parseFloat(String(t.value).replace(",","."));if(isNaN(v)) return;if((k==="w"||k==="h")&&(v<40||v>500)) return;if(k==="w"||k==="h") lockArt();cur[k]=v;if(k==="w"||k==="h"){q("[data-ev-size]").innerHTML=sizeOpts();q("[data-ev-orient]").innerHTML=orientOpts();bgSync();}}touch();draw();return;}
      var fk=t.getAttribute("data-evf-in"),f=sel&&fld(sel);if(fk&&f){if(fk==="text"||fk==="color"||fk==="font"||fk==="align"||fk==="key"||fk==="ktype"||fk==="city"||fk==="pname"||fk==="label"||fk==="desc"){if(f.kind==="pix"&&PIX_CAMPOS.indexOf(fk)>=0){pixIgreja()[fk]=t.value.trim();saveDb();}else f[fk]=t.value;if(f.kind==="pix"){var st=fbox.querySelector("[data-pix-st]");if(st) st.textContent=pixPayload(f)?"✅ QR do PIX pronto. Faça um teste: leia o QR com o app do banco antes de imprimir muitos envelopes.":"Digite a chave PIX da sua igreja para gerar o QR. Sem a chave, o envelope sai sem o QR do PIX.";}}else if(fk==="bold"||fk==="italic"||fk==="round"||fk==="border"||fk==="melhorar") f[fk]=t.checked;else{var n=parseFloat(String(t.value).replace(",","."));if(isNaN(n)) return;if(fk==="rot") n=((n%360)+360)%360;f[fk]=n;}touch();draw();return;}
      if(t.matches("[data-ev-person]")){setPerson(findPerson(t.value));var info=q("[data-ev-pinfo]"),bq=q('[data-ev="addqr"]');
        if(person){info.textContent=pessoaInfo(person);bq.style.display="";}else{info.textContent=t.value?"Escolha um nome da lista de membros.":"";bq.style.display="none";}draw();}
    });
    d.addEventListener("change",function(e){var t=e.target;
      if(t.matches("[data-evf-in]")){var ev=new Event("input",{bubbles:true});t.dispatchEvent(ev);return;}
      if(t.matches("[data-ev-bgfree]")){cur.bgFree=t.checked;if(t.checked&&!(cur.bgW>0&&cur.bgH>0)) bgFit();if(t.checked&&!cur.bg) toast("Coloque a arte de fundo para ajustar.","info");touch();bgSync();draw();return;}
      if(t.matches("[data-ev-size]")){var s=ENV_SIZES.filter(function(x){return x.k===t.value;})[0];if(s){lockArt();var land=cur.w>cur.h;cur.w=land?s.h:s.w;cur.h=land?s.w:s.h;q("#ev_w").value=cur.w;q("#ev_h").value=cur.h;q("[data-ev-orient]").innerHTML=orientOpts();touch();bgSync();draw();}return;}
      if(t.matches("[data-ev-orient]")){var wl=t.value==="l";if((cur.w>cur.h)!==wl&&cur.w!==cur.h){lockArt();var tw=cur.w;cur.w=cur.h;cur.h=tw;q("#ev_w").value=cur.w;q("#ev_h").value=cur.h;touch();bgSync();draw();}return;}
      if(t.matches("[data-ev-tpl]")){var id=t.value,go=function(){var x=envTpls().filter(function(y){return y.id===id;})[0];if(x) pickTpl(x);};
        if(dirty){t.value=cur.id;openConfirm("Trocar de modelo sem salvar as mudanças deste?",go);}else go();}
    });
    d.addEventListener("click",function(e){
      var ad=e.target.closest("[data-ev-add]");if(ad){addField({kind:"t",text:ad.getAttribute("data-ev-add"),x:Math.round(cur.w/2),y:Math.round(cur.h*.45),pt:14,bold:false,align:"center",color:"#000000",font:"arial"});return;}
      var mv=e.target.closest("[data-evf-mv]");if(mv){var f=sel&&fld(sel);if(!f) return;var p=mv.getAttribute("data-evf-mv").split(",");f.x=+(f.x+Number(p[0])*.5).toFixed(1);f.y=+(f.y+Number(p[1])*.5).toFixed(1);touch();draw();syncXY();return;}
      var fb=e.target.closest("[data-evf]");if(fb){var a2=fb.getAttribute("data-evf"),f2=sel&&fld(sel);if(!f2) return;
        if(a2==="del"){cur.fields=cur.fields.filter(function(x){return x.id!==f2.id;});sel=null;touch();fieldBox();draw();}
        if(a2==="rotl"||a2==="rotr"){f2.rot=((((Number(f2.rot)||0)+(a2==="rotr"?90:-90))%360)+360)%360;var ri=fbox.querySelector('[data-evf-in="rot"]');if(ri) ri.value=f2.rot;touch();draw();return;}
        if(a2==="hc"){f2.align="center";f2.x=+(cur.w/2).toFixed(1);touch();fieldBox();draw();}return;}
      var b=e.target.closest("[data-ev]");if(!b) return;var a=b.getAttribute("data-ev");
      if(a==="qr"||a==="addqr"){addQr();return;}
      if(a==="pix"){var exX=(cur.fields||[]).filter(function(f){return f.kind==="pix";})[0];if(exX){sel=exX.id;fieldBox();draw();toast("O QR do PIX já está no envelope. Digite a chave e arraste para o lugar.","info");return;}
        addField({kind:"pix",desc:"",label:"PIX Dízimo",lpt:10,size:28,color:"#000000",x:Math.max(0,Math.round(cur.w/2-14)),y:Math.max(0,Math.round(cur.h*.74))});toast("QR do PIX colocado. Digite a chave PIX e arraste para o lugar escolhido.","success");setTimeout(function(){var ki=fbox.querySelector('[data-evf-in="key"]');if(ki&&!ki.value) ki.focus();},100);return;}
      if(a==="photo"){var exP=(cur.fields||[]).filter(function(f){return f.kind==="photo";})[0];if(exP){sel=exP.id;fieldBox();draw();toast("A foto já está no envelope. Arraste para o lugar que preferir.","info");return;}
        var pw2=Math.max(15,Math.min(30,Math.round(cur.w*.18)));addField({kind:"photo",x:8,y:Math.max(0,cur.h-Math.round(pw2*4/3)-8),w:pw2,h:Math.round(pw2*4/3),round:true,border:false});toast("Foto colocada (3x4). Arraste para o lugar escolhido. A foto vem do cadastro do membro.","success");return;}
      if(a==="new"){var go=function(){var n=envNewTpl();n.name="Novo envelope";pickTpl(n);isNew=true;touch();fillTop();};if(dirty) openConfirm("Começar um modelo novo sem salvar as mudanças deste?",go);else go();return;}
      if(a==="dup"){var c=JSON.parse(JSON.stringify(cur));c.id="et"+Date.now();c.name=(cur.name||"Envelope")+" (cópia)";cur=c;sel=null;touch();fillTop();fieldBox();draw();toast("Cópia criada. Salve para guardar.","info");return;}
      if(a==="del"){var exists=envTpls().some(function(x){return x.id===cur.id;});openConfirm(exists?"Excluir o modelo “"+(cur.name||"")+"”? Os dados dos membros não são afetados.":"Descartar este modelo novo?",function(){var P=db();P.envTpls=envTpls().filter(function(x){return x.id!==cur.id;});if(exists) saveDb();var nx=P.envTpls[0]||envNewTpl();pickTpl(nx);toast(exists?"Modelo excluído.":"Modelo descartado.","success");});return;}
      if(a==="bg"){pickFile(function(data){cur.bg=data;touch();showBg.checked=true;if(cur.bgFree) envLoadImg(data,function(im){img=im;bgFit();bgSync();draw();});else loadBg();toast("Arte colocada. Confira se as medidas do envelope estão certas.","success");},"envbg");return;}
      if(a==="bgdel"){if(!cur.bg){toast("Este modelo não tem arte de fundo.","info");return;}cur.bg="";img=null;touch();draw();return;}
      if(a==="bgsize"){if(!img){toast("Coloque a arte de fundo primeiro.","error");return;}cur.h=+(cur.w*img.naturalHeight/img.naturalWidth).toFixed(1);q("#ev_h").value=cur.h;q("[data-ev-size]").innerHTML=sizeOpts();touch();draw();toast("Altura ajustada para "+String(cur.h).replace(".",",")+" mm pela proporção da arte.","success");return;}
      if(a==="save"){saveTpl();return;}
      if(a==="bgcenter"){cur.bgX=+((cur.w-(Number(cur.bgW)||cur.w))/2).toFixed(1);cur.bgY=+((cur.h-(Number(cur.bgH)||cur.h))/2).toFixed(1);touch();bgSync();draw();return;}
      if(a==="bgrotl"||a==="bgrotr"){cur.bgRot=((((Number(cur.bgRot)||0)+(a==="bgrotr"?90:-90))%360)+360)%360;touch();bgSync();draw();return;}
      if(a==="bgfitw"||a==="bgfith"){bgFit(a==="bgfitw"?"w":"h");touch();bgSync();draw();return;}
      if(a==="pdf1"){if(!person){toast("Escolha primeiro o nome que vai no envelope.","error");q("[data-ev-person]").focus();return;}envGenDialog(genTpl(),[person]);return;}
      if(a==="deliv"){envDelivDialog();return;}
      if(a==="ovsave"){if(!person||!person.id){toast("Escolha primeiro o membro.","error");return;}if(!ovFor){cur.perMember=cur.perMember||{};baseSnap=envOvPick(cur);cur.perMember[person.id]=Object.assign(envOvPick(cur),{at:Date.now()});ovFor=person.id;}saveTpl(true);ovRender();toast("Envelope de "+person.name+" salvo. As mudanças daqui para frente valem só para ele.","success");return;}
      if(a==="pdfn"){if(!people.length){toast("A lista de membros está vazia.","error");return;}envPickMany(genTpl());return;}
    });
  });
};
/* escolher vários nomes */
var ENV_SEL_K="ede_sel";function envSelGet(){try{return JSON.parse(localStorage.getItem(ENV_SEL_K)||"[]")||[];}catch(e){return [];}}function envSelSet(ids){try{localStorage.setItem(ENV_SEL_K,JSON.stringify(ids||[]));}catch(e){}}
function envPickMany(tpl){var L=envPeople(),pre=envSelGet();
  openDialog('<div style="padding:1.1rem;display:grid;gap:.5rem"><div style="font-weight:900;font-size:1.05rem;padding-right:2.2rem">📚 Envelopes de vários nomes</div><p class="help" style="margin:0">Modelo: <b>'+esc(tpl.name)+'</b> • uma página por envelope ('+String(tpl.w).replace(".",",")+" x "+String(tpl.h).replace(".",",")+' mm).</p><input class="fld" data-epm-q placeholder="Procurar pelo nome ou código"><div style="display:flex;gap:.4rem;flex-wrap:wrap"><button type="button" class="btn-soft btn-sm" data-epm-all style="width:auto">Marcar todos</button><button type="button" class="btn-soft btn-sm" data-epm-none style="width:auto">Desmarcar</button></div><div data-epm-list style="display:grid;gap:.3rem;max-height:45vh;overflow:auto">'+
    L.map(function(t){var on=pre.indexOf(t.id)>=0;return '<label class="vp-chip'+(on?" on":"")+'" data-n="'+esc(plain((t.name||"")+" "+(t.code||"")))+'" style="justify-content:flex-start"><input type="checkbox" data-epm="'+esc(t.id)+'"'+(on?" checked":"")+'> '+esc(idTxt(t)?idTxt(t)+" — ":"")+esc(t.name||"")+"</label>";}).join("")+'</div><div class="help" data-epm-n style="margin:0"></div><button class="btn-main" data-epm-go>Continuar</button></div>',function(d){
    var cnt=function(){var n=d.querySelectorAll("[data-epm]:checked").length;d.querySelector("[data-epm-n]").textContent=n?n+" nome(s) marcado(s)":"";envSelSet([].slice.call(d.querySelectorAll("[data-epm]:checked")).map(function(i){return i.getAttribute("data-epm");}));};cnt();
    d.querySelector("[data-epm-q]").addEventListener("input",function(){var q=plain(this.value||"");d.querySelectorAll("[data-epm-list] label").forEach(function(l){l.style.display=!q||l.getAttribute("data-n").indexOf(q)>=0?"":"none";});});
    d.addEventListener("change",function(e){var l=e.target.closest("label");if(l&&e.target.matches("[data-epm]")){l.classList.toggle("on",e.target.checked);cnt();}});
    var setAll=function(v){d.querySelectorAll("[data-epm]").forEach(function(i){if(i.closest("label").style.display==="none") return;i.checked=v;i.closest("label").classList.toggle("on",v);});cnt();};
    d.querySelector("[data-epm-all]").addEventListener("click",function(){setAll(true);});d.querySelector("[data-epm-none]").addEventListener("click",function(){setAll(false);});
    d.querySelector("[data-epm-go]").addEventListener("click",function(){var ids=[].slice.call(d.querySelectorAll("[data-epm]:checked")).map(function(i){return i.getAttribute("data-epm");});if(!ids.length){toast("Marque pelo menos um nome.","error");return;}
      envSelSet(ids);d._allowClose=true;d.close();setTimeout(function(){envGenDialog(tpl,L.filter(function(t){return ids.indexOf(t.id)>=0;}),function(){envPickMany(tpl);});},150);});});}
/* opções do PDF: com ou sem fundo, com ou sem QR */
function envPrintPages(pages,wmm,hmm){
  var html='<!DOCTYPE html><html><head><meta charset="utf-8"><title>Envelopes</title><style>@page{size:'+wmm+'mm '+hmm+'mm;margin:0}html,body{margin:0;padding:0;background:#fff}img{width:'+wmm+'mm;height:'+hmm+'mm;display:block;page-break-after:always;break-after:page}img:last-child{page-break-after:auto;break-after:auto}</style></head><body>'+
    pages.map(function(p){return '<img src="'+p.url+'">';}).join("")+'<script>(function(){var im=document.images,n=im.length,ok=0;function go(){setTimeout(function(){window.focus();window.print();},200);}function one(){ok++;if(ok>=n) go();}for(var i=0;i<n;i++){if(im[i].complete) one();else{im[i].onload=one;im[i].onerror=one;}}if(!n) go();})();<\/script></body></html>';
  var fr=document.createElement("iframe");fr.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";document.body.appendChild(fr);
  try{var w=fr.contentWindow;w.document.open();w.document.write(html);w.document.close();setTimeout(function(){try{fr.remove();}catch(e){}},120000);}
  catch(e){try{fr.remove();}catch(x){}var nw=window.open("","_blank");if(nw){nw.document.open();nw.document.write(html);nw.document.close();}else toast("Não foi possível abrir a impressão.","error");}
}
function envFailDialog(tpl,list){
  openDialog('<div style="padding:1.1rem;display:grid;gap:.5rem"><div style="font-weight:900;font-size:1.05rem;padding-right:2.2rem">⚠️ Envelopes com falha na impressão</div><p class="help" style="margin:0">Marque os envelopes que saíram errados (tortos, cortados, borrados ou com dado errado). O editor abre para você corrigir e reimprimir só esses.</p>'+
    (list.length>6?'<input class="fld" data-ef-q placeholder="Procurar pelo nome ou código">':"")+'<div data-ef-list style="display:grid;gap:.3rem;max-height:50vh;overflow:auto">'+
    list.map(function(t,i){return '<label class="vp-chip" data-n="'+esc(plain((t.name||"")+" "+(t.code||"")))+'" style="justify-content:flex-start"><input type="checkbox" data-ef="'+i+'"> '+(list.length>1?(i+1)+"º — ":"")+esc(idTxt(t)?idTxt(t)+" — ":"")+esc(t.name||"")+"</label>";}).join("")+'</div><div class="help" data-ef-n style="margin:0"></div><button class="btn-main" data-ef-go>✏️ Corrigir no editor e reimprimir</button></div>',function(d){
    var qi=d.querySelector("[data-ef-q]");if(qi) qi.addEventListener("input",function(){var q=plain(this.value||"");d.querySelectorAll("[data-ef-list] label").forEach(function(l){l.style.display=!q||l.getAttribute("data-n").indexOf(q)>=0?"":"none";});});
    d.addEventListener("change",function(e){var l=e.target.closest("label");if(l&&e.target.matches("[data-ef]")) l.classList.toggle("on",e.target.checked);var n=d.querySelectorAll("[data-ef]:checked").length;d.querySelector("[data-ef-n]").textContent=n?n+" envelope(s) com falha":"";});
    d.querySelector("[data-ef-go]").addEventListener("click",function(){var sel=[].slice.call(d.querySelectorAll("[data-ef]:checked")).map(function(i){return list[+i.getAttribute("data-ef")];});if(!sel.length){toast("Marque pelo menos um envelope.","error");return;}
      d._allowClose=true;d.close();
      if(ENV_ED&&ENV_ED._retry){ENV_ED._retry(sel);toast("Corrija o que deu errado e toque em “Reimprimir”.","info");}
      else{openEditor();setTimeout(function(){if(ENV_ED&&ENV_ED._retry) ENV_ED._retry(sel);},400);}
    });});}
function envGenDialog(tpl,list,back,isRetry){var hasPh=(tpl.fields||[]).some(function(f){return f.kind==="photo";});var semCod=list.filter(function(t){return !t.code;}).length;var pixVazio=(tpl.fields||[]).some(function(f){return f.kind==="pix";})&&!pixPayload({});var hasQr=(tpl.fields||[]).some(function(f){return f.kind==="qr";}),one=list.length===1;
  openDialog('<div style="padding:1.2rem 1.1rem;display:grid;gap:.55rem"><div style="font-weight:900;font-size:1.05rem;padding-right:2.2rem;text-align:center">🖨️ Imprimir ou gerar PDF</div><div class="help" style="margin:0;text-align:center">'+(one?esc(list[0].name)+(idTxt(list[0])?" • "+esc(idTxt(list[0])):""):list.length+" envelopes")+" • "+String(tpl.w).replace(".",",")+" x "+String(tpl.h).replace(".",",")+' mm</div>'+
    '<label class="vp-chip" style="justify-content:flex-start"><input type="radio" name="eg_bg" value="0" checked> 🖨️ Só os dados (para imprimir sobre o envelope que já tenho)</label>'+
    '<label class="vp-chip" style="justify-content:flex-start'+(tpl.bg?"":";opacity:.5")+'"><input type="radio" name="eg_bg" value="1"'+(tpl.bg?"":" disabled")+'> 🖼️ Com a arte de fundo'+(tpl.bg?"":" (modelo sem arte)")+'</label>'+
    (hasQr?'<label class="vp-chip" style="justify-content:flex-start"><input type="checkbox" data-eg-qr checked> 🔳 Incluir o QR '+(one?"de "+esc(list[0].name):"de cada membro")+'</label>':'<div class="help" style="margin:0">Para incluir o QR do membro, toque em “+ QR do membro” no editor e posicione no envelope.</div>')+
    (hasPh?'<label class="vp-chip" style="justify-content:flex-start"><input type="checkbox" data-eg-ph checked> 🖼️ Incluir a foto '+(one?"de "+esc(list[0].name):"de cada membro")+'</label>':"")+''+(pixVazio?'<div class="aviso" role="note">⚠️ A chave PIX da igreja ainda não foi preenchida. Os envelopes vão sair <b>sem o QR do PIX</b>. Preencha em “Dados da igreja”.</div>':"")+''+(semCod?'<div class="aviso" role="note">⚠️ '+plural(semCod,"membro está","membros estão")+' sem código: o envelope sai sem o número e sem o QR do membro.</div>':"")+'<div class="help" data-eg-prog style="margin:0;text-align:center;font-weight:800" role="status"></div><div data-eg-view style="display:grid;justify-items:center"></div>'+
    '<div class="help" style="margin:0">Na impressão, escolha o tamanho do papel igual ao envelope e <b>“Tamanho real / 100%”</b> (sem “ajustar à página”).</div>'+
    '<div style="display:grid;gap:.45rem"><button class="btn-soft" data-eg="view">👁 Visualizar</button><button class="btn-soft" data-eg="print">🖨️ Imprimir</button><button class="btn-main" data-eg="pdf">⬇️ Baixar PDF</button><button class="btn-soft" data-eg="fail" style="border-color:#fca5a5;color:#b91c1c">⚠️ Algum envelope saiu com falha?</button><button class="btn-soft" data-eg="back">↩️ Voltar'+(back?" para a seleção dos nomes":" ao editor")+'</button></div></div>',function(d){
    if(isRetry){var ttl=d.querySelector('[style*="text-align:center"]');if(ttl) ttl.textContent="🔁 Reimprimir envelopes com falha";}
    function opt(){var r=d.querySelector('input[name="eg_bg"]:checked'),qq=d.querySelector("[data-eg-qr]"),pp=d.querySelector("[data-eg-ph]");return {bg:r&&r.value==="1",qr:qq?qq.checked:true,photo:pp?pp.checked:true,prog:function(i,n){var h=d.querySelector("[data-eg-prog]");if(h) h.textContent=n>1&&i<n?"Preparando "+i+" de "+n+"…":"";}};}
    d.addEventListener("click",function(e){var b=e.target.closest("[data-eg]");if(!b) return;var a=b.getAttribute("data-eg");if(a==="back"){d._allowClose=true;d.close();if(back) setTimeout(back,150);return;}
      if(a==="printgo"){if(d._pp){envPrintPages(d._pp,tpl.w,tpl.h);envMarkPrinted(list);toast("Abrindo a impressão de "+d._pp.length+" envelope(s)…","info");var fb=d.querySelector('[data-eg="fail"]');if(fb){fb.style.background="#fef2f2";fb.style.fontWeight="800";}}return;}
      if(a==="fail"){d._allowClose=true;d.close();setTimeout(function(){envFailDialog(tpl,list);},150);return;}
      var o=opt();b.disabled=true;
      if(a==="print"){toast("Preparando a visualização…","info");setTimeout(function(){envBuild(tpl,list,o,function(blob,pages){b.disabled=false;d._pp=pages;var vw=d.querySelector("[data-eg-view]");
        vw.innerHTML='<div style="font-weight:800;margin-bottom:.3rem">🖨️ Confira antes de imprimir</div><div style="display:grid;gap:.6rem;justify-items:center;max-height:50vh;overflow:auto;width:100%">'+pages.slice(0,30).map(function(pg,i){return (list.length>1?'<div class="help" style="margin:0">'+(i+1)+" de "+list.length+" — "+esc(list[i].name)+"</div>":"")+'<img src="'+pg.url+'" style="max-width:100%;max-height:46vh;border:1px solid #d6d3d1;box-shadow:0 3px 10px rgba(0,0,0,.15)">';}).join("")+"</div>"+(list.length>30?'<div class="help" style="margin:.2rem 0 0">Mostrando os 30 primeiros; serão impressos todos os '+list.length+".</div>":"")+
          '<button class="btn-main" data-eg="printgo" style="margin-top:.5rem;background:linear-gradient(90deg,#16a34a,#15803d)">✅ Está certo — imprimir '+(list.length>1?list.length+" envelopes":"agora")+'</button>';
        vw.scrollIntoView({behavior:"smooth",block:"start"});});},60);return;}
      if(a==="view"){var vl=list.slice(0,30);envBuild(tpl,vl,o,function(blob,pages){b.disabled=false;d.querySelector("[data-eg-view]").innerHTML='<div style="display:grid;gap:.6rem;justify-items:center;max-height:55vh;overflow:auto;width:100%">'+pages.map(function(pg,i){return (vl.length>1?'<div class="help" style="margin:0">'+(i+1)+" de "+list.length+" — "+esc(vl[i].name)+"</div>":"")+'<img src="'+pg.url+'" style="max-width:100%;max-height:50vh;border:1px solid #d6d3d1;box-shadow:0 3px 10px rgba(0,0,0,.15)">';}).join("")+"</div>"+(list.length>vl.length?'<div class="help" style="margin:.2rem 0 0">Mostrando os 30 primeiros; o PDF terá todos os '+list.length+".</div>":"");});return;}
      toast("Gerando o PDF…","info");
      setTimeout(function(){envBuild(tpl,list,o,function(blob){b.disabled=false;envDownload(blob,"envelope-"+(one?envSlug(list[0].name)+(list[0].code?"-"+envSlug(list[0].code):""):envSlug(tpl.name)+"-"+list.length)+(o.bg?"-com-fundo":"")+".pdf");toast(list.length+" envelope(s) no PDF.","success");envMarkPrinted(list);});},60);
    });});}
/* ===== v10.90 — ✉️ Controle de entrega dos envelopes: pronto (impresso) e entregue, com data; embaixo os que faltam ===== */
function envDeliv(){var P=db();if(!P.envDeliv||typeof P.envDeliv!=="object") P.envDeliv={items:{},hist:[]};if(!P.envDeliv.items) P.envDeliv.items={};if(!Array.isArray(P.envDeliv.hist)) P.envDeliv.hist=[];return P.envDeliv;}
function envMarkPrinted(list){try{var D=envDeliv(),ch=false,today=todayISO();(list||[]).forEach(function(t){if(!t||!t.id) return;var it=D.items[t.id]||(D.items[t.id]={});if(!it.p){it.p=today;ch=true;}});if(ch) saveDb();}catch(e){}}
function envDelivDialog(){
  var people=envPeople(),q="";
  openDialog('<div style="padding:1.1rem;display:grid;gap:.55rem"><div style="font-weight:900;font-size:1.05rem;padding-right:2.2rem">📋 Entrega dos envelopes</div>'+
    '<p class="help" style="margin:0">Marque <b>🖨️ Pronto</b> quando o envelope estiver impresso e <b>📦 Entregue</b> quando chegar ao membro. A data entra sozinha e pode ser mudada. Os que faltam ficam embaixo. Ao imprimir pelo editor, o envelope já fica marcado como pronto.</p>'+
    '<div data-ed-sum style="display:flex;gap:.35rem;flex-wrap:wrap"></div><input class="fld" data-ed-q placeholder="Procurar pelo nome ou código"><div data-ed-list style="display:grid;gap:.55rem;max-height:56vh;overflow:auto"></div>'+
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.4rem"><button class="btn-main" data-ed="save">💾 Salvar prontos e entregas</button><button class="btn-soft" data-ed="print">🖨️ Imprimir os que faltam</button><button class="btn-soft" data-ed="report">📄 Relatório</button><button class="btn-soft" data-ed="new">🔄 Começar nova entrega</button></div></div>',function(d){
    d.classList.add("largo");var box=d.querySelector("[data-ed-list]");
    function st(t){var it=envDeliv().items[t.id]||{};return it.d?2:(it.p?1:0);}
    function row(t){var it=envDeliv().items[t.id]||{};
      return '<div style="display:grid;gap:.3rem;background:'+(it.d?"#f0fdf4":(it.p?"#fffbeb":"#fff"))+';border:1px solid #e7e5e4;border-radius:12px;padding:.45rem .55rem"><b style="font-size:.9rem">'+esc(idTxt(t)?idTxt(t)+" — ":"")+esc(t.name||"")+'</b>'+
        '<div style="display:flex;gap:.4rem;flex-wrap:wrap;align-items:center">'+
        '<label class="vp-chip'+(it.p?" on":"")+'" style="width:auto"><input type="checkbox" data-ed-p="'+esc(t.id)+'"'+(it.p?" checked":"")+'> 🖨️ Pronto</label>'+(it.p?'<input type="date" class="fld" data-ed-pd="'+esc(t.id)+'" value="'+esc(it.p)+'" style="width:auto;padding:.3rem .45rem;min-height:34px">':"")+
        '<label class="vp-chip'+(it.d?" on":"")+'" style="width:auto"><input type="checkbox" data-ed-d="'+esc(t.id)+'"'+(it.d?" checked":"")+'> 📦 Entregue</label>'+(it.d?'<input type="date" class="fld" data-ed-dd="'+esc(t.id)+'" value="'+esc(it.d)+'" style="width:auto;padding:.3rem .45rem;min-height:34px">':"")+
        '</div></div>';}
    function draw(){var L=people.filter(function(t){return !q||plain((t.name||"")+" "+(t.code||"")).indexOf(q)>=0;}),g=[[],[],[]];L.forEach(function(t){g[st(t)].push(t);});
      var all=[0,0,0];people.forEach(function(t){all[st(t)]++;});
      d.querySelector("[data-ed-sum]").innerHTML='<span class="vp-chip" style="width:auto;background:#dcfce7">📦 Entregues: <b>'+all[2]+'</b></span><span class="vp-chip" style="width:auto;background:#fef3c7">🖨️ Prontos, falta entregar: <b>'+all[1]+'</b></span><span class="vp-chip" style="width:auto;background:#fee2e2">⏳ Faltam imprimir: <b>'+all[0]+'</b></span>';
      function sec(title,arr,col){return arr.length?'<div style="font-weight:800;color:'+col+';margin-top:.2rem">'+title+' ('+arr.length+')</div>'+arr.map(row).join(""):"";}
      box.innerHTML=sec("📦 Entregues",g[2],"#15803d")+sec("🖨️ Prontos — falta entregar",g[1],"#b45309")+sec("⏳ Faltam imprimir e entregar",g[0],"#b91c1c")+(L.length?"":'<p class="help" style="margin:0">Nenhum membro encontrado.</p>');}
    draw();
    d.querySelector("[data-ed-q]").addEventListener("input",function(){q=plain(this.value||"");draw();});
    box.addEventListener("change",function(e){var t=e.target,id,it;
      if((id=t.getAttribute("data-ed-p"))){it=envDeliv().items[id]||(envDeliv().items[id]={});if(t.checked) it.p=it.p||todayISO();else{delete it.p;delete it.d;}}
      else if((id=t.getAttribute("data-ed-d"))){it=envDeliv().items[id]||(envDeliv().items[id]={});if(t.checked){it.d=todayISO();it.p=it.p||it.d;it.by="";}else delete it.d;}
      else if((id=t.getAttribute("data-ed-pd"))){it=envDeliv().items[id]||(envDeliv().items[id]={});if(t.value) it.p=t.value;}
      else if((id=t.getAttribute("data-ed-dd"))){it=envDeliv().items[id]||(envDeliv().items[id]={});if(t.value) it.d=t.value;}
      else return;
      persist();var sc=box.scrollTop;draw();box.scrollTop=sc;});
    function persist(){saveDb();}
    d.querySelector("[data-ed=save]").addEventListener("click",function(){persist();var n=0,m=0,I=envDeliv().items;Object.keys(I).forEach(function(k){if(I[k].d) n++;else if(I[k].p) m++;});toast("Salvo: "+m+" pronto(s) para entregar e "+n+" entregue(s).","success");});
    d.querySelector("[data-ed=print]").addEventListener("click",function(){var miss=people.filter(function(t){return st(t)===0;});if(!miss.length){toast("Todos os envelopes já estão prontos. 🙏","success");return;}
      var L2=envTpls(),lid="";try{lid=localStorage.getItem("ede_last")||"";}catch(e){}var tpl=L2.filter(function(x){return x.id===lid;})[0]||L2[0];if(!tpl){toast("Crie primeiro um modelo no Editor de envelope.","error");return;}
      d._allowClose=true;d.close();setTimeout(function(){envGenDialog(tpl,miss,function(){envDelivDialog();});},150);});
    d.querySelector("[data-ed=report]").addEventListener("click",function(){var rows=people.map(function(t){var it=envDeliv().items[t.id]||{};return "<tr><td>"+esc(t.code||"")+"</td><td>"+esc(t.name||"")+"</td><td>"+(it.p?fmtISO(it.p):"—")+"</td><td>"+(it.d?fmtISO(it.d):"—")+"</td><td>"+(it.d?"Entregue":(it.p?"Pronto":"Falta imprimir"))+"</td></tr>";}).join("");
      printReport('<h1>Entrega dos envelopes</h1><p>'+esc(fmtISO(todayISO()))+'</p><table><tr><th>Código</th><th>Membro</th><th>Pronto em</th><th>Entregue em</th><th>Situação</th></tr>'+rows+"</table>");});
    d.querySelector("[data-ed=new]").addEventListener("click",function(){openConfirm("Começar uma nova entrega? As marcações atuais vão para o histórico e a lista volta a ficar toda pendente.",function(){envDeliv().hist.push({at:Date.now(),items:envDeliv().items});if(envDeliv().hist.length>10) envDeliv().hist=envDeliv().hist.slice(-10);envDeliv().items={};saveDb();draw();toast("Nova entrega começada. A anterior ficou guardada no histórico.","success");});});
  });}
