var IMG_PROFILES={};
function drawScaled(img,sx,sy,sw,sh,w,h){
  var src=img,ox=sx,oy=sy,cw=sw,ch=sh,c,ctx;
  while(cw/2>=w&&ch/2>=h){
    c=document.createElement("canvas");c.width=Math.round(cw/2);c.height=Math.round(ch/2);
    ctx=c.getContext("2d");ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
    ctx.drawImage(src,ox,oy,cw,ch,0,0,c.width,c.height);
    src=c;ox=0;oy=0;cw=c.width;ch=c.height;
  }
  c=document.createElement("canvas");c.width=w;c.height=h;
  ctx=c.getContext("2d");ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(src,ox,oy,cw,ch,0,0,w,h);
  return c;
}
function canvasHasAlpha(cv){
  try{
    var d=cv.getContext("2d").getImageData(0,0,cv.width,cv.height).data;
    for(var i=3;i<d.length;i+=4){if(d[i]<250) return true;}
  }catch(e){}
  return false;
}
function flattenWhite(cv){
  var c=document.createElement("canvas");c.width=cv.width;c.height=cv.height;
  var ctx=c.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(cv,0,0);
  return c;
}
function compressImageEl(img,profile){
  var P=IMG_PROFILES[profile]||IMG_PROFILES.avatar;
  var iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
  if(!iw||!ih) return null;
  var sx=0,sy=0,sw=iw,sh=ih;
  if(P.square){var side=Math.min(iw,ih);sx=(iw-side)/2;sy=(ih-side)/2;sw=sh=side;}
  var max=P.max,best=null,qs=[0.86,0.8,0.74,0.68,0.62];
  for(var attempt=0;attempt<5;attempt++){
    var scale=Math.min(1,max/Math.max(sw,sh));
    var w=Math.max(1,Math.round(sw*scale)),h=Math.max(1,Math.round(sh*scale));
    var cv=drawScaled(img,sx,sy,sw,sh,w,h);
    var alpha=canvasHasAlpha(cv);
    for(var i=0;i<qs.length;i++){
      var out=encodeBest(cv,alpha,qs[i]);
      if(!best||out.length<best.length) best=out;
      if(dataBytes(out)<=P.target) return out;
      if(alpha&&!webpSupported()) break;
    }
    max=Math.round(max*0.82);
    if(max<200) break;
  }
  return best;
}
function compressFile(file,profile,cb){
  var r=new FileReader();
  r.onload=function(){
    var img=new Image();
    img.onload=function(){
      var out=null;
      try{out=compressImageEl(img,profile);}catch(e){}
      if(!out){toast("Não foi possível processar esta imagem.","error");return;}
      cb(out,dataBytes(r.result),dataBytes(out));
    };
    img.onerror=function(){toast("Formato de imagem não suportado. Use JPG, PNG ou WebP.","error");};
    img.src=r.result;
  };
  r.readAsDataURL(file);
}function dataBytes(d){d=String(d||"");var i=d.indexOf(",");return i<0?d.length:Math.round((d.length-i-1)*3/4);}
function webpSupported(){return false;} /* JPEG/PNG abrem em todos os aparelhos */
function encodeBest(cv,alpha,q){return alpha?cv.toDataURL("image/png"):flattenWhite(cv).toDataURL("image/jpeg",q);}
/* Melhora leve para impressão: ajusta claro/escuro, clareia um pouco foto escura e aviva os detalhes.
   Só mexe em luz e nitidez; a foto guardada na lista não muda. */
function melhorarFoto(im){
  var w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,s=Math.min(2,Math.max(1,480/Math.min(w,h)));w=Math.round(w*s);h=Math.round(h*s);
  var c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d");x.imageSmoothingEnabled=true;x.imageSmoothingQuality="high";x.drawImage(im,0,0,w,h);
  var D=x.getImageData(0,0,w,h),d=D.data,n=w*h,Y=new Float32Array(n),H=new Uint32Array(256),i,j,soma=0;
  for(i=0,j=0;i<n;i++,j+=4){Y[i]=.299*d[j]+.587*d[j+1]+.114*d[j+2];H[Y[i]|0]++;soma+=Y[i];}
  function pct(p){var a=0;for(var k=0;k<256;k++){a+=H[k];if(a>=n*p) return k;}return 255;}
  var lo=pct(.005),hi=pct(.995),g=1,o=0,med=soma/n;if(hi-lo>40){g=Math.min(1.25,250/(hi-lo));o=Math.min(lo,25);}
  var m2=Math.max(20,(med-o)*g),alvo=Math.max(med,m2+(115-m2)*.35),gama=m2<115?Math.min(1,Math.max(.75,Math.log(alvo/255)/Math.log(m2/255))):1,T=new Float32Array(256);for(i=0;i<256;i++) T[i]=255*Math.pow(Math.min(1,Math.max(0,(i-o)*g/255)),gama);
  for(var yy=0;yy<h;yy++) for(var xx=0;xx<w;xx++){i=yy*w+xx;j=i*4;var e=0;
    if(xx&&yy&&xx<w-1&&yy<h-1){e=Y[i]-(Y[i-w-1]+2*Y[i-w]+Y[i-w+1]+2*Y[i-1]+4*Y[i]+2*Y[i+1]+Y[i+w-1]+2*Y[i+w]+Y[i+w+1])/16;e=Math.abs(e)<1.5?0:Math.max(-18,Math.min(18,e*.9));}
    d[j]=T[d[j]]+e;d[j+1]=T[d[j+1]]+e;d[j+2]=T[d[j+2]]+e;}
  x.putImageData(D,0,0);return c;
}
var _fm=[];
/* guarda só as últimas, para não encher a memória com centenas de fotos */
function fotoMelhorada(im,src){for(var i=0;i<_fm.length;i++) if(_fm[i][0]===src) return _fm[i][1];var c;try{c=melhorarFoto(im);}catch(e){return im;}_fm.push([src,c]);if(_fm.length>3) _fm.shift();return c;}
