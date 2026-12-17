/* Decorative spatial field. No scroll interception or custom cursor. */
(() => {
 const stage=document.querySelector('.creative-stage'),canvas=document.querySelector('.orbit-canvas');if(!stage||!canvas)return;
 const ctx=canvas.getContext('2d');if(!ctx){let fallback=0;stage.querySelector('.remix-button').addEventListener('click',()=>{fallback=(fallback+1)%3;stage.dataset.layout=String(fallback);});return;}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let w=0,h=0,dpr=1,visible=true,frame=0,last=0,phase=0,targetX=0,targetY=0,px=0,py=0,layout=0;
 const points=[];
 for(let ring=0;ring<44;ring++)for(let j=0;j<64;j++){
  const a=ring/44*Math.PI*2,b=j/64*Math.PI*2;
  points.push({x:(1+.32*Math.cos(b))*Math.cos(a),y:.32*Math.sin(b),z:(1+.32*Math.cos(b))*Math.sin(a),ring,j});
 }
 function resize(){const rect=canvas.getBoundingClientRect();w=rect.width;h=rect.height;dpr=Math.min(devicePixelRatio||1,1.6);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw();}
 function draw(){
  ctx.clearRect(0,0,w,h);const cx=w*.5,cy=h*.46,scale=Math.min(w*.35,h*.55);
  const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,scale*1.3);glow.addColorStop(0,'#1e977a18');glow.addColorStop(.6,'#168b7613');glow.addColorStop(1,'#07131500');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  const ay=phase*.13+py*.14+layout*.6,ax=1.04+px*.13;const ca=Math.cos(ay),sa=Math.sin(ay),cb=Math.cos(ax),sb=Math.sin(ax);
  const projected=points.map(p=>{const x=p.x*ca-p.z*sa,z=p.x*sa+p.z*ca,y=p.y*cb-z*sb,depth=p.y*sb+z*cb,per=3.8/(3.8+depth);return {x:cx+x*scale*per,y:cy+y*scale*.65*per,z:depth,a:(depth+1.4)/2.8,j:p.j};});
  projected.sort((a,b)=>b.z-a.z);
  for(const p of projected){const opacity=.13+(1-p.a)*.65;ctx.fillStyle=`rgba(${p.j%8===0?'186,255,225':'89,192,164'},${opacity})`;const r=p.j%8===0?1.3: .65;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();}
  ctx.strokeStyle='#6abda81a';ctx.lineWidth=.6;
  for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(cx,cy,scale*(1.28+i*.1),scale*(.34+i*.045),-.14+py*.05,0,Math.PI*2);ctx.stroke();}
 }
 function loop(now){frame=0;if(!visible||document.hidden||reduced.matches)return;if(now-last>32){phase+=.009;px+=(targetX-px)*.06;py+=(targetY-py)*.06;stage.style.setProperty('--px',`${py*14}px`);stage.style.setProperty('--py',`${px*10}px`);stage.style.setProperty('--rx',`${-px*5}deg`);stage.style.setProperty('--ry',`${py*7}deg`);draw();last=now;}frame=requestAnimationFrame(loop);}
 function start(){if(!frame&&!reduced.matches&&visible&&!document.hidden)frame=requestAnimationFrame(loop);else if(reduced.matches)draw();}
 stage.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||reduced.matches)return;const r=stage.getBoundingClientRect();targetX=(e.clientY-r.top)/r.height-.5;targetY=(e.clientX-r.left)/r.width-.5;});
 stage.addEventListener('pointerleave',()=>{targetX=targetY=0;});
 stage.querySelector('.remix-button').addEventListener('click',()=>{layout=(layout+1)%3;stage.dataset.layout=String(layout);stage.querySelector('.remix-button').setAttribute('aria-label',`Shift perspective, view ${layout+1} of 3`);draw();});
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible){cancelAnimationFrame(frame);frame=0;}else start();},{rootMargin:'100px'});observer.observe(stage);
 document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);frame=0;start();});reduced.addEventListener('change',()=>{cancelAnimationFrame(frame);frame=0;draw();start();});
 new ResizeObserver(resize).observe(canvas);resize();start();
})();
