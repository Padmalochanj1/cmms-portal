// Reads one day of the Coke Oven DPR Excel sheet (.xlsx, same layout as Coke_Oven_DPR.xlsx) in the browser. Nothing is sent anywhere.
(function(g){
const colN=s=>[...s].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0),colL=n=>{let s="";while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
const rng=(a,b)=>{const o=[];for(let i=colN(a);i<=colN(b);i++)o.push(colL(i));return o};
// Columns are found by their headings (rows 2 to 4 of the sheet), not by column letters, so inserted or moved columns do not break the reading.
const TEXT=new Set(["dpR","dbR","j1r","m8r","j8r"]);
const norm=s=>String(s==null?"":s).replace(/\s+/g," ").trim().toLowerCase();
// [key, section heading (row 2), group heading (row 3) or null, field heading (row 4) or null]
const SPEC=[["fo0",/^open/,null,/\(0-90\)/],["fo1",/^open/,null,/bf coke/],["bo0",/^open/,null,/nut coke/],["bo1",/^open/,null,/breeze/],["bo2",/^open/,null,/fines/],
["fp0",/^prd/,null,/\(0-90\)/],["fp1",/^prd/,null,/bf coke/],["bq0",/^nut coke@7/,null,/nut/],["bq1",/^nut coke@7/,null,/breeze/],["bq2",/^nut coke@7/,null,/fines/],
["xd0",/^dispatch to blast/,null,/\(0-90\)/],["xd1",/^dispatch to blast/,null,/^bf coke/],["xd2",/^dispatch to blast/,null,/^nut coke/],["xd3",/^dispatch to blast/,null,/breeze/],["xd4",/^dispatch to blast/,null,/fines/],["xd5",/^dispatch to blast/,null,/by road.*nut/],["xd6",/^dispatch to blast/,null,/by road.*bf/],
["xs0",/^outside sales/,null,/bf coke/],["xs1",/^outside sales/,null,/^nut/],["xs2",/^outside sales/,null,/breeze/],["xs3",/^outside sales/,null,/fines/],
["xb0",/^by product dispatch/,null,/nut/],["xb1",/^by product dispatch/,null,/breeze/],["xb2",/^by product dispatch/,null,/fines/],
["dc",/^dry coal/],["pw1",/^power consumption/,/^coke oven/],["wt",/^water/],["sg",/^steam generation/,/^total/,/\(mt\)/],["pg",/^power generated/],
["dpS",/^delay report of coke oven pl/,null,/^stand/],["dpP",/^delay report of coke oven pl/,null,/^ppm/],["dpE",/^delay report of coke oven pl/,null,/^electrical/],["dpM",/^delay report of coke oven pl/,null,/^mechanical/],["dpO",/^delay report of coke oven pl/,null,/^operational/],["dpF",/^delay report of coke oven pl/,null,/^power/],["dpX",/^delay report of coke oven pl/,null,/^others/],["dpR",/^delay report of coke oven pl/,null,/^reason/],
["dbS",/^delay report of coke oven bo/,null,/^stand/],["dbT",/^delay report of coke oven bo/,null,/^total delay/],["dbR",/^delay report of coke oven bo/,null,/^reason/],
["pbl",/^process/,null,/burning loss/],["pdy",/^process/,null,/dry coke yield/],["ppd",/^process/,null,/charging-dry/],["ppw",/^process/,null,/charging-we/],["pck",/^process/,null,/cooking hours/],["ptp",/^process/,null,/temp/],["pnp",/^process/,/^total/,/pushing/]];
const COALT=[/pri?me/,/semi-h/,/high[- ]?vm|low[- ]?vm/,/pci|pet ?coke/,/indigenous/];   // coal types: 1 PHCC, 2 SHCC, 3 SSCC (semi soft: high and low VM), 4 PCI, 5 Indigenous
async function unzip(buf){if(typeof DecompressionStream==="undefined")throw Object.assign(new Error("browser"),{code:"browser"});
 const dv=new DataView(buf),u8=new Uint8Array(buf),td=new TextDecoder();let e=-1;for(let i=u8.length-22;i>=Math.max(0,u8.length-65558);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break}}
 if(e<0)throw Object.assign(new Error("format"),{code:"format"});const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const files={};
 for(let k=0;k<n;k++){if(dv.getUint32(p,true)!==0x02014b50)break;const meth=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true),name=td.decode(u8.subarray(p+46,p+46+nl));files[name]={meth,csz,lo};p+=46+nl+xl+cl}
 return{get:async name=>{const f=files[name];if(!f)return null;const nl=dv.getUint16(f.lo+26,true),xl=dv.getUint16(f.lo+28,true),s=f.lo+30+nl+xl,data=u8.subarray(s,s+f.csz);if(f.meth===0)return td.decode(data);if(f.meth!==8)throw Object.assign(new Error("format"),{code:"format"});
  const ds=new DecompressionStream("deflate-raw"),w=ds.writable.getWriter();w.write(data);w.close();return td.decode(await new Response(ds.readable).arrayBuffer())}}}
