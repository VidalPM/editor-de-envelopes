/* PDF da lista de membros (foto, nome e código).
   O PDF é normal (abre e imprime em qualquer lugar) e leva dentro dele, depois das fotos, um bloco de dados
   "%LISTA-MEMBROS-1 {json} %FIM-LISTA" para o aplicativo ler a lista de volta sem erro de leitura. */
var LP_COLS=2,LP_ROWS=8;
function lpFoto(src,cb){if(!src){cb(null);return;}var im=new Image(),fim=false;function out(v){if(!fim){fim=true;cb(v);}}
  if(!/^data:/i.test(src)){im.crossOrigin="anonymous";im.referrerPolicy="no-referrer";}
  im.onload=function(){try{var s=Math.min(1,640/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(im.naturalWidth*s));c.height=Math.max(1,Math.round(im.naturalHeight*s));
    var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality="high";x.drawImage(im,0,0,c.width,c.height);
    var b=atob(c.toDataURL("image/jpeg",.92).split(",")[1]),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++) u[i]=b.charCodeAt(i);out({u:u,w:c.width,h:c.height});}catch(e){out(null);}};
  im.onerror=function(){out(null);};setTimeout(function(){out(null);},15000);im.src=src;}
/* texto do PDF em WinAnsi (acentos do português) */
function lpTxt(s){return "("+String(s||"").replace(/[–—]/g,"-").replace(/[^\x20-\x7e\xa0-\xff]/g,"?").replace(/([\\()])/g,"\\$1")+")";}
function lpBytes(s){var u=new Uint8Array(s.length);for(var i=0;i<s.length;i++) u[i]=s.charCodeAt(i)&255;return u;}
function lpLinhas(ctx,txt,max){var w=String(txt||"").split(/\s+/),L=[],l="";w.forEach(function(p){var t=l?l+" "+p:p;if(l&&ctx.measureText(t).width>max){L.push(l);l=p;}else l=t;});if(l) L.push(l);return L;}
/* lista: [{id,name,code,phone,photo}] ; cb(blob, quantos com foto) */
function listaPdf(igreja,lista,cb,prog){
  var fotos=[],i=0;
  (function prox(){if(i>=lista.length){cb(lpMontar(igreja,lista,fotos),fotos.filter(Boolean).length);return;}
    lpFoto(lista[i].photo,function(f){fotos.push(f);i++;if(prog) prog(i,lista.length);if(i%20) prox();else setTimeout(prox,0);});})();
}
function lpMontar(igreja,lista,fotos){
  var parts=[],len=0,offs=[],n=0;function add(x){var u=typeof x==="string"?lpBytes(x):x;parts.push(u);len+=u.length;}
  function obj(id,body,bin){offs[id]=len;add(id+" 0 obj\n"+body);var at=0;if(bin){add("\nstream\n");at=len;add(bin);add("\nendstream");}add("\nendobj\n");return at;}
  var porPg=LP_COLS*LP_ROWS,np=Math.max(1,Math.ceil(lista.length/porPg)),W=595,H=842,mx=28,top=70,cw=(W-2*mx)/LP_COLS,ch=(H-top-34)/LP_ROWS;
  var ctx=document.createElement("canvas").getContext("2d");
  add("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");n=4+np*2; /* 1 catálogo, 2 páginas, 3-4 fontes, depois páginas+conteúdo, fotos e dados */
  obj(3,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");obj(4,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  var img=[];fotos.forEach(function(f,k){if(!f) return;n++;var at=obj(n,"<< /Type /XObject /Subtype /Image /Width "+f.w+" /Height "+f.h+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+f.u.length+" >>",f.u);img[k]={id:n,at:at,len:f.u.length};});
  for(var p=0;p<np;p++){
    var c="",xo="";function t(font,size,x,y,s,cor){c+="BT /"+font+" "+size+" Tf "+(cor||"0 0 0")+" rg "+x.toFixed(2)+" "+(H-y).toFixed(2)+" Td "+lpTxt(s)+" Tj ET\n";}
    t("B",14,mx,34,"Lista de membros");t("R",10,mx,50,(igreja||"Igreja")+" - "+lista.length+(lista.length===1?" membro":" membros"),".35 .35 .35");t("R",9,W-mx-60,34,"Folha "+(p+1)+" de "+np,".35 .35 .35");
    for(var q=0;q<porPg;q++){var k=p*porPg+q,m=lista[k];if(!m) break;
      var x=mx+(q%LP_COLS)*cw,y=top+Math.floor(q/LP_COLS)*ch,fw=57,fh=76,fx=x+6,fy=y+(ch-fh)/2,tx=fx+fw+10;
      c+=".85 .85 .85 RG .7 w "+x.toFixed(2)+" "+(H-y-ch+4).toFixed(2)+" "+(cw-6).toFixed(2)+" "+(ch-4).toFixed(2)+" re S\n";
      if(img[k]){var f=fotos[k],s=Math.max(fw/f.w,fh/f.h),dw=f.w*s,dh=f.h*s;xo+=" /F"+k+" "+img[k].id+" 0 R";
        c+="q "+fx.toFixed(2)+" "+(H-fy-fh).toFixed(2)+" "+fw+" "+fh+" re W n "+dw.toFixed(2)+" 0 0 "+dh.toFixed(2)+" "+(fx-(dw-fw)/2).toFixed(2)+" "+(H-fy-fh-(dh-fh)/2).toFixed(2)+" cm /F"+k+" Do Q\n";}
      else{c+=".94 g "+fx.toFixed(2)+" "+(H-fy-fh).toFixed(2)+" "+fw+" "+fh+" re f\n";t("R",7,fx+11,fy+fh/2+2,"SEM FOTO",".5 .5 .5");}
      ctx.font="bold 11px Arial, Helvetica, sans-serif";var L=lpLinhas(ctx,m.name,cw-fw-30).slice(0,3);L.forEach(function(l,z){t("B",11,tx,fy+18+z*13,l);});
      t("R",10,tx,fy+18+L.length*13+4,"Código de membro: "+(m.code||"-"),".2 .2 .2");}
    var pid=5+p*2;obj(pid+1,"<< /Length "+c.length+" >>",lpBytes(c));
    obj(pid,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /Font << /B 3 0 R /R 4 0 R >> /XObject <<"+xo+" >> >> /Contents "+(pid+1)+" 0 R >>");
  }
  var dados={v:1,igreja:igreja||"",membros:lista.map(function(m,k){var o={id:m.id||"",n:m.name||"",c:String(m.code||""),t:m.phone||""};if(img[k]) o.f=[img[k].at,img[k].len];return o;})};
  var js="%LISTA-MEMBROS-1 "+JSON.stringify(dados).replace(/[\u007f-\uffff]/g,function(z){return "\\u"+("0000"+z.charCodeAt(0).toString(16)).slice(-4);})+" %FIM-LISTA";
  n++;obj(n,"<< /Type /EmbeddedFile /Length "+js.length+" >>",lpBytes(js));var ef=n;n++;obj(n,"<< /Type /Filespec /F (lista-membros.txt) /EF << /F "+ef+" 0 R >> >>");
  obj(1,"<< /Type /Catalog /Pages 2 0 R /Names << /EmbeddedFiles << /Names [(lista-membros.txt) "+n+" 0 R] >> >> >>");
  var kids="";for(p=0;p<np;p++) kids+=(5+p*2)+" 0 R ";obj(2,"<< /Type /Pages /Kids ["+kids+"] /Count "+np+" >>");
  var xr=len,x2="xref\n0 "+(n+1)+"\n0000000000 65535 f \n";for(var z=1;z<=n;z++) x2+=("0000000000"+offs[z]).slice(-10)+" 00000 n \n";
  add(x2+"trailer\n<< /Size "+(n+1)+" /Root 1 0 R >>\nstartxref\n"+xr+"\n%%EOF\n");
  return new Blob(parts,{type:"application/pdf"});
}
