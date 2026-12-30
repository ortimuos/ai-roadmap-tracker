(function(){
const KEY="ah_roadmap_v2";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
let S;
try{S=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){S=null}
if(!S){S={c:{},traps:{},conf:{},notes:{},start:{},tab:"core",sub:{}};
  // migrate ticks from the first version of this tracker
  try{const old=JSON.parse(localStorage.getItem("ah_roadmap_v1")||"{}");
    Object.keys(old).forEach(k=>{if(old[k]){const [t,p,i]=k.split(".");S.c[`s|${t}|${p}|${i}`]=true;}});}catch(e){}
}
const save=(fromRemote)=>{if(!fromRemote)S.updated=Date.now();localStorage.setItem(KEY,JSON.stringify(S));const b=$("#savedBadge");b.textContent="● Saved "+new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});b.classList.remove("pulse");void b.offsetWidth;b.classList.add("pulse");if(!fromRemote&&window.cloudSchedule)window.cloudSchedule();};

const SECS=[["overview","Overview"],["roadmap","Roadmap"],["weekly","Weekly plan"],["traps","Code traps"],["interview","Interview"],["resources","Resources"],["notes","My notes"]];

function counts(tr){
  const r={};let d=0,t=0;
  tr.phases.forEach((p,pi)=>p.tasks.forEach((_,i)=>{t++;if(S.c[`s|${tr.id}|${pi}|${i}`])d++;}));r.roadmap=[d,t];d=0;t=0;
  tr.weeks.forEach((w,wi)=>w.todos.forEach((_,i)=>{t++;if(S.c[`w|${tr.id}|${wi}|${i}`])d++;}));r.weekly=[d,t];
  r.traps=[tr.traps.filter((x,i)=>S.traps[`${tr.id}|${i}`]===x.a).length,tr.traps.length];
  r.interview=[tr.qa.filter((_,i)=>(S.conf[`${tr.id}|${i}`]||0)>=2).length,tr.qa.length];
  const rk=Object.values(tr.res).flat();r.resources=[rk.filter(k=>S.c[`r|${tr.id}|${k}`]).length,rk.length];
  const D=Object.values(r).reduce((a,b)=>a+b[0],0),T=Object.values(r).reduce((a,b)=>a+b[1],0);
  r.all=[D,T];return r;
}
const pct=([d,t])=>t?Math.round(d/t*100):0;
const cur=()=>TRACKS.find(t=>t.id===S.tab)||TRACKS[0];
function setTheme(tr){document.documentElement.style.setProperty("--tc",tr.color);document.documentElement.style.setProperty("--tcs",tr.soft);}

/* ---------- header + tabs ---------- */
function header(){
  let D=0,T=0;
  $("#minibars").innerHTML=TRACKS.map(tr=>{const c=counts(tr).all;D+=c[0];T+=c[1];
    return `<div class="mb" title="${esc(tr.name)}"><span>${tr.icon}</span><div class="tr"><i style="width:${pct(c)}%;background:${tr.color}"></i></div><span>${pct(c)}%</span></div>`}).join("");
  $("#overallRing").style.setProperty("--p",pct([D,T]));$("#overallPct").textContent=pct([D,T])+"%";
  $("#tabs").innerHTML=TRACKS.map(tr=>`<button class="tab ${tr.id===S.tab?"active":""}" style="--tc:${tr.color}" data-id="${tr.id}">${tr.icon} ${esc(tr.name)} <span class="pct">${pct(counts(tr).all)}%</span></button>`).join("");
  $$(".tab").forEach(b=>b.onclick=()=>{S.tab=b.dataset.id;save();renderTrack();header();window.scrollTo({top:$("#tabs").offsetTop-4,behavior:"smooth"});});
}

