(()=>{let panel="",sub="";const C=window.CMMS_CONFIG,P=window.CMMS_PLANTS,$=s=>document.querySelector(s),e=s=>String(s).replace(/&/g,"&amp;");
const cur=()=>{const p=P.find(x=>x.id===$("#pl").value)||P[0];return[p,p.sections.find(x=>x.id===$("#sc").value)||p.sections[0]]};
const label=()=>{const[p,s]=cur();return p.name+" "+s.name};
const title=()=>{document.title="Plant Management Portal"};
const secs=()=>{if(["mgmt","super"].includes($("#pl").value)){$("#sc").innerHTML='<option value="all">All</option>';return title()}const p=P.find(x=>x.id===$("#pl").value)||P[0],off=s=>s.soon&&!s.hodLogin,ok=p.sections.filter(s=>!off(s));
 $("#sc").innerHTML=p.sections.map(s=>`<option value="${s.id}"${off(s)?" disabled":""}>${e(s.name)}${off(s)?" (coming soon)":""}</option>`).join("");
 $("#sc").value=(ok.find(s=>s.id===localStorage.cmmsSection)||ok[0]).id;title(label())};
$("#pl").innerHTML=P.map(p=>`<option value="${p.id}">${e(p.name)}</option>`).join("")+'<option value="mgmt">Management (HOD / Division Head)</option><option value="super">Super Admin</option>';$("#pl").value=localStorage.cmmsPlant||P[0].id;if(!$("#pl").value)$("#pl").value=P[0].id;secs();
$("#pl").onchange=()=>{localStorage.cmmsPlant=$("#pl").value;secs()};$("#sc").onchange=()=>{localStorage.cmmsSection=$("#sc").value;title(label())};
const pname=id=>(P.find(x=>x.id===id)||{name:id}).name;
const switcher=()=>{let s=$("#psw");const list=(sessionStorage.cmmsPlants||"").split(",").filter(Boolean);if(!s){s=document.createElement("select");s.id="psw";s.setAttribute("aria-label","Plant");$("#unitTag").after(s)}s.hidden=!sessionStorage.cmmsUser||list.length<2;s.innerHTML=list.map(p=>`<option value="${p}">${pname(p)}</option>`).join("");s.value=sessionStorage.cmmsPlant;
 s.onchange=async()=>{try{const j=await api("select_plant",{plant:s.value});sessionStorage.cmmsToken=j.token;sessionStorage.cmmsPlant=j.plant;sessionStorage.cmmsUnit=pname(j.plant)+" HOD";location.reload()}catch(x){alert(x.message)}}};
const show=()=>{const u=sessionStorage.cmmsUser;setTimeout(switcher);$("#login").hidden=!!u;const must=u&&sessionStorage.cmmsMust==="1";$("#home").hidden=!u||!!panel||!!must;const pr=u&&panel==="prof"&&!must,adm=sessionStorage.cmmsRole==="admin";$("#profBox").hidden=!pr;$("#profAdm").hidden=!(pr&&adm&&sessionStorage.cmmsSection!=="hod");$("#pwBox").hidden=!(u&&(must||(pr&&sub==="pw")));$("#admBox").hidden=!(pr&&adm&&sub==="adm");$("#admBtn").hidden=sessionStorage.cmmsRole!=="admin";$("#pcancel").hidden=!!must;$("#pwNote").textContent=must?"Your password was reset by the administrator. Please choose a new password to continue.":"";
 $("#unitTag").hidden=!u;if(u){$("#who").textContent=sessionStorage.cmmsName||u;$("#unitTag").textContent=sessionStorage.cmmsUnit}title();
 document.querySelectorAll("[data-sec]").forEach(a=>{const role=sessionStorage.cmmsRole;a.hidden=a.dataset.sec!==((sessionStorage.cmmsSection||"ei")==="mech"?"ei":(sessionStorage.cmmsSection||"ei"))||(a.dataset.roles&&!a.dataset.roles.split(",").includes(role))||(a.hasAttribute("data-admin")&&role!=="admin")});
 document.querySelectorAll("[data-opsview]").forEach(a=>{const s=sessionStorage.cmmsSection,p=P.find(x=>x.id===sessionStorage.cmmsPlant);a.hidden=!(u&&p&&p.sections.some(x=>x.id==="ops"));a.setAttribute("href",s==="hod"?"pages/ops.html?sec=ops#dashboard":s==="ops"?"pages/ops.html#dashboard":"pages/ops.html?view=1#dashboard")})};
const picked=()=>{const a=$("#acc");if(!a)return{};const[plant,section]=a.value.split(":");return{plant,section}};
const choose=list=>{let a=$("#acc");if(!a){a=document.createElement("select");a.id="acc";a.setAttribute("aria-label","Open as");$("#go").before(a)}a.innerHTML=list.map(c=>`<option value="${c.plant}:${c.section}">${e(c.name)}</option>`).join("");$("#err").textContent="Your sign-in works for more than one section. Choose one and sign in again."};
$("#u").addEventListener("input",()=>{const a=$("#acc");if(a)a.remove()});
for(const id of["#pl","#sc"]){const x=$(id);(x.closest("label")||x).style.display="none";const l=document.querySelector(`label[for="${x.id}"]`);if(l)l.style.display="none"}
$("#lf").onsubmit=async ev=>{ev.preventDefault();$("#go").disabled=true;$("#err").textContent="";
 try{let r,j;
  if(!/^https:\/\//i.test(C.url||""))throw new Error("The server address is not set. Open js/config.js and paste your Worker address (it starts with https://).");
  try{r=await fetch(C.url,{method:"POST",body:JSON.stringify({action:"login",remember:matchMedia("(display-mode: standalone)").matches||matchMedia("(display-mode: window-controls-overlay)").matches||navigator.standalone===true,...picked(),username:$("#u").value.trim(),password:$("#p").value})})}
  catch(_){throw new Error("Cannot reach the server. Check the URL in config.js and your network connection.")}
  try{j=await r.json()}catch(_){throw new Error("The server sent an unexpected reply (HTTP "+r.status+"). Check the Worker address in js/config.js, and that the Worker is deployed.")}
  if(j.error)throw new Error(j.error);
  if(j.choices){choose(j.choices);$("#go").disabled=false;return}
  const ac=$("#acc");if(ac)ac.remove();if(j.plant){$("#pl").value=j.plant;secs();if(j.section)$("#sc").value=j.section}
  sessionStorage.cmmsToken=j.token;sessionStorage.cmmsUser=j.user;if(j.role==="superadmin"){$("#p").value="";location.href="pages/super.html";return}sessionStorage.cmmsPlants=(j.plants||[]).join();const hod=j.role==="hod";sessionStorage.cmmsRole=j.role;sessionStorage.cmmsUnit=hod?cur()[0].name+" HOD":j.unit;sessionStorage.cmmsPlant=j.plant||$("#pl").value;if(j.plants)sessionStorage.cmmsUnit=pname(j.plant)+" HOD";sessionStorage.cmmsName=j.name||"";sessionStorage.cmmsMust=j.mustChange?"1":"";sessionStorage.cmmsSection=hod?"hod":$("#sc").value;$("#p").value="";show()}
 catch(x){$("#err").textContent=x.message}
 $("#go").disabled=false};
$("#out").onclick=()=>{sessionStorage.clear();panel="";sub="";show()};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const flash=m=>{$("#flash").textContent=m;setTimeout(()=>$("#flash").textContent="",5000)};
const api=async(a,b)=>{let r,j;try{r=await fetch(C.url,{method:"POST",body:JSON.stringify({token:sessionStorage.cmmsToken,action:a,...b})})}catch(_){throw new Error("Cannot reach the server.")}
 try{j=await r.json()}catch(_){throw new Error("The server sent an unexpected reply.")}
 if(j.error){if(/Session expired/.test(j.error)){sessionStorage.clear();panel="";sub="";show()}throw new Error(j.error)}return j};
$("#forgot").onclick=ev=>{ev.preventDefault();$("#fnote").hidden=!$("#fnote").hidden};
const TYPE={admin:"Administrator",user:"User",mgmt:"Management",entry:"Data Entry",hod:"HOD",divhead:"Division Head"};
const rowOf=u=>`<tr data-u="${esc(u.username)}"><td>${esc(u.username)}</td><td>${esc(TYPE[u.role]||u.role)}</td><td><input data-f="name" maxlength="60" value="${esc(u.profile.name||"")}"></td><td><input data-f="empCode" maxlength="20" value="${esc(u.profile.empCode||"")}"></td><td><input data-f="department" maxlength="60" value="${esc(u.profile.department||"")}"></td><td><input data-f="function" maxlength="60" value="${esc(u.profile.function||"")}"></td><td><button class="ghost" data-save>Save</button></td></tr>`;
const openProfile=async()=>{panel="prof";sub="";$("#perr").textContent="";$("#pf").reset();$("#pfErr").textContent="";$("#paerr").textContent="";$("#paok").textContent="";$("#temp").hidden=true;show();
 document.querySelectorAll(".pe").forEach(x=>x.hidden=false);$("#pfType").textContent=TYPE[sessionStorage.cmmsRole]||sessionStorage.cmmsRole||"";$("#pfUser").textContent=sessionStorage.cmmsUser||"";
 try{const j=await api("profile_get"),p=j.profile||{};sessionStorage.cmmsName=p.name||sessionStorage.cmmsUser||"";$("#pfName").textContent=p.name||"";$("#pfEmp").textContent=p.empCode||"";$("#pfType").textContent=TYPE[j.role]||j.role;$("#pfDept").textContent=p.department||"";$("#pfFunc").textContent=p.function||"";$("#pfUser").textContent=j.user;$("#who").textContent=p.name||j.user;
  if(j.users)$("#pul").innerHTML=j.users.map(rowOf).join("")}catch(x){$("#pfErr").textContent=x.message}};
$("#who").onclick=ev=>{ev.preventDefault();openProfile()};
$("#profBack").onclick=()=>{panel="";show()};
$("#pul").onclick=async ev=>{if(ev.target.dataset.save===undefined)return;const tr=ev.target.closest("tr"),prof={};tr.querySelectorAll("[data-f]").forEach(i=>prof[i.dataset.f]=i.value);$("#paerr").textContent="";ev.target.disabled=true;
 try{await api("profile_save",{username:tr.dataset.u,profile:prof});$("#paok").textContent="Profile saved for "+(prof.name||tr.dataset.u)+".";if(tr.dataset.u===sessionStorage.cmmsUser){await openProfile()}}catch(x){$("#paerr").textContent=x.message}ev.target.disabled=false};
$("#cpw").onclick=()=>{sub=sub==="pw"?"":"pw";$("#perr").textContent="";$("#pf").reset();show()};
$("#pcancel").onclick=()=>{sub="";show()};
$("#pf").onsubmit=async ev=>{ev.preventDefault();$("#perr").textContent="";
 if($("#pn").value!==$("#pc").value){$("#perr").textContent="The new password and its confirmation do not match.";return}
 $("#pgo").disabled=true;
 try{const j=await api("change_password",{oldPassword:$("#po").value,newPassword:$("#pn").value});sessionStorage.cmmsToken=j.token;sessionStorage.cmmsMust="";panel="";sub="";$("#pf").reset();show();flash("Password changed.")}
 catch(x){$("#perr").textContent=x.message}$("#pgo").disabled=false};
const ulist=async()=>{try{const j=await api("admin_users");$("#ul").innerHTML=j.users.map(u=>`<tr><td>${esc(u.username)}</td><td>${esc(u.role)}</td><td>${u.mustChange?"Temporary password, must change":u.custom?"Own password":"Initial password"}</td><td><button class="ghost" data-u="${esc(u.username)}">Reset</button></td></tr>`).join("")}catch(x){$("#aerr").textContent=x.message}};
$("#admBtn").onclick=()=>{if(sub==="adm"){sub="";show();return}sub="adm";$("#aerr").textContent="";$("#temp").hidden=true;show();ulist()};
$("#acancel").onclick=()=>{sub="";show()};
$("#ul").onclick=async ev=>{const u=ev.target.dataset.u;if(!u||!confirm(`Reset the password for ${u}? A new temporary password will be created.`))return;$("#aerr").textContent="";
 try{const j=await api("admin_reset_password",{username:u});$("#temp").hidden=false;$("#temp").innerHTML=`Temporary password for <b>${esc(j.username)}</b>: <code>${esc(j.temp)}</code><br><small>Give it to the user. It is shown only once. They must choose a new password when they sign in.</small>`;ulist()}catch(x){$("#aerr").textContent=x.message}};
show();if(location.hash==="#profile"&&sessionStorage.cmmsUser){history.replaceState(null,"",location.pathname);openProfile()}})();
