(() => {
  const cfg = window.BOOKS_CONFIG || {};
  const configured = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_URL.includes("PASTE_") && !cfg.SUPABASE_ANON_KEY.includes("PASTE_");
  const sb = configured && window.supabase ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  const $ = id => document.getElementById(id);
  let books = [], lang = "hi", currentAdmin = null, settings = {};
  $("year").textContent = new Date().getFullYear();

  const words = {
    hi:{all:"सभी भाषाएँ",search:"किताब, लेखक या विषय खोजें...",loading:"लाइब्रेरी लोड हो रही है...",none:"अभी कोई किताब उपलब्ध नहीं है।",books:"किताबें"},
    en:{all:"All languages",search:"Search title, author or subject...",loading:"Loading library...",none:"No books are available yet.",books:"Books"}
  };
  function setLanguage(next){
    lang=next; document.documentElement.lang=next;
    document.querySelectorAll("[data-en][data-hi]").forEach(el=>el.textContent=el.dataset[next]);
    $("langToggle").textContent=next==="hi"?"EN":"हिन्दी";
    $("searchInput").placeholder=words[next].search;
    $("languageFilter").options[0].textContent=words[next].all;
    renderBooks();
  }
  $("langToggle").addEventListener("click",()=>setLanguage(lang==="hi"?"en":"hi"));
  $("adminOpen").addEventListener("click",()=>{$("adminModal").hidden=false;showLogin();});
  $("adminClose").addEventListener("click",()=>$("adminModal").hidden=true);
  $("adminModal").addEventListener("click",e=>{if(e.target===$("adminModal"))$("adminModal").hidden=true;});

  function showLogin(){
    $("loginPanel").hidden=false;$("dashboardPanel").hidden=true;
    $("loginMessage").textContent=sb?"":"पहले config.js में Supabase URL और anon key जोड़ें।";
  }
  function showDashboard(){
    $("loginPanel").hidden=true;$("dashboardPanel").hidden=false;
    loadAdminBooks();loadSettings();
  }
  $("loginForm").addEventListener("submit",async e=>{
    e.preventDefault(); if(!sb)return;
    $("loginMessage").textContent="जाँच हो रही है...";
    const {data,error}=await sb.auth.signInWithPassword({email:$("adminEmail").value.trim(),password:$("adminPassword").value});
    if(error){$("loginMessage").textContent=error.message;return;}
    const {data:admin,error:adminErr}=await sb.from("admins").select("user_id").eq("user_id",data.user.id).maybeSingle();
    if(adminErr||!admin){await sb.auth.signOut();$("loginMessage").textContent="इस खाते को Admin अनुमति नहीं है।";return;}
    currentAdmin=data.user;showDashboard();
  });
  $("logoutBtn").addEventListener("click",async()=>{if(sb)await sb.auth.signOut();currentAdmin=null;showLogin();});
  if(sb) sb.auth.getSession().then(async({data})=>{
    if(data.session){const {data:adm}=await sb.from("admins").select("user_id").eq("user_id",data.session.user.id).maybeSingle();if(adm){currentAdmin=data.session.user;showDashboard();}}
  });

  document.querySelectorAll(".tab").forEach(btn=>btn.addEventListener("click",()=>{
    document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b===btn));
    document.querySelectorAll(".tab-panel").forEach(p=>p.hidden=p.id!==btn.dataset.tab);
  }));

  async function loadBooks(){
    if(!sb){$("bookGrid").innerHTML='<div class="empty-state">Backend जोड़ने के लिए README-HI.txt में दिए गए Supabase setup को पूरा करें।</div>';return;}
    const {data,error}=await sb.from("books").select("*").eq("published",true).order("created_at",{ascending:false});
    if(error){$("bookGrid").innerHTML=`<div class="empty-state">डेटा लोड नहीं हुआ: ${escapeHtml(error.message)}</div>`;return;}
    books=data||[];populateCategories();renderBooks();
  }
  function populateCategories(){
    const sel=$("categoryFilter"), old=sel.value;
    const cats=[...new Set(books.map(b=>b.category).filter(Boolean))].sort();
    sel.innerHTML='<option value="">सभी श्रेणियाँ</option>'+cats.map(c=>`<option>${escapeHtml(c)}</option>`).join("");
    sel.value=old;
  }
  function escapeHtml(v=""){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function renderBooks(){
    const q=$("searchInput").value.toLowerCase().trim(), l=$("languageFilter").value, c=$("categoryFilter").value;
    const filtered=books.filter(b=>(!q||[b.title,b.author,b.subject,b.category,b.description].join(" ").toLowerCase().includes(q))&&(!l||b.language===l)&&(!c||b.category===c));
    $("bookCount").textContent=`${filtered.length} ${words[lang].books}`;
    $("bookGrid").innerHTML=filtered.length?filtered.map(b=>`<article class="book-card"><div class="cover">${b.cover_url?`<img src="${escapeHtml(b.cover_url)}" alt="">`:"BOOKS"}</div><div class="book-info"><h3>${escapeHtml(b.title)}</h3><p>${escapeHtml(b.author||"लेखक उपलब्ध नहीं")}</p><p>${escapeHtml(b.subject||b.description||"")}</p><span class="pill">${escapeHtml(b.language||"")}</span><span class="pill">${escapeHtml(b.category||"General")}</span><br>${b.pdf_path?`<button class="read-link" data-pdf="${escapeHtml(b.pdf_path)}">Read PDF</button>`:b.source_url?`<a class="read-link" href="${escapeHtml(b.source_url)}" target="_blank" rel="noopener">Open source</a>`:""}</div></article>`).join(""):`<div class="empty-state">${words[lang].none}</div>`;
    $("bookGrid").querySelectorAll("[data-pdf]").forEach(btn=>btn.addEventListener("click",()=>openPdf(btn.dataset.pdf)));
  }
  async function openPdf(path){
    if(!sb)return;
    const {data,error}=await sb.storage.from("book-pdfs").createSignedUrl(path,3600);
    if(error){alert("PDF नहीं खुली: "+error.message);return;}
    window.open(data.signedUrl,"_blank","noopener");
  }
  $("searchInput").addEventListener("input",renderBooks);
  $("languageFilter").addEventListener("change",renderBooks);
  $("categoryFilter").addEventListener("change",renderBooks);

  async function loadAdminBooks(){
    if(!sb)return;
    const {data,error}=await sb.from("books").select("*").order("created_at",{ascending:false});
    $("adminBookList").innerHTML=error?`<p class="muted">${escapeHtml(error.message)}</p>`:(data||[]).map(b=>`<div class="admin-book-row"><span><b>${escapeHtml(b.title)}</b><br><small>${b.published?"Published":"Hidden"}</small></span><span class="row-actions"><button class="small-btn" data-edit="${b.id}">Edit</button><button class="small-btn" data-toggle="${b.id}" data-published="${b.published}">${b.published?"Hide":"Publish"}</button><button class="small-btn" data-delete="${b.id}">Delete</button></span></div>`).join("")||'<p class="muted">अभी कोई किताब नहीं जोड़ी गई।</p>';
    $("adminBookList").querySelectorAll("[data-edit]").forEach(x=>x.onclick=()=>editBook((data||[]).find(b=>b.id===x.dataset.edit)));
    $("adminBookList").querySelectorAll("[data-toggle]").forEach(x=>x.onclick=()=>toggleBook(x.dataset.toggle,x.dataset.published==="true"));
    $("adminBookList").querySelectorAll("[data-delete]").forEach(x=>x.onclick=()=>deleteBook(x.dataset.delete));
  }
  function editBook(b){
    if(!b)return;
    $("editBookId").value=b.id;$("bookTitle").value=b.title||"";$("bookAuthor").value=b.author||"";
    $("bookLanguage").value=b.language||"Hindi";$("bookCategory").value=b.category||"";$("bookSubject").value=b.subject||"";
    $("bookDescription").value=b.description||"";$("bookSource").value=b.source_url||"";$("bookLicense").value=b.license_info||"";
    $("bookCover").value=b.cover_url||"";$("bookFormTitle").textContent="Edit book";$("cancelEdit").hidden=false;
    document.querySelector('[data-tab="booksTab"]').click();$("bookFormTitle").scrollIntoView({behavior:"smooth"});
  }
  function resetBookForm(){$("bookForm").reset();$("editBookId").value="";$("bookFormTitle").textContent="Add a book";$("cancelEdit").hidden=true;}
  $("cancelEdit").onclick=resetBookForm;
  $("bookForm").addEventListener("submit",async e=>{
    e.preventDefault();if(!sb)return;
    const id=$("editBookId").value, file=$("bookPdf").files[0];let pdf_path=null;
    $("bookMessage").textContent="सेव हो रहा है...";
    if(file){
      if(file.type!=="application/pdf"||file.size>30*1024*1024){$("bookMessage").textContent="केवल PDF फ़ाइल, अधिकतम 30 MB।";return;}
      const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
      pdf_path=`${crypto.randomUUID()}-${safeName}`;
      const {error:upErr}=await sb.storage.from("book-pdfs").upload(pdf_path,file,{contentType:"application/pdf",upsert:false});
      if(upErr){$("bookMessage").textContent=upErr.message;return;}
    }
    const record={title:$("bookTitle").value.trim(),author:$("bookAuthor").value.trim(),language:$("bookLanguage").value,category:$("bookCategory").value.trim(),subject:$("bookSubject").value.trim(),description:$("bookDescription").value.trim(),source_url:$("bookSource").value.trim()||null,license_info:$("bookLicense").value.trim(),cover_url:$("bookCover").value.trim()||null,published:true};
    if(pdf_path)record.pdf_path=pdf_path;
    const result=id?await sb.from("books").update(record).eq("id",id):await sb.from("books").insert(record);
    if(result.error){$("bookMessage").textContent=result.error.message;return;}
    $("bookMessage").textContent="किताब सेव हो गई।";resetBookForm();await loadAdminBooks();await loadBooks();
  });
  async function toggleBook(id,published){const {error}=await sb.from("books").update({published:!published}).eq("id",id);if(error)alert(error.message);else{loadAdminBooks();loadBooks();}}
  async function deleteBook(id){if(!confirm("क्या इस किताब को हटाना है?"))return;const {error}=await sb.from("books").delete().eq("id",id);if(error)alert(error.message);else{loadAdminBooks();loadBooks();}}

  async function loadSettings(){
    if(!sb)return;const {data,error}=await sb.from("site_settings").select("settings").eq("id",1).maybeSingle();
    if(error)return;settings=data?.settings||{};
    $("settingName").value=settings.name||"BOOKS";$("settingTagline").value=settings.tagline||"Free Digital Library";$("settingContact").value=settings.contact||"संपर्क और सोशल लिंक जल्द उपलब्ध होंगे।";
    $("settingTelegram").value=settings.telegram||"";$("settingYoutube").value=settings.youtube||"";$("settingWhatsapp").value=settings.whatsapp||"";$("settingInstagram").value=settings.instagram||"";
    applySettings();
  }
  function applySettings(){
    $("siteName").textContent=settings.name||"BOOKS";$("footerName").textContent=settings.name||"BOOKS";$("siteTagline").textContent=settings.tagline||"Free Digital Library";$("contactText").textContent=settings.contact||"संपर्क और सोशल लिंक जल्द उपलब्ध होंगे।";
    const labels={telegram:"Telegram",youtube:"YouTube",whatsapp:"WhatsApp",instagram:"Instagram"};
    $("socialLinks").innerHTML=Object.keys(labels).filter(k=>settings[k]).map(k=>`<a href="${escapeHtml(settings[k])}" target="_blank" rel="noopener">${labels[k]}</a>`).join("");
  }
  $("settingsForm").addEventListener("submit",async e=>{
    e.preventDefault();if(!sb)return;
    const next={name:$("settingName").value.trim(),tagline:$("settingTagline").value.trim(),contact:$("settingContact").value.trim(),telegram:$("settingTelegram").value.trim(),youtube:$("settingYoutube").value.trim(),whatsapp:$("settingWhatsapp").value.trim(),instagram:$("settingInstagram").value.trim()};
    const {error}=await sb.from("site_settings").upsert({id:1,settings:next});
    $("settingsMessage").textContent=error?error.message:"Website settings सेव हो गईं।";
    if(!error){settings=next;applySettings();}
  });
  setLanguage("hi");loadBooks();
})();