/* ---------- section renderers ---------- */
function pathHTML(tr){
  return `<div class="path">${tr.phases.map((p,pi)=>{const d=p.tasks.filter((_,i)=>S.c[`s|${tr.id}|${pi}|${i}`]).length;const pc=Math.round(d/p.tasks.length*100);
    return `<div class="node ${pc===100?"done":""}" data-goto="${pi}"><div class="dot" style="--p:${pc}"><span>${pc===100?"✓":pi+1}</span></div><small>${esc(p.n.split(":")[0].split("(")[0])}</small></div>`}).join("")}</div>`;
}
function overview(tr,c){
  const st=[["roadmap","Roadmap tasks"],["weekly","Weekly to-dos"],["traps","Traps solved"],["interview","Questions ready"],["resources","Resources done"]];
  return `<div class="g3" style="grid-template-columns:repeat(5,minmax(0,1fr))">${st.map(([k,l])=>`<div class="stat"><div class="lbl">${l}</div><div class="val">${c[k][0]}<span style="font-size:15px;color:var(--muted)"> / ${c[k][1]}</span></div><div class="tr"><i style="width:${pct(c[k])}%"></i></div></div>`).join("")}</div>
  <div class="g2" style="margin-top:14px">
    <div class="card" style="margin:0"><div class="h3">Your skill shape</div><p class="hint">Progress across this tab's 5 areas. Aim for an even, full shape.</p><div class="chartwrap"><canvas id="radar"></canvas></div></div>
    <div class="card" style="margin:0"><div class="h3">What you'll build</div>
      <div class="note" style="margin:8px 0 10px"><b>Flagship project</b>${esc(tr.flagship)}</div>
      <div class="note"><b>Interview check</b>“${esc(tr.interview)}”</div>
      <div class="hint" style="margin:12px 0 6px">Core stack</div><div class="chips">${tr.stack.map(s=>`<span class="chip">${esc(s)}</span>`).join("")}</div></div>
  </div>
  <div class="card" style="margin-top:14px"><div class="h3">How the system fits together</div><p class="hint">A reference architecture for the flagship project. Each box is something you'll own.</p>
    <div class="flow">${tr.arch.map((a,i)=>`${i?'<span class="arrow">→</span>':""}<div class="fbox">${esc(a[0])}<small>${esc(a[1])}</small></div>`).join("")}</div></div>
  <div class="card"><div class="h3">Roadmap at a glance</div><p class="hint">Click a step to open it.</p>${pathHTML(tr)}</div>
  <div class="g2"><div class="card" style="margin:0"><div class="h3">Do</div><ul class="dos">${tr.guide.do.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>
    <div class="card" style="margin:0"><div class="h3">Don't</div><ul class="donts">${tr.guide.dont.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div></div>`;
}
const resLi=k=>{const r=RES[k];return r?`<li><a href="${r[1]}" target="_blank" rel="noopener">${esc(r[0])}</a></li>`:""};
function roadmap(tr){
  return `<div class="card">${pathHTML(tr)}</div>
  <div class="toolbar"><button class="btn ghost" id="expandAll">Expand all</button><button class="btn ghost" id="copyMd">Copy as Markdown checklist</button></div>
  ${tr.phases.map((p,pi)=>{const d=p.tasks.filter((_,i)=>S.c[`s|${tr.id}|${pi}|${i}`]).length;
  return `<details class="phase ${d===p.tasks.length?"done":""}" id="ph${pi}" ${pi===firstOpen(tr)?"open":""}><summary>
    <div class="stepno">${String(pi+1).padStart(2,"0")}</div><div><div class="meta">Step ${pi+1} · <span class="phc">${d}/${p.tasks.length}</span></div><h4>${esc(p.n)}</h4></div>
    <div class="bar"><i style="width:${d/p.tasks.length*100}%"></i></div></summary>
    <div class="body"><div><p class="why">${esc(p.why)}</p>${p.tasks.map((t,i)=>chk(`s|${tr.id}|${pi}|${i}`,t[0],t[1])).join("")}<div class="output">Output: ${esc(p.out)}</div></div>
    <div class="side"><h5>Resources for this step</h5><ul>${p.res.map(resLi).join("")}</ul></div></div></details>`}).join("")}`;
}
function firstOpen(tr){const i=tr.phases.findIndex((p,pi)=>p.tasks.some((_,j)=>!S.c[`s|${tr.id}|${pi}|${j}`]));return i<0?0:i;}
const chk=(k,t,s)=>`<label class="task ${S.c[k]?"checked":""}"><input type="checkbox" class="cb" data-k="${k}" ${S.c[k]?"checked":""}><span class="t">${esc(t)}${s?`<small>${esc(s)}</small>`:""}</span></label>`;
function weekNow(tr){const s=S.start[tr.id];if(!s)return 0;const n=Math.floor((Date.now()-new Date(s).getTime())/6048e5)+1;return n>=1&&n<=tr.weeks.length?n:(n>tr.weeks.length?tr.weeks.length+1:0);}
function weekly(tr){
  const now=weekNow(tr);
  return `<div class="card"><div class="h3">${tr.weeks.length}-week plan for ${esc(tr.name)}</div>
    <p class="hint">Each week turns the roadmap into 4 concrete to-dos (about 10–15 hours). Ticking these doesn't tick the roadmap steps, so use both. Set a start date and the current week is highlighted.</p>
    <div class="datebar">Start date: <input type="date" id="startDate" value="${S.start[tr.id]||""}"> ${now?`<b>${now>tr.weeks.length?"Plan finished 🎉":"You're in week "+now}</b>`:"<span style='color:var(--muted)'>Not set</span>"}</div>
    <div class="timeline">${tr.weeks.map((w,wi)=>{const d=w.todos.filter((_,i)=>S.c[`w|${tr.id}|${wi}|${i}`]).length;const pc=d/w.todos.length*100;
      return `<div class="${pc===100?"full":""} ${now===wi+1?"now":""}" title="Week ${wi+1}: ${esc(w.t)}"><i style="width:${pc}%"></i><em>W${wi+1}</em></div>`}).join("")}</div></div>
  <div class="weekgrid">${tr.weeks.map((w,wi)=>{const d=w.todos.filter((_,i)=>S.c[`w|${tr.id}|${wi}|${i}`]).length;
    return `<div class="week ${now===wi+1?"now":""}"><div class="wh"><span class="wk">WEEK ${wi+1}</span><span class="meta wkc">${d}/${w.todos.length}</span></div>
    <b class="ttl">${esc(w.t)}</b><div class="goal">${esc(w.goal)}</div>${w.todos.map((t,i)=>chk(`w|${tr.id}|${wi}|${i}`,t)).join("")}</div>`}).join("")}</div>`;
}
function traps(tr){
  return `<p class="hint">${tr.id==="core"?"The 4 traps from the page. They apply to every role. Pick an answer, then study the fix.":"Bugs AI tools commonly write in this role. Pick an answer, then study the fix. The 4 general traps are in the Shared Core tab."}</p>
  <div class="g2">${tr.traps.map((x,i)=>{const ch=S.traps[`${tr.id}|${i}`];const ans=ch!==undefined;
    return `<div class="card trap ${ch===x.a?"solved":""}" style="margin:0"><span class="tag">${esc(x.tag)}</span><h4>${esc(x.title)}</h4><pre>${esc(x.code)}</pre>
    <div style="font-weight:600;font-size:14px">${esc(x.q)}</div>
    ${x.opts.map((o,oi)=>`<button class="opt ${ans&&oi===x.a?"right":""} ${ans&&oi===ch&&ch!==x.a?"wrong":""}" data-trap="${i}" data-o="${oi}">${esc(o)}</button>`).join("")}
    ${ans?`<div class="verdict">${ch===x.a?"✅ <b>Correct.</b>":"❌ <b>Not quite.</b>"} ${esc(x.why)}</div><pre class="fix">${esc(x.fix)}</pre>`:""}</div>`}).join("")}</div>
  ${tr.prompt?`<div class="card" style="margin-top:14px"><div class="h3">Master audit prompt (from the page)</div><p class="hint">Run it on every AI-written diff before merging. It's only a first pass: review the diff yourself too.</p><button class="btn" id="copyPrompt">Copy prompt</button><pre id="promptTxt">${esc(tr.prompt)}</pre></div>`:""}`;
}
function interview(tr){
  const L=["","Shaky","OK","Nailed it"];
  return `<p class="hint">Questions specific to this role. Answer out loud using your own project, then compare with the notes and rate yourself. A question counts as ready at "OK" or above.</p>
  ${tr.qa.map((q,i)=>{const v=S.conf[`${tr.id}|${i}`]||0;return `<div class="qa" id="qa${i}"><div class="qh"><span class="qnum">Q${i+1}</span><span class="qt">${esc(q[0])}</span><button class="btn sm ghost" data-reveal="${i}">Show answer notes</button></div>
  <div class="ans">What a strong answer covers: ${esc(q[1])}</div>
  <div class="qbar">My confidence: <span class="conf">${[1,2,3].map(n=>`<button class="${v>=n?"on":""}" data-q="${i}" data-n="${n}" title="${L[n]}">${n}</button>`).join("")}</span> <span>${v?L[v]:"Not practiced yet"}</span></div></div>`}).join("")}`;
}
function resources(tr){
  return `<p class="hint">Grouped by topic for this role. Tick a resource when you've worked through the parts you need. Links go to each project's homepage.</p>
  ${Object.entries(tr.res).map(([cat,keys])=>`<div class="rescat"><h5>${esc(cat)}</h5><div class="resgrid">${keys.map(k=>{const r=RES[k];if(!r)return"";const key=`r|${tr.id}|${k}`;
    return `<label class="res ${S.c[key]?"done":""}"><input type="checkbox" class="cb" data-k="${key}" ${S.c[key]?"checked":""}><div><a href="${r[1]}" target="_blank" rel="noopener">${esc(r[0])}</a><span class="rt">${r[2]}</span><p>${esc(r[3])}</p></div></label>`}).join("")}</div></div>`).join("")}`;
}
function notes(tr){
  return `<div class="card"><div class="h3">My notes for ${esc(tr.name)}</div><p class="hint">Use this for interview stories, bugs you caught, metrics and links to your repo. It saves as you type.</p>
  <textarea class="notes" id="notesTa" placeholder="e.g. Week 3: caught an IDOR in /api/resumes/:id. The fix added userId to the query, plus a test. Query count went from 41 to 3 after fixing an N+1…">${esc(S.notes[tr.id]||"")}</textarea></div>`;
}

