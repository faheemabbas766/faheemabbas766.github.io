/* All navigation and content remain usable without motion or JavaScript. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controls = [...document.querySelectorAll('[data-showcase]')];
  const panels = [...document.querySelectorAll('[data-panel]')];
  function selectProject(id, focus = false) {
    controls.forEach(button => { const active = button.dataset.showcase === id; button.setAttribute('aria-pressed', String(active)); if(active && focus)button.focus(); });
    panels.forEach(panel => { panel.hidden = panel.dataset.panel !== id; });
  }
  controls.forEach((button,index) => {
    button.addEventListener('click',()=>selectProject(button.dataset.showcase));
    button.addEventListener('keydown',event=>{
      let next=index;
      if(event.key==='ArrowRight')next=(index+1)%controls.length;
      else if(event.key==='ArrowLeft')next=(index+controls.length-1)%controls.length;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=controls.length-1;
      else return;
      event.preventDefault();selectProject(controls[next].dataset.showcase,true);
    });
  });
  if(controls.length){document.querySelector('.selected-section')?.classList.add('showcase-ready');selectProject(controls[0].dataset.showcase);}
  const clock=document.getElementById('local-time');
  function updateClock(){if(clock)clock.textContent=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Karachi',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).format(new Date());}
  updateClock();if(clock)setInterval(updateClock,1000);
  const manifesto=document.querySelector('.manifesto-text');
  const words=[];
  if(manifesto){
    const walker=document.createTreeWalker(manifesto,NodeFilter.SHOW_TEXT);const nodes=[];
    while(walker.nextNode())nodes.push(walker.currentNode);
    nodes.forEach(node=>{const fragment=document.createDocumentFragment();node.textContent.split(/(\s+)/).forEach(word=>{if(!word.trim())fragment.append(document.createTextNode(word));else{const span=document.createElement('span');span.className='manifest-word';span.textContent=word;fragment.append(span);words.push(span);}});node.replaceWith(fragment);});
  }
  let revealQueued=false;
  function revealWords(){revealQueued=false;if(!manifesto)return;const bounds=manifesto.getBoundingClientRect();const progress=reduced.matches?1:Math.max(0,Math.min(1,(innerHeight*.88-bounds.top)/(bounds.height+innerHeight*.15)));words.forEach((word,index)=>word.classList.toggle('is-lit',index/words.length<=progress));}
  addEventListener('scroll',()=>{if(!revealQueued){revealQueued=true;requestAnimationFrame(revealWords);}},{passive:true});revealWords();
  const sections=document.querySelectorAll('.section-heading,.showcase-controls,.expertise-list article,.about-section');
  if('IntersectionObserver' in window&&!reduced.matches){
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}}),{threshold:.08});
    sections.forEach(section=>{section.classList.add('reveal-target');observer.observe(section);});document.body.classList.add('motion-ready');
  }
})();
