// Original, dependency-free 3D builder workbench. No network requests or persistent state.
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cubeVertices=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
const faces=[[0,1,2,3],[4,5,6,7],[0,4,7,3],[1,5,6,2],[0,1,5,4],[3,2,6,7]];
const nodes=[{p:[0,0,0],s:1.1,c:0},{p:[-2.2,.15,1.05],s:.52,c:1},{p:[.15,-1.7,-2],s:.51,c:2},{p:[2.3,.2,-.7],s:.55,c:1},{p:[-.75,1.1,2.05],s:.43,c:2}];
const palette=[['#487e73','#84dcb2','#2f7b69','#317c62','#97e8ba','#235244'],['#36577e','#9bc9f9','#2f5277','#4d76a9','#afd8ff','#2a3f64'],['#614794','#c4abf8','#59447a','#855db1','#d2b8ff','#483665']];
function setup(scene){
 const canvas=scene.querySelector('canvas'),toggle=scene.querySelector('[data-scene-toggle]'),context=canvas?.getContext('2d');
 if(!context)return;
 let w=0,h=0,dpr=1,raf=0,visible=true,paused=reduceMotion.matches,pointer=[0,0],alive=true;
 const render=(time=0)=>{
  if(!w||!h)return;
  context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,w,h);
  const m=Math.min(w,h),scale=m*.147,angle=-.63+(paused?0:Math.sin(time*.00025)*.17)+pointer[0]*.17,pitch=.55+pointer[1]*.08;
  const rotate=([x,y,z])=>{const a=x*Math.cos(angle)-z*Math.sin(angle),b=x*Math.sin(angle)+z*Math.cos(angle);return [a,y*Math.cos(pitch)-b*Math.sin(pitch),y*Math.sin(pitch)+b*Math.cos(pitch)]};
  const project=p=>{const [x,y,z]=rotate(p),perspective=8/(8+z);return [w*.51+x*scale*perspective,h*.49+y*scale*perspective,z]};
  const line=(a,b,stroke,width=1)=>{context.beginPath();context.moveTo(a[0],a[1]);context.lineTo(b[0],b[1]);context.strokeStyle=stroke;context.lineWidth=width;context.stroke()};
  const polygon=(points,fill,stroke,width=1)=>{context.beginPath();points.forEach((p,i)=>i?context.lineTo(p[0],p[1]):context.moveTo(p[0],p[1]));context.closePath();context.fillStyle=fill;context.fill();if(stroke){context.strokeStyle=stroke;context.lineWidth=width;context.stroke()}};
  // An isometric deck with circuit traces grounds the floating modules.
  const ground=2.15, corners=[[-3.7,ground,-3.7],[3.7,ground,-3.7],[3.7,ground,3.7],[-3.7,ground,3.7]];
  const deck=corners.map(project),lower=corners.map(([x,y,z])=>project([x,y+.18,z]));
  polygon([deck[0],deck[1],lower[1],lower[0]],'#132b36','#41677874');
  polygon([deck[1],deck[2],lower[2],lower[1]],'#173744','#41677874');
  polygon([deck[2],deck[3],lower[3],lower[2]],'#23444d','#41677874');
  polygon([deck[3],deck[0],lower[0],lower[3]],'#0d2530','#41677874');
  polygon(deck,'#15313a82','#75b9bb8a',1.3);
  for(let i=-3.5;i<=3.5;i+=.5){line(project([i,ground,-3.5]),project([i,ground,3.5]),'#8fc8cd24');line(project([-3.5,ground,i]),project([3.5,ground,i]),'#8fc8cd24')}
  const trace=[[-3.4,ground,1.8],[-2.1,ground,1.8],[-2.1,ground,.8],[-1,ground,.8]];
  for(let i=1;i<trace.length;i++)line(project(trace[i-1]),project(trace[i]),'#8cf6be9c',1.8);
  const trace2=[[3.4,ground,-2.2],[2.8,ground,-2.2],[2.8,ground,-1.2],[1.6,ground,-1.2]];
  for(let i=1;i<trace2.length;i++)line(project(trace2[i-1]),project(trace2[i]),'#b3a5fd9c',1.7);
  // Concentric segmented guide ring: 3D projected, rather than a flat CSS effect.
  for(let ring of [2.0,3.0]){
    const samples=32;
    for(let i=0;i<samples;i++){
      const a=i/samples*Math.PI*2,b=(i+.7)/samples*Math.PI*2;
      line(project([Math.cos(a)*ring,ground-.02,Math.sin(a)*ring]),project([Math.cos(b)*ring,ground-.02,Math.sin(b)*ring]),ring===2?'#b6ffd446':'#86c6e92b',1.1);
    }
  }
  const halo=context.createRadialGradient(w*.51,h*.49,0,w*.51,h*.49,m*.48);halo.addColorStop(0,'#61e8ae18');halo.addColorStop(1,'#61e8ae00');context.fillStyle=halo;context.fillRect(0,0,w,h);
  const world=nodes.map((n,i)=>({...n,p:[n.p[0],n.p[1]+(paused?0:Math.sin(time*.0012+i*1.7)*.10),n.p[2]]}));
  for(let i=1;i<world.length;i++){
   const a=world[0].p,b=world[i].p,pa=project(a),pb=project(b);
   context.setLineDash([4,6]);line(pa,pb,'#91ffca9c',1.7);context.setLineDash([]);
   const t=paused?.5:((time*.00025+i*.21)%1),p=project(a.map((v,j)=>v+(b[j]-v)*t));
   context.beginPath();context.arc(p[0],p[1],3.2,0,Math.PI*2);context.fillStyle='#c8ffde';context.shadowColor='#81ffc9';context.shadowBlur=12;context.fill();context.shadowBlur=0;
  }
  const polygons=[];
  world.forEach((n,index)=>{
   const v=cubeVertices.map(([x,y,z])=>project([n.p[0]+x*n.s,n.p[1]+y*n.s,n.p[2]+z*n.s]));
   faces.forEach((face,f)=>{const pts=face.map(i=>v[i]),depth=pts.reduce((a,p)=>a+p[2],0)/4;polygons.push({pts,depth,c:n.c,f,index});});
  });
  polygons.sort((a,b)=>b.depth-a.depth);
  polygons.forEach(({pts,c,f,index})=>{
   const dark=palette[c][f],boundsY=pts.map(p=>p[1]),low=Math.min(...boundsY),high=Math.max(...boundsY);
   let fill=dark;
   if(high-low>.1){const faceLight=context.createLinearGradient(0,low,0,high);faceLight.addColorStop(0,dark);faceLight.addColorStop(1,dark+'ba');fill=faceLight;}
   polygon(pts,fill,index===0?'#c7ffe1a0':'#b5d6ff80',index===0?1.35:.85);
   // Inlaid translucent surface geometry, attached to the actual 3D face.
   if(f===4||f===1||f===3){
    const point=(u,v)=>{const a=pts[0],b=pts[1],c=pts[2],d=pts[3];return [(1-u)*(1-v)*a[0]+u*(1-v)*b[0]+u*v*c[0]+(1-u)*v*d[0],(1-u)*(1-v)*a[1]+u*(1-v)*b[1]+u*v*c[1]+(1-u)*v*d[1]]};
    if(f===4){polygon([point(.22,.22),point(.78,.22),point(.78,.78),point(.22,.78)],'#142b35a0','#e2fff1b0');
     polygon([point(.36,.36),point(.64,.36),point(.64,.64),point(.36,.64)],index===0?'#c3ffe0':'#e6f1ff','#e3fff5');}
    else {for(let j=0;j<3;j++)line(point(.18,.26+j*.12),point(j===2?.62:.8,.26+j*.12),'#d5f8ed84',index===0?1.5:.8);}
   }
  });
  scene.dataset.rendered='true';
 };
 const frame=t=>{raf=0;if(!alive||!visible||document.hidden)return;render(t);if(!paused)raf=requestAnimationFrame(frame)};
 const refresh=()=>{if(raf)cancelAnimationFrame(raf);raf=0;if(visible&&!document.hidden){if(paused)render();else raf=requestAnimationFrame(frame)}};
 const resize=()=>{const rect=scene.getBoundingClientRect();w=rect.width;h=rect.height;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(w*dpr));canvas.height=Math.max(1,Math.round(h*dpr));refresh()};
 const updateToggle=()=>{if(!toggle)return;toggle.hidden=false;toggle.textContent=paused?'Play visual':'Pause visual';};
 toggle?.addEventListener('click',()=>{paused=!paused;pointer=[0,0];updateToggle();refresh()});
 scene.addEventListener('pointermove',e=>{if(paused||e.pointerType==='touch')return;const r=scene.getBoundingClientRect();pointer=[clamp((e.clientX-r.left)/r.width-.5,-.5,.5),clamp((e.clientY-r.top)/r.height-.5,-.5,.5)]});
 scene.addEventListener('pointerleave',()=>{pointer=[0,0]});
 reduceMotion.addEventListener?.('change',e=>{if(e.matches){paused=true;pointer=[0,0];updateToggle();refresh()}});
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;refresh()});
 observer.observe(scene);
 const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(scene);
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('pagehide',e=>{if(!e.persisted){alive=false;observer.disconnect();resizeObserver.disconnect();if(raf)cancelAnimationFrame(raf)}});
 resize();updateToggle();
}
document.querySelectorAll('[data-network-scene]').forEach(scene=>{try{setup(scene)}catch{/* Keep the original SVG illustration when canvas cannot initialize. */}});
