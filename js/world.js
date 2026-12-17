/* Original instanced WebGL scene. Three.js is vendored locally under MIT.
   Public portfolio content and navigation stay in HTML, outside the renderer. */
(() => {
 const canvas=document.getElementById('world-canvas'),hero=canvas?.closest('.world-hero');if(!canvas||!window.THREE)return;
 const T=window.THREE,reduced=matchMedia('(prefers-reduced-motion: reduce)'),pause=document.getElementById('pause-world'),replay=document.getElementById('replay-world'),state=document.getElementById('world-state'),buttons=[...hero.querySelectorAll('[data-world-mode]')];
 let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});}catch{return;}
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.setClearColor(0x000000,0);hero.classList.add('webgl-ready');
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.1,100);camera.position.set(0,.5,12);camera.lookAt(0,.1,0);
 scene.add(new T.HemisphereLight(0xd7eaff,0x9f6950,.85));const key=new T.DirectionalLight(0xffe9d0,1.5);key.position.set(-4,7,7);scene.add(key);const rim=new T.DirectionalLight(0x84baff,1.4);rim.position.set(4,2,-3);scene.add(rim);
 const group=new T.Group();group.position.y=1.4;scene.add(group);
 let seed=83;const rand=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
 const phone=[];for(let y=-12;y<=12;y++)for(let x=-6;x<=6;x++){
  const border=(Math.abs(x)>=5||Math.abs(y)>=11)&&!(Math.abs(x)===6&&Math.abs(y)>=11);
  const island=y===9&&Math.abs(x)<2,card=y>=1&&y<=6&&x>=-3&&x<=3,rows=(y===-2||y===-5||y===-8)&&Math.abs(x)<=3;
  if(border||island||card||rows)phone.push(new T.Vector3(x*.22,y*.22,card?.3:0));
 }
 const mask=document.createElement('canvas');mask.width=400;mask.height=240;const ctx=mask.getContext('2d');ctx.font='bold 170px monospace';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('</>',200,120);const data=ctx.getImageData(0,0,400,240).data,code=[];
 for(let y=0;y<240;y+=12)for(let x=0;x<400;x+=12)if(data[(y*400+x)*4+3]>100)code.push(new T.Vector3((x-200)*.021,(120-y)*.021,0));
 const systems=[];const nodes=[[-2,1.6,-.2],[2,1.6,-.2],[0,0,.5],[-2,-1.6,-.2],[2,-1.6,-.2]];
 for(const [x,y,z] of nodes)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(Math.abs(a)===2||Math.abs(b)===2||a===b)systems.push(new T.Vector3(x+a*.2,y+b*.2,z));
 for(const n of [nodes[0],nodes[1],nodes[3],nodes[4]])for(let t=.1;t<1;t+=.075)systems.push(new T.Vector3(n[0]*(1-t),n[1]*(1-t),n[2]*(1-t)+.5*t));
 const N=innerWidth<700?420:780;const bases=[phone,code,systems];const targets=bases.map(points=>Array.from({length:N},(_,i)=>{const p=points[i%points.length].clone();p.z+=(Math.floor(i/points.length)-(N/points.length-1)/2)*.20;return p;}));
 const positions=Array.from({length:N},()=>new T.Vector3((rand()-.5)*16,(rand()-.5)*11,(rand()-.5)*9));const starts=positions.map(p=>p.clone());
 const material=new T.MeshStandardMaterial({color:0xffffff,metalness:.55,roughness:.27});const mesh=new T.InstancedMesh(new T.BoxGeometry(.195,.195,.195),material,N);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(mesh);const dummy=new T.Object3D();
 const colors=[0x6f8ca6,0x2d4d6b,0x16344d,0xb3c7d0,0xb28b64];for(let i=0;i<N;i++)mesh.setColorAt(i,new T.Color(colors[i%23===0?4:i%4]));mesh.instanceColor.needsUpdate=true;
 // A separate restrained star field is a scene element, not an image overlay.
 const starGeo=new T.BufferGeometry(),starPositions=new Float32Array(600*3);for(let i=0;i<600;i++){starPositions[i*3]=(rand()-.5)*18;starPositions[i*3+1]=(rand()-.5)*11;starPositions[i*3+2]=-3-rand()*4;}starGeo.setAttribute('position',new T.BufferAttribute(starPositions,3));const stars=new T.Points(starGeo,new T.PointsMaterial({color:0xc9deed,size:.018,transparent:true,opacity:.45}));scene.add(stars);
 let mode=0,start=performance.now(),elapsed=0,frame=0,last=0,visible=true,manual=false,auto=true,nextMode=13000,scatter=0,assembled=false,px=0,py=0,tx=0,ty=0;
 const labels=['An interface, built from the smallest details','Code, shaped into useful experiences','Connected layers. One coherent system.'];
 function select(i,user=false){mode=i;hero.dataset.chapter=String(i);stars.material.opacity=i === 1 ? .75 : .45;buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));state.textContent=labels[i];if(user){auto=false;nextMode=Infinity;}if(reduced.matches||manual){positions.forEach((p,j)=>p.copy(targets[mode][j]));render(performance.now(),true);}else if(user)resume();}
 buttons.forEach((b,i)=>{b.addEventListener('click',()=>select(i,true));b.addEventListener('keydown',e=>{let n=i;if(e.key==='ArrowRight'||e.key==='ArrowDown')n=(i+1)%3;else if(e.key==='ArrowLeft'||e.key==='ArrowUp')n=(i+2)%3;else if(e.key==='Home')n=0;else if(e.key==='End')n=2;else return;e.preventDefault();select(n,true);buttons[n].focus();});});
 function render(now,still=false){const t=still?10:elapsed/1000;px+=(tx-px)*.05;py+=(ty-py)*.05;group.rotation.y=-.35+(still?0:Math.sin(t*.22)*.13)+px*.3;group.rotation.x=.06+py*.1;group.rotation.z=Math.sin(t*.17)*.025;stars.rotation.y=t*.008;const destination=new T.Vector3();const intro=Math.min(1,elapsed/3500),ease=1-(1-intro)**3;
 for(let i=0;i<N;i++){const p=positions[i],goal=targets[mode][i];if(!still){const delay=(i%17)*.018,progress=Math.max(0,(ease-delay)/(1-delay)),arrival=progress*progress*(3-2*progress);const target=destination.copy(goal);if(elapsed<3500)target.lerpVectors(starts[i],goal,arrival);if(scatter>0){target.x+=Math.sin(i*1.73)*scatter;target.y+=Math.cos(i*.93)*scatter;target.z+=Math.sin(i*.41)*scatter;}p.lerp(target,.065);}dummy.position.copy(p);const motion=still?0:Math.max(0,1-ease);dummy.rotation.set(motion*Math.sin(i)*2,motion*Math.cos(i)*2,0);const size=still?1:.45+ease*.55;dummy.scale.setScalar(size);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
 scatter*=.962;mesh.instanceMatrix.needsUpdate=true;renderer.render(scene,camera);
 }
 function loop(now){frame=0;if(!visible||document.hidden||manual||reduced.matches)return;if(now-last>32){elapsed+=Math.min(80,now-last||32);if(!assembled&&elapsed>=3500){assembled=true;state.textContent=labels[mode];}if(auto&&elapsed>nextMode){select((mode+1)%3);nextMode+=11000;}render(now);last=now;}frame=requestAnimationFrame(loop);}
 function resume(){if(!frame&&!manual&&visible&&!document.hidden&&!reduced.matches){last=performance.now();frame=requestAnimationFrame(loop);}}
 function stop(){cancelAnimationFrame(frame);frame=0;}
 function resize(){const r=hero.getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.fov=r.width<700?48:40;camera.position.z=r.width<700?17:16;group.position.y=r.width<700?2.2:1.4;camera.updateProjectionMatrix();render(performance.now(),reduced.matches);}
 canvas.addEventListener('pointermove',e=>{if(reduced.matches||e.pointerType!=='mouse')return;const r=canvas.getBoundingClientRect();tx=(e.clientX-r.left)/r.width-.5;ty=(e.clientY-r.top)/r.height-.5;});canvas.addEventListener('pointerleave',()=>{tx=ty=0;});canvas.addEventListener('click',()=>{if(reduced.matches)return;scatter=4;resume();});
 pause.addEventListener('click',()=>{manual=!manual;hero.dataset.motionPaused=String(manual);pause.textContent=manual?'Resume motion':'Pause motion';manual?stop():resume();});replay.addEventListener('click',()=>{if(reduced.matches)return;elapsed=0;assembled=false;mode=0;auto=true;nextMode=13000;manual=false;hero.dataset.motionPaused='false';pause.textContent='Pause motion';positions.forEach((p,i)=>p.copy(starts[i]));select(0);resume();});
 function preference(){stop();pause.hidden=reduced.matches;replay.hidden=reduced.matches;if(reduced.matches){positions.forEach((p,j)=>p.copy(targets[mode][j]));render(performance.now(),true);}else resume();}
 new ResizeObserver(resize).observe(hero);new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)resume();else stop();},{rootMargin:'100px'}).observe(hero);document.addEventListener('visibilitychange',()=>document.hidden?stop():resume());reduced.addEventListener('change',preference);
 canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();stop();hero.classList.remove('webgl-ready');pause.hidden=replay.hidden=true;state.textContent='Mobile engineering / visual preview';});
 const nums=hero.querySelector('.world-numbers');for(let i=0;i<110;i++){const n=document.createElement('span');n.textContent=String(Math.floor(rand()*99)).padStart(2,'0');nums.append(n);}resize();preference();resume();
})();