/* ---------- track render ---------- */
let chart;
function renderTrack(){
  const tr=cur();setTheme(tr);const c=counts(tr);const sub=S.sub[tr.id]||"overview";
  $("#track").innerHTML=`<div class="banner fade" data-icon="${tr.icon}"><div>
    <div class="rep">${tr.old?`Replaces <s>${esc(tr.old)}</s> → 2027 target`:"Foundation · do this first"}</div>
    <h2>${tr.icon} ${esc(tr.name)}</h2><p>${esc(tr.blurb)}</p><span class="srcbadge">${esc(tr.src)}</span></div>
    <div class="ring" id="trackRing" style="--p:${pct(c.all)}"><div class="ring-in"><b id="trackPct">${pct(c.all)}%</b><span id="trackCnt">${c.all[0]}/${c.all[1]}</span></div></div></div>
  <nav class="subnav">${SECS.map(([k,l])=>`<button class="sn ${k===sub?"active":""}" data-sec="${k}">${l}${c[k]?` <span class="cnt" data-cnt="${k}">${c[k][0]}/${c[k][1]}</span>`:""}</button>`).join("")}</nav>
  <section class="section fade" id="sec">${({overview,roadmap,weekly,traps,interview,resources,notes})[sub](tr,c)}</section>`;
  $$(".sn").forEach(b=>b.onclick=()=>{S.sub[tr.id]=b.dataset.sec;save();renderTrack();});
  bind(tr,sub);
  if(sub==="overview")drawRadar(tr,c);
}
function bind(tr,sub){
  $$("#sec .cb").forEach(cb=>cb.onchange=()=>{S.c[cb.dataset.k]=cb.checked;cb.closest(".task,.res").classList.toggle(cb.closest(".res")?"done":"checked",cb.checked);save();refresh(tr);});
  $$("#sec .node").forEach(n=>n.onclick=()=>{S.sub[tr.id]="roadmap";save();renderTrack();const d=$("#ph"+n.dataset.goto);if(d){d.open=true;d.scrollIntoView({behavior:"smooth",block:"center"});}});
  const ex=$("#expandAll");if(ex)ex.onclick=()=>$$("details.phase").forEach(d=>d.open=true);
  const md=$("#copyMd");if(md)md.onclick=()=>copy(`# ${tr.name}\n\n`+tr.phases.map((p,pi)=>`## ${pi+1}. ${p.n}\n`+p.tasks.map((t,i)=>`- [${S.c[`s|${tr.id}|${pi}|${i}`]?"x":" "}] ${t[0]}`).join("\n")+`\n_Output: ${p.out}_\n`).join("\n"),md);
  const sd=$("#startDate");if(sd)sd.onchange=()=>{S.start[tr.id]=sd.value;save();renderTrack();};
  $$("#sec .opt").forEach(b=>b.onclick=()=>{S.traps[`${tr.id}|${b.dataset.trap}`]=+b.dataset.o;save();renderTrack();header();});
  const cp=$("#copyPrompt");if(cp)cp.onclick=()=>copy(tr.prompt,cp);
  $$("[data-reveal]").forEach(b=>b.onclick=()=>{const q=$("#qa"+b.dataset.reveal);q.classList.toggle("open");b.textContent=q.classList.contains("open")?"Hide notes":"Show answer notes";});
  $$(".conf button").forEach(b=>b.onclick=()=>{const k=`${tr.id}|${b.dataset.q}`;S.conf[k]=S.conf[k]===+b.dataset.n?0:+b.dataset.n;save();const open=$$(".qa.open").map(x=>x.id);renderTrack();header();open.forEach(id=>$("#"+id).classList.add("open"));});
  const ta=$("#notesTa");if(ta){let tm;ta.oninput=()=>{clearTimeout(tm);tm=setTimeout(()=>{S.notes[tr.id]=ta.value;save();},400);};}
}
function refresh(tr){
  const c=counts(tr);
  $("#trackRing").style.setProperty("--p",pct(c.all));$("#trackPct").textContent=pct(c.all)+"%";$("#trackCnt").textContent=`${c.all[0]}/${c.all[1]}`;
  $$("[data-cnt]").forEach(e=>{const k=e.dataset.cnt;e.textContent=`${c[k][0]}/${c[k][1]}`;});
  tr.phases.forEach((p,pi)=>{const el=$("#ph"+pi);if(!el)return;const d=p.tasks.filter((_,i)=>S.c[`s|${tr.id}|${pi}|${i}`]).length;
    el.querySelector(".bar i").style.width=d/p.tasks.length*100+"%";el.querySelector(".phc").textContent=`${d}/${p.tasks.length}`;el.classList.toggle("done",d===p.tasks.length);});
  const path=$("#sec .path");if(path)path.outerHTML=pathHTML(tr);
  $$("#sec .node").forEach(n=>n.onclick=()=>{const d=$("#ph"+n.dataset.goto);if(d){d.open=true;d.scrollIntoView({behavior:"smooth",block:"center"});}});
  if((S.sub[tr.id]||"overview")==="weekly"){const now=weekNow(tr);
    $$(".week").forEach((w,wi)=>{const d=tr.weeks[wi].todos.filter((_,i)=>S.c[`w|${tr.id}|${wi}|${i}`]).length;w.querySelector(".wkc").textContent=`${d}/4`;});
    $$(".timeline div").forEach((t,wi)=>{const d=tr.weeks[wi].todos.filter((_,i)=>S.c[`w|${tr.id}|${wi}|${i}`]).length;const pc=d/tr.weeks[wi].todos.length*100;t.querySelector("i").style.width=pc+"%";t.classList.toggle("full",pc===100);});}
  header();
}
function drawRadar(tr,c){
  if(chart){chart.destroy();chart=null;}
  if(!window.Chart)return;
  const el=$("#radar");
  chart=new Chart(el,{type:"radar",data:{labels:["Roadmap","Weekly","Traps","Interview","Resources"],
    datasets:[{data:["roadmap","weekly","traps","interview","resources"].map(k=>pct(c[k])),backgroundColor:tr.color+"33",borderColor:tr.color,pointBackgroundColor:tr.color,borderWidth:2}]},
    options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{r:{min:0,max:100,ticks:{stepSize:25,display:false},grid:{color:"#e4dccb"},angleLines:{color:"#e4dccb"},pointLabels:{font:{size:12,weight:"600"},color:"#1d1b17"}}}}});
  new ResizeObserver(()=>chart&&chart.resize()).observe(el.parentElement);
}
function copy(text,btn){navigator.clipboard.writeText(text).then(()=>{const o=btn.textContent;btn.textContent="Copied ✓";setTimeout(()=>btn.textContent=o,1400);});}

