(()=>{const $=s=>document.querySelector(s),TYPE={admin:"Administrator",user:"User",mgmt:"Management",entry:"Data Entry",hod:"HOD",divhead:"Division Head"};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])),opt=(v,l)=>`<option value="${esc(v)}">${esc(l)}</option>`;
let D,editing=false;const home=()=>{sessionStorage.clear();location.href="../index.html"};
const api=async(action,b)=>{const j=await(await fetch(window.CMMS_CONFIG.url,{method:"POST",body:JSON.stringify({token:sessionStorage.cmmsToken,action,...b})})).json();if(j.error){if(/Session expired/.test(j.error))home();throw new Error(j.error)}return j};
const say=m=>{$("#msg").hidden=!m;$("#msg").textContent=m};
const scopeName=id=>D.scopes.find(s=>s.id===id).name;
const roles=()=>{const s=D.scopes.find(x=>x.id===$("#scope").value);$("#role").innerHTML=s.roles.map(r=>opt(r,TYPE[r]||r)).join("");$("#plants").hidden=$("#prof").hidden=s.id!=="mgmt"};
const draw=()=>{const f=$("#flt").value;$("#list").innerHTML=D.users.map((u,i)=>f&&u.scope!==f?"":`<tr data-i="${i}"><td>${esc(scopeName(u.scope))}</td><td>${esc(u.username)}</td><td>${esc(TYPE[u.role]||u.role)}</td><td>${esc(u.plants.join(", "))}</td><td><button data-a="edit">Edit</button><button data-a="su_reset">Reset password</button><button data-a="su_remove">Remove</button></td></tr>`).join("")};
const load=async()=>{D=await api("su_list");const s=$("#scope").value,f=$("#flt").value;$("#scope").innerHTML=D.scopes.map(x=>opt(x.id,x.name)).join("");if(s)$("#scope").value=s;$("#flt").innerHTML=opt("","All")+D.scopes.map(x=>opt(x.id,x.name)).join("");$("#flt").value=f;$("#plants").innerHTML=D.plants.map(p=>`<label><input type="checkbox" value="${p}">${p}</label>`).join("");$("#imp").hidden=D.imported;roles();draw()};
const clear=()=>{editing=false;$("#f").reset();$("#scope").disabled=$("#name").disabled=false;$("#save").textContent="Add user";roles()};
const run=async fn=>{say("");try{await fn()}catch(x){say(x.message)}};
$("#scope").onchange=roles;$("#flt").onchange=draw;$("#clear").onclick=clear;$("#out").onclick=home;
$("#f").onsubmit=e=>{e.preventDefault();run(async()=>{const name=$("#name").value.trim(),j=await api("su_save",{scope:$("#scope").value,username:name,role:$("#role").value,plants:[...document.querySelectorAll("#plants :checked")].map(x=>x.value),profile:Object.fromEntries([...document.querySelectorAll("#prof input")].map(x=>[x.name,x.value])),isNew:!editing});clear();await load();say(j.temp?`Temporary password for ${name}: ${j.temp} (shown only once)`:"Saved.")})};
$("#list").onclick=e=>{const a=e.target.dataset.a;if(!a)return;const u=D.users[e.target.closest("tr").dataset.i];
 if(a==="edit"){editing=true;$("#scope").value=u.scope;roles();$("#scope").disabled=$("#name").disabled=true;$("#name").value=u.username;$("#role").value=u.role;document.querySelectorAll("#plants input").forEach(x=>x.checked=u.plants.includes(x.value));document.querySelectorAll("#prof input").forEach(x=>x.value=u.profile[x.name]||"");$("#save").textContent="Save changes";return scrollTo(0,0)}
 if(!confirm((a==="su_reset"?"Reset the password of ":"Remove ")+u.username+"?"))return;
 run(async()=>{const j=await api(a,{scope:u.scope,username:u.username});await load();say(j.temp?`Temporary password for ${u.username}: ${j.temp} (shown only once)`:"Removed.")})};
$("#imp").onclick=()=>run(async()=>{if(!confirm("Copy all existing users into the central list?"))return;const j=await api("su_import");await load();say(`Imported ${j.count} users. Skipped (sample password): ${j.skipped.join(", ")||"none"}. Same HOD name in two plants, first password kept: ${j.merged.join(", ")||"none"}.`)});
run(load)})();
