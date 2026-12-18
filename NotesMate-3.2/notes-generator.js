export function mountNotes(root,session,live){
  if(!session)return;
  root.classList.add("n6");
  root.innerHTML=`
  <form class="n6form">
    <div class="n6eyebrow">STUDY NOTES &nbsp; / &nbsp; 02 PAGES</div>
    <p>Understand the topic, revise key points and practise three exam questions.</p>
    <div class="n6fields">
      <label>Subject<input name="subject" required maxlength="80" placeholder="e.g. Cell Biology"></label>
      <label>Topic<input name="topic" required maxlength="140" placeholder="e.g. Mitosis"></label>
    </div>
    <small>Use academic topics only. Notes are shared across students. Leave out personal details.</small>
    <div class="n6row"><span class="n6quota"></span><button class="n6primary" type="submit" disabled>✦ Generate Notes</button></div>
    <div role="status"></div>
  </form>
  <div class="n6row"><h3>My Notes</h3><small>Auto-saved · Free to reopen</small></div>
  <div class="n6list"></div><button class="n6more" hidden>Load more</button>`;
  const find=s=>root.querySelector(s),form=find("form"),submit=find(".n6primary"),
    status=find("[role=status]"),quota=find(".n6quota"),list=find(".n6list"),more=find(".n6more");
  const alive=()=>root.isConnected&&live();
  const make=(parent,tag,text="",cls="")=>{
    const e=document.createElement(tag);
    e.className=cls;
    String(text).split("**").forEach((part,i)=>{
      if(i%2){const b=document.createElement("strong");b.textContent=part;e.append(b)}
      else e.append(document.createTextNode(part));
    });
    parent.append(e);return e;
  };
  function read(note){
    if(!alive())return;
    const dialog=make(root,"dialog","","n6reader");
    dialog.setAttribute("aria-label","Study notes");
    const top=make(dialog,"div","","n6top");
    const back=make(top,"button","← Page 1"),counter=make(top,"b"),next=make(top,"button","Page 2 →"),close=make(top,"button","✕");
    close.setAttribute("aria-label","Close notes");
    close.onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    const sheet=make(dialog,"article");
    const n=note.content;
    function page(i){
      sheet.replaceChildren();counter.textContent=i+" / 2";
      back.disabled=i===1;next.disabled=i===2;
      make(sheet,"div","N.   NotesMate   /   "+note.subject,"n6eyebrow");
      make(sheet,"h1",note.topic);
      make(sheet,"small",i===1?"01   /   Concept guide":"02   /   Exam preparation");
      const section=(title,body,cls="")=>{
        const box=make(sheet,"section","",cls);
        make(box,"h3",title);
        if(Array.isArray(body)){
          const ul=make(box,"ul");body.forEach(v=>make(ul,"li",v));
        }else make(box,"p",body);
      };
      if(i===1){
        section("Definition",n.definition,"purple");
        section("Introduction",n.introduction);
        section("Core concepts",n.concepts);
        section("How it works",n.explanation);
        const wrap=make(sheet,"div","","n6table"),table=make(wrap,"table");
        n.table.forEach((row,j)=>{
          const tr=make(table,"tr");row.forEach(value=>make(tr,j?"td":"th",value));
        });
        section("Remember this",n.remember,"gold");
      }else{
        section("A closer look",n.deeper);
        section("Why it matters",n.applications);
        section("Examples",n.examples,"mint");
        section("Visual guide",n.visual);
        section("Common mistake",n.mistake,"gold");
        section("Quick revision",n.revision,"purple");
        const box=make(sheet,"section","","exam");
        make(box,"h3","3 important exam questions");
        n.questions.forEach((q,j)=>{
          make(box,"b","Q"+(j+1)+"   ·   "+[2,5,10][j]+" MARKS");
          make(box,"p",q);
        });
      }
      make(sheet,"footer","NotesMate    •    AI-generated study aid    /    0"+i+" of 02");
      dialog.scrollTop=0;
    }
    back.onclick=()=>page(1);next.onclick=()=>page(2);
    page(1);dialog.showModal();
  }
  let busy=false,usage,before;
  function state(){
    submit.disabled=busy||!usage;
    submit.textContent=busy?"Preparing…":"✦ Generate Notes";
    form.classList.toggle("waiting",busy);
    if(usage)quota.textContent=usage.daily?
      (usage.daily-usage.d)+" / "+usage.daily+" today · "+(usage.monthly-usage.m)+" / "+usage.monthly+" this month left":
      "Notes generation requires a plan";
  }
  async function open(id){
    status.textContent="Opening…";
    try{
      const r=await session.request("notesOpen",{id});
      if(alive()){status.textContent="";read(r.note)}
    }catch(e){if(alive())status.textContent=e.message}
  }
  async function load(append=false){
    more.disabled=true;
    try{
      const r=await session.request("notesList",append?{before}:{});
      if(!alive())return;
      usage=r.usage;
      if(!append)list.replaceChildren();
      for(const info of r.items){
        const b=make(list,"button");
        make(b,"small",info.subject);make(b,"strong",info.topic);make(b,"span","Read notes →");
        b.onclick=()=>open(info.id);
        before=info.at;
      }
      if(!list.children.length)make(list,"p","Your first set of notes will appear here.");
      more.hidden=!r.more;more.textContent="Load more";
    }catch(e){
      status.textContent=e.message;more.hidden=false;more.textContent="Retry";
    }finally{more.disabled=false;state()}
  }
  more.onclick=()=>load(!!list.querySelector("button"));
  form.onsubmit=async e=>{
    e.preventDefault();
    if(busy||!usage)return;
    const fields=Object.fromEntries(new FormData(form));
    if(!fields.subject.trim()||!fields.topic.trim()){status.textContent="Enter a subject and topic.";return}
    busy=true;state();status.textContent="Checking saved notes and preparing both pages…";
    try{
      const r=await session.request("notesGenerate",fields);
      if(!alive())return;
      usage=r.usage;status.textContent="Saved to My Notes.";
      read(r.note);await load();
    }catch(e){if(alive())status.textContent=e.message}
    finally{busy=false;state()}
  };
  load();
}
