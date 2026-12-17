/* Verified project selection. Product screenshots are shown with explicit scope. */
(() => {
 const root=document.querySelector('.hiring-feature');if(!root)return;
 const records=window.portfolioProjects||[];
 const configs={
  'invoice-maker-easy-bill':{platform:'FLUTTER / ANDROID & iOS',role:'Flutter UI flows, invoice templates, taxes, discounts, payment status, validation and release quality.',theme:''},
  smartiptv:{platform:'KOTLIN / COMPOSE / MEDIA3 / ANDROID TV',role:'Android TV UI, remote / D-pad interaction, Media3 / HLS playback, app-side integrations and release debugging.',theme:'is-tv'},
  'orion-ai-chatbot-assistant':{platform:'ANDROID-SIDE / AI APPLICATION INTEGRATION',role:'Android/mobile implementation, OpenAI API integration, app-side state handling and feature delivery. iOS delivery was handled separately.',theme:'is-ai'}
 };
 const buttons=[...root.querySelectorAll('[data-feature]')],art=document.getElementById('featured-art');let current='invoice-maker-easy-bill';
 function select(id){const p=records.find(p=>p.id===id),config=configs[id];if(!p||!config)return;current=id;buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.feature===id)));art.classList.remove('is-tv','is-ai');if(config.theme)art.classList.add(config.theme);
  document.getElementById('feature-name').textContent=p.name;document.getElementById('feature-scope').textContent=p.scope.toUpperCase();document.getElementById('feature-role').textContent=config.role;document.getElementById('feature-quick-role').textContent=config.role;document.getElementById('art-platform').textContent=config.platform;
  [0,1,2].forEach(i=>{const img=document.getElementById(`feature-image-${i}`);img.src=`assets/case-studies/${id}-${i+1}.webp`;img.alt=`${p.name} public app listing screenshot ${i+1}`;});
  const links=document.getElementById('featured-links');links.replaceChildren();const internal=document.createElement('a');internal.href=`#case-${id}`;internal.textContent='My contribution';links.append(internal);
  for(const item of p.links||[]){const link=document.createElement('a');link.href=item.url;link.textContent=id==='orion-ai-chatbot-assistant'&&item.label==='Apple Store'?'Product iOS listing':item.label==='Apple Store'?'App Store':item.label;link.target='_blank';link.rel='noopener noreferrer';links.append(link);}
 }
 buttons.forEach((button,index)=>{button.addEventListener('click',()=>select(button.dataset.feature));button.addEventListener('keydown',event=>{let next=index;if(event.key==='ArrowRight'||event.key==='ArrowDown')next=(index+1)%buttons.length;else if(event.key==='ArrowLeft'||event.key==='ArrowUp')next=(index+buttons.length-1)%buttons.length;else return;event.preventDefault();select(buttons[next].dataset.feature);buttons[next].focus();});});
 // Default content is complete HTML; no timed carousel competes with recruiters.
})();
