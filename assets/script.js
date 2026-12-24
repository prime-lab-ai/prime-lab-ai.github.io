"use strict";

const byId=id=>document.getElementById(id);
function node(tag,parent,text,cls){
 const el=document.createElement(tag);
 if(text)el.textContent=text;
 if(cls)el.className=cls;
 parent.append(el);return el;
}
function theme(dark){
 document.documentElement.dataset.theme=dark?"dark":"light";
 const label=dark?"Switch to light mode":"Switch to dark mode";
 byId("theme").setAttribute("aria-label",label);byId("theme").title=label;
}
let dark=false;
try{dark=localStorage.getItem("prime-theme")==="dark"}catch{}
theme(dark);
byId("theme").onclick=()=>{
 dark=!dark;theme(dark);
 try{localStorage.setItem("prime-theme",dark?"dark":"light")}catch{}
};

// All paths are relative to the page so the site also works in a subdirectory.
const page = document.body.dataset.page;
const localFile = location.protocol === "file:";
const editMode = new URLSearchParams(location.search).get("edit") === "1";
const canEdit = localFile || editMode || ["localhost","127.0.0.1","[::1]"].includes(location.hostname);

// Support the old single-page site's bookmarks.
if (page === "home") {
  const routes = new Map([["#team","team.html"],["#people","team.html"],["#join","team.html#join"],
    ["#publications","publications.html"],["#projects","projects.html"]]);
  const redirect = () => { if (routes.has(location.hash)) location.replace(routes.get(location.hash)); };
  redirect();
  window.addEventListener("hashchange",redirect);
  const photo = byId("desktopPhoto").firstElementChild;
  const mobile = matchMedia("(max-width:730px)");
  function positionPhoto() {
    byId("desktopPhoto").hidden = mobile.matches;
    byId("mobilePhoto").hidden = !mobile.matches;
    byId(mobile.matches ? "mobilePhoto" : "desktopPhoto").append(photo);
  }
  mobile.addEventListener("change",positionPhoto);
  positionPhoto();
}
function link(parent,label,url) {
  const a = node("a",parent,label);
  if (/^(https?:\/\/|mailto:)/i.test(url)) a.href = url;
  return a;
}
function image(parent,path,alt,cls) {
  const img = node("img",parent,"",cls);
  img.alt = alt;
  img.loading = "lazy";
  img.src = path;
  img.onerror = () => img.remove();
}
function newsSection({items,visibleCount=4}) {
  byId("latest").replaceChildren();
  byId("past").replaceChildren();
  items.forEach((item,i) => {
    const li = node("li",byId(i < visibleCount ? "latest" : "past"));
    const date = new Date(item.date.slice(0,7)+"-01T00:00:00Z");
    node("time",li,date.toLocaleDateString("en-GB",{month:"short",year:"numeric",timeZone:"UTC"})).dateTime = item.date;
    const [before,after] = item.text.split("{link}");
    const text = node("span",li,before);
    if (after !== undefined) {
      link(text,item.linkText,item.url);
      text.append(after);
    }
  });
  const more = byId("more");
  more.hidden = items.length <= visibleCount;
  more.onclick = () => {
    const past = byId("past");
    past.hidden = !past.hidden;
    more.textContent = past.hidden ? "Show earlier news" : "Show less";
    more.setAttribute("aria-expanded",String(!past.hidden));
  };
}
function teamSection(data) {
  const {lead,join} = data;
  const intro = byId("lead");
  intro.replaceChildren();
  image(node("div",intro),lead.photo,lead.name,"portrait");
  const summary = node("div",intro);
  link(node("h3",summary),lead.name,lead.url);
  node("p",summary,lead.role);
  node("p",summary,lead.topic);
  link(summary,"Personal Website",lead.website);
  for (const group of ["current","alumni"]) {
    const list = byId(group);
    list.replaceChildren();
    for (const member of data[group]) {
      const row = node("div",list,"","member");
      const name = node("div",row,"","memberName");
      if (member.photo) image(name,member.photo,"");
      if (member.url) link(name,member.name,member.url);
      else node("strong",name,member.name);
      const position = node("div",row,"","position");
      node("span",position,member.role,"role");
      node("span",position,member.years,"years");
      const topic = node("span",row,member.topic,"topic");
      if (member.jointSupervisors?.length) {
        const names = new Intl.ListFormat("en-GB").format(member.jointSupervisors);
        node("span",topic,"Joint supervision with "+names,"supervision");
      }
    }
  }
  const target = byId("join");
  target.replaceChildren();
  node("h2",target,"Join us");
  const [before,after] = join.text.split("{email}");
  const para = node("p",target,before);
  link(para,join.email,"mailto:"+join.email);
  para.append(after || "");
  if (location.hash === "#join") target.scrollIntoView();
}
// Award details and the order of the entries are managed in data/projects.json.
function projectSection({funded, airr, hardware, equipment, contact}) {
  const number = value => value.toLocaleString("en-GB");
  const roles = {"PI":"Principal investigator", "Co-I":"Co-investigator"};
  const hours = airr.reduce((total,item) => total + item.gpuHours, 0);
  const devices = new Intl.ListFormat("en-GB").format(
    equipment.map(({count,model}) => number(count)+" "+model+(count===1?" GPU":" GPUs"))
  );
  byId("computeIntro").textContent = "UKRI’s AI Research Resource (AIRR) awarded "+number(hours)+
    " NVIDIA H200 GPU hours across "+airr.length+" projects led by Dr Anjan Dutta.";
  byId("hardwareInfo").textContent = "NVIDIA supplied "+devices+" across the following hardware grants.";

  function awardRows(id,items) {
    const list = byId(id);
    list.replaceChildren();
    for (const item of items) {
      const row = node("article",list,"","award");
      const detail = node("details",row);
      const summary = node("summary",detail);
      const body = node("span",summary,"","awardBody");
      const heading = node("span",body,"","awardTitle");
      if (item.code) {
        node("strong",heading,item.code);
        heading.append(" – ");
      }
      heading.append(item.title);
      const meta = node("span",body,"","awardMeta");
      node("span",meta,item.funder);
      if (item.role) node("span",meta,roles[item.role] || item.role);
      const value = node("span",summary,"","awardValue");
      if (item.amount != null) {
        const money = item.amount.toLocaleString("en-GB",{
          style:"currency",currency:item.currency,maximumFractionDigits:0
        });
        node("strong",value,money);
      } else if (item.gpuHours != null) {
        node("strong",value,number(item.gpuHours)+" GPU hours");
      } else {
        node("strong",value,"Hardware grant");
      }
      const date = item.period ? [item.periodLabel,item.period].filter(Boolean).join(" ") :
        (item.gpuHours != null ? "Dates to be confirmed" : "");
      if (date) node("span",value,date);
      const more = node("div",detail,"","awardDescription");
      node("p",more,item.description);
      if (item.lead) node("p",more,"Led by "+item.lead+".");
      if (item.url) link(more,item.linkText || "Project website",item.url);
    }
  }
  awardRows("fundedList",funded);
  awardRows("computeList",airr);
  awardRows("hardwareList",hardware);
  const info = byId("collaborations");
  info.replaceChildren();
  const para = node("p",info,contact.text);
  link(para,contact.name,"mailto:"+contact.email);
  para.append(".");
  if (location.hash==="#compute" || location.hash==="#funded") {
    byId(location.hash.slice(1)).scrollIntoView();
  }
}

