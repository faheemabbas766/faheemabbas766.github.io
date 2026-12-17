/* Deterministic particle sculpture: interface → code → architecture.
   Decorative only; the portfolio is navigable without canvas or JavaScript. */
(() => {
 const canvas=document.getElementById('tangible-field'),art=canvas?.parentElement;if(!canvas||!art)return;
 const ctx=canvas.getContext('2d');if(!ctx)return;art.classList.add('canvas-ready');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)'),buttons=[...art.querySelectorAll('[data-form]')];
 const N=innerWidth<700?2300:4400;let width=1,height=1,phase=0,active=0,visible=true,raf=0,last=0,pointer=null,pulse=null,viewX=0,viewY=0;
 let seed=31;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
 const segments=[];
 function line(x1,y1,x2,y2,z=0){segments.push({x1,y1,x2,y2,z,l:Math.hypot(x2-x1,y2-y1)});}
 function rect(x,y,w,h,z=0){line(x,y,x+w,y,z);line(x+w,y,x+w,y+h,z);line(x+w,y+h,x,y+h,z);line(x,y+h,x,y,z);}
 function rounded(x,y,w,h,r,z){for(let corner=0;corner<4;corner++){const cx=corner===0||corner===3?x+r:x+w-r,cy=corner<2?y+r:y+h-r;for(let i=0;i<16;i++){let a=(corner*90+180+i/16*90)*Math.PI/180,b=(corner*90+180+(i+1)/16*90)*Math.PI/180;line(cx+Math.cos(a)*r,cy+Math.sin(a)*r,cx+Math.cos(b)*r,cy+Math.sin(b)*r,z);}}line(x+r,y,x+w-r,y,z);line(x+w,y+r,x+w,y+h-r,z);line(x+w-r,y+h,x+r,y+h,z);line(x,y+h-r,x,y+r,z);}
 function sample(){const total=segments.reduce((s,p)=>s+p.l,0);return Array.from({length:N},()=>{let t=random()*total,s=segments[0];for(const p of segments){t-=p.l;if(t<=0){s=p;break;}}let f=random();return{x:s.x1+(s.x2-s.x1)*f+(random()-.5)*1.8,y:s.y1+(s.y2-s.y1)*f+(random()-.5)*1.8,z:s.z+(random()-.5)*2};});}
 // Front and back shells, separated glass and interface layers.
 for(let z=-25;z<=25;z+=12.5)rounded(-128,-248,256,496,29,z);
 rounded(-112,-230,224,458,19,32);rounded(-32,-219,64,10,5,36);
 rect(-91,-174,182,76,43);line(-74,-153,25,-153,44);line(-74,-134,65,-134,44);line(-74,-117,-5,-117,44);
 rect(-91,-75,82,90,43);rect(9,-75,82,90,43);
 for(let i=0;i<4;i++){rect(-91,40+i*36,25,22,44);line(-53,44+i*36,87,44+i*36,44);line(-53,55+i*36,35,55+i*36,44);}
 rounded(-91,195,182,19,6,44);const phone=sample();segments.length=0;
 // Sample a code glyph into a thin 3D volume; this is a coding symbol, not a personal mark.
 const mask=document.createElement('canvas');mask.width=700;mask.height=500;const mc=mask.getContext('2d');mc.fillStyle='#fff';mc.font='bold 240px monospace';mc.textAlign='center';mc.textBaseline='middle';mc.fillText('</>',350,250);const pixels=mc.getImageData(0,0,700,500).data,cloud=[];
 for(let y=0;y<500;y+=3)for(let x=0;x<700;x+=3)if(pixels[(y*700+x)*4+3]>100)cloud.push({x:(x-350)*.92,y:(y-250)*1.35});
 const code=Array.from({length:N},()=>{const p=cloud[Math.floor(random()*cloud.length)];return{x:p.x+(random()-.5)*2,y:p.y+(random()-.5)*2,z:(random()-.5)*65};});
 // A spatial graph with distinct data, domain and presentation layers.
 const nodes=[[-155,-160,-20],[150,-160,-20],[0,5,55],[-160,175,-30],[155,175,-30]];
 for(const [x,y,z] of nodes){for(let d=-15;d<=15;d+=15)rounded(x-64,y-42,128,84,9,z+d);rect(x-39,y-16,30,30,z+20);line(x+4,y-10,x+43,y-10,z+20);line(x+4,y+4,x+33,y+4,z+20);}
 for(const idx of [0,1,3,4]){const a=nodes[idx],b=nodes[2];for(let j=0;j<5;j++){const t=j/5,u=(j+1)/5;segments.push({x1:a[0]+(b[0]-a[0])*t,y1:a[1]+(b[1]-a[1])*t,x2:a[0]+(b[0]-a[0])*u,y2:a[1]+(b[1]-a[1])*u,z:a[2]+(b[2]-a[2])*t,l:Math.hypot(b[0]-a[0],b[1]-a[1])/5});}}
 const system=sample(),forms=[phone,code,system],points=phone.map((p,i)=>({...p,vx:0,vy:0,vz:0,shine:random(),index:i}));
 const descriptions=['Touchpoints, states and the details between them.','Flutter. Dart. Kotlin. The logic behind the experience.','Clear boundaries. Connected layers. Maintainable software.'];
 function select(index){active=index;buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));art.querySelector('.field-description').textContent=descriptions[index];if(reduce.matches){points.forEach((p,i)=>Object.assign(p,forms[active][i]));draw(performance.now());}else start();}
 buttons.forEach((b,i)=>{b.addEventListener('click',()=>select(i));b.addEventListener('keydown',e=>{let next=i;if(e.key==='ArrowRight')next=(i+1)%3;else if(e.key==='ArrowLeft')next=(i+2)%3;else if(e.key==='Home')next=0;else if(e.key==='End')next=2;else return;e.preventDefault();select(next);buttons[next].focus();});});
 function resize(){const b=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.5);width=b.width;height=b.height;canvas.width=width*d;canvas.height=height*d;ctx.setTransform(d,0,0,d,0,0);draw(performance.now());}
 function draw(now){ctx.clearRect(0,0,width,height);const cx=width*.52,cy=height*.48,scale=Math.min(width/640,height/640)*1.0;
 const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,width*.49);glow.addColorStop(0,'#3056aa19');glow.addColorStop(.65,'#2541750b');glow.addColorStop(1,'#090b1100');ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
 const yaw=-.42+Math.sin(phase*.3)*.12+viewX*.24,pitch=-.09+viewY*.15,ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch);const projected=[];
 for(let i=0;i<N;i++){const p=points[i],t=forms[active][i];if(!reduce.matches){p.x+=(t.x-p.x)*.055;p.y+=(t.y-p.y)*.055;p.z+=(t.z-p.z)*.055;}const x=p.x*ca+p.z*sa,z=-p.x*sa+p.z*ca,y=p.y*cb-z*sb,zz=p.y*sb+z*cb,per=850/(850+zz);let sx=cx+x*scale*per,sy=cy+y*scale*per;
 if(pointer&&!reduce.matches){const dx=sx-pointer.x,dy=sy-pointer.y,dist=Math.hypot(dx,dy);if(dist<100&&dist>0){const force=(1-dist/100)**2*32;sx+=dx/dist*force;sy+=dy/dist*force;}}
 if(pulse&&!reduce.matches){let elapsed=(now-pulse.t)/1000,r=elapsed*390,dx=sx-pulse.x,dy=sy-pulse.y,dist=Math.hypot(dx,dy),wave=Math.exp(-(((dist-r)/35)**2))*(1-Math.min(1,elapsed/1.7))*22;if(dist){sx+=dx/dist*wave;sy+=dy/dist*wave;}if(elapsed>1.7)pulse=null;}
 projected.push({x:sx,y:sy,z:zz,shine:p.shine});}
 projected.sort((a,b)=>b.z-a.z);for(const p of projected){const alpha=Math.max(.14,Math.min(.95,.7-p.z/450)),r=p.shine>.95?1.5:.8;ctx.fillStyle=p.shine>.9?`rgba(220,232,255,${alpha})`:`rgba(116,158,255,${alpha})`;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();}
 ctx.strokeStyle='#9cb7ff18';ctx.lineWidth=.5;ctx.beginPath();ctx.ellipse(cx,cy+height*.36,width*.34,height*.055,-.08,0,Math.PI*2);ctx.stroke();
 }
 function loop(now){raf=0;if(!visible||document.hidden||reduce.matches)return;if(now-last>32){phase+=.02;draw(now);last=now;}raf=requestAnimationFrame(loop);}
 function start(){if(!raf&&visible&&!document.hidden&&!reduce.matches)raf=requestAnimationFrame(loop);}
 canvas.addEventListener('pointermove',e=>{if(reduce.matches||e.pointerType!=='mouse')return;const b=canvas.getBoundingClientRect();pointer={x:e.clientX-b.left,y:e.clientY-b.top};viewX=(pointer.x/width-.5);viewY=(pointer.y/height-.5);});canvas.addEventListener('pointerleave',()=>{pointer=null;viewX=viewY=0;});canvas.addEventListener('click',e=>{const b=canvas.getBoundingClientRect();pulse={x:e.clientX-b.left,y:e.clientY-b.top,t:performance.now()};start();});
 new ResizeObserver(resize).observe(canvas);new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible){cancelAnimationFrame(raf);raf=0;}else start();},{rootMargin:'80px'}).observe(canvas);
 document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(raf);raf=0;start();});reduce.addEventListener('change',()=>{cancelAnimationFrame(raf);raf=0;select(active);start();});resize();start();
})();
