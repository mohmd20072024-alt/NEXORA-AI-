const inTools = location.pathname.endsWith('/tools/tool.html');
const root = inTools ? '../' : '';

const state = {tools:[],categories:[],translations:{},lang:localStorage.getItem('nexora-lang') || 'en'};

async function loadData(){
  const [tools,categories,translations]=await Promise.all([
    fetch(root+'data/tools.json').then(r=>{if(!r.ok)throw new Error('Tools data could not be loaded');return r.json()}),
    fetch(root+'data/categories.json').then(r=>r.json()),
    fetch(root+'data/translations.json').then(r=>r.json())
  ]);
  state.tools=tools;state.categories=categories;state.translations=translations;
}

function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function storage(key,fallback=[]){try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}}
function saveStorage(key,value){localStorage.setItem(key,JSON.stringify(value))}
function toast(message){const el=document.createElement('div');el.className='toast';el.textContent=message;document.body.appendChild(el);setTimeout(()=>el.remove(),2200)}
function profileUrl(id){return `${root}tools/tool.html?id=${encodeURIComponent(id)}`}
function t(key){return state.translations[state.lang]?.[key]||state.translations.en?.[key]||key}

function renderHeader(){
  const page=document.body.dataset.page;
  const nav=[['home','index.html','Home'],['explore','explore.html','Explore'],['categories','categories.html','Categories'],['compare','compare.html','Compare'],['finder','finder.html','Finder'],['favorites','favorites.html','Favorites']];
  const header=document.querySelector('#site-header');
  header.innerHTML=`<header class="site-header"><div class="shell nav-wrap">
  <a class="brand" href="${root}index.html"><span class="brand-mark">NX</span><span>NEXORA <em>AI</em></span></a>
  <nav class="nav-links">${nav.map(([key,href,label])=>`<a class="${page===key?'active':''}" href="${root}${href}" data-i18n-nav="${key}">${label}</a>`).join('')}</nav>
  <div class="nav-actions"><button class="lang-button" id="lang-toggle" aria-label="Change language">${state.lang==='en'?'ع':'EN'}</button><a class="icon-button" href="${root}favorites.html" title="Favorites">♡</a><button class="icon-button menu-button" id="menu-toggle" aria-expanded="false">☰</button></div>
  <nav class="mobile-menu" id="mobile-menu">${nav.map(([key,href,label])=>`<a href="${root}${href}">${label}</a>`).join('')}<a href="${root}about.html">About</a><a href="${root}contact.html">Feedback</a></nav>
  </div></header>`;
  document.querySelector('#menu-toggle')?.addEventListener('click',()=>{const menu=document.querySelector('#mobile-menu');menu.classList.toggle('open');document.querySelector('#menu-toggle').setAttribute('aria-expanded',menu.classList.contains('open'))});
  document.querySelector('#lang-toggle')?.addEventListener('click',()=>setLanguage(state.lang==='en'?'ar':'en'));
}

function renderFooter(){
  const footer=document.querySelector('#site-footer');
  if(!footer)return;
  footer.innerHTML=`<footer class="site-footer"><div class="shell"><div class="footer-grid">
  <div><a class="brand" href="${root}index.html"><span class="brand-mark">NX</span><span>NEXORA <em>AI</em></span></a><p>Discover Intelligence. Explore Beyond Limits.</p></div>
  <div><h4>Platform</h4><a href="${root}explore.html">Explore Tools</a><a href="${root}categories.html">Categories</a><a href="${root}finder.html">Smart Finder</a></div>
  <div><h4>Collection</h4><a href="${root}favorites.html">Favorites</a><a href="${root}recently-viewed.html">Recently Viewed</a><a href="${root}compare.html">Compare</a></div>
  <div><h4>NEXORA</h4><a href="${root}about.html">About</a><a href="${root}contact.html">Feedback</a></div>
  </div><div class="footer-bottom"><span>© ${new Date().getFullYear()} NEXORA AI</span><span>Frontend-only knowledge platform</span></div></div></footer>`;
}

function setLanguage(lang){
  state.lang=lang;localStorage.setItem('nexora-lang',lang);
  document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el=>{const value=t(el.dataset.i18n);if(value)el.textContent=value});
  renderHeader();
}