/* ---------- backup ---------- */
function openBackup(){const p=$("#backupPanel");p.hidden=false;$("#backupTa").value=JSON.stringify(S);$("#bkStat").textContent="";p.scrollIntoView({behavior:"smooth",block:"center"});}
$("#exportBtn").onclick=()=>{
  try{const blob=new Blob([JSON.stringify(S,null,2)],{type:"application/json"});const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);a.download=`ai-roadmap-progress-${new Date().toISOString().slice(0,10)}.json`;document.body.appendChild(a);a.click();a.remove();}catch(e){}
  openBackup(); // always show the copy/paste fallback
};
$("#bkCopy").onclick=()=>{const ta=$("#backupTa");ta.value=JSON.stringify(S);ta.focus();ta.select();
  const ok=()=>{$("#bkStat").textContent="Copied ✓ Now paste it somewhere safe.";$("#bkStat").className="cloudstat ok";};
  const manual=()=>{let done=false;try{done=document.execCommand("copy");}catch(e){}
    if(done)ok();else{$("#bkStat").textContent="Text selected. Press Ctrl+C to copy.";$("#bkStat").className="cloudstat busy";}};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(ta.value).then(ok,manual);else manual();};
$("#bkLoad").onclick=()=>{try{const d=JSON.parse($("#backupTa").value.trim());if(!d||!d.c)throw 0;
  if(!confirm("Replace this browser's progress with the pasted backup?"))return;
  S=Object.assign({c:{},traps:{},conf:{},notes:{},start:{},sub:{}},d);save();header();renderTrack();
  $("#bkStat").textContent="Progress restored ✓";$("#bkStat").className="cloudstat ok";}
  catch(e){$("#bkStat").textContent="That isn't a valid backup code. Paste the whole code.";$("#bkStat").className="cloudstat err";}};
