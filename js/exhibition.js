/* A complete portfolio exhibition. Normal vertical scrolling drives the desktop rail;
   touch, reduced-motion and compact screens use a native horizontal scroll area. */
(() => {
  const data=window.portfolioProjects||[];
  const section=document.querySelector('.work-exhibition');
  const rail=section?.querySelector('.exhibition-window');
  const track=section?.querySelector('.exhibition-track');
  const cards=[...section?.querySelectorAll('.exhibit-card')||[]];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const prev=section?.querySelector('[data-rail-prev]');
  const next=section?.querySelector('[data-rail-next]');
  const number=section?.querySelector('.rail-position');
  const progressBar=section?.querySelector('.rail-progress>span');
  let sticky=false,max=0,journey=0,start=0,step=0,active=0,position=0,queued=false;
  function paint(){
    queued=false;if(!rail||!track)return;
    const value=sticky?Math.max(0,Math.min(max,(scrollY-start)/journey*max)):rail.scrollLeft;
    if(sticky)track.style.transform=`translate3d(${-value}px,0,0)`;
    position=value;active=value>=max-2?cards.length-1:Math.min(cards.length-1,Math.max(0,Math.round(value/step)));
    if(document.body.classList.contains('creative-edition')){if(number)number.textContent='14 PROJECTS';return;}
    if(number)number.textContent=`${String(active+1).padStart(2,'0')} / ${cards.length}`;
    if(progressBar)progressBar.style.transform=`scaleX(${max?Math.min(1,value/max):1})`;
    if(prev)prev.disabled=value<2;if(next)next.disabled=value>=max-2;
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(paint);}}
  function measure(){
    if(!rail||!track)return;
    // Clear old transforms before measuring; children stay in the document for no-JS access.
    section.classList.remove('scroll-exhibition');section.style.height='';track.style.transform='';
    sticky=!document.body.classList.contains("creative-edition")&&innerWidth>1100&&innerHeight>800&&!reduced.matches;
    max=Math.max(0,track.scrollWidth-rail.clientWidth);
    step=cards.length>1?cards[1].offsetLeft-cards[0].offsetLeft:cards[0]?.offsetWidth||1;
    if(sticky){journey=Math.max(1,max*.65);section.style.height=`${journey+innerHeight}px`;section.classList.add('scroll-exhibition');rail.scrollLeft=0;}
    start=section.getBoundingClientRect().top+scrollY;const instruction=section.querySelector('.exhibition-instruction');if(instruction)instruction.textContent=sticky?'SCROLL TO TRAVEL · SELECT TO EXPLORE':'USE THE CONTROLS OR SCROLL SIDEWAYS · SELECT TO EXPLORE';paint();
  }
  function go(index){goPosition(index*step);}
  function goPosition(offset){
    const value=Math.min(max,Math.max(0,offset));
    if(sticky)window.scrollTo({top:start+(value/max)*journey,behavior:reduced.matches?'instant':'smooth'});
    else rail.scrollTo({left:value,behavior:reduced.matches?'instant':'smooth'});
  }
  prev?.addEventListener('click',()=>goPosition(position-step));next?.addEventListener('click',()=>goPosition(position+step));
  addEventListener('scroll',schedule,{passive:true});rail?.addEventListener('scroll',schedule,{passive:true});
  let resizing;addEventListener('resize',()=>{clearTimeout(resizing);resizing=setTimeout(measure,100);});reduced.addEventListener('change',measure);
  rail?.addEventListener('focusin',event=>{const card=event.target.closest('.exhibit-card');if(card){const index=cards.indexOf(card);if(index!==active)go(index);}});
  rail?.addEventListener('keydown',event=>{if(document.body.classList.contains('creative-edition'))return;if(!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();go(active+(event.key==='ArrowRight'?1:-1));});
  if(rail){rail.setAttribute('aria-label','Complete portfolio project exhibition');measure();document.fonts?.ready.then(measure);}
  const dialog=document.getElementById('project-dialog');
  const content=document.getElementById('project-detail-content');
  let opener=null;
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const arrow='<svg class="action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>';
  function openProject(project,link){
    if(!dialog?.showModal||!content)return;
    opener=link;
    const documented=project.details.some(d=>d.startsWith('My role:'))||project.scope==='Independent product';
    const notes=project.details.map(text=>`<li>${esc(text.replace(/^My role:\s*/,''))}</li>`).join('');
    const links=[...(project.links||[])];
    if(project.id==='hostel-manager')links.push({url:'engineering.html',label:'Engineering case study'});
    const imagery=project.image?`<img src="${esc(project.image)}" alt="${esc(project.name)} ${project.visual==='mark'?'app mark':'public app preview'}" decoding="async">`:'<span>System project · see the documented scope and engineering notes.</span>';
    const gallery=(project.gallery||[]).map((src,i)=>`<img src="${esc(src)}" alt="${esc(project.name)} public product screenshot ${i+1}" loading="lazy" decoding="async">`).join('');
    content.innerHTML=`<div class="detail-intro"><span class="detail-meta">${esc(project.field)} / ${esc(project.scope.toUpperCase())}</span><h2 id="detail-title">${esc(project.name)}</h2><p class="detail-summary">${esc(project.summary)}</p></div><div class="detail-body"><div class="detail-visual">${imagery}</div><div class="detail-notes"><h3>${documented?'Documented contribution & engineering':'Product features'}</h3><ul>${notes}</ul><div class="detail-links">${links.map(l=>`<a href="${esc(l.url)}"${/^https?:/.test(l.url)?' target="_blank" rel="noopener noreferrer"':''}>${esc(l.label)} ${arrow}</a>`).join('')}<a href="${esc(project.localUrl)}">Full project record ${arrow}</a></div></div></div>${gallery?`<div class="detail-gallery" aria-label="Public product screenshots">${gallery}</div>`:''}<p class="detail-note">${documented?'Public listing visuals provide product context. My contribution is described above.':'This is a product overview. Specific personal contributions are identified where documented.'}</p>`;
    content.querySelectorAll('img').forEach(img=>img.addEventListener('error',()=>{img.hidden=true;},{once:true}));
    dialog.showModal();dialog.querySelector('[data-close-project]')?.focus();
  }
  document.querySelectorAll('[data-open-project]').forEach(link=>link.addEventListener('click',event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button)return;
    const project=data.find(p=>p.id===link.dataset.openProject);
    if(project&&dialog?.showModal){event.preventDefault();openProject(project,link);}
  }));
  dialog?.querySelector('[data-close-project]')?.addEventListener('click',()=>dialog.close());
  dialog?.addEventListener('click',event=>{if(event.target===dialog){const b=dialog.getBoundingClientRect();if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)dialog.close();}});
  dialog?.addEventListener('close',()=>{content.replaceChildren();opener?.focus({preventScroll:true});});
})();