// Both pages read the same catalogue. Selection order is independent of paper order.
function publicationSection(data) {
 const {papers,venues,selectedKeys=[]}=data;
 if(new Set(papers.map(p=>p.key)).size!==papers.length)throw new Error("Duplicate publication key");
  function publicationVenue(p){
   return (venues[p.venue] || p.venue)+(p.workshop?" ("+p.workshop+")":"");
  }
  function bibEntry(p){
   const venue=publicationVenue(p);
   const url=p.url || (p.arxiv ? "https://arxiv.org/abs/"+p.arxiv : "");
   return ["@"+(p.journal?"article":"inproceedings")+"{"+p.key+",",
     "  title = {{"+p.title.replaceAll("&","\\&")+"}},",
     "  author = {"+p.authors.replace("Silpa Vadakkeeveetil Sreelatha","Vadakkeeveetil Sreelatha, Silpa")+"},",
     "  "+(p.journal?"journal":"booktitle")+" = {"+venue+"},",
     ...(p.location?["  address = {"+p.location+"},"]:[]),
     ...(p.month?["  month = {"+p.month+"},"]:[]),
     ...(p.forthcoming?["  note = {Forthcoming},"]:[]),
     "  year = {"+p.year+"}"+(url?",":""),...(url?["  url = {"+url+"}"]:[]),"}"].join("\n");
  }
  function showPapers(container,list){
   container.replaceChildren();
   if(!list.length)node("p",container,"No papers found. Try a different author, title or year.");
   for(const p of list){
    const venue=publicationVenue(p);
    const url=p.url || (p.arxiv ? "https://arxiv.org/abs/"+p.arxiv : "");
    const article=node("article",container,"","paper");
    const badge=node("div",article,"","venue");
    node("span",badge,p.venue);node("time",badge,p.year);
    const body=node("div",article);
    if(p.forthcoming)node("div",body,"Forthcoming","paperStatus");
    link(node("h3",body),p.title,url);
    const authors=node("p",body,"","authors");
    const names=p.authors.split(" and ");
    names.forEach((name,i)=>{
     if(i)authors.append(i===names.length-1?" and ":", ");
     if(name==="Anjan Dutta")node("strong",authors,name);else authors.append(name);
     if(p.stars?.includes(i))node("sup",authors,"*");
    });
    const when=[p.month,p.year].filter(Boolean).join(" ");
    node("p",body,[venue,p.location,when].filter(Boolean).join(" · "),"source");
    if(p.details && container.id==="matches")node("p",body,p.details,"paperDetails");
    if(p.image)image(body,p.image,p.imageAlt || "","paperImage");
    const actions=node("div",body,"","actions");
    const toggle=node("button",actions,"BibTeX");
    toggle.setAttribute("aria-expanded","false");
    if(p.arxiv)node("a",actions,"PDF").href="https://arxiv.org/pdf/"+p.arxiv;
    if(url.startsWith("https://doi.org/"))node("a",actions,"DOI").href=url;
    if(url.startsWith("https://openreview.net/"))node("a",actions,"OpenReview").href=url;
    if(p.code && /^https?:\/\//i.test(p.code))node("a",actions,"Code").href=p.code;
    if(p.project && /^https?:\/\//i.test(p.project))node("a",actions,"Project").href=p.project;
    const panel=node("div",body,"","bib");
    panel.id=container.id+"-"+p.key;panel.hidden=true;
    toggle.setAttribute("aria-controls",panel.id);
    const bib=bibEntry(p);
    const pre=node("pre",panel,bib);
    const copy=node("button",panel,"Copy BibTeX","copy");
    copy.onclick=async()=>{
     try {await navigator.clipboard.writeText(bib);copy.textContent="Copied";}
     catch {const range=document.createRange();range.selectNodeContents(pre);const sel=getSelection();sel.removeAllRanges();sel.addRange(range);copy.textContent="Selected · press Ctrl/Cmd + C";}
     setTimeout(()=>copy.textContent="Copy BibTeX",2500);
    };
    toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute("aria-expanded",String(!panel.hidden));};
   }
  }
  const paperIndex=new Map(papers.map(p=>[p.key,p]));
  const initialKeys=[...new Set(selectedKeys)].filter(key=>paperIndex.has(key));
  let activeKeys=initialKeys.slice();
  let draft=activeKeys.slice();
  let selectedOnly=false;
  const selectedPapers=keys=>keys.map(key=>paperIndex.get(key));
  function searchable(text){
   return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  }
  function searchList(list,query){
   const terms=searchable(query).trim().split(/\s+/);
   return list.filter(p=>{
    const record=searchable([p.title,p.authors,p.year,p.venue,publicationVenue(p),p.location,p.details].join(" "));
    return terms.every(term=>/^\d{4}$/.test(term) ? String(p.year)===term : record.includes(term));
   });
  }

  function renderSelection(){
    byId("pubHeading").hidden=!activeKeys.length && !canEdit;
    byId("recent").hidden=!activeKeys.length;
    if(activeKeys.length)showPapers(byId("recent"),selectedPapers(activeKeys));
  }
  if (page==="publications") {
    const all=byId("allScope"), featured=byId("chosenScope"), search=byId("search");
    function filterPapers(){
      const list=selectedOnly?selectedPapers(activeKeys):papers;
      showPapers(byId("matches"),searchList(list,search.value));
      all.setAttribute("aria-pressed",String(!selectedOnly));
      featured.setAttribute("aria-pressed",String(selectedOnly));
    }
    all.textContent="All ("+papers.length+")";
    featured.textContent="Selected ("+activeKeys.length+")";
    featured.hidden=!activeKeys.length;
    all.onclick=()=>{selectedOnly=false;filterPapers();};
    featured.onclick=()=>{selectedOnly=true;filterPapers();};
    search.oninput=filterPapers;
    byId("choosePublications").hidden=!canEdit;
    filterPapers();
  } else {
    renderSelection();
    if(canEdit) setUpEditor();
  }
  function downloadFile(name,type,content){
   const anchor=document.createElement("a");
   const url=URL.createObjectURL(new Blob([content],{type:type+";charset=utf-8"}));
   anchor.href=url;anchor.download=name;
   document.body.append(anchor);anchor.click();anchor.remove();
   setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function setUpEditor(){
   const picker=byId("picker"),query=byId("findPaper"),candidates=byId("candidates"),chosen=byId("chosen");
   const status=byId("pickerStatus");
   function drawOptions(){
    const matches=searchList(papers,query.value);
    byId("candidateCount").textContent=matches.length+" of "+papers.length;
    candidates.replaceChildren();
    if(!matches.length)node("p",candidates,"No matches. Try a different name or title.");
    for(const p of matches){
     const label=node("label",candidates,"","pickRow");
     const check=node("input",label);
     check.type="checkbox";check.value=p.key;check.checked=draft.includes(p.key);
     const info=node("span",label);
     node("strong",info,p.title);
     node("small",info,p.venue+" · "+p.year+" · "+p.authors.split(" and ")[0]+" et al.");
     check.onchange=()=>{
      draft=draft.filter(key=>key!==p.key);
      if(check.checked)draft.push(p.key);
      drawOrder();
      if(check.checked)chosen.scrollTop=chosen.scrollHeight;
     };
    }
    candidates.scrollTop=0;
   }
   function drawOrder(){
    chosen.replaceChildren();
    byId("chosenHeading").textContent="Homepage order ("+draft.length+")";
    for(const id of ["previewPicks","saveData","saveBib"])byId(id).disabled=!draft.length;
    byId("restorePicks").disabled=JSON.stringify(draft)===JSON.stringify(initialKeys);
    status.textContent=draft.length?"Changes stay in this tab until you download the data.":"Select at least one paper.";
    if(!draft.length)node("p",chosen,"Tick a paper to add it here.");
    selectedPapers(draft).forEach((p,i)=>{
     const row=node("div",chosen,"","pickRow");
     row.setAttribute("role","listitem");
     node("span",row,String(i+1),"pickNumber");
     const info=node("div",row);
     node("strong",info,p.title);
     node("small",info,p.venue+" · "+p.year);
     const controls=node("div",info,"","orderControls");
     for(const [label,offset] of [["↑ Up",-1],["↓ Down",1],["Remove",0]]){
      const button=node("button",controls,label);
      button.setAttribute("aria-label",(offset===0?"Remove ":offset===-1?"Move up ":"Move down ")+p.title);
      const next=i+offset;
      button.disabled=next<0||next>=draft.length;
      button.onclick=()=>{
       if(offset)[draft[i],draft[next]]=[draft[next],draft[i]];
       else{
        draft.splice(i,1);
        for(const box of candidates.querySelectorAll("input"))if(box.value===p.key)box.checked=false;
       }
       drawOrder();
       const target=chosen.children[Math.min(next,draft.length-1)];
       if(!target){query.focus();return;}
       const buttons=target.querySelectorAll("button");
       const preferred=buttons[offset===-1?0:offset===1?1:2];
       (preferred.disabled?target.querySelector("button:enabled"):preferred).focus();
       status.textContent=offset?"Moved to position "+(next+1)+".":"Removed from the selection.";
      };
     }
    });
   }
   function openPicker(){
    query.value="";
    drawOptions();drawOrder();
    picker.showModal();query.focus();
   }
   byId("chooseHome").hidden=false;
   byId("chooseHome").onclick=openPicker;
   query.oninput=drawOptions;
   byId("restorePicks").onclick=()=>{draft=initialKeys.slice();drawOptions();drawOrder();};
   byId("closePicker").onclick=()=>picker.close();
   function applyDraft(){
    activeKeys=draft.slice();renderSelection();
    byId("previewNote").hidden=JSON.stringify(activeKeys)===JSON.stringify(initialKeys);
   }
   byId("previewPicks").onclick=()=>{
    applyDraft();picker.close();
    byId("pubHeading").scrollIntoView({block:"start"});
   };
   byId("saveBib").onclick=()=>{
    downloadFile("selected-publications.bib","text/plain",selectedPapers(draft).map(p=>bibEntry(p)).join("\n\n")+"\n");
    status.textContent="BibTeX download requested for "+draft.length+" papers.";
   };

   byId("saveData").onclick=()=>{
    const updated={...data,selectedKeys:draft.slice()};
    downloadFile("publications.json","application/json",JSON.stringify(updated,null,2)+"\n");
    applyDraft();
    status.textContent="Replace data/publications.json with the downloaded file to save your selection.";
   };
   if(editMode)openPicker();
  }
}

// Load only the data used on this page. File previews use an explicit file
// chooser because browsers normally prevent file URLs from fetching JSON.
const sources = {
  home: {news:newsSection,publications:publicationSection},
  publications: {publications:publicationSection},
  team: {team:teamSection},
  projects: {projects:projectSection}
}[page];

async function loadData() {
  const messages = byId("messages");
  const names = Object.keys(sources);
  if (localFile) {
    const panel = node("div",messages,"","localLoad");
    node("strong",panel,"Local preview");
    const files = names.map(name=>name+".json").join(" and ");
    const label = node("label",panel,"Select "+files+" from the data folder, or run a local web server to load all pages automatically.");
    label.style.display="block";
    const input = node("input",label);
    input.type="file"; input.multiple=true; input.accept=".json,application/json";
    const status = node("div",panel);
    const pending = new Set(names);
    input.onchange = async () => {
      status.textContent="";
      for (const file of input.files) {
        const name = file.name.replace(/\.json$/i,"");
        if (!pending.has(name)) continue;
        try {
          sources[name](JSON.parse(await file.text()));
          pending.delete(name);
        } catch (error) {
          status.textContent="Check the format of "+file.name+". ";
          console.error(error);
        }
      }
      if (pending.size) status.append("Still needed: "+[...pending].map(n=>n+".json").join(", "));
      else panel.remove();
      input.value="";
    };
    return;
  }
  await Promise.all(names.map(async name => {
    try {
      const response = await fetch("data/"+name+".json",{cache:"no-cache"});
      if (!response.ok) throw new Error("HTTP "+response.status);
      sources[name](await response.json());
    } catch (error) {
      console.error(name,error);
      node("p",messages,"Unable to display "+name+". Please check data/"+name+".json and reload the page.","dataMessage");
    }
  }));
}
loadData();