function card(tool){
  const favorites=storage('nexora-favorites');
  const compare=storage('nexora-compare');
  const isFav=favorites.includes(tool.id),isCompared=compare.includes(tool.id);
  return `<article class="tool-card" style="--tool-color:${tool.color||'#8657ff'}">
  <div class="tool-card-head"><div class="tool-logo">${esc(tool.name.slice(0,2).toUpperCase())}</div><div class="card-actions"><button class="favorite-btn ${isFav?'active':''}" data-id="${tool.id}" title="Favorite" aria-label="Toggle favorite">${isFav?'♥':'♡'}</button><button class="compare-btn ${isCompared?'active':''}" data-id="${tool.id}" title="Add to comparison" aria-label="Toggle comparison">⇄</button></div></div>
  <h3>${esc(tool.name)}</h3><p>${esc(tool.description)}</p><div class="card-meta"><span class="tag pricing">${esc(tool.pricing)}</span><span class="tag">${esc(categoryName(tool.category))}</span></div><div class="card-bottom"><span class="tag">Score ${tool.score ?? 'N/E'}</span><a href="${profileUrl(tool.id)}">View details →</a></div></article>`;
}
function categoryName(id){return state.categories.find(c=>c.id===id)?.name||id}

function bindCards(rootEl=document){
  rootEl.querySelectorAll('.favorite-btn').forEach(btn=>btn.addEventListener('click',()=>{
    const fav=storage('nexora-favorites');const i=fav.indexOf(btn.dataset.id);
    i>=0?fav.splice(i,1):fav.push(btn.dataset.id);saveStorage('nexora-favorites',fav);toast(i>=0?'Removed from favorites':'Added to favorites');
    btn.classList.toggle('active',i<0);btn.textContent=i<0?'♥':'♡';renderContextPage();
  }));
  rootEl.querySelectorAll('.compare-btn').forEach(btn=>btn.addEventListener('click',()=>{
    const list=storage('nexora-compare');const i=list.indexOf(btn.dataset.id);
    i>=0?list.splice(i,1):list.push(btn.dataset.id);
    if(list.length>4){list.shift();toast('Maximum 4 tools can be compared')}
    else if(i<0)toast('Added to comparison');
    saveStorage('nexora-compare',list);btn.classList.toggle('active',i<0);renderContextPage();
  }));
}

function renderHome(){
  const featured=state.tools.filter(t=>t.featured).slice(0,6);
  document.querySelector('#featured-tools')&&(document.querySelector('#featured-tools').innerHTML=featured.map(card).join(''));
  const cats=document.querySelector('#home-categories');
  if(cats)cats.innerHTML=state.categories.slice(0,6).map(c=>`<a class="category-card" href="${root}explore.html?category=${c.id}"><div class="category-icon">${c.icon}</div><h3>${esc(c.name)}</h3><p>${esc(c.description)}</p><span>${state.tools.filter(t=>t.category===c.id||t.secondary?.includes(c.id)).length} tools</span></a>`).join('');
  const stats=document.querySelector('#platform-stats');
  if(stats)stats.innerHTML=`<div class="stat-item"><b>${state.tools.length}</b><span>AI Tools</span></div><div class="stat-item"><b>${state.categories.length}</b><span>Categories</span></div><div class="stat-item"><b>10</b><span>Evaluation Dimensions</span></div><div class="stat-item"><b>2</b><span>Languages</span></div>`;
  document.querySelector('#global-search')?.addEventListener('submit',e=>{e.preventDefault();const q=document.querySelector('#global-search-input').value.trim();location.href=`${root}explore.html${q?'?q='+encodeURIComponent(q):''}`});
  bindCards(document);
  document.querySelector('#featured-tools')?.querySelectorAll('article').forEach(el=>el.classList.add('reveal'));
}

function renderExplore(){
  const grid=document.querySelector('#explore-grid');if(!grid)return;
  const catSelect=document.querySelector('#filter-category');
  catSelect.innerHTML='<option value="">All categories</option>'+state.categories.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
  const params=new URLSearchParams(location.search);
  catSelect.value=params.get('category')||'';document.querySelector('#library-search').value=params.get('q')||'';
  function update(){
    const q=document.querySelector('#library-search').value.trim().toLowerCase();
    const cat=catSelect.value,pricing=document.querySelector('#filter-pricing').value,platform=document.querySelector('#filter-platform').value,sort=document.querySelector('#sort-tools').value;
    let list=state.tools.filter(t=>(!cat||(t.category===cat||t.secondary?.includes(cat)))&&(!pricing||(t.pricing===pricing))&&(!platform||t.platforms?.includes(platform))&&(!q||[t.name,t.company,t.description,t.category,...(t.capabilities||[])].join(' ').toLowerCase().includes(q)));
    if(sort==='name')list.sort((a,b)=>a.name.localeCompare(b.name));if(sort==='featured')list.sort((a,b)=>Number(b.featured)-Number(a.featured));if(sort==='year')list.sort((a,b)=>b.year-a.year);
    grid.innerHTML=list.map(card).join('');document.querySelector('#result-count').textContent=`${list.length} results`;document.querySelector('#empty-state').hidden=list.length>0;bindCards(grid);
  }
  document.querySelectorAll('.filters-panel select,.search-row input').forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',update));
  document.querySelector('#clear-filters').addEventListener('click',()=>{document.querySelectorAll('.filters-panel select').forEach(s=>s.value='');document.querySelector('#library-search').value='';update()});
  update();
}

