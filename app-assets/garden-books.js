/* Editorial shelf and private reading records. Retailer links remain untagged until configured. */
(()=>{'use strict';const key='phgGardenBooksV1',read=()=>{try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return{}}},write=data=>{try{localStorage.setItem(key,JSON.stringify(data));return true;}catch{return false;}};
function setupCover(img){const unavailable=()=>{const label=document.createElement('span');label.className='phg-book-cover phg-cover-unavailable';label.textContent='Cover temporarily unavailable';img.replaceWith(label);};img.addEventListener('error',unavailable,{once:true});if(img.complete&&!img.naturalWidth)unavailable();}document.querySelectorAll('img.phg-book-cover').forEach(setupCover);
const byId=id=>document.getElementById(id),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function exportNotes(){const blob=new Blob([JSON.stringify({exported:new Date().toISOString(),books:read()},null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Perennial-Garden-Reading-Notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
function markButton(b,id){const saved=!!read()[id]?.saved;b.setAttribute('aria-pressed',String(saved));b.textContent=saved?'✓ On my reading list':'＋ Save to reading list';b.onclick=()=>{const data=read();data[id]={...data[id],saved:!data[id]?.saved};if(write(data))markButton(b,id);else{const status=byId('phgBookNoteStatus')||byId('phgBooksStatus');if(status)status.textContent='This browser could not save the reading list. Your typed text remains available to copy.';}};}
document.querySelectorAll('[data-book-save]').forEach(b=>markButton(b,b.dataset.bookSave));document.querySelectorAll('[data-book-export]').forEach(b=>b.onclick=exportNotes);
const book=document.querySelector('[data-book-id]');if(book){const id=book.dataset.bookId,status=byId('phgBookReadingStatus'),notes=byId('phgBookNotes'),message=byId('phgBookNoteStatus'),data=read()[id]||{};status.value=data.status||'want';notes.value=data.notes||'';byId('phgSaveBookNotes').onclick=()=>{const all=read();all[id]={...all[id],saved:true,status:status.value,notes:notes.value,updated:new Date().toISOString()};message.textContent=write(all)?'Saved in this browser.':'This browser could not save. Copy your notes before closing.';document.querySelectorAll('[data-book-save]').forEach(b=>markButton(b,id));};}
for(const link of document.querySelectorAll('.phg-library-launches a, .library-quick-links a'))link.addEventListener('click',()=>{if(link.dataset.libraryMode)document.querySelector('.phg-modebtn[data-mode="'+link.dataset.libraryMode+'"]').click();});
const bar = document.querySelector('.library-section-bar');
if (bar) {
  const header = document.querySelector('.b21StickyBrand');
  const updateOffsets = () => {
    const headerHeight = header?.offsetHeight || 0;
    document.documentElement.style.setProperty('--library-site-header', headerHeight + 'px');
    document.documentElement.style.setProperty('--library-sticky-height', headerHeight + bar.offsetHeight + 'px');
  };
  updateOffsets();
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(updateOffsets);
    if (header) observer.observe(header);
    observer.observe(bar);
  } else {
    window.addEventListener("resize", updateOffsets);
  }
}
const grid=byId('phgBooksGrid');if(!grid)return;
let books=[],visible=25;const size=25,search=byId('phgBookSearch'),category=byId('phgBookCategory'),shelf=byId('phgBookShelf'),sort=byId('phgBookSort');
function render(append=false){const q=search.value.toLowerCase().trim(),saved=read();let list=books.filter(b=>(!q||[b.title,b.authors.join(' '),b.category,b.summary,b.bestFor].join(' ').toLowerCase().includes(q))&&(!category.value||b.category===category.value)&&(!shelf.value||saved[b.slug]?.saved));if(sort.value==='title')list.sort((a,b)=>a.title.localeCompare(b.title));else if(sort.value==='year')list.sort((a,b)=>(a.year||9999)-(b.year||9999)||a.rank-b.rank);else list.sort((a,b)=>a.rank-b.rank);const start=append?grid.querySelectorAll('.phg-book-card').length:0;if(!append)grid.innerHTML='';for(const b of list.slice(start,visible)){const card=document.createElement('article');card.className='phg-book-card';card.id='garden-book-'+b.slug;card.tabIndex=-1;card.setAttribute('aria-label',b.title);card.innerHTML='<a class="phg-book-cover-link" href="/books/'+safe(b.slug)+'.html"><img class="phg-book-cover" src="'+safe(b.coverUrl)+'" alt="Cover of '+safe(b.title)+'" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a><span class="phg-book-rank">#'+b.rank+'</span><span class="phg-book-category">'+safe(b.category)+'</span><h3><a href="/books/'+safe(b.slug)+'.html">'+safe(b.title)+'</a></h3><p class="phg-book-author">'+safe(b.authors.join(' · '))+'</p><p class="phg-book-teaser">'+safe(b.bestFor)+'</p><a class="phg-book-detail-link" href="/books/'+safe(b.slug)+'.html">Read the book guide →</a><button class="phg-book-save" type="button" data-book-save="'+safe(b.slug)+'"></button>';setupCover(card.querySelector('img'));markButton(card.querySelector('button'),b.slug);grid.append(card);}if(!list.length)grid.innerHTML='<p class="phg-books-empty">No books match this search. Try another title, author or category.</p>';byId('phgBooksStatus').textContent=list.length+' of 100 books · showing '+Math.min(visible,list.length);byId('phgBooksMore').hidden=visible>=list.length;}
for(const control of [search,category,shelf,sort])control.addEventListener(control===search?'input':'change',()=>{visible=25;render();});byId('phgBooksMore').onclick=()=>{visible+=size;render(true);};

function jumpToBook() {
  const id = location.hash.slice(1);
  const book = books.find(entry => id === 'garden-book-' + entry.slug);
  if (!book) return;
  if (!byId(id)) {
    search.value = category.value = shelf.value = '';
    sort.selectedIndex = 0;
    visible = Math.max(size, book.rank);
    render();
  }
  const card = byId(id);
  if (card) {
    card.focus({preventScroll:true});
    card.scrollIntoView({block:'start'});
  }
}
window.addEventListener('hashchange', jumpToBook);
document.querySelectorAll('.library-feature-link').forEach(link => link.addEventListener('click', () => {
  if (link.hash === location.hash) requestAnimationFrame(jumpToBook);
}));
fetch('/books/catalog.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{books=data.books;for(const c of [...new Set(books.map(b=>b.category))].sort()){const o=document.createElement('option');o.value=c;o.textContent=c;category.append(o);}render();jumpToBook();}).catch(()=>{byId('phgBooksStatus').textContent='The book shelf could not load. Refresh or open the full book collection.';grid.innerHTML='<a href="/books/">Open the book collection →</a>';});
})();
