/* An explorable view of real public source excerpts, not a simulated compiler. */
(() => {
  const hero=document.querySelector('.engineering-hero');if(!hero)return;
  const tabs=[...hero.querySelectorAll('[data-source-tab]')];
  const views=[...hero.querySelectorAll('[data-source-view]')];
  const nodes=[...hero.querySelectorAll('[data-flow-tab]')];
  function select(id){
    tabs.forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.sourceTab===id)));
    views.forEach(v=>{v.hidden=v.dataset.sourceView!==id;});
    nodes.forEach(n=>{const active=n.dataset.flowTab===id;n.classList.toggle('is-active',active);n.setAttribute('aria-pressed',String(active));});
  }
  tabs.forEach((tab,index)=>{
    const id=tab.dataset.sourceTab;tab.setAttribute('aria-controls','source-'+id);
    const view=views.find(v=>v.dataset.sourceView===id);if(view)view.id='source-'+id;
    tab.addEventListener('click',()=>select(id));
    tab.addEventListener('keydown',event=>{
      let next=index;
      if(event.key==='ArrowRight')next=(index+1)%tabs.length;
      else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=tabs.length-1;
      else return;
      event.preventDefault();select(tabs[next].dataset.sourceTab);tabs[next].focus();
    });
  });
  nodes.forEach(node=>node.addEventListener('click',()=>select(node.dataset.flowTab)));
  hero.classList.add('engineering-ready');select('states');
})();