$("#bkClose").onclick=()=>{$("#backupPanel").hidden=true;};
$("#importFile").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!d.c)throw 0;S=Object.assign({c:{},traps:{},conf:{},notes:{},start:{},sub:{}},d);save();header();renderTrack();alert("Progress restored ✓");}catch(err){alert("That file isn't a valid backup.");}};r.readAsText(f);};

/* ---------- cloud sync (private GitHub Gist) ---------- */
const TK="ah_gh_token",GK="ah_gh_gist",FILE="ai-roadmap-progress.json",API="https://api.github.com";
let pushTimer=null,busy=false;
const tok=()=>localStorage.getItem(TK);
function cstat(msg,cls){const e=$("#cloudStat");e.textContent=msg;e.className="cloudstat "+(cls||"");}
function clog(msg){$("#cloudLog").textContent=msg;}
async function gh(path,opt={}){
  const r=await fetch(API+path,{...opt,headers:{Authorization:"Bearer "+tok(),Accept:"application/vnd.github+json","Content-Type":"application/json"}});
  if(r.status===401)throw new Error("GitHub rejected the token (401). Check that it's correct and has the 'gist' scope.");
  if(!r.ok)throw new Error("GitHub error "+r.status);
  return r.json();
}
async function findGist(){
  let id=localStorage.getItem(GK);if(id)return id;
  for(let page=1;page<=5;page++){const list=await gh(`/gists?per_page=100&page=${page}`);
    const g=list.find(x=>x.files&&x.files[FILE]);if(g){localStorage.setItem(GK,g.id);return g.id;}if(list.length<100)break;}
  return null;
}
async function readRemote(id){const g=await gh("/gists/"+id);const f=g.files[FILE];if(!f)return null;
  const txt=f.truncated?await (await fetch(f.raw_url)).text():f.content;return JSON.parse(txt);}
