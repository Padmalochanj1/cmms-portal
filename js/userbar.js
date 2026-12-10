// My Profile and Sign out, the same on every application page
(()=>{const h=document.querySelector(".hdr");if(!h)return;
const p=document.createElement("a");p.className="btn ghost";p.href="../index.html#profile";p.textContent="My Profile";
const o=document.createElement("button");o.type="button";o.className="ghost";o.textContent="Sign out";
o.onclick=()=>{sessionStorage.clear();location.href="../index.html"};
h.append(p,o)})();