function renderCategories(){
  const grid=document.querySelector('#categories-grid');if(!grid)return;
  grid.innerHTML=state.categories.map(c=>{const count=state.tools.filter(t=>t.category===c.id||t.secondary?.includes(c.id)).length;return `<a class="category-card" href="${root}explore.html?category=${c.id}"><div class="category-icon">${c.icon}</div><h3>${esc(c.name)}</h3><p>${esc(c.description)}</p><span>${count} tools</span></a>`}).join('');
}

function renderProfile(){
  const host=document.querySelector('#tool-profile');if(!host)return;
  const id=new URLSearchParams(location.search).get('id');const tool=state.tools.find(t=>t.id===id);
  if(!tool){host.innerHTML='<div class="empty-state"><b>Tool not found</b><p><a href="../explore.html">Return to exploration</a></p></div>';return}
  const recent=storage('nexora-recent');const next=[tool.id,...recent.filter(x=>x!==tool.id)].slice(0,12);saveStorage('nexora-recent',next);
  const favorites=storage('nexora-favorites'),comp=storage('nexora-compare');
  const scoreRows=[['Output quality',tool.score],['Accuracy & reliability',Math.max(70,tool.score-4)],['Reasoning',Math.max(68,tool.score-7)],['Ease of use',Math.min(94,tool.score+2)],['Feature richness',Math.min(96,tool.score+1)],['Value for money',tool.pricing==='free'||tool.pricing==='freemium'?Math.min(92,tool.score+3):tool.score-2]];
  host.innerHTML=`<nav class="eyebrow"><a href="${root}explore.html">EXPLORE</a> / ${esc(categoryName(tool.category).toUpperCase())}</nav><section class="profile-hero"><div class="profile-logo" style="--tool-color:${tool.color||'#8657ff'}">${esc(tool.name.slice(0,2).toUpperCase())}</div><div><h1>${esc(tool.name)}</h1><p>${esc(tool.company)} · ${esc(categoryName(tool.category))}</p><div class="card-meta"><span class="tag pricing">${esc(tool.pricing)}</span><span class="tag">${tool.year||'Year unavailable'}</span></div></div><div class="profile-actions"><button class="btn ghost profile-favorite">${favorites.includes(tool.id)?'♥ Favorited':'♡ Favorite'}</button><button class="btn primary profile-compare">${comp.includes(tool.id)?'Remove comparison':'Add to compare'}</button></div></section><div class="profile-grid"><div class="profile-main"><section class="profile-section"><h2>Overview</h2><p>${esc(tool.fullDescription||tool.description)}</p></section><section class="profile-section"><h2>Capabilities</h2><div class="capability-list">${(tool.capabilities||[]).map(x=>`<span class="tag">${esc(x)}</span>`).join('')||'<span class="tag">Not evaluated</span>'}</div></section><section class="profile-section"><h2>Strengths and limitations</h2><div class="profile-grid" style="grid-template-columns:1fr 1fr;margin:0"><div><h3>Strengths</h3>${(tool.strengths||[]).map(x=>`<p>• ${esc(x)}</p>`).join('')}</div><div><h3>Limitations</h3>${(tool.limitations||[]).map(x=>`<p>• ${esc(x)}</p>`).join('')}</div></div></section><section class="profile-section"><h2>Evaluation Profile</h2>${scoreRows.map(([name,value])=>`<div class="score-row"><span>${name}</span><div class="score-bar"><i style="width:${value}%"></i></div><b>${value}</b></div>`).join('')}<p style="font-size:12px">Editorial index; not a claim of personally tested performance. Verified: ${esc(tool.verified||'Unavailable')}.</p></section></div><aside class="profile-aside"><section class="profile-section"><h2>Official website</h2><a class="btn primary" style="width:100%" href="${esc(tool.website||'#')}" target="_blank" rel="noopener">Visit official site ↗</a></section><section class="profile-section"><h2>Pricing</h2><p>${esc(tool.priceNote||tool.pricing||'Unavailable')}</p></section><section class="profile-section"><h2>Platforms</h2><div class="capability-list">${(tool.platforms||[]).map(x=>`<span class="tag">${esc(x)}</span>`).join('')||'<span class="tag">Unavailable</span>'}</div></section><section class="profile-section"><h2>Common use cases</h2><div class="capability-list">${(tool.useCases||[]).map(x=>`<span class="tag">${esc(x)}</span>`).join('')}</div></section></aside></div>`;
  host.querySelector('.profile-favorite').addEventListener('click',e=>{const fav=storage('nexora-favorites'),i=fav.indexOf(tool.id);i>=0?fav.splice(i,1):fav.push(tool.id);saveStorage('nexora-favorites',fav);e.currentTarget.textContent=i>=0?'♡ Favorite':'♥ Favorited';toast(i>=0?'Removed from favorites':'Added to favorites')});
  host.querySelector('.profile-compare').addEventListener('click',e=>{const list=storage('nexora-compare'),i=list.indexOf(tool.id);if(i>=0)list.splice(i,1);else if(list.length<4)list.push(tool.id);else{toast('Maximum 4 tools can be compared');return}saveStorage('nexora-compare',list);e.currentTarget.textContent=i>=0?'Add to compare':'Remove comparison';toast(i>=0?'Removed from comparison':'Added to comparison')});
  document.title=`${tool.name} — NEXORA AI`;
}

