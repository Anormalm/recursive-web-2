/* ZEPHYR · document chrome. Saves, originals and validation belong to engine.js. */
(() => {
 'use strict';
 const api=window.ZephyrUI;if(!api)return;
 const identity=document.getElementById('station-identity');
 const catalog=document.getElementById('catalog-files');
 const search=document.getElementById('catalog-search');
 const form=document.getElementById('catalog-search-form');
 const empty=document.getElementById('catalog-empty');
 const comparison=document.getElementById('catalog-comparison');
 const comparisonLink=document.getElementById('catalog-comparison-link');
 const labels={zh:{search:'检索',placeholder:'档号、题名、日期或类型',empty:'暂无开放原件。',noMatch:'没有匹配。换个档号、题名、日期或类型试试。'},en:{search:'Search',placeholder:'File number, title, date or type',empty:'No originals open yet.',noMatch:'Nothing matches. Try another number, title, date or type.'}};
 // Unindexed archive directory notes: only returned when a reader queries the exact code.
 const unindexed={
  'core-17':{zh:'CORE-17 是未编目目录，不列入公开馆藏目录。请直接访问目录路径（core-17/）。',en:'CORE-17 is an unindexed directory, not a catalogued volume. Open its directory path directly (core-17/).'},
  'core-18':{zh:'CORE-18 已于 2026-01-09 盖注销章移出馆藏目录，残件仅留于原目录路径（core-18/）。',en:'CORE-18 was stamped revoked and removed from the catalog on 2026-01-09; remnants stay at its directory path (core-18/).'},
  'die-17':{zh:'DIE-17 不是公开卷宗，试打样留存于未编目根目录（core-17/）。',en:'DIE-17 is not a public volume; its test strike remains under the unindexed root (core-17/).'},
  'nip-17':{zh:'外馆抄件，未编入本馆目录；三叶透光叠图留存于已注销目录（core-18/）。',en:'External transcription, not in this catalog; the three-leaf tracing overlay remains in the revoked directory (core-18/).'},
  'ath-17':{zh:'外馆抄件，未编入本馆目录；三叶透光叠图留存于已注销目录（core-18/）。',en:'External transcription, not in this catalog; the three-leaf tracing overlay remains in the revoked directory (core-18/).'},
  'lat-17':{zh:'外馆抄件，未编入本馆目录；三叶透光叠图留存于已注销目录（core-18/）。',en:'External transcription, not in this catalog; the three-leaf tracing overlay remains in the revoked directory (core-18/).'}
 };
 const entries=new Map();let ordered=[],locale='zh',rendered=false;
 const text=value=>typeof value==='string'?value:'';
 const normalize=value=>text(value).normalize('NFKC').toLowerCase();
 function localizedHref(url){
  const lang=new URLSearchParams(location.search).get('lang');
  if(url.origin===location.origin&&(lang==='zh'||lang==='en'))url.searchParams.set('lang',lang);
  return url.href;
 }
 function fileHref(id){
  const url=new URL('index.html',document.baseURI);
  url.searchParams.set('rec',id);
  return localizedHref(url);
 }
 function createEntry(id){
  const row=document.createElement('li');row.className='cat-row';row.dataset.record=id;
  const number=document.createElement('span');number.className='cat-no';
  const content=document.createElement('div');content.className='cat-entry';
  const link=document.createElement('a');
  const meta=document.createElement('p');meta.className='cat-meta';
  content.append(link,meta);row.append(number,content);
  return {row,number,link,meta,searchText:''};
 }
 // This static catalogue entry is a staff note, not an engine record.
 const comparisonText=normalize(comparison?[...comparison.querySelectorAll('[data-catalog-key]')].map(node=>node.textContent).join(' '):'');
 function filter(){
  const raw=normalize(search?.value||'').trim(),words=raw.split(/\s+/).filter(Boolean),matches=value=>words.every(word=>value.includes(word));
  let found=false;
  if(comparison){comparison.hidden=!matches(comparisonText);found=!comparison.hidden;}
  for(const id of ordered){const entry=entries.get(id);entry.row.hidden=!matches(entry.searchText);if(!entry.row.hidden)found=true;}
  if(empty){
   empty.hidden=found;
   const note=!found&&words.length===1?unindexed[raw]:null;
   empty.textContent=note?note[locale]:(ordered.length||comparison?labels[locale].noMatch:labels[locale].empty);
  }
 }
 function update(model){
  locale=labels[model.locale]?model.locale:'zh';
  const files=model.files||[],file=files.find(f=>f.active);
  if(identity){identity.hidden=!file;identity.textContent=file?.number||'';}
  if(!catalog)return;
  if(comparisonLink)comparisonLink.href=localizedHref(new URL('log.html#external-comparison',document.baseURI));
  const label=document.getElementById('catalog-search-label');
  if(label)label.textContent=labels[locale].search;
  if(search)search.placeholder=labels[locale].placeholder;
  const visible=files.filter(f=>f.accessible),ids=visible.map(f=>f.id);
  for(const f of visible){
   let entry=entries.get(f.id);if(!entry){entry=createEntry(f.id);entries.set(f.id,entry);}
   // Only the engine's public metadata crosses this boundary. Never read bodies,
   // solution text, fragments, saved findings or withheld resources for search.
   const metadata=(Array.isArray(f.evidence)?f.evidence:[]).map(e=>[text(e.title),text(e.date),text(e.type)].filter(Boolean).join(' · ')).filter(Boolean);
   entry.number.textContent=text(f.number);entry.link.textContent=text(f.title);entry.link.href=fileHref(f.id);
   entry.link.setAttribute('aria-label',`${text(f.number)} ${text(f.title)}`.trim());
   entry.meta.textContent=metadata.join(' / ');entry.meta.title=metadata.join(' / ');entry.meta.hidden=!metadata.length;
   entry.searchText=normalize([text(f.number),text(f.title),...metadata].join(' '));
  }
  if(!rendered||ids.length!==ordered.length||ids.some((id,i)=>id!==ordered[i])){
   rendered=true;
   const focused=ordered.find(id=>entries.get(id)?.link===document.activeElement);
   // Keep the existing static node (and its focused link) across model updates.
   const keepComparisonFocus=comparisonLink&&document.activeElement===comparisonLink;
   catalog.replaceChildren(...ids.map(id=>entries.get(id).row),...(comparison?[comparison]:[]));
   if(keepComparisonFocus)comparisonLink.focus({preventScroll:true});
   else if(focused){if(ids.includes(focused))entries.get(focused).link.focus({preventScroll:true});else search?.focus({preventScroll:true});}
  }
  for(const id of entries.keys())if(!ids.includes(id))entries.delete(id);
  ordered=ids;filter();
 }
 search?.addEventListener('input',filter);
 form?.addEventListener('submit',e=>{e.preventDefault();filter();});
 // Translate this disposable search in place: neither its input nor keyboard
 // focus needs to be discarded by reloading the catalog to change language.
 if(search)document.addEventListener('zephyr-before-language-change',e=>e.preventDefault());
 const unsubscribe=api.subscribe(update);update(api.getModel());
 let stopped=false;window.addEventListener('pagehide',e=>{if(!e.persisted&&!stopped){stopped=true;unsubscribe();}});
})();
