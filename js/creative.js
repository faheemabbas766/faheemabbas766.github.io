(() => {
 const stage=document.querySelector('.creative-stage');if(!stage)return;
 let layout=0;
 stage.querySelector('.remix-button').addEventListener('click',()=>{
   layout=(layout+1)%3;stage.dataset.layout=String(layout);
   stage.querySelector('.remix-button').setAttribute('aria-label',`Remix project collage, composition ${layout+1} of 3`);
 });
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 stage.addEventListener('pointermove',event=>{
  if(reduced.matches||event.pointerType!=='mouse')return;
  const b=stage.getBoundingClientRect();stage.style.setProperty('--px',`${((event.clientX-b.left)/b.width-.5)*12}px`);stage.style.setProperty('--py',`${((event.clientY-b.top)/b.height-.5)*10}px`);
 });
 stage.addEventListener('pointerleave',()=>{stage.style.setProperty('--px','0px');stage.style.setProperty('--py','0px');});
})();