async function push(){
  if(!tok()||busy)return;busy=true;cstat("☁ Syncing…","busy");
  try{const body={description:"2027 AI Roadmap Tracker progress",files:{[FILE]:{content:JSON.stringify(S)}}};
    let id=await findGist();
    if(id){await gh("/gists/"+id,{method:"PATCH",body:JSON.stringify(body)});}
    else{const g=await gh("/gists",{method:"POST",body:JSON.stringify({...body,public:false})});localStorage.setItem(GK,g.id);}
    cstat("☁ Synced "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),"ok");clog("");
  }catch(e){fail(e);}finally{busy=false;}
}
async function pull(force){
  if(!tok())return;cstat("☁ Checking cloud…","busy");
  try{const id=await findGist();
    if(!id){clog("No saved progress on GitHub yet. Uploading this browser's progress.");return push();}
    const R=await readRemote(id);
    if(R&&R.c&&(force||(R.updated||0)>(S.updated||0))){S=Object.assign({c:{},traps:{},conf:{},notes:{},start:{},sub:{}},R);save(true);header();renderTrack();
      cstat("☁ Loaded from cloud","ok");clog("Loaded your saved progress from GitHub.");}
    else if((S.updated||0)>((R&&R.updated)||0)){await push();}
    else cstat("☁ Up to date","ok");
  }catch(e){fail(e);}
}
function fail(e){
  const blocked=e instanceof TypeError;
  cstat("☁ Sync failed","err");
  clog(blocked?"Couldn't reach GitHub from this page. The preview may block outside connections. Your progress is still saved locally. Download the tracker and open it from your computer or GitHub Pages to use cloud sync.":e.message);
}
window.cloudSchedule=()=>{if(!tok())return;cstat("☁ Changes pending…","busy");clearTimeout(pushTimer);pushTimer=setTimeout(push,2500);};
$("#cloudBtn").onclick=()=>{const p=$("#cloudPanel");p.hidden=!p.hidden;};
$("#ghConnect").onclick=async()=>{const v=$("#ghToken").value.trim();if(!v){clog("Paste a token first.");return;}
  localStorage.setItem(TK,v);localStorage.removeItem(GK);$("#ghToken").value="";clog("Connecting…");
  try{const u=await gh("/user");clog("Connected as "+u.login+".");await pull(false);}catch(e){localStorage.removeItem(TK);fail(e);}};
$("#ghPull").onclick=()=>{if(!tok())return clog("Connect first.");if(confirm("Replace this browser's progress with the copy saved on GitHub?"))pull(true);};
$("#ghPush").onclick=()=>{if(!tok())return clog("Connect first.");push();};
$("#ghDisconnect").onclick=()=>{localStorage.removeItem(TK);localStorage.removeItem(GK);cstat("");clog("Disconnected. Your Gist stays on GitHub; local progress is kept.");};
window.addEventListener("beforeunload",()=>{if(pushTimer&&tok()){clearTimeout(pushTimer);push();}});

/* ---------- hidden settings: open with #settings in the URL or Ctrl+Shift+S ---------- */
function setAdmin(on){document.body.classList.toggle("admin",on);if(!on){$("#cloudPanel").hidden=true;$("#backupPanel").hidden=true;}}
setAdmin(location.hash==="#settings");
window.addEventListener("hashchange",()=>setAdmin(location.hash==="#settings"));
window.addEventListener("keydown",e=>{if(e.ctrlKey&&e.shiftKey&&(e.key==="S"||e.key==="s")){e.preventDefault();setAdmin(!document.body.classList.contains("admin"));}});

header();renderTrack();
if(tok())pull(false);else cstat("");
})();
