/* Junta tudo em um arquivo só (docs/index.html): abre pelo link ou direto no aparelho, sem internet. */
const fs=require('fs'),path=require('path'),r=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const seguro=(t,f)=>{if(/<\/script|<!--/i.test(t)) throw new Error('texto proibido dentro de <script>: '+f);return t;};
const js=['qr','imagens','planilha','lista-pdf','ler-pdf','modelos','editor','app'].map(n=>r('src/'+n+'.js')).join('\n').replace(/<\/script/gi,'<\\/script');
const versao=require('crypto').createHash('sha1').update([js,r('src/estilo.css'),r('build.js'),r('src/sw.js'),r('src/manifest.webmanifest')].join('\0')).digest('hex').slice(0,10);
const nome='Editor de Envelopes AD Paranaguá';
const html=`<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${nome}</title>
<meta name="description" content="Envelopes de dízimo com nome, código, foto e QR do PIX, em lote ou um por um.">
<meta name="theme-color" content="#1e2f5c">
<link rel="icon" href="data:image/svg+xml;base64,${Buffer.from(r('src/icone.svg')).toString('base64')}">
<style>
${r('src/estilo.css')}</style>
</head>
<body>
<div id="app"></div>
<noscript>Este aplicativo precisa do JavaScript ligado.</noscript>
<!-- pdf.js 3.11.174, Mozilla Foundation, licença Apache 2.0 -->
<script type="text/plain" id="pdfjs-lib">${seguro(r('vendor/pdf.min.js'),'pdf')}</script>
<script type="text/plain" id="pdfjs-worker">${seguro(r('vendor/pdf.worker.min.js'),'worker')}</script>
<script>
var VERSAO="${versao}";
if(/^https?:$/.test(location.protocol)) [["manifest","./manifest.webmanifest"],["apple-touch-icon","./icone-192.png"]].forEach(function(x){var l=document.createElement("link");l.rel=x[0];l.href=x[1];document.head.appendChild(l);});
${js}
</script>
</body>
</html>
`;
const d=path.join(__dirname,'docs');fs.mkdirSync(d,{recursive:true});fs.writeFileSync(path.join(d,'index.html'),html);
fs.writeFileSync(path.join(d,'sw.js'),r('src/sw.js').replace('__VERSAO__',versao));
for(const f of ['manifest.webmanifest','icone-192.png','icone-512.png']) fs.copyFileSync(path.join(__dirname,'src',f),path.join(d,f));
fs.writeFileSync(path.join(d,'.nojekyll'),'');
console.log('docs/index.html',(html.length/1e6).toFixed(2)+' MB');
