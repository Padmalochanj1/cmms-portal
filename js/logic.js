(function(g){
const CODES=["INSP_DAILY","INSP_WEEK","MAINT_15D","MAINT_1M","MAINT_3M","MAINT_6M","MAINT_1Y"];
const dn=s=>Date.parse(s)/864e5,iso=d=>new Date(d*864e5).toISOString().slice(0,10),wd=d=>((d+3)%7)+1;
// ONE RULE FOR EVERY PLANT.
// Method "day": weekly and longer orders fall on the day of the location.
// Method "level": the work is levelled by area: level() lists the equipment area by area, starting with the weekday of the
// selected date, and cuts the list into 7 daily blocks of about equal work, so one area stays together and what does not fit moves on to
// the next day. The weekday of every equipment is kept in e.day. Inside its weekday an equipment is due every WK[i] whole weeks
// (Weekly 1, Fortnightly 2, Monthly 4, Quarterly 13, Half-yearly 26, Yearly 52), in a week that is spread evenly (golden-ratio slot).
const WK=[0,1,2,4,13,26,52],MON0=dn("2026-01-05"),frac=r=>((r*2654435769)>>>0)/4294967296;
const legacyDue=(g0,w,n,t)=>{const b=g0+Math.floor((t-g0)/n)*n;return b+(((w-wd(b))%7)+7)%7};
// weekday of every equipment: its own e.day, else the most used weekday of its area, else the location day
function dayMap(M){const by={};M.equipment.forEach(e=>{if(+e.day){const a=by[e.loc]||(by[e.loc]={});a[e.day]=(a[e.day]||0)+1}});
 const mode=l=>{const a=by[l];if(!a)return 0;return +Object.keys(a).sort((x,y)=>a[y]-a[x]||x-y)[0]};
 return M.equipment.map(e=>(+e.day)||mode(e.loc)||M.areas[e.loc]||1)}
// Scheduling method over time: settings.sched = [{from:"YYYY-MM-DD", mode:"day"|"level"}, ...] (Admin > Maintenance scheduling). Before the first entry the plant works "by day".
// Older files with only settings.balanceFrom mean one entry {from: balanceFrom, mode: "level"}.
function periods(M){const s=M.settings;if(Array.isArray(s.sched)&&s.sched.length)return s.sched.filter(p=>p&&p.from&&(p.mode==="day"||p.mode==="level")).map(p=>({from:dn(p.from),mode:p.mode})).sort((a,b)=>a.from-b.from);return s.balanceFrom?[{from:dn(s.balanceFrom),mode:"level"}]:[]}
const periodsISO=M=>periods(M).map(p=>({from:iso(p.from),mode:p.mode}));
function orders(M,t){const out=[],ymd=iso(t).slice(2).replace(/-/g,""),P=periods(M),W=Math.floor((t-MON0)/7);let cur=-1;P.forEach((p,k)=>{if(t>=p.from)cur=k});
 const mode=cur<0?"day":P[cur].mode,nb=mode==="level",start=cur>=0?P[cur].from:0,pm=cur>0?P[cur-1].mode:"day",trans=cur>=0&&pm!==mode,needDm=P.some(p=>p.mode==="level"),dm=needDm?dayMap(M):null,cnt={};
 M.equipment.forEach((e,ix)=>{if(!e.type)return;const tk=M.ticks[e.type]||[];let rk=[];if(needDm){const d=dm[ix],c=cnt[d]||(cnt[d]=[0,0,0,0,0,0,0]);rk=tk.map((on,i)=>on?c[i]++:-1)}
  if(e.status==="Inactive")return;const g0=e.start?dn(e.start):dn(M.settings.defaultStart),w=M.areas[e.loc]||wd(g0);
  tk.forEach((on,i)=>{if(!on||t<g0)return;const n=M.settings.intervals[i];let ok=i===0;
   if(!ok){const wk=WK[i],slot=needDm?Math.floor(frac(rk[i])*wk):0,dueLevel=tt=>wd(tt)===dm[ix]&&((((Math.floor((tt-MON0)/7)-slot)%wk)+wk)%wk)===0,dueDay=tt=>tt===legacyDue(g0,w,n,tt);
    ok=nb?dueLevel(t):dueDay(t);
    if(ok&&trans&&start-1>=g0&&t-start<n/2){   // no second order right after the last one of the previous method
     let l=null;if(pm==="day"){l=legacyDue(g0,w,n,start-1);if(l>start-1)l=legacyDue(g0,w,n,l-n-1)}else{for(let d=start-1;d>=start-n;d--){if(d>=g0&&dueLevel(d)){l=d;break}}}
     if(l!==null&&t-l<n/2)ok=false}}
   if(ok)out.push({no:`${CODES[i]}-${e.id.slice(-4)}-${ymd}`,e,ix,fi:i,freq:M.settings.freqs[i],due:t})})});
 const r=c=>({High:0,Medium:1,Low:2}[c]??3);return out.sort((a,b)=>r(a.e.crit)-r(b.e.crit)||a.ix-b.ix||a.fi-b.fi)}
const items=(M,o)=>M.library.filter(r=>r.type===o.e.type&&r.freq===o.freq&&r.active==="Yes").sort((a,b)=>a.seq-b.seq);
const series=(M,E,H)=>{const a=[];for(let k=0;k<H;k++)a.push(orders(M,E+k).length);return a};
// With more than 14 areas "2 areas a day" cannot be met, so an even daily load comes first (small penalty).
// Sequence the areas from the weekday of day E: returns {day:{equipmentId:weekday}, perDay:[{day,work,areas:[{area,n}]}]}
function level(M,E){const wk=M.settings.intervals.map((_,i)=>WK[i]||0),ai={};Object.keys(M.areas).sort((a,b)=>M.areas[a]-M.areas[b]||Object.keys(M.areas).indexOf(a)-Object.keys(M.areas).indexOf(b)).forEach((a,i)=>ai[a]=i);
 const list=M.equipment.map((e,ix)=>({e,ix})).filter(({e})=>e.status!=="Inactive"&&e.type).map(x=>({...x,a:ai[x.e.loc]??99,w:(M.ticks[x.e.type]||[]).reduce((s,on,i)=>s+(on&&i>0?1/WK[i]:0),0)})).sort((x,y)=>x.a-y.a||x.ix-y.ix);
 const N=list.length,Wt=list.reduce((s,x)=>s+x.w,0),d0=wd(E),res={day:{},perDay:[]};
 if(!N||Wt===0){list.forEach(x=>res.day[x.e.id]=d0);return res}
 const nA=new Set(list.filter(x=>x.w>0).map(x=>x.a)).size,avg=Wt/7,pen=avg*avg*(nA>14?0.005:0.2),cost=Array.from({length:N+1},()=>new Array(N+1).fill(0));
 for(let a=0;a<=N;a++){let w=0,ar=0,last=-1;for(let b=a+1;b<=N;b++){const x=list[b-1];w+=x.w;if(x.w>0&&x.a!==last){ar++;last=x.a}cost[a][b]=(w-avg)**2+pen*Math.max(0,ar-2)**2}cost[a][a]=avg*avg}
 const f=Array.from({length:8},()=>new Array(N+1).fill(Infinity)),pr=Array.from({length:8},()=>new Array(N+1).fill(0));f[0][0]=0;
 for(let j=1;j<=7;j++)for(let p=0;p<=N;p++)for(let q=0;q<=p;q++){const c=f[j-1][q]+cost[q][p];if(c<f[j][p]){f[j][p]=c;pr[j][p]=q}}
 const cuts=[N];for(let j=7,p=N;j>=1;j--){p=pr[j][p];cuts.unshift(p)}
 for(let j=0;j<7;j++){const day=((d0-1+j)%7)+1,per={day,work:0,areas:[]},am={};for(let k=cuts[j];k<cuts[j+1];k++){const x=list[k];res.day[x.e.id]=day;per.work+=x.w;if(x.w>0){am[x.e.loc]=(am[x.e.loc]||0)+1}}
  per.areas=Object.keys(am).map(a=>({area:a,n:am[a]}));res.perDay.push(per)}
 return res}
g.CMMS={dn,iso,wd,orders,items,CODES,series,level,periods:periodsISO};if(typeof module!=="undefined")module.exports=g.CMMS})(typeof window!=="undefined"?window:globalThis);
