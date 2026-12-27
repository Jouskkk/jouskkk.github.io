/* Detailed view of 2X7J, chain A, using the same ribbon mesh and atom positions. The geometry is fixed.
   The detailed view shares the cover mesh and creates its GPU buffers on demand. */
(() => {
  'use strict';
  const host=document.querySelector('.viewer');
  const canvas=host.querySelector('canvas');
  const view=window.menDView;
  const swap=host.querySelector('[data-detail-look]');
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
  let rotation=identity(),opener=null,gl=null;
  let ribbon,dots,picked=null,shown=-1;
  const backdrop=document.querySelector('.macro');
  let orbit=0,manual=false,scrollFrame=0;

  const vertex=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 point;
  layout(location=1) in vec3 normal;
  layout(location=2) in float ao;
  uniform vec2 scale;
  ${view?.turns||''}
  ${view?.field||''}
  out float phase;
  out vec3 N;
  out float occ;
  out vec3 v;
  void main(){
    mat3 spin=viewBasis();
    vec3 local=point/128.-vec3(2.,-1.,2.);
    v=spin*local;
    phase=front(local);
    N=spin*normal;
    occ=ao;
    gl_Position=vec4(v.xy*scale,-v.z/80.,1.);
  }`;
  const fragment=`#version 300 es
  precision highp float;
  ${view?.ribbon||''}
  in vec3 N;
  in vec3 v;
  in float occ;
  out vec4 frag;
  void main(){
    if(phase>.034)discard;
    vec3 n=normalize(N);
    float depth=smoothstep(-29.,23.,v.z);
    float rim=pow(1.-abs(n.z),1.6);
    vec3 key=normalize(vec3(-.5,.84,.72));
    float soft=.5+.5*dot(n,key);
    float spec=pow(max(0.,dot(n,normalize(key+vec3(0.,0.,1.)))),32.);
    float edge=pow(max(0.,dot(n,normalize(vec3(.82,.25,.51)))),3.);
    float bottom=pow(max(0.,dot(n,normalize(vec3(-.25,-.85,.35)))),3.);
    float tint=smoothstep(-29.,34.,v.x-v.y);
    vec3 coat=mix(vec3(.31,.33,1.),vec3(.12,.82,1.),tint);
    vec3 pearl=mix(vec3(.69,.76,1.),vec3(.72,1.,1.),tint);
    vec3 color=coat*(.13+.73*soft*soft+.22*bottom)+vec3(.38,.21,1.)*bottom*.5;
    color+=pearl*(spec*.94+edge*.59+.51*rim);
    color*=mix(.26,1.47,depth)*(.22+.78*occ);
    frag=vec4(trace(pow(max(color,vec3(0.)),vec3(.78))),1.);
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
  function pass(vs,fs,count){
    const program=gl.createProgram();
    for(const [type,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=compile(type,code);
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    const u={};
    for(const key of ['rotation','scale','turns','reveal','pixelScale'])u[key]=gl.getUniformLocation(program,key);
    return {program,vao,u,count};
  }
  function load({pos,rgba,indices}){
    ribbon=pass(vertex,fragment,indices.length);
    buffer(gl.ARRAY_BUFFER,pos);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.SHORT,false,0,0);
    buffer(gl.ARRAY_BUFFER,rgba);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,3,gl.BYTE,true,4,0);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2,1,gl.UNSIGNED_BYTE,true,4,3);
    buffer(gl.ELEMENT_ARRAY_BUFFER,indices);
    const data=view.atomData();
    dots=pass(view.atomVertex(true),view.atomFragment(true),data.length/8);
    buffer(gl.ARRAY_BUFFER,data);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.SHORT,false,8,0);
    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);
  }
  function draw(){
    if(!ready)return;
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const scale=zoom/(48*Math.max(1,ratio));
    const amount=picked??view.progress;
    if(shown!==amount){
      shown=amount;
      const atomic=shown>=.5;
      host.classList.toggle('atoms',atomic);
      const title=atomic?(zh?'查看丝带模型':'Show ribbon'):(zh?'查看原子模型':'Show atoms');
      swap.title=title;swap.setAttribute('aria-label',title);
    }
    function bind({program,vao,u}){
      gl.useProgram(program);gl.bindVertexArray(vao);
      gl.uniform2f(u.scale,scale,scale*ratio);
      gl.uniform3f(u.turns,2.7+.18*orbit,.5+.62*orbit,.6+.12*orbit);
      gl.uniformMatrix3fv(u.rotation,false,rotation);
      gl.uniform1f(u.reveal,amount);
      if(u.pixelScale)gl.uniform1f(u.pixelScale,canvas.width*scale*.5);
    }
    if(amount<1){bind(ribbon);gl.drawElements(gl.TRIANGLES,ribbon.count,gl.UNSIGNED_SHORT,0)}
    if(amount>0){bind(dots);gl.drawArrays(gl.POINTS,0,dots.count)}
  }
  // Stop following the page as soon as the reader takes over the detail view.
  function followPage(){
    scrollFrame=0;
    if(!ready||!visible||manual||playing||dialog.open||document.hidden||
       reduced.matches||backdrop.classList.contains('stopped'))return;
    const rect=canvas.getBoundingClientRect();
    const next=Math.max(-1,Math.min(1,(innerHeight-rect.top-rect.bottom)/(innerHeight+rect.height)));
    if(Math.abs(orbit-next)>.0001 || (picked===null && shown!==view.progress)){orbit=next;draw()}
  }
  function scroll(){
    if(visible && !manual && !scrollFrame)scrollFrame=requestAnimationFrame(followPage);
  }
  window.addEventListener('scroll',scroll,{passive:true});
  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||!ready)return;
    const dpr=Math.min(2.7,Math.max(1.65,window.devicePixelRatio||1),2000/Math.max(w,h));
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
  function home(){stop();orbit=0;manual=true;picked=null;rotation=identity();setZoom(1)}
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
  async function prepare(){
    try{
      const mesh=await window.menDGeometry();
      if(gl.isContextLost())return;
      load(mesh);
      ready=true;stillOnly=false;
      host.classList.add('live');
      canvas.tabIndex=0;size();update();scroll();
    }catch(error){console.warn('Showing the still image of MenD',error);fallback()}
  }
  function start(){
    if(started)return;
    started=true;
    if(!view || !window.DecompressionStream)return fallback();
    gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});
    if(!gl)return fallback();
    prepare();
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
  canvas.addEventListener('webglcontextrestored',prepare);
  swap.addEventListener('click',()=>{
    picked=shown>=.5?0:1;
    draw();
  });
  play.addEventListener('click',()=>{manual=true;playing=!playing;update()});
  reset.addEventListener('click',home);
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    manual=true;stop();drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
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
    if(Object.hasOwn(dirs,e.key)){manual=true;stop();turn(...dirs[e.key].map(v=>v*.16))}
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
    if(visible){start();scroll()}
    update();
  }).observe(host);
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',()=>{if(reduced.matches)stop()});
})();
