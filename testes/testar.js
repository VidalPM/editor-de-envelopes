/* node build.js && node testes/testar.js — usa só pessoas inventadas */
const {chromium}=require('playwright'),fs=require('fs'),os=require('os'),path=require('path');
const D=path.join(__dirname,'..','docs','index.html'),T=fs.mkdtempSync(path.join(os.tmpdir(),'ede-')),SH=process.env.FOTOS_TELA||'';
let falhas=0;const ok=(c,m)=>{console.log((c?'  ok     ':'  FALHA  ')+m);if(!c) falhas++;};
(async()=>{
  const b=await chromium.launch({env:{...process.env,LC_ALL:'C.UTF-8',LANG:'C.UTF-8'}}),ctx=await b.newContext({viewport:{width:1100,height:850},acceptDownloads:true,deviceScaleFactor:SH?2:1}),p=await ctx.newPage();
  const erros=[],rede=[];p.on('pageerror',e=>erros.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url())) rede.push(r.url());});
  const abre=async()=>{await p.goto('file://'+D);await p.waitForSelector('.blocos');};await abre();
  const tela=async n=>{if(SH) await p.screenshot({path:path.join(SH,n+'.png')});};
  const baixar=async f=>{const [d]=await Promise.all([p.waitForEvent('download',{timeout:90000}),f()]);const x=path.join(T,d.suggestedFilename());await d.saveAs(x);return x;};
  const arquivo=async(f,a)=>{const [c]=await Promise.all([p.waitForEvent('filechooser'),f()]);await c.setFiles(a);};
  const topo=()=>p.locator('dialog.dlg[open]').last();
  const pausa=()=>p.waitForTimeout(150);
  /* fotos inventadas: cada pessoa com uma cor */
  const nomes=['Ana Beatriz Moreira','Bruno Álvares Conceição','Célia Regina de Souza Lima','Davi Nascimento','Érica Gonçalves','Francisco José das Chagas','Gabriela Antunes','Heitor Ramos de Oliveira Santos'];
  const cor=i=>[(i*67+40)%256,(i*131+90)%256,(i*29+150)%256];
  const fotos=await p.evaluate(([n])=>n.map((_,i)=>{const c=document.createElement('canvas');c.width=300;c.height=400;const x=c.getContext('2d');x.fillStyle='rgb('+[(i*67+40)%256,(i*131+90)%256,(i*29+150)%256]+')';x.fillRect(0,0,300,400);return c.toDataURL('image/jpeg',.95).split(',')[1];}),[nomes]);
  const media=src=>p.evaluate(s=>new Promise(r=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.drawImage(i,i.width*.3,i.height*.3,i.width*.4,i.height*.4,0,0,1,1);r([...x.getImageData(0,0,1,1).data].slice(0,3));};i.src=s;}),src);
  const perto=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<14);
  console.log('Igreja');
  await p.click('[data-go=igreja]');await p.fill('#ig_n','AD Congregação Teste');await p.fill('#ig_c','Paranaguá');await topo().locator('[data-a=ok]').click();await p.waitForTimeout(150);
  ok((await p.textContent('.topo')).includes('AD Congregação Teste'),'nome da igreja aparece na tela inicial');
  ok((await p.textContent('.corpo')).includes('Para começar'),'mostra os primeiros passos');
  console.log('Pasta de fotos');
  const pasta=path.join(T,'fotos');fs.mkdirSync(pasta);nomes.forEach((n,i)=>fs.writeFileSync(path.join(pasta,n.normalize(i%2?'NFD':'NFC')+'.jpg'),Buffer.from(fotos[i],'base64')));fs.writeFileSync(path.join(pasta,'leia.txt'),'x');
  await p.click('[data-go=membros]');await arquivo(()=>p.click('[data-a=pasta]'),pasta);
  await p.waitForSelector('.rv-c');ok(await p.locator('.rv-c').count()===8,'8 fotos da pasta viram 8 pessoas para conferir');await tela('1-conferir');
  await topo().locator('[data-a=ok]').click();await p.waitForTimeout(150);
  let M=await p.evaluate(()=>envPeople().map(m=>({n:m.name,c:m.code,f:m.photo})));
  ok(M.length===8&&M.every(m=>nomes.includes(m.n)),'nome completo vem do nome do arquivo, com acento');
  let certo=true;for(const m of M) certo=certo&&perto(await media(m.f),cor(nomes.indexOf(m.n)));ok(certo,'cada foto ficou com a pessoa certa');
  console.log('Lista com códigos (colar) atualiza sem duplicar');
  await p.click('[data-a=colar]');await topo().locator('textarea').fill(nomes.map((n,i)=>(101+i)+' - '+n.toUpperCase()).join('\n')+'\n120 - Ivone Pires');await topo().locator('[data-a]').last().click();
  await p.waitForSelector('.rv-c');await topo().locator('[data-a=ok]').click();await p.waitForTimeout(150);
  M=await p.evaluate(()=>envPeople().map(m=>({n:m.name,c:m.code,f:!!m.photo})));ok(M.length===9&&M.filter(m=>m.f).length===8&&M.every(m=>m.c),'9 membros, 8 com foto, todos com código');
  console.log('PDF da lista: gerar e ler de volta');
  const lista=await baixar(()=>p.click('[data-a=gerar]'));
  const conf=async(f,m,q)=>{const r=await p.evaluate(async([b,forcar])=>{const u=Uint8Array.from(atob(b),c=>c.charCodeAt(0));if(forcar){const o=lerListaEmbutida;lerListaEmbutida=()=>null;try{return await lerPdf(u.buffer);}finally{lerListaEmbutida=o;}}return await lerPdf(u.buffer);},[fs.readFileSync(f).toString('base64'),q]);
    return r;};
  for(const forcar of [false,true]){const r=await conf(lista,'',forcar);let bom=r.exato===!forcar&&r.lista.length===9;for(const x of r.lista){const i=nomes.map(n=>n.toLowerCase()).indexOf(x.name.toLowerCase());if(x.name.toLowerCase()==='ivone pires') bom=bom&&x.code==='120'&&!x.photo;else bom=bom&&i>=0&&x.code===String(101+i)&&!!x.photo&&perto(await media(x.photo),cor(i));}
    ok(bom,forcar?'leitura pelo texto e pelas imagens: nome, código e foto certos':'leitura exata pelos dados do PDF');if(!bom) console.log(JSON.stringify(r.lista.map(x=>[x.name,x.code,!!x.photo])));}
  console.log('PDF de outros programas');
  const outro=async(html,nome)=>{const q=await ctx.newPage();await q.setContent(html);const f=path.join(T,nome);await q.pdf({path:f,format:'A4',printBackground:true});await q.close();return f;};
  const im=i=>'<img src="data:image/jpeg;base64,'+fotos[i]+'" style="width:22mm;height:28mm;object-fit:cover">';
  const tab=await outro('<h1>Igreja Exemplo — Relatório de membros</h1><table border=1 style="font:11pt Arial;border-collapse:collapse"><tr><th>Código</th><th>Foto</th><th>Nome</th><th>Telefone</th></tr>'+nomes.map((n,i)=>'<tr><td>'+(201+i)+'</td><td>'+im(i)+'</td><td>'+n+'</td><td>(41) 99999-000'+i+'</td></tr>').join('')+'</table>','tabela.pdf');
  const car=await outro('<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8mm;font:10pt Arial;text-align:center">'+nomes.map((n,i)=>'<div>'+im(i)+'<div>'+n+'</div><div>Código: '+(301+i)+'</div></div>').join('')+'</div>','cartoes.pdf');
  for(const [f,base,t] of [[tab,201,'tabela'],[car,301,'cartões com a foto em cima do nome']]){const r=await conf(f);let bom=r.lista.length===8;for(const x of r.lista){const i=nomes.indexOf(x.name);bom=bom&&i>=0&&x.code===String(base+i)&&!!x.photo&&perto(await media(x.photo),cor(i));}ok(bom,t);if(!bom) console.log(JSON.stringify(r.lista.map(x=>[x.name,x.code,!!x.photo])));}
  /* imitação da ficha do SIGLOC, com pessoas inventadas: logotipo em toda folha, boneco de "sem foto", cônjuge e pastor dentro da ficha */
  const [logo,boneco]=await p.evaluate(()=>['L','B'].map(t=>{const c=document.createElement('canvas');c.width=200;c.height=220;const x=c.getContext('2d');x.fillStyle=t==='L'?'#fff':'#dde';x.fillRect(0,0,200,220);x.fillStyle=t==='L'?'#c22':'#889';x.beginPath();x.arc(100,80,50,0,7);x.fill();x.fillRect(40,150,120,60);return c.toDataURL('image/png');}));
  const cabec='<div style="display:flex;gap:8mm;align-items:center"><img src="'+logo+'" style="width:20mm;height:21mm"><div style="text-align:center"><b>IGREJA EVANGÉLICA ASSEMBLEIA DE DEUS EXEMPLO</b><br>RUA DAS FLORES, nº 10 -<br>Cidade Exemplo - PR</div></div>';
  const ficha=(i,lado)=>{const ft='<img src="'+(i===5?boneco:i===6?boneco:'data:image/jpeg;base64,'+fotos[i])+'" style="width:28mm;height:34mm;object-fit:cover">',dd='<div style="flex:1"><h4>Dados Pessoais</h4><div>Matricula: '+(501+i)+' &nbsp; Sexo: Masculino</div><div>Data Nasc: 01/02/1980</div><div>Estado Civil: Casado</div><div>Celular: (41) 99999-000'+i+'</div><div>Conjuge: MARIA APARECIDA DA SILVA</div><h4>Dados Ministeriais</h4><div>Igreja: SEDE</div><div>Observações: Batizado pelo Pastor João Carlos Pereira</div></div>';
    const nome='<h3>'+nomes[i].toUpperCase()+'</h3>';return lado==='acima'?ft+nome+dd:nome+'<div style="display:flex;gap:20mm">'+(lado==='esq'?ft+dd:lado==='dir'?dd+ft:dd)+'</div>'+(lado==='baixo'?'<div>'+ft+'</div>':'');};
  for(const [lado,porFolha] of [['dir',1],['esq',1],['baixo',1],['acima',1],['dir',2],['esq',2]]){let h='';for(let i=0;i<8;i+=porFolha) h+='<div style="page-break-after:always;font:10pt Arial">'+cabec+ficha(i,lado)+(porFolha===2?ficha(i+1,lado):'')+'</div>';
    const r=await conf(await outro(h,'ficha-'+lado+porFolha+'.pdf'));let bom=r.lista.length===8;for(const x of r.lista){const i=nomes.map(n=>n.toUpperCase()).indexOf(x.name);bom=bom&&i>=0&&x.code===String(501+i)&&x.phone.endsWith('000'+i)&&(i===5||i===6?!x.photo:!!x.photo&&perto(await media(x.photo),cor(i)));}
    ok(bom,'ficha do SIGLOC, foto '+({dir:'à direita',esq:'à esquerda',baixo:'embaixo',acima:'acima do nome'})[lado]+', '+porFolha+' por folha');if(!bom) console.log(JSON.stringify(r.lista.map(x=>[x.name,x.code,x.phone,!!x.photo])));}
  {const r=await conf(await outro(cabec+ficha(0,'dir'),'uma.pdf'));ok(r.lista.length===1&&r.lista[0].photo&&perto(await media(r.lista[0].photo),cor(0)),'uma ficha só: pega a foto, não o logotipo');}
  {const lin=(i,s)=>'<tr style="height:26mm"><td style="width:75mm">'+nomes[i]+'</td><td style="width:75mm">01/02/1980</td><td>'+s+'</td></tr>',red=i=>'<div style="width:20mm;height:20mm;border-radius:50%;background:url(data:image/jpeg;base64,'+fotos[i]+') center/cover"></div>';
    const r=await conf(await outro(cabec+'<table style="font:10pt Arial">'+nomes.map((n,i)=>lin(i,red(i))).join('')+'</table>','longe.pdf'));let bom=r.lista.length===8;for(const x of r.lista){const i=nomes.indexOf(x.name);bom=bom&&i>=0&&!!x.photo&&perto(await media(x.photo),cor(i));}ok(bom,'tabela com a foto redonda na última coluna, longe do nome');if(!bom) console.log(JSON.stringify(r.lista.map(x=>[x.name,!!x.photo])));
    const rel='<table style="font:9pt Arial"><tr><th style="width:45mm">CARGO MINISTERIAL</th><th align="left" style="width:70mm">NOME MEMBRO</th><th>DATA CADASTRO</th><th>FOTO</th></tr>'+[0,1,2,3,0,1].map(i=>'<tr style="height:24mm"><td>Cooperador Local</td><td>'+nomes[i].toUpperCase()+'</td><td>01/02/2020</td><td>'+red(i)+'</td></tr>').join('')+'</table>',t=await conf(await outro(cabec+rel,'relatorio.pdf'));
    let bt=t.lista.length===4;for(const x of t.lista){const i=nomes.map(n=>n.toUpperCase()).indexOf(x.name);bt=bt&&i>=0&&!!x.photo&&perto(await media(x.photo),cor(i));}ok(bt,'relatório com colunas: só a coluna do nome vira pessoa, sem repetir');if(!bt) console.log(JSON.stringify(t.lista.map(x=>[x.name,x.code,!!x.photo])));
    const pl=await p.evaluate(async L=>{const g=DB.members;DB.members=[{id:'a',name:L[0].name,code:'77',phone:'9',photo:''},{id:'b',name:L[1].name,code:'',phone:'',photo:'data:minha'}];const q=planejar(L).map(x=>[x.alvo,x.ok]);DB.members=g;return q;},t.lista);
    ok(pl[0][0]==='a'&&pl[1][0]==='b'&&!pl[2][0],'importar de novo encontra quem já está salvo, sem duplicar');
    const v=await outro(cabec+'<table style="font:10pt Arial">'+nomes.map((n,i)=>lin(i,'')).join('')+'</table>','semfoto.pdf');await arquivo(()=>p.click('[data-a=pdf]'),v);await p.waitForSelector('.rv-c');ok((await topo().textContent()).includes('veio sem as fotos'),'PDF sem fotos: avisa na conferência');await topo().locator('.dialog-close-btn').click();await topo().locator('[data-leave]').click();await p.waitForTimeout(150);}
  await arquivo(()=>p.click('[data-a=pdf]'),lista);await p.waitForSelector('.rv-c');ok((await topo().textContent()).includes('0 novas, 9 para atualizar'),'importar o mesmo PDF de novo só atualiza');await topo().locator('[data-a=ok]').click();await p.waitForTimeout(150);
  await tela('2-membros');await topo().locator('.dialog-close-btn').click();
  console.log('Envelopes');
  const pags=f=>(fs.readFileSync(f,'latin1').match(/\/Type \/Page /g)||[]).length;
  await p.click('[data-go=todos]');ok((await topo().textContent()).includes('sem o QR do PIX'),'sem chave PIX: avisa que sai sem o QR');
  let f=await baixar(()=>topo().locator('[data-eg=pdf]').click());ok(pags(f)===9,'em lote: um PDF com 9 envelopes');
  ok(/MediaBox \[0 0 595\.28 841\.89\]/.test(fs.readFileSync(f,'latin1')),'página do tamanho do envelope (A4, como na arte do campo)');await topo().locator('.dialog-close-btn').click();
  await p.click('[data-go=um]');await topo().locator('[data-q]').fill('celia');await topo().locator('[data-mb]').first().click();f=await baixar(()=>topo().locator('[data-eg=pdf]').click());ok(pags(f)===1&&/celia/.test(f),'individual: um envelope só');await topo().locator('.dialog-close-btn').click();
  await p.click('[data-go=varios]');await topo().locator('[data-epm]').nth(1).check();await topo().locator('[data-epm]').nth(3).check();await topo().locator('[data-epm-go]').click();await p.waitForSelector('[data-eg=pdf]');f=await baixar(()=>topo().locator('[data-eg=pdf]').click());ok(pags(f)===2,'escolhidos: 2 envelopes');await topo().locator('.dialog-close-btn').click();
  console.log('PIX da igreja');
  await p.evaluate(()=>{Object.assign(pixIgreja(),{key:'teste@igreja.org',pname:'AD Teste',city:'Paranagua'});saveDb();});
  const px=await p.evaluate(()=>pixPayload({}));ok(px.includes('teste@igreja.org')&&px.includes('AD TESTE')&&px.slice(-4)===await p.evaluate(s=>pixCrc(s),px.slice(0,-4)),'QR do PIX usa a chave, o nome e a cidade da igreja');
  ok(await p.evaluate(()=>pixCrc('00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304'))==='1D3D','código verificador confere com o exemplo do Banco Central');
  console.log('Modelo recebido (com chave e membro de outra igreja dentro)');
  const mod=path.join(T,'m.json');fs.writeFileSync(mod,JSON.stringify({tipo:'modelo-envelope',v:1,modelos:[{id:'x',name:'Arte do campo',w:114,h:229,bg:'data:image/jpeg;base64,'+fotos[0],perTither:{a:{fields:[]}},fields:[{id:'a',kind:'t',text:'{nome}',x:57,y:100,pt:14,align:'center'},{id:'b',kind:'t',text:'Envelope nº {envelope}',x:57,y:110,pt:12,align:'center'},{id:'c',kind:'pix',x:40,y:180,size:28,key:'chave-de-outra-igreja',pname:'OUTRA'},{id:'d',kind:'photo',x:40,y:50,w:30,h:40}]}]}));
  await p.click('[data-go=copia]');await arquivo(()=>p.click('[data-a=mabrir]'),mod);await p.waitForFunction(()=>envTpls().some(t=>t.name==='Arte do campo'));
  ok(await p.evaluate(()=>!JSON.stringify(envTpls()).includes('chave-de-outra-igreja')&&!JSON.stringify(envTpls()).includes('perTither')),'chave PIX e dados de outra igreja são retirados do modelo');
  ok(await p.evaluate(()=>envFill(envTpls().filter(t=>t.name==='Arte do campo')[0].fields[1].text,envPeople()[0]))==='Código de membro: 101','no lugar do número do envelope sai o código de membro');
  ok(await p.evaluate(()=>['Envelope nº {envelope}','Env. {envelope}','Nº do envelope: {envelope}','{envelope}'].map(textoCodigo).join('|'))==='Código de membro: {codigo}|Código de membro: {codigo}|Código de membro: {codigo}|{codigo}','troca todas as formas de escrever o número do envelope');
  ok(await p.evaluate(()=>{const v=[],o=QRC.make;QRC.make=(t,e)=>{v.push(t);return o(t,e);};const c=document.createElement('canvas');c.width=c.height=600;const t={w:100,h:100,fields:[{id:'q',kind:'qr',x:5,y:5,size:30}]};envDraw(c.getContext('2d'),5,t,envPeople()[0],null,{print:true});envDraw(c.getContext('2d'),5,t,{id:'z',name:'Sem Codigo'},null,{print:true});QRC.make=o;return v.join('|');})==='101','QR do membro leva só o código; sem código, sai sem QR');
  const fm=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=300;c.height=400;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,300,0);g.addColorStop(0,'rgb(30,25,20)');g.addColorStop(1,'rgb(140,120,110)');x.fillStyle=g;x.fillRect(0,0,300,400);const m=z=>{const d=z.getContext('2d').getImageData(0,0,z.width,z.height).data;let s=0,a=255,b=0;for(let i=0;i<d.length;i+=4){s+=d[i];a=Math.min(a,d[i]);b=Math.max(b,d[i]);}return [s/(d.length/4),b-a];};const e=melhorarFoto(c);return {a:m(c),d:m(e),w:e.width};});
  ok(fm.d[0]>fm.a[0]+5&&fm.d[1]>fm.a[1]&&fm.w>=480,'foto escura e pequena sai mais clara, com mais contraste e maior');
  await p.click('[data-go=editor]');await p.fill('[data-ev-person]','Célia Regina de Souza Lima');await p.waitForTimeout(400);await tela('3-editor');
  const cv=await topo().locator('canvas').boundingBox();const antes=await p.evaluate(()=>JSON.stringify(envTpls()));await p.mouse.move(cv.x+cv.width/2,cv.y+cv.height*101.5/229);await p.mouse.down();await p.mouse.move(cv.x+cv.width/2,cv.y+cv.height*130/229,{steps:4});await p.mouse.up();await topo().locator('[data-ev=save]').click();
  ok(await p.evaluate(a=>JSON.stringify(envTpls())!==a,antes),'arrastar o nome e salvar o modelo');
  await topo().locator('[data-ev=pdf1]').click();await p.waitForSelector('[data-eg=view]');await topo().locator('input[name=eg_bg][value="1"]').check();await topo().locator('[data-eg=view]').click();await p.waitForSelector('[data-eg-view] img');await tela('4-gerar');
  console.log('Guardar e reabrir');
  await p.waitForTimeout(600);await abre();ok(await p.evaluate(()=>envPeople().length===9&&DB.church.name==='AD Congregação Teste'&&envTpls().length>=1&&pixIgreja().key==='teste@igreja.org'),'tudo continua depois de fechar e abrir');await tela('0-inicio');
  await p.click('[data-go=copia]');const cop=await baixar(()=>p.click('[data-a=baixar]')),md=await baixar(()=>p.click('[data-a=mbaixar]'));const mt=fs.readFileSync(md,'utf8');ok(!mt.includes('teste@igreja.org')&&!nomes.some(n=>mt.includes(n)),'modelo baixado não leva PIX nem membros');
  await topo().locator('.dialog-close-btn').click();
  await p.evaluate(async()=>{DB=dbVazio();await gravar();inicio();});await p.click('[data-go=copia]');await arquivo(()=>p.click('[data-a=restaurar]'),cop);await topo().locator('[data-sim]').click();ok(await p.evaluate(()=>envPeople().length)===9,'cópia restaurada');
  console.log('Celular');
  const c2=await b.newContext({viewport:{width:390,height:800},deviceScaleFactor:SH?2:1}),q=await c2.newPage();q.on('pageerror',e=>erros.push(e.message));await q.goto('file://'+D);await q.waitForSelector('.blocos');ok(await q.evaluate(()=>envPeople().length===0&&!DB.church.name&&!DB.church.pix.key),'outro aparelho começa vazio');
  ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'sem rolagem para o lado no celular');if(SH) await q.screenshot({path:path.join(SH,'5-celular.png')});
  await q.click('[data-go=editor]');await q.waitForTimeout(300);if(SH) await q.screenshot({path:path.join(SH,'6-celular-editor.png')});
  ok(await p.evaluate(()=>{const s=JSON.stringify(MODELOS_PADRAO),t=MODELOS_PADRAO[0];return MODELOS_PADRAO.length===1&&t.id==='campo-dizimo'&&modeloValido(t)&&JSON.stringify(modeloLimpo(t))===JSON.stringify(t)&&!/perTither|perMember|"(key|pname)"/.test(s)&&['t','photo','qr','pix'].every(k=>t.fields.some(f=>f.kind===k));}),'arte do campo vem no aplicativo, sem chave PIX e sem dados de membros');
  ok(await p.evaluate(()=>{const c=document.createElement('canvas');c.width=1050;c.height=1485;const g=n=>envDraw(c.getContext('2d'),5,MODELOS_PADRAO[0],{id:'z',name:n,code:'12345'},null,{print:true});const a=g('Ana Lima').f1,b=g('Francisco José das Chagas de Oliveira Santos');return a.w<40&&b.f1.w<=90&&b.f1.w>80&&b.f2.x+b.f2.w<168;}),'nome comprido diminui para caber na faixa; código não passa da borda');
  console.log('Atualização pelo link');
  const r=await p.evaluate(()=>{const g=MODELOS_PADRAO.slice(),m=(y,n)=>({id:'padrao',name:'Arte',w:100,h:200,fields:[{id:'f1',kind:'t',text:'{nome}',x:50,y:y,pt:12}]}),u=t=>{MODELOS_PADRAO=[t];};
    u(m(10));const a=dbVazio(),b=dbVazio(),c=dbVazio();b.envTpls[0].fields[0].x=33;c.envTpls=[];const antigo=arrumar({envTpls:[{id:'meu',name:'Meu',w:1,h:1,fields:[]}]});
    u(m(20));[a,b,c].forEach(arrumar);u(m(30));[a,b,c].forEach(arrumar);arrumar(a);MODELOS_PADRAO=g;return {a:a.envTpls,b:b.envTpls,c:c.envTpls,d:antigo.envTpls};});
  ok(r.a.length===1&&r.a[0].fields[0].y===30,'arte padrão nova troca a antiga na igreja que não mexeu');
  ok(r.b.length===2&&r.b[0].fields[0].x===33&&r.b[0].fields[0].y===10&&r.b[1].fields[0].y===30,'igreja que mexeu fica com a dela e ganha a nova ao lado');
  ok(r.c.length===0&&r.d.length===2,'modelo excluído não volta; igreja com modelo próprio também recebe a arte padrão');
  let sw=fs.readFileSync(path.join(path.dirname(D),'sw.js'),'utf8');const c3=await b.newContext({serviceWorkers:'block'}),w=await c3.newPage();let abriu=0;
  await c3.route('https://envelopes.teste/**',x=>{const f=new URL(x.request().url()).pathname.slice(1)||'index.html';if(f==='index.html') abriu++;const a=path.join(path.dirname(D),f);return x.fulfill(f==='sw.js'?{body:sw,contentType:'text/javascript'}:fs.existsSync(a)?{path:a}:{status:404});});
  await w.goto('https://envelopes.teste/');await w.waitForSelector('.blocos');await w.evaluate(()=>conferirVersao());await w.waitForTimeout(300);ok(abriu===1,'versão igual: não recarrega');
  sw=sw.replace(/editor-envelopes-[0-9a-f]{10}/,'editor-envelopes-0123456789');await w.click('[data-go=igreja]');await w.evaluate(()=>conferirVersao());await w.waitForTimeout(300);ok(abriu===1,'versão nova com janela aberta: espera');
  await w.locator('dialog.dlg[open] .dialog-close-btn').first().click();await w.waitForTimeout(5600);ok(abriu===2,'janela fechada: abre a versão nova');
  ok(!rede.length,'nenhum acesso à internet'+(rede[0]?': '+rede[0]:''));ok(!erros.length,'sem erros'+(erros.length?': '+erros.slice(0,3).join(' | '):''));
  await b.close();console.log(falhas?'\n'+falhas+' FALHA(S)':'\nTudo certo.');process.exit(falhas?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
