/* leitura de planilhas .csv e .xlsx, sem depender da internet */
function plCsv(txt){txt=String(txt||"").replace(/^﻿/,"");var first=txt.split(/\r?\n/)[0]||"",sep=(first.split(";").length>first.split(",").length)?";":(first.split("\t").length>first.split(",").length?"\t":",");
  var rows=[],row=[],f="",q=false;for(var i=0;i<txt.length;i++){var ch=txt[i];
    if(q){if(ch==='"'){if(txt[i+1]==='"'){f+='"';i++;}else q=false;}else f+=ch;continue;}
    if(ch==='"'){q=true;continue;}if(ch===sep){row.push(f);f="";continue;}
    if(ch==="\n"||ch==="\r"){if(ch==="\r"&&txt[i+1]==="\n") i++;row.push(f);rows.push(row);row=[];f="";continue;}f+=ch;}
  if(f!==""||row.length){row.push(f);rows.push(row);}return rows;}
function plInflate(u8){if(typeof DecompressionStream==="undefined") return Promise.reject(new Error("Este navegador não abre .xlsx. Salve a planilha em .csv e tente de novo."));
  return new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer().then(function(b){return new Uint8Array(b);});}
function plUnzip(buf){var u=new Uint8Array(buf),dv=new DataView(buf),e=-1;for(var i=u.length-22;i>=Math.max(0,u.length-70000);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break;}}
  if(e<0) return Promise.reject(new Error("Arquivo .xlsx inválido."));
  var n=dv.getUint16(e+10,true),off=dv.getUint32(e+16,true),files={},jobs=[],td=new TextDecoder("utf-8");
  for(var k=0;k<n;k++){if(dv.getUint32(off,true)!==0x02014b50) break;var meth=dv.getUint16(off+10,true),cs=dv.getUint32(off+20,true),nl=dv.getUint16(off+28,true),xl=dv.getUint16(off+30,true),cl=dv.getUint16(off+32,true),lo=dv.getUint32(off+42,true);
    var name=td.decode(u.subarray(off+46,off+46+nl));off+=46+nl+xl+cl;
    if(!/^xl\/(workbook\.xml|sharedStrings\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/.test(name)) continue;
    (function(name,meth,cs,lo){var ds=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true),raw=u.subarray(ds,ds+cs);
      jobs.push((meth===8?plInflate(raw):Promise.resolve(raw)).then(function(b){files[name]=td.decode(b);}));})(name,meth,cs,lo);}
  return Promise.all(jobs).then(function(){return files;});}
function plXml(s){return new DOMParser().parseFromString(s,"application/xml");}
function plTags(node,tag){return [].slice.call(node.getElementsByTagNameNS("*",tag));}
function plXlsx(buf){return plUnzip(buf).then(function(F){
  var wb=plXml(F["xl/workbook.xml"]||""),rels={},ss=[],out={};
  plTags(plXml(F["xl/_rels/workbook.xml.rels"]||"<a/>"),"Relationship").forEach(function(r){rels[r.getAttribute("Id")]=r.getAttribute("Target");});
  if(F["xl/sharedStrings.xml"]) plTags(plXml(F["xl/sharedStrings.xml"]),"si").forEach(function(si){ss.push(plTags(si,"t").map(function(t){return t.textContent;}).join(""));});
  plTags(wb,"sheet").forEach(function(sh){var rid=sh.getAttribute("r:id")||sh.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id"),t=String(rels[rid]||"").replace(/^\/?(xl\/)?/,"");
    var x=F["xl/"+t];if(!x) return;var rows=[];
    plTags(plXml(x),"row").forEach(function(r){var ri=(+r.getAttribute("r")||rows.length+1)-1,arr=[];
      plTags(r,"c").forEach(function(c){var ref=c.getAttribute("r")||"",col=0,m=ref.match(/^[A-Z]+/);if(m) for(var j=0;j<m[0].length;j++) col=col*26+(m[0].charCodeAt(j)-64);col=col?col-1:arr.length;
        var ty=c.getAttribute("t"),v=plTags(c,"v")[0],val=v?v.textContent:"";
        if(ty==="s") val=ss[+val]||"";else if(ty==="inlineStr") val=plTags(c,"t").map(function(t){return t.textContent;}).join("");else if(ty==="b") val=val==="1";else if(ty!=="str"&&ty!=="e"&&val!=="") val=+val;
        arr[col]=val;});rows[ri]=arr;});
    for(var i=0;i<rows.length;i++) if(!rows[i]) rows[i]=[];out[sh.getAttribute("name")]=rows;});
  return out;});}