const xml=s=>new DOMParser().parseFromString(s,"application/xml");
async function load(buf){const z=await unzip(buf),wbx=await z.get("xl/workbook.xml");if(!wbx)throw Object.assign(new Error("format"),{code:"format"});
 const wd=xml(wbx),sheets=[...wd.getElementsByTagName("sheet")].map(s=>({name:s.getAttribute("name"),rid:s.getAttribute("r:id")||s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id")}));
 const rels={};[...xml(await z.get("xl/_rels/workbook.xml.rels")).getElementsByTagName("Relationship")].forEach(r=>rels[r.getAttribute("Id")]=r.getAttribute("Target"));
 const sh=sheets.find(s=>/^dpr$/i.test(s.name))||sheets[0];if(!sh)throw Object.assign(new Error("format"),{code:"format"});let tp=rels[sh.rid]||"worksheets/sheet1.xml";tp=tp.replace(/^\//,"");if(!tp.startsWith("xl/"))tp="xl/"+tp;
 const ss=[];const sst=await z.get("xl/sharedStrings.xml");if(sst)[...xml(sst).getElementsByTagName("si")].forEach(si=>ss.push([...si.getElementsByTagName("t")].map(t=>t.textContent).join("")));
 const sd=await z.get(tp);if(!sd)throw Object.assign(new Error("format"),{code:"format"});const cells={};
 [...xml(sd).getElementsByTagName("c")].forEach(c=>{const r=c.getAttribute("r"),t=c.getAttribute("t"),vEl=c.getElementsByTagName("v")[0],f=c.getElementsByTagName("f").length>0;let v=null;
  if(t==="inlineStr")v=[...c.getElementsByTagName("t")].map(x=>x.textContent).join("");else if(vEl){const raw=vEl.textContent;v=t==="s"?(ss[+raw]??""):t==="str"||t==="e"?raw:t==="b"?+raw:(raw===""?null:+raw)}
  if(v!==null&&v!=="")cells[r]={v,f}});
 return{cells,sheet:sh.name}}
const iso=serial=>new Date(Math.round((serial-25569)*864e5)).toISOString().slice(0,10);
function heads(C){let mx=0;Object.keys(C).forEach(k=>{const m=/^([A-Z]+)(\d+)$/.exec(k);if(m&&+m[2]<=4)mx=Math.max(mx,colN(m[1]))});
 const H=[];let s="",g="";for(let i=1;i<=mx;i++){const L=colL(i),a=C[L+"2"],b=C[L+"3"],c=C[L+"4"];if(a){s=norm(a.v);g=""}if(b)g=norm(b.v);H.push({L,i,s,g,f:c?norm(c.v):""})}return H}
// -> {ok:true, values, row, sheet, count} or {ok:false, code:"nodata"|"format"|"browser"}
async function readDay(buf,date){let X;try{X=await load(buf)}catch(e){return{ok:false,code:e.code||"format"}}
 const C=X.cells,head=[1,2,3].flatMap(r=>Object.keys(C).filter(k=>new RegExp("^[A-Z]+"+r+"$").test(k)).map(k=>String(C[k].v))).join("|").toLowerCase();
 if(!/production/.test(head)||!/dispatch/.test(head)||!/open\w*\s+stock/.test(head))return{ok:false,code:"format"};
 let row=0;for(let r=4;r<=400;r++){const c=C["A"+r];if(c&&typeof c.v==="number"&&iso(c.v)===date){row=r;break}}
 if(!row)return{ok:false,code:"nodata"};
 const H=heads(C),v={},num=L=>{const c=C[L+row];return c&&typeof c.v==="number"&&Number.isFinite(c.v)?Math.round(c.v*1e6)/1e6:null},put=(k,L)=>{if(!L)return;if(TEXT.has(k)){const c=C[L+row];if(c&&typeof c.v==="string"&&c.v.trim())v[k]=c.v.trim()}else{const x=num(L);if(x!=null)v[k]=x}};
 SPEC.forEach(([k,s,g,f])=>put(k,(H.find(h=>s.test(h.s)&&(!g||g.test(h.g))&&(!f||f.test(h.f)))||{}).L));
 const WH=H.filter(h=>/^power consumption/.test(h.s)&&/^whrb/.test(h.g)).map(h=>num(h.L)).filter(x=>x!=null);if(WH.length)v.pw2=Math.round(WH.reduce((a,b)=>a+b,0)*1e6)/1e6;
 const cq=H.filter(h=>/^charging coal quality/.test(h.s)),kq=H.filter(h=>/^coke quality/.test(h.s));cq.slice(0,11).forEach((h,i)=>put("cq"+i,h.L));kq.slice(0,12).forEach((h,i)=>put("kq"+i,h.L));
 const cc=[0,0,0,0,0];let anyc=false;H.filter(h=>/self consumption/.test(h.s)).forEach(h=>{const t=COALT.findIndex(r=>r.test(h.g)),x=num(h.L);if(t>=0&&x!=null){cc[t]+=x;anyc=true}});if(anyc)cc.forEach((x,i)=>v["cc"+i]=Math.round(x*1e6)/1e6);
 const belt=(re,p,off)=>{const h=H.find(x=>re.test(x.f));if(!h)return;const typed=L=>{const c=C[L+row];return c&&!c.f?num(L):null},ti=typed(h.L);if(ti!=null)v[p+"i"]=ti;put(p+"f",colL(h.i+1));off.forEach(([k,o])=>put(p+k,colL(h.i+o)))};
 belt(/^j1-/,"j1",[["c",3],["r",5]]);belt(/^m8-/,"m8",[["c",3],["r",5]]);belt(/^j8-/,"j8",[["r",3]]);
 const main=Object.keys(v).filter(k=>/^(fp|bq|xd|xs|xb|cc)\d/.test(k)||["pw1","j1f","m8f"].includes(k));
 if(!main.some(k=>v[k]>0))return{ok:false,code:"nodata"};
 return{ok:true,values:v,row,sheet:X.sheet,count:Object.keys(v).length}}
g.DPRX={readDay};if(typeof module!=="undefined")module.exports=g.DPRX})(typeof window!=="undefined"?window:globalThis);
