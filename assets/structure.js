/* Ribbon view of 2X7J, chain A, from a PyMOL mesh. The geometry is fixed.
   Loading is deferred until the reader approaches the figure or opens the plate. */
(() => {
  'use strict';
  const host=document.querySelector('.viewer');
  const canvas=host.querySelector('canvas');
  const play=host.querySelector('[data-play]');
  const reset=host.querySelector('[data-reset]');
  const dialog=document.querySelector('#structure');
  const original=host.parentNode;
  const zoomIn=host.querySelector('[data-zoom="in"]');
  const zoomOut=host.querySelector('[data-zoom="out"]');
  const close=dialog.querySelector('[data-close]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const zh=document.documentElement.lang.startsWith('zh');
  const identity=()=>[1,0,0,0,1,0,0,0,1];
  let ready=false,playing=false,visible=false,started=false;
  let frame=0,last=0,drag=null,zoom=1,ratio=1;
  let rotation=identity(),opener=null,model=null,gl=null;
  let count,uScale,uRotation,uOutline,uTurns;

  const vertex=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 point;
  layout(location=1) in vec3 normal;
  layout(location=2) in float ao;
  uniform vec3 turns;
  uniform vec2 scale;
  uniform mat3 rotation;
  uniform float outline;
  out vec3 N;
  out float occ;
  out vec3 v;
  void main(){
    vec3 s=sin(turns), c=cos(turns);
    mat3 rx=mat3(1,0,0, 0,c.x,s.x, 0,-s.x,c.x);
    mat3 ry=mat3(c.y,0,-s.y, 0,1,0, s.y,0,c.y);
    mat3 rz=mat3(c.z,s.z,0, -s.z,c.z,0, 0,0,1);
    mat3 spin=rotation*rz*rx*ry;
    v=spin*(point/128.-vec3(2.,-1.,2.));
    N=spin*normal;
    occ=ao;
    gl_Position=vec4((v.xy+N.xy*outline)*scale,(-v.z+outline*2.2)/80.,1.);
  }`;
  const fragment=`#version 300 es
  precision highp float;
  in vec3 N;
  in vec3 v;
  in float occ;
  uniform float outline;
  out vec4 frag;
  float grainAt(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z)-.5;
  }
  void main(){
    vec3 n=normalize(N);
    float depth=smoothstep(-28.,26.,v.z);
    vec3 ink=mix(vec3(.024,.082,.55),vec3(.015,.15,.835),depth);
    float grain=grainAt(gl_FragCoord.xy*.9);
    if(outline>0.){
      frag=vec4(ink*(.92+.1*grain),1.);
      return;
    }
    float soft=.5+.5*dot(n,normalize(vec3(-.45,.87,.67)));
    float rim=pow(1.-abs(n.z),2.);
    float bounce=pow(max(0.,dot(n,normalize(vec3(.72,-.5,-.5)))),2.);
    float light=clamp((.18+.85*soft+.12*bounce)*(.21+.92*pow(occ,.91))*(.88+.33*depth),0.,1.);
    float density=clamp(1.22-1.22*light+.22*rim,.01,1.);
    float dots=1.-smoothstep(density-.13,density+.13,grain+.5);
    float shadows=clamp((density-.74)*3.8,0.,1.);
    vec3 tone=mix(vec3(1.),ink*(1.-.28*shadows),mix(dots,density,.22))+.08*grain;
    frag=vec4(tone,1.);
  }`;
  function compile(type,source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  function buffer(target,array) {
    const b=gl.createBuffer();
    gl.bindBuffer(target,b);
    gl.bufferData(target,array,gl.STATIC_DRAW);
  }
  function load(data) {
    const h=new Uint32Array(data,0,2);
    const nv=h[0]; count=h[1];
    if (nv!==50138 || count!==278220 || data.byteLength!==8+10*nv+2*count) throw Error('Invalid 2X7J mesh');
    const pos=new Int16Array(nv*3), rgba=new Uint8Array(nv*4);
    const delta=new Int16Array(data,8,nv*3);
    const colors=new Uint8Array(data,8+nv*6,nv*4);
    const indices=new Uint16Array(data,8+nv*10,count);
    for(let k=0;k<3;k++){
      let val=0;
      for(let i=0;i<nv;i++)pos[3*i+k]=(val+=delta[k*nv+i]);
    }
    for(let k=0;k<4;k++){
      let val=0;
      for(let i=0;i<nv;i++)rgba[4*i+k]=(val+=colors[k*nv+i]);
    }
    for(let i=1;i<count;i++)indices[i]+=indices[i-1];
    const prog=gl.createProgram();
    gl.attachShader(prog,compile(gl.VERTEX_SHADER,vertex));
    gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    uRotation=gl.getUniformLocation(prog,'rotation');
    uOutline=gl.getUniformLocation(prog,'outline');
    uScale=gl.getUniformLocation(prog,'scale');
    uTurns=gl.getUniformLocation(prog,'turns');
    buffer(gl.ARRAY_BUFFER,pos);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.SHORT,false,0,0);
    buffer(gl.ARRAY_BUFFER,rgba);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,3,gl.BYTE,true,4,0);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2,1,gl.UNSIGNED_BYTE,true,4,3);
    buffer(gl.ELEMENT_ARRAY_BUFFER,indices);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);
  }
  function draw(){
    if(!ready)return;
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const scale=zoom/(48*Math.max(1,ratio));
    gl.uniform2f(uScale,scale,scale*ratio);
    gl.uniform3f(uTurns,2.7,.5,.6);
    gl.uniformMatrix3fv(uRotation,false,rotation);
    // A thin offset back layer outlines the projected ribbon.
    gl.uniform1f(uOutline,.119);
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
    gl.uniform1f(uOutline,0);
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
  }
  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||!ready)return;
    const dpr=Math.min(2.7,Math.max(1.75,window.devicePixelRatio||1),2000/Math.max(w,h));
    const nx=Math.round(w*dpr),ny=Math.round(h*dpr);
    if(canvas.width!==nx||canvas.height!==ny){canvas.width=nx;canvas.height=ny}
    ratio=w/h;
    gl.viewport(0,0,canvas.width,canvas.height);draw();
  }
  // Rotate around screen axes so a drag keeps its direction from any viewpoint.
  function turn(dx,dy){
    const sx=Math.sin(dx),cx=Math.cos(dx),sy=Math.sin(dy),cy=Math.cos(dy);
    for(let i=0;i<9;i+=3){
      const x=rotation[i],y=rotation[i+1],z=rotation[i+2];
      const t=cx*z-sx*x;
      rotation[i]=cx*x+sx*z;
      rotation[i+1]=cy*y-sy*t;
      rotation[i+2]=sy*y+cy*t;
    }
    draw();
  }
  function tick(time){
    frame=0;
    if(!ready||!visible||!playing||document.hidden)return;
    const dt=Math.min(80,time-last);
    if(time-last>=32){last=time;turn(.000147*dt,0)}
    frame=requestAnimationFrame(tick);
  }
  function update(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;
    host.classList.toggle('moving',playing);
    const label=playing?(zh?'暂停旋转':'Pause rotation'):(zh?'自动旋转':'Auto-rotate');
    play.setAttribute('aria-label',label);play.title=label;
    if(playing&&ready&&visible&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function stop(){if(playing){playing=false;update()}}
  function setZoom(value){
    zoom=Math.max(.75,Math.min(2.5,value));
    zoomIn.disabled=zoom>=2.5;zoomOut.disabled=zoom<=.75;
    host.style.setProperty('--mag',zoom);draw();
  }
  function home(){stop();rotation=identity();setZoom(1)}
  let stillOnly=false,detailRequested=false;
  function detail(){
    if(detailRequested||!stillOnly||!dialog.open)return;
    detailRequested=true;
    // Keep the small print visible until the zoomable fallback has loaded.
    const image=new Image();
    image.onload=()=>{host.querySelector('.still').src=image.src};
    image.onerror=()=>{detailRequested=false};
    image.src='assets/chain.webp';
  }
  function fallback(){
    stillOnly=true;detail();
    ready=playing=false;update();
    host.classList.remove('live');
    canvas.tabIndex=-1;
  }
  async function unpack(encoded){
    try{
      model=encoded;
      const compressed=Uint8Array.from(atob(model),c=>c.charCodeAt(0));
      const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
      load(await new Response(stream).arrayBuffer());
      ready=true;stillOnly=false;
      host.classList.add('live');
      canvas.tabIndex=0;size();update();
    }catch(error){console.warn('Showing the still image of MenD',error);fallback()}
  }
  function start(){
    if(started)return;
    started=true;
    if(!window.DecompressionStream)return fallback();
    gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});
    if(!gl)return fallback();
    window.showMenD=unpack;
    const script=document.createElement('script');
    script.src='assets/mend.js';script.onerror=fallback;
    document.head.appendChild(script);
  }
  document.querySelectorAll('[data-expand]').forEach(el=>el.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    if(dialog.open)return;
    opener=el;start();
    original.style.height=host.getBoundingClientRect().height+'px';
    dialog.querySelector('.large-view').appendChild(host);
    dialog.showModal();dialog.scrollTop=0;detail();
    document.documentElement.classList.add('modal-open');
    visible=true;size();update();
  }));
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    stop();original.appendChild(host);original.style.height='';
    setZoom(1);document.documentElement.classList.remove('modal-open');
    size();opener?.focus({preventScroll:true});
  });

  zoomIn.addEventListener('click',()=>setZoom(zoom+.25));
  zoomOut.addEventListener('click',()=>setZoom(zoom-.25));
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
  canvas.addEventListener('webglcontextrestored',()=>{if(model)unpack(model)});
  play.addEventListener('click',()=>{playing=!playing;update()});
  reset.addEventListener('click',home);
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    stop();drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!e.isPrimary||!canvas.hasPointerCapture(e.pointerId))return;
    const speed=3.8/(Math.min(canvas.clientWidth,canvas.clientHeight)*zoom);
    turn((e.clientX-drag.x)*speed,(e.clientY-drag.y)*speed);
    drag={x:e.clientX,y:e.clientY};
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null});
  canvas.addEventListener('keydown',e=>{
    const dirs={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    if(Object.hasOwn(dirs,e.key)){stop();turn(...dirs[e.key].map(v=>v*.16))}
    else if(e.key==='Home')home();
    else if(dialog.open&&(e.key==='+'||e.key==='='))zoomIn.click();
    else if(dialog.open&&e.key==='-')zoomOut.click();
    else if(e.key===' ')play.click();
    else return;
    e.preventDefault();
  });
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible)start();
    update();
  }).observe(host);
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',()=>{if(reduced.matches)stop()});
})();
