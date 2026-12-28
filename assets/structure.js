/* Detailed view of 2X7J, chain A, using the same ribbon mesh and atom positions. The geometry is fixed.
   The detailed view shares the cover mesh and creates its GPU buffers on demand. */
(() => {
  'use strict';
  const host=document.querySelector('.viewer');
  const canvas=host.querySelector('canvas');
  const view=window.menDView;
  const lamp=view?.createLamp();
  const swap=host.querySelector('[data-detail-look]');
  const play=host.querySelector('[data-play]');
  const reset=host.querySelector('[data-reset]');
  const dialog=document.querySelector('#structure');
  const original=host.parentNode;
  const zoomIn=host.querySelector('[data-zoom="in"]');
  const zoomOut=host.querySelector('[data-zoom="out"]');
  const close=dialog.querySelector('[data-close]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let zh=document.documentElement.lang.startsWith('zh');
  const identity=()=>[1,0,0,0,1,0,0,0,1];
  let ready=false,playing=false,visible=false,started=false;
  let frame=0,last=0,drag=null,zoom=1,ratio=1;
  let rotation=identity(),opener=null,gl=null;
  let ribbon,dots,surface,picked=null,shown=-1;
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
  centroid out vec3 N;
  centroid out float occlusion;
  centroid out vec3 position;
  centroid out vec3 materialPoint;
  void main(){
    mat3 spin=viewBasis();
    vec3 local=point/128.-vec3(2.,-1.,2.);
    vec3 v=spin*local;position=v;
    materialPoint=local;
    phase=front(local);
    N=spin*normal;
    occlusion=ao;
    gl_Position=vec4(v.xy*scale,-v.z/80.,1.);
  }`;
  const fragment=`#version 300 es
  precision highp float;
  ${view?.color||''}
  ${view?.ribbon||''}
  ${view?.mineral||''}
  ${view?.refraction(false)||''}
  centroid in vec3 N;
  centroid in vec3 position;
  centroid in vec3 materialPoint;
  centroid in float occlusion;
  out vec4 frag;
  void main(){
    if(phase>.034)discard;
    vec3 eye=vec3(0.,0.,1.);
    vec4 glass=inside(N,position,eye,occlusion);
    vec3 polished=mineralLight(N,materialPoint,position,eye,lens,occlusion,glass);
    frag=vec4(trace(polished),1.);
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
  function pass(vs,fs,count,shared){
    const program=gl.createProgram();
    for(const [type,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=compile(type,code);
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    const vao=shared||gl.createVertexArray();
    gl.bindVertexArray(vao);
    const u={};
    for(const key of ['rotation','scale','turns','reveal','pixelScale','charged','daylight','porcelain','clarity','lens'])u[key]=gl.getUniformLocation(program,key);
    u.tones=gl.getUniformLocation(program,'tones[0]');
    return {program,vao,u,count};
  }
  function meshBuffers({pos,rgba,indices}){
    buffer(gl.ARRAY_BUFFER,pos);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.SHORT,false,0,0);
    buffer(gl.ARRAY_BUFFER,rgba);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,3,gl.BYTE,true,4,0);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2,1,gl.UNSIGNED_BYTE,true,4,3);
    buffer(gl.ELEMENT_ARRAY_BUFFER,indices);
  }
  async function loadSurface(owner){
    try{
      const mesh=await window.menDGeometry(true);
      if(!ready||ribbon!==owner||gl.isContextLost())return;
      const layer=pass(view.surfaceVertex(true),view.surfaceFragment(true),mesh.indices.length);
      meshBuffers(mesh);gl.bindVertexArray(null);
      surface=layer;shown=-1;
      draw();
      try{
        if(await view.attachField(gl,layer,()=>ready&&layer===surface)){
          shown=-1;draw();
        }
      }catch(error){console.warn('MenD · detail field unavailable',error)}
    }catch(error){console.warn('MenD · detail surface unavailable',error)}
  }
  function load(mesh){
    shown=-1;surface=null;
    ribbon=pass(vertex,fragment,mesh.indices.length);
    meshBuffers(mesh);
    try{ribbon.optics=view.optics(gl,ribbon,fs=>pass(vertex,fs,ribbon.count,ribbon.vao))}
    catch(error){console.warn('MenD · detail analytic light only',error)}
    try{ribbon.resolve=view.smoothEdges(gl,pass)}
    catch(error){console.warn('MenD · detail hardware antialiasing only',error)}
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
    const amount=Math.min(picked??view.progress,surface?.charged?3:surface?2:1);
    const travel=Math.max(0,Math.min(1,3-amount));
    if(shown!==amount){
      const active=Math.round(amount);
      const next=(active+1)%(surface?.charged?4:surface?3:2);
      shown=amount;
      host.classList.toggle('atoms',active===1);
      host.classList.toggle('surface',active===2);
      host.dataset.next=['ribbon','atoms','surface','potential'][next];
      dialog.querySelector('.esp-detail').hidden=amount<2.9||!surface?.charged;
      const title=(zh?['查看丝带模型','查看原子模型','查看分子表面','查看静电势表面']:['Show ribbon','Show atoms','Show molecular surface','Show electrostatic potential'])[next];
      swap.title=title;swap.setAttribute('aria-label',title);
    }
    const origin=[2.7+.18*orbit,.5+.62*orbit,.6+.12*orbit];
    const blend=dialog.open||!document.querySelector('main.carry')?0:Math.min(1,Math.max(0,(view.progress-2)*1.3));
    const dock=view.dock;
    const angles=origin.map((v,i)=>v+(dock[i]-v)*blend);
    function bind({program,vao,u}){
      gl.useProgram(program);gl.bindVertexArray(vao);
      gl.uniform2f(u.scale,scale,scale*ratio);
      gl.uniform3f(u.turns,...angles);
      gl.uniformMatrix3fv(u.rotation,false,rotation);
      gl.uniform1f(u.reveal,amount);
      if(u.charged)gl.uniform1f(u.charged,surface?.charged?1:0);
      gl.uniform3fv(u.tones,view.tones);
      if(u.daylight)gl.uniform1f(u.daylight,view.day);
      if(u.porcelain)gl.uniform1f(u.porcelain,view.porcelain);
      if(u.clarity)gl.uniform1f(u.clarity,view.clarity);
      if(u.lens)gl.uniform2f(u.lens,lamp.at[0]*travel,lamp.at[1]*travel);
      if(u.pixelScale)gl.uniform1f(u.pixelScale,canvas.width*scale*.5);
    }
    if(amount<1){
      if(ribbon.optics)ribbon.optics(bind,scale*.5,scale*ratio*.5);
      else{bind(ribbon);gl.drawElements(gl.TRIANGLES,ribbon.count,gl.UNSIGNED_INT,0)}
    }
    if(amount>1){
      bind(surface);gl.enable(gl.CULL_FACE);
      gl.drawElements(gl.TRIANGLES,surface.count,gl.UNSIGNED_SHORT,0);
      gl.disable(gl.CULL_FACE);
    }
    if(amount>0&&amount<2){bind(dots);gl.drawArrays(gl.POINTS,0,dots.count)}
    if(ribbon.resolve)ribbon.resolve(view.day);
  }
  // After a drag, keep the chosen angle but let the surface follow the page.
  function followPage(){
    scrollFrame=0;
    if(!ready||!visible||playing||dialog.open||original.closest('.docked')||document.hidden||
       reduced.matches||backdrop.classList.contains('stopped'))return;
    const rect=canvas.getBoundingClientRect();
    const next=manual?orbit:Math.max(-1,Math.min(1,(innerHeight-rect.top-rect.bottom)/(innerHeight+rect.height)));
    if(Math.abs(orbit-next)>.0001 || (picked===null && shown!==view.progress)){orbit=next;draw()}
  }
  function scroll(){
    if(visible && !scrollFrame)scrollFrame=requestAnimationFrame(followPage);
  }
  window.addEventListener('scroll',scroll,{passive:true});
  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||!ready)return;
    const dpr=Math.min(2.95,Math.max(2,window.devicePixelRatio||1),2480/Math.max(w,h));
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
    view.inspectRotation=rotation;
    if(dialog.open)window.dispatchEvent(new Event('mend-turn'));
    draw();
  }
  let lampStamp=0;
  function tick(time){
    frame=0;
    if(!ready||!visible||document.hidden)return;
    const lighting=lamp.moving;
    if(lighting)lamp.step(lampStamp?Math.min(80,time-lampStamp):16);
    lampStamp=lamp.moving?time:0;
    const dt=Math.min(80,time-last);
    if(playing&&time-last>=32){last=time;turn(.000147*dt,0)}
    else if(lighting)draw();
    if(playing||lamp.moving)frame=requestAnimationFrame(tick);
  }
  function update(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;
    host.classList.toggle('moving',playing);
    const label=playing?(zh?'暂停旋转':'Pause rotation'):(zh?'自动旋转':'Auto-rotate');
    play.setAttribute('aria-label',label);play.title=label;
    if(ready&&visible&&!document.hidden&&(playing||lamp.moving))frame=requestAnimationFrame(tick);
  }
  function stop(){if(playing){playing=false;update()}}
  function setZoom(value){
    zoom=Math.max(.75,Math.min(2.5,value));
    zoomIn.disabled=zoom>=2.5;zoomOut.disabled=zoom<=.75;
    host.style.setProperty('--mag',zoom);draw();
  }
  function home(){lamp?.hold(0,0);stop();orbit=0;manual=true;picked=null;rotation=identity();view.inspectRotation=rotation;setZoom(1)}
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
      loadSurface(ribbon);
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
    opener=el;
    if(el.classList.contains('charge-key'))picked=3;
    start();
    original.style.height=host.getBoundingClientRect().height+'px';
    dialog.querySelector('.large-view').appendChild(host);
    dialog.showModal();dialog.scrollTop=0;detail();
    document.documentElement.classList.add('modal-open');
    visible=true;size();update();
  }));
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    lamp?.hold(0,0);
    stop();original.appendChild(host);original.style.height='';
    if(opener?.classList.contains('charge-key'))picked=null;
    setZoom(1);document.documentElement.classList.remove('modal-open');
    size();opener?.focus({preventScroll:true});
  });

  zoomIn.addEventListener('click',()=>setZoom(zoom+.25));
  zoomOut.addEventListener('click',()=>setZoom(zoom-.25));
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
  canvas.addEventListener('webglcontextrestored',prepare);
  swap.addEventListener('click',()=>{
    const next=(Math.round(shown)+1)%(surface?.charged?4:surface?3:2);
    picked=next===view.progress?null:next;
    draw();
  });
  play.addEventListener('click',()=>{manual=true;playing=!playing;update()});
  reset.addEventListener('click',home);
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    lamp?.hold();
    manual=true;stop();drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
  });
  function aimLight(e){
    if(!ready||!visible||drag||shown>=3||e.buttons||e.pointerType==='touch'||
       view.choosing||reduced.matches||backdrop.classList.contains('stopped'))return;
    if(e.type==='pointerleave')lamp.aim(0,0);
    else{
      const r=canvas.getBoundingClientRect();
      lamp.aim(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
    }
    if(!frame&&lamp.moving)frame=requestAnimationFrame(tick);
  }
  canvas.addEventListener('pointerleave',aimLight);
  canvas.addEventListener('pointermove',e=>{
    if(!drag){aimLight(e);return}
    if(!e.isPrimary||!canvas.hasPointerCapture(e.pointerId))return;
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
    if(visible){start();scroll();if(ready)draw()}
    update();
  }).observe(host);
  window.addEventListener('mend-view',()=>{
    // Manual previews last until the next change of scroll phase. The
    // inspector must not keep turning unseen after the particle handoff.
    if(!dialog.open){
      picked=null;
      if(playing&&view.progress>=3)stop();
    }
    scroll();
  });
  window.addEventListener('mend-sway',()=>{if(visible&&!dialog.open&&!original.closest('.docked'))draw()});
  window.addEventListener('profile-language',()=>{
    zh=document.documentElement.lang.startsWith('zh');
    shown=-1;update();
    if(ready)draw();
  });
  window.addEventListener('mend-color',()=>{if(visible)draw()});
  window.addEventListener('mend-panel',()=>{if(view.choosing)lamp.hold()});
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',()=>{if(reduced.matches){lamp?.hold();stop()}});
})();
