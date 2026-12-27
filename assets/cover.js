/* Real-time MenD cover. Mouse and touch change the camera, never the coordinates. */
(() => {
  'use strict';
  const frame=document.querySelector('.stage-frame');
  const stage=frame.querySelector('.macro');
  const canvas=stage.querySelector('.protein');
  const full=document.querySelector('#stage-full');
  const idle=stage.querySelector('[data-spin]');
  const home=stage.querySelector('[data-home]');
  const fitting=stage.querySelector('[data-fit]');
  const looks=Array.from(stage.querySelectorAll('[data-look]'));
  const near=stage.querySelector('[data-near="in"]');
  const far=stage.querySelector('[data-near="out"]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const zh=document.documentElement.lang.startsWith('zh');
  const text=(cn,en)=>zh?cn:en;
  const clamp=(x,l,r)=>Math.max(l,Math.min(x,r));
  const identity=[1,0,0, 0,1,0, 0,0,1];

  // Column-major rotations composed in view space.
  function rotate(m, dx, dy, roll=0){
    const sx=Math.sin(dx), cx=Math.cos(dx), sy=Math.sin(dy), cy=Math.cos(dy);
    const c=Math.cos(roll), s=Math.sin(roll), out=[];
    for(let i=0;i<9;i+=3){
      const x=m[i]*cx+m[i+2]*sx;
      const z=m[i+2]*cx-m[i]*sx;
      const y=m[i+1]*cy-z*sy;
      out.push(c*x-s*y,s*x+c*y,m[i+1]*sy+z*cy);
    }
    return out;
  }

  const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float ao;
uniform mat3 basis;
uniform vec2 fit;
uniform vec2 centre;
out vec3 N;
out vec3 surface;
out vec3 position;
out float occlusion;
void main(){
  vec3 local=point/128. - vec3(2.,-1.,2.);
  surface=local;
  vec3 v=basis*local;
  N=basis*normal;
  position=v;
  occlusion=ao;
  float w=1.-v.z/225.;
  gl_Position=vec4(v.xy*fit-centre*w,-v.z/80.,w);
}`;
  const fragment=`#version 300 es
precision highp float;
in vec3 N;
in vec3 surface;
in vec3 position;
in float occlusion;
uniform vec2 lens;
uniform float cut;
out vec4 frag;
float spec(vec3 n,vec3 d,float e){return pow(max(0.,dot(n,normalize(d))),e);}
float grain(vec2 p){
 vec3 p3=fract(p.xyx*vec3(.1031,.103,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z)-.5;
}
vec3 film(vec3 x){return sqrt(clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.));}
void main(){
 vec3 v=normalize(vec3(-position.xy,225.-position.z));
 vec3 n=normalize(N);
 vec3 r=reflect(-v,n);
 float rim=1.-max(0.,dot(n,v));
 float edge=rim*rim;
 float lit=occlusion;
 float dz=smoothstep(-30.,25.,position.z);
 vec3 up=normalize(vec3(-.52+.38*lens.x,.91+.25*lens.y,.8));
 float wide=spec(n,up,1.3);
 float soft=spec(n,up,6.);
 float key=spec(r,up,26.);
 float strip=spec(r,vec3(.95,.05,-.54),10.)+spec(r,vec3(.16,.69,-.83),13.);
 float bottom=spec(r,vec3(.13,-.8,-.3),9.);
 float back=spec(r,vec3(-.66,.03,-.49),11.);
 float side=spec(n,vec3(.6,.38,-.35),2.);
 float low=spec(n,vec3(.33,-.97,.45),3.);
 float border=position.x-.18*position.y-cut;
 if(border<0.)discard;
 vec3 base=mix(vec3(.095,.23,.88),vec3(.68,.78,.94),smoothstep(-20.,20.,surface.x));
 vec3 primary=vec3(.91,.97,1.);
 vec3 accents=vec3(.018,.21,1.);
 vec3 warm=vec3(.075,.094,.94);
 vec3 top=vec3(.16,.83,1.);
 vec3 diffuse=base*(.04+.4*wide+.35*soft)+(.075*low+.28*side)*accents;
 vec3 specular=primary*(.11*soft+2.*key)+accents*(2.3*strip+.26*low)+1.05*warm*bottom+1.25*top*back;
 vec3 bounce=mix(top,accents,.5+.45*n.x);
 vec3 color=(diffuse*(.03+.97*lit*lit)+specular*(.044+.956*lit*lit));
 color+=edge*(.41*bounce+.43*edge*top)*(.17+.83*lit);
 color*=.085+1.61*dz;
 color+=vec3(.27,1.35,2.8)*exp(-border*1.05);
 color=film(color)+.019*grain(gl_FragCoord.xy);
 frag=vec4(color,1.);
}`;
  const atomVertex=`#version 300 es
precision highp float;
layout(location=0) in vec4 atom;
uniform mat3 basis;
uniform vec2 fit;
uniform vec2 centre;
uniform float pixelScale;
flat out float kind;
out vec3 position;
out float radius;
void main(){
 vec3 v=basis*(atom.xyz/128.-vec3(2.,-1.,2.));
 kind=atom.w;
 position=v;
 radius=kind<.5?.91:(kind<1.5?.84:(kind<2.5?.81:1.02));
 float w=1.-v.z/225.;
 gl_PointSize=2.*pixelScale*radius/w;
 gl_Position=vec4(v.xy*fit-centre*w,-v.z/80.,w);
}`;
  const atomFragment=`#version 300 es
precision highp float;
in vec3 position;
in float radius;
flat in float kind;
uniform vec2 lens;
uniform float cut;
out vec4 frag;
void main(){
 vec2 st=gl_PointCoord*2.-1.;
 st.y*=-1.;
 float rr=dot(st,st);
 float border=cut-position.x+.18*position.y;
 if(rr>1. || border<=0.)discard;
 float z=sqrt(max(0.,1.-rr));
 vec3 n=vec3(st,z);
 vec3 up=normalize(vec3(-.51+.28*lens.x,.75+.20*lens.y,1.12));
 vec3 halfWay=normalize(up+vec3(0.,0.,1.));
 float bright=max(0.,dot(up,n));
 float gloss=pow(max(0.,dot(halfWay,n)),31.);
 float edge=pow(1.-z,2.);
 float front=smoothstep(-27.,25.,position.z);
 vec3 material=kind<.5?vec3(.76,.83,.96):kind<1.5?vec3(.085,.35,1.):kind<2.5?vec3(1.,.24,.105):vec3(1.,.74,.05);
 vec3 color=material*(.16+.77*bright)+.58*gloss+edge*vec3(.03,.27,.76);
 color*=.2+.88*front;
 float d=position.z+z*radius;
 gl_FragDepth=.5-d/(160.*(1.-d/225.));
 color+=vec3(.19,.76,1.)*exp(-.92*border);
 frag=vec4(color,1.);
}`;

  let gl, ribbon, dots, hull;
  function program(vs,fs){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src); gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p,shader); gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    const u={};
    for(const name of ['fit','centre','basis','lens','cut','pixelScale'])u[name]=gl.getUniformLocation(p,name);
    return {p,vao,u};
  }
  function data(target,array){
    gl.bindBuffer(target,gl.createBuffer());
    gl.bufferData(target,array,gl.STATIC_DRAW);
  }
  function attribute(slot,n,kind,normalized,stride,offset){
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot,n,kind,normalized,stride,offset);
  }
  function setup(mesh){
    const {pos,rgba,indices}=mesh;
    ribbon=program(vertex,fragment);
    data(gl.ARRAY_BUFFER,pos);attribute(0,3,gl.SHORT,false,0,0);
    data(gl.ARRAY_BUFFER,rgba);attribute(1,3,gl.BYTE,true,4,0);attribute(2,1,gl.UNSIGNED_BYTE,true,4,3);
    data(gl.ELEMENT_ARRAY_BUFFER,indices);ribbon.count=indices.length;
    hull=window.menDBounds;
    if(!hull || hull.length<3)throw Error('Missing frame');
    const bytes=Uint8Array.from(atob(window.menDAtoms),c=>c.charCodeAt(0));
    if(bytes.length!==4507*8)throw Error('Invalid atom view');
    dots=program(atomVertex,atomFragment);
    data(gl.ARRAY_BUFFER,bytes);attribute(0,4,gl.SHORT,false,8,0);
    dots.count=bytes.length/8;
    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  }

  // Perspective bounds of the real geometry, including the atom layer.
  // Framing is independent of the displayed representation and never stretches it.
  function paint(mat){
    if(!available)return;
    const w=canvas.width,h=canvas.height;
    const a=hull;
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(let i=0;i<a.length;i+=3){
      const x=a[i],y=a[i+1],z=a[i+2];
      const d=1-(x*mat[2]+y*mat[5]+z*mat[8])/225;
      const u=(x*mat[0]+y*mat[3]+z*mat[6])/d,v=(x*mat[1]+y*mat[4]+z*mat[7])/d;
      x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v);
    }
    const compact=w/h<1.45;
    const usableH=compact ? Math.min(.85*h,h-120*h/cssH) : .90*h;
    const usableW=compact ? w*.94 : w*.875;
    const s=zoom*Math.min(usableW/(x1-x0+2.4),usableH/(y1-y0+2.4),Math.min(usableH,usableW)/47);
    const cut=122*(sweep*sweep*(3-2*sweep)-.5);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    function bind(layer){
      const {p,vao,u}=layer;
      gl.useProgram(p);gl.bindVertexArray(vao);
      gl.uniformMatrix3fv(u.basis,false,mat);
      gl.uniform2f(u.fit,2*s/w,2*s/h);
      gl.uniform2f(u.centre,s*(x0+x1)/w,s*(y0+y1)/h);
      gl.uniform2f(u.lens,clamp(offsetX,-1,1),clamp(-offsetY,-1,1));
      gl.uniform1f(u.cut,cut);
      if(u.pixelScale)gl.uniform1f(u.pixelScale,s);
    }
    if(sweep<1){bind(ribbon);gl.drawElements(gl.TRIANGLES,ribbon.count,gl.UNSIGNED_SHORT,0)}
    if(sweep>0){bind(dots);gl.drawArrays(gl.POINTS,0,dots.count)}
  }

  let available=false,visible=false,starting=false,job=0,stamp=0,cssH=1,cssW=1;
  let stopped=reduced.matches,drag=null,moved=false,tracked=false,changed=false;
  let zoom=1,zoomGoal=1,sweep=0,look=0,elapsed=0,originX=0,originY=0;
  let offsetX=0,offsetY=0,goalX=0,goalY=0,basis=identity,returnFocus=null;
  function initial(){
    return cssW/cssH<1.45 ? rotate(identity,.42,2.64,.16) : rotate(identity,.12,1.27,.045);
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h)return;
    const wasCompact=cssW/cssH<1.45;
    cssW=w;cssH=h;
    if(!available)return;
    // Limit the work needed on high-density screens and full-screen monitors.
    const dpr=Math.min(Math.max(devicePixelRatio || 1,1.32),2.45,2440/w,1950/h,Math.sqrt(3200000/(w*h)));
    const nx=Math.round(w*dpr),ny=Math.round(h*dpr);
    if(canvas.width!==nx || canvas.height!==ny){canvas.width=nx;canvas.height=ny}
    if(!changed && !full.open && wasCompact!==(w/h<1.45))basis=initial();
    gl.viewport(0,0,nx,ny);
    draw();
  }
  function draw(){paint(rotate(basis,offsetX,offsetY))}
  function freeze(){
    basis=rotate(basis,offsetX,offsetY);
    offsetX=offsetY=goalX=goalY=0;
    tracked=false;
  }
  function canRun(){
    return available && (visible||full.open) && !document.hidden &&
      !document.querySelector('dialog[open]:not(#stage-full)');
  }
  function schedule(){
    if(!job && canRun())job=requestAnimationFrame(tick);
  }
  function tick(now){
    job=0;
    if(!canRun()){stamp=0;return}
    const dt=stamp?Math.min(55,now-stamp):16;
    const idleMove=!tracked&&!drag&&!stopped;
    if(stamp&&idleMove&&dt<30&&look===sweep&&zoom===zoomGoal){schedule();return}
    stamp=now;
    // Hover takes control immediately. Holding still leaves a completely still image.
    if(idleMove){
      elapsed+=dt*.001;
      goalX=.32*Math.sin(elapsed*.4);
      goalY=.13*Math.sin(elapsed*.56);
    }
    const k=1-Math.exp(-dt/94);
    function settle(from,to){return Math.abs(from-to)<.00033?to:from+(to-from)*k}
    offsetX=settle(offsetX,goalX);offsetY=settle(offsetY,goalY);
    zoom=reduced.matches?zoomGoal:settle(zoom,zoomGoal);
    sweep=reduced.matches?look:sweep+clamp(look-sweep,-dt/560,dt/560);
    draw();
    if(idleMove || offsetX!==goalX || offsetY!==goalY || zoom!==zoomGoal || look!==sweep)schedule();
    else stamp=0;
  }
  function label(el,value){el.title=value;el.setAttribute('aria-label',value)}
  function sync(){
    stage.classList.toggle('stopped',stopped);
    stage.classList.toggle('atomic',look===1);
    label(idle,stopped?text('开启跟随和缓慢转动','Enable pointer tracking and drift'):text('暂停跟随和缓慢转动','Pause pointer tracking and drift'));
    label(fitting,full.open?text('退出大图','Exit expanded view'):text('展开三维模型','Expand 3D view'));
    near.disabled=zoomGoal>=2.75;far.disabled=zoomGoal<=.75;
    for(const el of looks)el.setAttribute('aria-pressed',String((el.dataset.look==='atoms')===Boolean(look)));
    schedule();
  }
  function toggle(){
    if(!stopped)freeze();
    stopped=!stopped;
    elapsed=0;originX=originY=0;
    sync();
  }
  function restore(){
    changed=false;tracked=false;drag=null;
    basis=initial();offsetX=offsetY=goalX=goalY=elapsed=originX=originY=0;
    zoomGoal=1;sync();
  }
  function magnify(amount){zoomGoal=clamp(zoomGoal+amount,.75,2.75);sync()}
  for(const el of stage.querySelectorAll('button[aria-label]'))el.title=el.getAttribute('aria-label');
  idle.addEventListener('click',toggle);
  home.addEventListener('click',restore);
  near.addEventListener('click',()=>magnify(.25));
  far.addEventListener('click',()=>magnify(-.25));
  for(const el of looks)el.addEventListener('click',()=>{
    look=Number(el.dataset.look==='atoms');
    sync();
  });

  function expand(){
    if(full.open){full.close();return}
    if(!available)return;
    returnFocus=document.activeElement===fitting?fitting:canvas;
    tracked=true;goalX=offsetX;goalY=offsetY;
    full.append(stage);
    full.showModal();
    document.documentElement.classList.add('modal-open');
    canvas.focus({preventScroll:true});
    resize();sync();
  }
  fitting.addEventListener('click',expand);
  full.addEventListener('close',()=>{
    fingers.clear();pinchStart=null;stage.classList.remove('held');
    frame.append(stage);
    document.documentElement.classList.remove('modal-open');
    zoom=zoomGoal=1;tracked=false;drag=null;originX=originY=0;
    resize();sync();
    returnFocus?.focus({preventScroll:true});
  });
  canvas.addEventListener('wheel',e=>{
    if(!full.open || e.ctrlKey)return;
    e.preventDefault();
    if(e.deltaY)magnify(-Math.sign(e.deltaY)*Math.min(.25,Math.abs(e.deltaY)*.004));
  },{passive:false});
  function aim(e){
    const r=canvas.getBoundingClientRect();
    return [clamp(2*(e.clientX-r.left)/r.width-1,-1,1),clamp(2*(e.clientY-r.top)/r.height-1,-1,1)];
  }
  function release(){
    if(!tracked)return;
    tracked=false;elapsed=0;originX=originY=0;schedule();
  }
  function follow(e){
    if(!available || stopped || drag || e.buttons || e.pointerType==='touch' || !canRun())return;
    if(!(e.target instanceof Element) || e.target.closest('button,.stage-actions,.representations'))return;
    if(!full.open && !e.target.closest('#home')){release();return}
    const [u,v]=aim(e);
    tracked=true;
    goalX=(u-originX)*1.12;
    goalY=(v-originY)*.62;
    schedule();
  }
  window.addEventListener('pointermove',follow,{passive:true});
  document.documentElement.addEventListener('pointerleave',release);
  window.addEventListener('blur',release);
  // Inline, keep vertical page scrolling. In the expanded viewer two fingers zoom the model.
  const fingers=new Map();
  let pinchStart=null;
  function distance(){
    const [p,q]=fingers.values();
    return Math.hypot(p.x-q.x,p.y-q.y);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!available || e.button!==0)return;
    if(full.open && e.pointerType==='touch'){
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      canvas.setPointerCapture(e.pointerId);
      if(fingers.size===2){
        pinchStart={width:Math.max(1,distance()),value:zoom};
        drag=null;moved=tracked=true;
        return;
      }
    }
    if(!e.isPrimary)return;
    moved=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    goalX=offsetX;goalY=offsetY;
    stage.classList.add('held');
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(fingers.has(e.pointerId)){
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pinchStart && fingers.size===2){
        zoomGoal=zoom=clamp(pinchStart.value*distance()/pinchStart.width,.75,2.75);
        sync();return;
      }
    }
    if(!drag || e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!moved && Math.hypot(dx,dy)<5)return;
    if(!moved)freeze();
    changed=moved=true;
    const speed=4.5/(Math.min(cssW,cssH)*Math.sqrt(zoom));
    basis=rotate(basis,dx*speed,dy*speed);
    drag.x=e.clientX;drag.y=e.clientY;
    schedule();
  });
  function end(e){
    fingers.delete(e.pointerId);
    if(pinchStart && fingers.size<2){
      pinchStart=null;stage.classList.remove('held');
    }
    if(!drag || e.pointerId!==drag.id)return;
    if(moved){
      if(e.pointerType==='touch'){
        tracked=false;elapsed=0;originX=originY=0;
      }else{
        tracked=true;
        [originX,originY]=aim(e);
      }
    }
    drag=null;
    stage.classList.remove('held');
    schedule();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,end);
  canvas.addEventListener('click',e=>{
    if(!available){document.querySelector('.focus-link').click();return}
    if(moved){moved=false;return}
    if(!full.open && !e.metaKey && !e.ctrlKey)expand();
  });
  canvas.addEventListener('keydown',e=>{
    const dir={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,-.16],ArrowDown:[0,.16]};
    if(Object.hasOwn(dir,e.key)){
      freeze();changed=tracked=true;
      basis=rotate(basis,...dir[e.key]);schedule();
    }else if(e.key===' ')toggle();
    else if(e.key==='Enter')expand();
    else if(e.key==='Home'||e.key==='0')restore();
    else if(full.open && (e.key==='+'||e.key==='='))magnify(.25);
    else if(full.open && e.key==='-')magnify(-.25);
    else return;
    e.preventDefault();
  });
  function fallback(){
    fingers.clear();pinchStart=null;
    available=starting=false;canvas.tabIndex=-1;
    stage.classList.remove('ready','held');drag=null;
    if(full.open)full.close();
    if(job)cancelAnimationFrame(job);
    job=stamp=0;
  }
  async function start(){
    if(starting || available || !window.DecompressionStream)return;
    starting=true;
    try{
      if(!gl)gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
      if(!gl)return fallback();
      const mesh=await window.menDGeometry();
      if(gl.isContextLost())return fallback();
      setup(mesh);available=true;
      cssW=canvas.clientWidth;cssH=canvas.clientHeight;
      if(!changed)basis=initial();
      canvas.tabIndex=0;
      resize();stage.classList.add('ready');sync();
    }catch(error){console.warn('MenD · static view',error);fallback()}
  }
  reduced.addEventListener('change',()=>{if(reduced.matches && !stopped)toggle()});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
  canvas.addEventListener('webglcontextrestored',start);
  document.addEventListener('visibilitychange',schedule);
  for(const d of document.querySelectorAll('dialog'))d.addEventListener('close',schedule);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible){
      if(!starting)start();
      if(available){draw();schedule()}
    }
  }).observe(frame);
})();