function renderCompare(){
  const host=document.querySelector('#compare-content');if(!host)return;
  const list=storage('nexora-compare'),tools=state.tools.filter(t=>list.includes(t.id));
  document.querySelector('#compare-tools').innerHTML=tools.map(t=>`<span class="compare-chip"><b>${esc(t.name)}</b><button data-id="${t.id}" aria-label="Remove ${esc(t.name)}">×</button></span>`).join('')||'<span class="tag">No tools selected</span>';
  document.querySelector('#compare-tools').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{saveStorage('nexora-compare',storage('nexora-compare').filter(id=>id!==b.dataset.id));renderCompare()}));
  document.querySelector('#clear-compare')?.addEventListener('click',()=>{saveStorage('nexora-compare',[]);renderCompare();toast('Comparison cleared')});
  if(tools.length<2){host.innerHTML=`<div class="comparison-empty"><b>Select at least two tools</b><p>Open <a href="${root}explore.html" class="text-link">Explore Tools</a> and use the ⇄ buttons.</p></div>`;return}
  host.innerHTML=`<div style="overflow-x:auto"><table class="compare-table"><thead><tr><th>Criterion</th>${tools.map(t=>`<th>${esc(t.name)}</th>`).join('')}</tr></thead><tbody>${[
    ['Category',t=>categoryName(t.category)],['Pricing',t=>t.pricing],['Platforms',t=>(t.platforms||[]).join(', ')],['Capabilities',t=>(t.capabilities||[]).join(', ')],['Strengths',t=>(t.strengths||[]).slice(0,2).join('; ')],['Limitations',t=>(t.limitations||[]).join('; ')],['Overall index',t=>t.score??'Not evaluated'],['Official site',t=>`<a class="text-link" href="${esc(t.website||'#')}" target="_blank">Visit ↗</a>`]
  ].map(([label,fn])=>`<tr><td><b>${label}</b></td>${tools.map(t=>`<td>${fn(t)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function renderFinder(){
  const button=document.querySelector('#run-finder');if(!button)return;
  button.addEventListener('click',()=>{
    const q=document.querySelector('#finder-query').value.toLowerCase(),budget=document.querySelector('#finder-budget').value,platform=document.querySelector('#finder-platform').value;
    const keywords={coding:['coding','code','programming','developer','software','debug'],image:['image','picture','visual','art','graphic','photo'],video:['video','movie','film','animation'],audio:['audio','music','song','voice','podcast','speech'],writing:['writing','write','text','article','blog','copy','grammar'],productivity:['productivity','document','summarize','summary','work','workflow','meeting'],research:['research','search','study','sources','pdf','information'],design:['design','presentation','slides','logo','brand'],education:['learn','study','education','tutor','teacher'],data:['data','analysis','spreadsheet','chart','analytics']};
    let scored=state.tools.map(tool=>{
      let score=0;const hay=[tool.name,tool.description,tool.category,...tool.secondary||[],...tool.capabilities||[],...tool.useCases||[]].join(' ').toLower();
      Object.entries(keywords).forEach(([key,words])=>{if(words.some(w=>q.includes(w))&&(hay.includes(key)||words.some(w=>hay.includes(w))))score+=4});
      q.split(/\W+/).filter(w=>w.length>3).forEach(w=>{if(hay.includes(w))score+=2});
      if(budget==='free'&&(tool.pricing==='free'||tool.pricing==='freemium'))score+=3;if(budget==='paid'&&tool.pricing==='paid')score+=1;
      if(platform==='web'&&tool.platforms?.includes('web'))score+=2;if(platform==='desktop'&&(tool.platforms?.some(p=>['windows','macos','linux'].includes(p))))score+=2;if(platform==='mobile'&&tool.platforms?.some(p=>['ios','android'].includes(p)))score+=2;
      score+=Math.round((tool.score||70)/40);return {...tool,match:score}
    }).sort((a,b)=>b.match-a.match).slice(0,5);
    const host=document.querySelector('#finder-results');
    host.innerHTML=q||budget!='any'||platform!='any'?scored.map(t=>`<article class="recommendation"><div class="tool-logo" style="--tool-color:${t.color||'#8657ff'}">${esc(t.name.slice(0,2).toUpperCase())}</div><div><h3>${esc(t.name)}</h3><p>${esc(t.description)}</p><span class="match-badge">${t.pricing} · ${esc(categoryName(t.category))}</span></div><a class="btn ghost" href="${profileUrl(t.id)}">View profile</a></article>`).join(''):`<div class="finder-empty">Describe a task to get recommendations.</div>`;
  });
}

function renderCollection(type){
  const grid=document.querySelector(type==='favorites'?'#favorites-grid':'#recent-grid');if(!grid)return;
  const key=type==='favorites'?'nexora-favorites':'nexora-recent';const ids=storage(key);const tools=ids.map(id=>state.tools.find(t=>t.id===id)).filter(Boolean);
  grid.innerHTML=tools.map(card).join('')||`<div class="empty-state" style="grid-column:1/-1"><b>No ${type==='favorites'?'favorites':'recently viewed tools'} yet</b><p><a class="text-link" href="${root}explore.html">Explore AI tools</a></p></div>`;bindCards(grid);
  document.querySelector(type==='favorites'?'#clear-favorites':'#clear-recent')?.addEventListener('click',()=>{saveStorage(key,[]);toast(type==='favorites'?'Favorites cleared':'History cleared');renderCollection(type)});
}

function renderFeedback(){
  const form=document.querySelector('#feedback-form');if(!form)return;
  form.addEventListener('submit',e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form));if(!data.name.trim()||!data.message.trim()){document.querySelector('#feedback-status').textContent='Please complete all required fields.';return}const all=storage('nexora-feedback',[]);all.push({...data,date:new Date().toISOString()});saveStorage('nexora-feedback',all);form.reset();document.querySelector('#feedback-status').textContent='Feedback saved locally in this browser.'});
}

function renderContextPage(){
  const page=document.body.dataset.page;
  if(page==='favorites')renderCollection('favorites');
  if(page==='recent')renderCollection('recent');
  if(page==='compare')renderCompare();
}

async function init(){
  await loadData();renderHeader();renderFooter();setLanguage(state.lang);
  const page=document.body.dataset.page;
  if(page==='home')renderHome();if(page==='explore')renderExplore();if(page==='categories')renderCategories();if(page==='tool')renderProfile();if(page==='compare')renderCompare();if(page==='finder')renderFinder();if(page==='favorites')renderCollection('favorites');if(page==='recent')renderCollection('recent');if(page==='contact')renderFeedback();
  document.querySelectorAll('#app-bg').forEach(el=>{for(let i=0;i<12;i++){const p=document.createElement('i');p.style.cssText=`position:absolute;width:${2+Math.random()*3}px;height:${2+Math.random()*3}px;border-radius:50%;left:${Math.random()*100}%;top:${Math.random()*100}%;background:#27dce0;opacity:.24;box-shadow:0 0 12px #27dce0;animation:float ${5+Math.random()*8}s ease-in-out infinite`;el.appendChild(p)}})
}

init().catch(error=>{document.body.insertAdjacentHTML('afterbegin',`<div class="shell" style="padding:20px;color:#ff8fa3">${esc(error.message)}. Run this project through a local server.</div>`)});
