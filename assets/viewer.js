/* A PyMOL mesh built from the public A chain of 2X7J. All work here is display only. */
(() => {
  'use strict';
  const host = document.querySelector('.viewer');
  const canvas = host.querySelector('canvas');
  const play = host.querySelector('[data-play]');
  const reset = host.querySelector('[data-reset]');
  const expand = host.querySelector('[data-expand]');
  const dialog = document.querySelector('#structure');
  const original = host.parentNode;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const zh = document.documentElement.lang.startsWith('zh');
  const gl = window.DecompressionStream && canvas.getContext('webgl2', {
    alpha: true, antialias: true, powerPreference:'low-power', preserveDrawingBuffer: false
  });
  let playing = !reduced.matches, visible = true, frame = 0, last = 0;
  let ready = false, phase = 0, drag = null, ratio = 1;
  let yaw=0, pitch=0, zoom=1;
  const config = {y:2.79, x:0.16, z:0.59, radius:50};
  const vertex = `#version 300 es
  precision highp float;
  layout(location = 0) in vec3 point;
  layout(location = 1) in vec3 normal;
  layout(location = 2) in float ao;
  uniform vec3 turns;
  uniform vec2 scale;
  out vec3 N;
  out float occ;
  out vec3 v;
  out vec3 local;
  void main(){
    vec3 s=sin(turns), c=cos(turns);
    mat3 rx=mat3(1,0,0, 0,c.x,s.x, 0,-s.x,c.x);
    mat3 ry=mat3(c.y,0,-s.y, 0,1,0, s.y,0,c.y);
    mat3 rz=mat3(c.z,s.z,0, -s.z,c.z,0, 0,0,1);
    mat3 spin=rz*rx*ry;
    local=point/128.;
    v=spin*(local-vec3(2.,-1.,2.));
    N=spin*normal;
    occ=ao;
    gl_Position=vec4(v.xy*scale,-v.z/80.,1.);
  }`;
  const fragment = `#version 300 es
  precision highp float;
  in vec3 N;
  in vec3 v;
  in vec3 local;
  in float occ;
  out vec4 frag;
  float sq(float x){return x*x;}
  void main(){
    vec3 n=normalize(N);
    vec3 l=normalize(vec3(-.53,.82,.56));
    vec3 eye=vec3(0.,0.,1.);
    float base=clamp(.54+local.x*.009+local.y*.013+local.z*.006,0.,1.);
    vec3 dye=mix(vec3(1.,.342,.128),vec3(1.,.63,.46),smoothstep(.05,.33,base));
    dye=mix(dye,vec3(1.,.768,.875),smoothstep(.25,.54,base));
    dye=mix(dye,vec3(.698,.542,1.),smoothstep(.45,.8,base));
    dye=mix(dye,vec3(.49,.395,1.),smoothstep(.8,1.,base));
    float soft=clamp(.49+.51*dot(n,l),0.,1.);
    float ao=.11+.89*pow(max(occ,.01),.79);
    float depth=smoothstep(-40.,29.,v.z);
    vec3 lavender=vec3(.67,.53,1.);
    vec3 amber=vec3(1.,.40,.17);
    vec3 ambient=mix(vec3(.19,.11,.27),vec3(.53,.50,.68),soft);
    vec3 diff=dye*(ambient+.74*soft*soft+.11)*ao;
    float hair=pow(max(0.,dot(n,normalize(l+eye))),22.);
    float rim=pow(1.-abs(n.z),2.3);
    float bounce=max(0.,dot(n,normalize(vec3(-.3,-.94,.01))));
    float edge=max(0.,dot(n,normalize(vec3(.96,.35,-.14))));
    vec3 color=diff+.42*hair*ao*vec3(1.,.94,.93)
      +ao*(.36*pow(edge,3.)*lavender+.21*bounce*amber)
      +(.21*rim+.09*sq(rim))*mix(amber,lavender,base)*(.46+.54*ao);
    color*=.70+.43*depth;
    color+=vec3(.075,.041,.12)*(1.-depth);
    color+=.18*pow(max(0.,dot(n,normalize(vec3(.5,.4,.6)))),50.)*ao;
    frag=vec4(color,1.);
  }`;
  let count, uScale, uTurns;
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
    const scale=zoom/config.radius;
    gl.uniform2f(uScale,scale,scale*ratio);
    gl.uniform3f(uTurns,config.x+pitch+.075*Math.sin(phase*.8), config.y+yaw+.32*Math.sin(phase),config.z+.035*Math.sin(phase*1.2));
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
  }
  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||!ready)return;
    const dpr=Math.min(2.5,Math.max(1.5,window.devicePixelRatio||1),1900/w);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ratio=w/h;
    gl.viewport(0,0,canvas.width,canvas.height);
    draw();
  }
  function tick(time){
    frame=0;
    if(!ready||!visible||!playing||document.hidden)return;
    if(time-last>=32){
      phase+=Math.min(64,time-last)*.00024;
      last=time; draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function update(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;
    host.classList.toggle('moving',playing);
    const label=playing?(zh?'暂停旋转':'Pause rotation'):(zh?'自动旋转':'Auto-rotate');
    play.setAttribute('aria-label',label);play.title=label;
    if(playing&&ready&&visible&&!document.hidden) frame=requestAnimationFrame(tick);
  }
  function stop(){if(playing){playing=false;update();}}
  const zoomIn=host.querySelector('[data-zoom="in"]');
  const zoomOut=host.querySelector('[data-zoom="out"]');
  function setZoom(value){
    zoom=Math.max(.75,Math.min(2.5,value));
    zoomIn.disabled=zoom>=2.5;zoomOut.disabled=zoom<=.75;
    host.style.setProperty('--mag',zoom);
    draw();
  }
  zoomIn.addEventListener('click',()=>setZoom(zoom+.25));
  zoomOut.addEventListener('click',()=>setZoom(zoom-.25));
  function home(){
    stop(); yaw=pitch=phase=0; setZoom(1);
  }
  function rotate(dx,dy){stop();yaw+=dx;pitch+=dy;draw();}
  function fallback(){
    ready=false;update();
    host.classList.remove('live');
    canvas.tabIndex=-1;
  }
  expand.addEventListener('click',()=>{
    dialog.querySelector('.large-view').appendChild(host);
    dialog.showModal();
    setZoom(1.1);
    document.documentElement.classList.add('modal-open');
    size();
  });
  dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    original.prepend(host);
    setZoom(1);
    document.documentElement.classList.remove('modal-open');
    size();expand.focus({preventScroll:true});
  });
  if(!gl){reset.addEventListener('click',()=>setZoom(1));return}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
  canvas.addEventListener('webglcontextrestored',()=>window.showMenD(model));
  play.addEventListener('click',()=>{playing=!playing;update()});
  reset.addEventListener('click',home);
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!e.isPrimary||!canvas.hasPointerCapture(e.pointerId))return;
    const speed=4.1/canvas.clientWidth;
    rotate((e.clientX-drag.x)*speed,(e.clientY-drag.y)*speed);
    drag={x:e.clientX,y:e.clientY};
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null});
  canvas.addEventListener('keydown',e=>{
    const dirs={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    if(dirs[e.key]) rotate(...dirs[e.key].map(v=>v*.16));
    else if(e.key==='Home')home();
    else if(dialog.open&&(e.key==='+'||e.key==='='))zoomIn.click();
    else if(dialog.open&&e.key==='-')zoomOut.click();
    else if(e.key===' ')play.click();
    else return;
    e.preventDefault();
  });
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(host);
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',()=>{if(reduced.matches)stop()});
  let model;
  window.showMenD=async encoded=>{
    try{
      model=encoded;
      const compressed=Uint8Array.from(atob(model), c=>c.charCodeAt(0));
      const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
      load(await new Response(stream).arrayBuffer());
      ready=true;
      host.classList.add('live');
      canvas.tabIndex=0; size(); update();
    }catch(e){console.warn('Using the still image of MenD',e);fallback()}
  };
  const script=document.createElement('script');
  script.src='assets/mend.js';
  document.head.appendChild(script);
})();
