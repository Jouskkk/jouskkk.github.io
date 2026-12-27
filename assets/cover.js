/* Real-time MenD cover. Mouse and touch change the camera, never the coordinates. */
(() => {
  'use strict';
  const frame=document.querySelector('.stage-frame');
  const stage=frame.querySelector('.macro');
  const canvas=stage.querySelector('.protein');
  const full=document.querySelector('#stage-full');
  const scene=stage.querySelector('.scene');
  const page=document.querySelector('main');
  const chapters=['publications','research','about','contact'].map(id=>document.getElementById(id));
  const bar=document.querySelector('header');
  const idle=stage.querySelector('[data-spin]');
  const intro=document.querySelector('#home .intro');
  const portrait=matchMedia('(max-width:479px), (orientation:portrait)');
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

  // Both paths share the same material. With software rasterization, interpolate
  // vertex lighting only in motion, then resolve the final image at full quality.
  const lightModel=`
uniform vec2 lens;
float spec(vec3 n,vec3 d,float e){return pow(max(0.,dot(n,normalize(d))),e);}
vec3 film(vec3 x){return sqrt(clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.));}
vec3 illuminate(vec3 N,vec3 surface,vec3 position,float occlusion){
 vec3 v=normalize(vec3(-position.xy,225.-position.z));
 vec3 n=normalize(N);
 vec3 r=reflect(-v,n);
 float rim=1.-clamp(abs(dot(n,v)),0.,1.);
 float fres=pow(rim,2.1);
 float lit=occlusion;
 float dz=smoothstep(-30.,25.,position.z);
 vec3 up=normalize(vec3(-.51+.43*lens.x,.91+.32*lens.y,.86));
 float wide=spec(n,up,1.3);
 float soft=spec(n,up,6.);
 float strip=spec(r,vec3(.95,.05,-.54),10.)+spec(r,vec3(.16,.69,-.83),13.);
 float bottom=spec(r,vec3(.13,-.8,-.3),9.);
 float back=spec(r,vec3(-.66,.03,-.49),11.);
 float side=spec(n,vec3(.6,.38,-.35),2.);
 float low=spec(n,vec3(.33,-.97,.45),3.);
 float env=mix(smoothstep(-23.,22.,position.x-position.y),smoothstep(-24.,22.,surface.x+.27*surface.y),.36);
 vec3 pearl=vec3(.915,.97,1.);
 vec3 cobalt=vec3(.033,.13,1.),ice=vec3(.105,.78,1.),iris=vec3(.51,.135,1.);
 float t=clamp(.35-.5*env+.58*(1.-dz)+.33*rim,0.,1.);
 vec3 coat=mix(cobalt,iris,t);
 float hilite=spec(r,vec3(-.4,.94,.18),46.);
 float studio=spec(r,vec3(-.9,-.2,-.3),7.);
 float beam=spec(r,vec3(.4,-.9,.2),14.);
 vec3 fill=mix(coat,ice,.12+.8*clamp(env-.28+.55*soft,0.,1.));
 vec3 glow=mix(ice,iris,t);
 float vis=.07+.93*lit*lit;
 float gloss=spec(r,up,15.);
 vec3 d=fill*(.025+.58*wide+.56*soft+.14*side)+coat*.49*low;
 vec3 l=pearl*(.08*soft+1.65*gloss+2.8*hilite)
   +mix(cobalt,ice,.49)*2.25*strip+coat*1.6*bottom+1.37*ice*back
   +.62*glow*studio+.42*coat*beam;
 vec3 fresColor=mix(glow,pearl,fres*.68);
 vec3 tone=(.66*d+.82*l)*vis+fres*(.78*fresColor+.22*glow)*(.86+1.06*lit);
 tone*=.095+1.37*dz;
 vec3 mist=mix(vec3(.045,.045,.165),vec3(.044,.14,.32),env);
 vec3 color=mix(mist,film(tone),.3+.7*smoothstep(-27.,9.,position.z));
 return pow(max(vec3(0.),color),vec3(1.34,1.32,1.085));
}`;
  const vertex=fast=>`#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float ao;
uniform mat3 basis;
uniform vec2 fit;
uniform vec2 centre;
out vec3 position;
${fast?lightModel+'out vec3 shaded;':'out vec3 N; out vec3 surface; out float occlusion;'}
void main(){
  vec3 local=point/128. - vec3(2.,-1.,2.);
  vec3 v=basis*local;
  position=v;
  ${fast?'shaded=illuminate(basis*normal,local,v,ao);':'N=basis*normal; surface=local; occlusion=ao;'}
  float w=1.-v.z/225.;
  gl_Position=vec4(v.xy*fit-centre*w,-v.z/80.,w);
}`;
  const fragment=fast=>`#version 300 es
precision highp float;
in vec3 position;
uniform float cut;
out vec4 frag;
${fast?'in vec3 shaded;':lightModel+'in vec3 N; in vec3 surface; in float occlusion;'}
float grain(vec2 p){
 vec3 p3=fract(p.xyx*vec3(.1031,.103,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z)-.5;
}
void main(){
 float border=position.x-.18*position.y-cut;
 if(border<0.)discard;
 vec3 color=${fast?'shaded':'illuminate(N,surface,position,occlusion)'};
 color+=vec3(.18,.84,1.15)*exp(-border*1.1);
 frag=vec4(color+.014*grain(gl_FragCoord.xy),1.);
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

  // Soft background lights with parallax. Independent of the protein's atom data.
  const dustVertex=`#version 300 es
precision highp float;
uniform vec2 lens;
uniform float pixelScale;
out vec4 shade;
out float softness;
float pick(float x){
 vec3 p=fract(vec3(x,x+27.51,x+13.31)*vec3(.1031,.103,.0973));
 p+=dot(p,p.yzx+19.19);
 return fract((p.x+p.y)*p.z);
}
void main(){
 float id=float(gl_VertexID);
 float z=pick(id+.385);
 float blur=pow(abs(z-.60)*1.64,3.);
 vec2 xy=vec2(pick(id+1.),pick(id+.64))*2.30-1.15;
 xy+=lens*(.031+.14*z*z);
 float size=mix(.6,2.1,pick(id+5.603))+blur*9.8;
 gl_PointSize=max(1.8,pixelScale*size);
 gl_Position=vec4(xy,.999,1.);
 float alpha=(.28+.66*pick(id-5.13))*(1.-blur*.87);
 vec3 color=mix(vec3(.28,.56,1.),vec3(.80,.89,1.),pick(id-11.74));
 shade=vec4(color,alpha);
 softness=blur;
}`;
  const dustFragment=`#version 300 es
precision highp float;
in vec4 shade;
in float softness;
out vec4 frag;
void main(){
 vec2 d=gl_PointCoord*2.-1.;
 float alpha=shade.a*exp(-dot(d,d)*(2.8+1.4*softness));
 frag=vec4(shade.rgb*alpha,alpha);
}`;
  // A soft scattering pass uses a sparse sample of the existing chain coordinates.
  const auraVertex=`#version 300 es
precision highp float;
layout(location=0) in vec4 atom;
uniform mat3 basis;
uniform vec2 fit;
uniform vec2 centre;
uniform float pixelScale;
out vec4 shade;
void main(){
 vec3 v=basis*(atom.xyz/128.-vec3(2.,-1.,2.));
 float w=1.-v.z/225.;
 gl_Position=vec4(v.xy*fit-centre*w,.97*w,w);
 gl_PointSize=min(220.,pixelScale*13./w);
 vec3 light=mix(vec3(.22,.15,1.),vec3(.035,.76,1.),smoothstep(-20.,20.,v.x-v.y));
 shade=vec4(light,.041+.113*smoothstep(-15.,22.,v.z));
}`;
  const auraFragment=`#version 300 es
precision highp float;
in vec4 shade;
out vec4 frag;
void main(){
 vec2 d=gl_PointCoord*2.-1.;
 float a=shade.a*exp(-dot(d,d)*4.8);
 frag=vec4(a*shade.rgb,a);
}`;

  let gl, ribbon, quick, dots, hull, dust, aura;
  let economy=false,light=false;
  function program(vs,fs,shared){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src); gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p,shader); gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const vao=shared||gl.createVertexArray();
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
    ribbon=program(vertex(false),fragment(false));
    data(gl.ARRAY_BUFFER,pos);attribute(0,3,gl.SHORT,false,0,0);
    data(gl.ARRAY_BUFFER,rgba);attribute(1,3,gl.BYTE,true,4,0);attribute(2,1,gl.UNSIGNED_BYTE,true,4,3);
    data(gl.ELEMENT_ARRAY_BUFFER,indices);ribbon.count=indices.length;
    if(economy)quick=program(vertex(true),fragment(true),ribbon.vao);
    hull=window.menDBounds;
    if(!hull || hull.length<3)throw Error('Missing frame');
    const bytes=Uint8Array.from(atob(window.menDAtoms),c=>c.charCodeAt(0));
    if(bytes.length!==4507*8)throw Error('Invalid atom view');
    dots=program(atomVertex,atomFragment);
    data(gl.ARRAY_BUFFER,bytes);attribute(0,4,gl.SHORT,false,8,0);
    dots.count=bytes.length/8;
    aura=program(auraVertex,auraFragment);
    attribute(0,4,gl.SHORT,false,8*21,0);
    aura.count=Math.floor(bytes.length/(8*21));
    dust=program(dustVertex,dustFragment);
    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  }

  // Measure section boundaries when layout changes. The scroll handler does no
  // layout reads beyond scrollY, and never intercepts native page scrolling.
  const mix=(a,b,t)=>a+(b-a)*t;
  function smooth(a,b,y){
    const t=clamp((y-a)/Math.max(1,b-a),0,1);
    return t*t*(3-2*t);
  }
  const detail=document.querySelector(".exhibit");
  const route={};
  const camera={page:0,angle:0,tilt:0,roll:0,x:0,y:0,scale:1,mix:0};
  let movingPage=false,finishScroll=0;
  function measure(){
    if(full.open)return;
    const y=scrollY;
    const top=bar.getBoundingClientRect().height;
    route.h=Math.max(1,innerHeight-top);
    route.fold=frame.getBoundingClientRect().bottom+y;
    const plot=detail.getBoundingClientRect();
    route.detailIn=plot.top+y-top;
    route.detailOut=plot.bottom+y-top;
    route.end=Math.max(1,document.documentElement.scrollHeight-innerHeight);
    route.mobile=innerWidth<=960;
    route.starts=chapters.map(el=>el.getBoundingClientRect().top+y-top);
    locate();
  }
  function locate(){
    if(!route.starts || full.open)return;
    const {h,end,mobile,starts:[pub,research,about,contact]}=route;
    const y=clamp(scrollY,0,end);
    const opening=smooth(0,pub,y);
    const reading=smooth(pub,research,y);
    const middle=smooth(research,about,y);
    const close=smooth(Math.min(about,end-h*.66),Math.min(end,contact),y);
    const focus=smooth(route.detailIn-h*1.19,route.detailIn-h*.71,y)*
      (1-smooth(route.detailOut-h*.57,route.detailOut-h*.02,y));
    const shade=smooth(0,Math.min(pub*.48,h*.45),y);
    const past=y>=pub-1;
    camera.page=y;
    if(!stopped){
      camera.mix=smooth(pub*.15,pub,y);
      camera.angle=1.17*opening+.84*reading+.88*middle+.74*close;
      camera.tilt=-.38*opening+.48*reading-.28*middle+.22*close;
      camera.roll=.26*opening+.32*reading-.48*middle-.38*close;
      camera.x=mobile ? .9-.77*reading+.67*middle-.4*close : -.86+.14*reading-.34*focus-.17*middle+.14*close;
      camera.y=mobile ? .06+.2*reading-.4*middle+.12*close : -.56+.33*reading-.17*middle+.54*close;
      camera.scale=mobile ? .94-.2*reading+.24*middle : .76+.08*reading-.12*middle+.25*close;
    }
    const strength=stopped ? .31 : (mobile ? .59 : .98)-focus*(mobile ? .5 : .92);
    scene.style.setProperty('--strength',mix(1,strength,shade).toFixed(4));
    scene.style.setProperty('--still',mix(1,.16,shade).toFixed(4));
    scene.style.setProperty('--fold',Math.max(0,route.fold-y)+'px');
    scene.classList.toggle('past',past);
    const tab=available&&!past?0:-1;
    if(canvas.tabIndex!==tab)canvas.tabIndex=tab;
  }
  function onScroll(){
    if(full.open)return;
    const last=camera.page;
    locate();
    if(last===camera.page||!available||stopped)return;
    if(economy){
      movingPage=true;
      clearTimeout(finishScroll);
      finishScroll=setTimeout(()=>{movingPage=false;schedule()},160);
    }
    schedule();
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
    let s=zoom*Math.min(usableW/(x1-x0+2.4),usableH/(y1-y0+2.4),Math.min(usableH,usableW)/47);
    let dx=0,dy=0;
    if(!full.open){
      // Fixed focal length at each viewport size. The silhouette may extend beyond the frame.
      const vertical=portrait.matches;
      const distance=vertical?Math.min(w*1.91/86,headroom*h*1.98/64):Math.min(.95*w/86,h*1.25/64);
      s=distance*(vertical?1.08:1.25);
      dx=vertical?.075:.36;
      dy=vertical?1-1.34*headroom:.024;
      const readingScale=route.mobile ? Math.min(w/57,h/52) : Math.min(w/93,h/53);
      s=mix(s,readingScale*camera.scale,camera.mix);
      dx=mix(dx,camera.x,camera.mix);
      dy=mix(dy,camera.y,camera.mix);
    }
    const cut=122*(sweep*sweep*(3-2*sweep)-.5);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    function bind(layer){
      const {p,vao,u}=layer;
      gl.useProgram(p);gl.bindVertexArray(vao);
      gl.uniformMatrix3fv(u.basis,false,mat);
      gl.uniform2f(u.fit,2*s/w,2*s/h);
      gl.uniform2f(u.centre,s*(x0+x1)/w-dx,s*(y0+y1)/h-dy);
      gl.uniform2f(u.lens,clamp(lampX,-1,1),clamp(-lampY,-1,1));
      gl.uniform1f(u.cut,cut);
      if(u.pixelScale)gl.uniform1f(u.pixelScale,s);
    }
    if(!full.open){
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(dust.p);gl.bindVertexArray(dust.vao);
      gl.uniform2f(dust.u.lens,lampX+.64*camera.angle,-lampY-.87*camera.roll);
      gl.uniform1f(dust.u.pixelScale,w/cssW*clamp(cssW/1140,.86,1.6));
      gl.drawArrays(gl.POINTS,0,Math.round(clamp(cssW*cssH/2400,125,860)));
      bind(aura);gl.drawArrays(gl.POINTS,0,aura.count);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
    }
    if(sweep<1){bind(light?quick:ribbon);gl.drawElements(gl.TRIANGLES,ribbon.count,gl.UNSIGNED_SHORT,0)}
    if(sweep>0){bind(dots);gl.drawArrays(gl.POINTS,0,dots.count)}
  }

  let available=false,starting=false,job=0,stamp=0,cssH=1,cssW=1;
  let headroom=.45,lampX=0,lampY=0;
  let stopped=reduced.matches,drag=null,moved=false,tracked=false,changed=false;
  let zoom=1,zoomGoal=1,sweep=0,look=0,elapsed=0,originX=0,originY=0;
  let offsetX=0,offsetY=0,goalX=0,goalY=0,basis=identity,returnFocus=null;
  function initial(){
    return rotate(identity,.35,1.30,-.68);
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h)return;
    cssW=w;cssH=h;measure();
    if(!full.open){
      headroom=clamp(intro.offsetTop/h,.22,.75);
      const edge=intro.offsetLeft+intro.offsetWidth;
      stage.style.setProperty('--copy-edge',edge+'px');
      stage.style.setProperty('--copy-top',intro.offsetTop+'px');
    }
    if(!available)return;
    resolution((!stopped && !tracked && camera.page===0) || movingPage || Boolean(drag || pinchStart));
    draw();
  }
  function resolution(moving){
    light=moving&&economy;
    const w=cssW,h=cssH;
    const budget=light?680000:3200000;
    const dpr=Math.min(Math.max(devicePixelRatio || 1,1.32),2.45,2440/w,1950/h,Math.sqrt(budget/(w*h)));
    const nx=Math.round(w*dpr),ny=Math.round(h*dpr);
    if(canvas.width!==nx || canvas.height!==ny){canvas.width=nx;canvas.height=ny}
    gl.viewport(0,0,nx,ny);
  }
  function draw(){
    const pose=rotate(basis,offsetX,offsetY);
    paint(camera.angle===0?pose:rotate(pose,camera.angle,camera.tilt,camera.roll));
  }
  function freeze(){
    basis=rotate(basis,offsetX,offsetY);
    offsetX=offsetY=goalX=goalY=0;
    tracked=false;
  }
  function canRun(){
    return available && !document.hidden &&
      !document.querySelector('dialog[open]:not(#stage-full)');
  }
  function schedule(){
    if(!job && canRun())job=requestAnimationFrame(tick);
  }
  function tick(now){
    job=0;
    if(!canRun()){stamp=0;return}
    const dt=stamp?Math.min(economy?115:55,now-stamp):16;
    const idleMove=!tracked&&!drag&&!stopped&&(full.open||camera.page===0);
    if(stamp&&idleMove&&dt<30&&look===sweep&&zoom===zoomGoal){schedule();return}
    stamp=now;
    // Hover takes control immediately. Holding still leaves a completely still image.
    if(idleMove){
      elapsed+=dt*.001;
      goalX=.27*Math.sin(elapsed*.4);
      goalY=.13*Math.sin(elapsed*.56);
    }
    const k=1-Math.exp(-dt/94);
    function settle(from,to){return Math.abs(from-to)<.00033?to:from+(to-from)*k}
    offsetX=settle(offsetX,goalX);offsetY=settle(offsetY,goalY);
    if(!stopped && !drag){
      lampX=settle(lampX,goalX);lampY=settle(lampY,goalY);
    }
    zoom=reduced.matches?zoomGoal:settle(zoom,zoomGoal);
    sweep=reduced.matches?look:sweep+clamp(look-sweep,-dt/560,dt/560);
    const active=idleMove || (!stopped&&!drag&&(lampX!==goalX||lampY!==goalY)) || offsetX!==goalX || offsetY!==goalY || zoom!==zoomGoal || look!==sweep;
    const moving=active || movingPage || Boolean(drag || pinchStart);
    if(economy && light!==moving)resolution(moving);
    draw();
    if(active)schedule();
    else stamp=0;
  }
  function label(el,value){el.title=value;el.setAttribute('aria-label',value)}
  function sync(){
    stage.classList.toggle('stopped',stopped);
    stage.classList.toggle('atomic',look===1);
    label(idle,stopped?text('开启鼠标跟随、滚动转动和缓慢转动','Resume pointer, scroll and idle motion'):text('暂停鼠标跟随、滚动转动和缓慢转动','Pause pointer, scroll and idle motion'));
    label(fitting,full.open?text('退出大图','Exit expanded view'):text('展开三维模型','Expand 3D view'));
    near.disabled=zoomGoal>=2.75;far.disabled=zoomGoal<=.75;
    for(const el of looks)el.setAttribute('aria-pressed',String((el.dataset.look==='atoms')===Boolean(look)));
    schedule();
  }
  function toggle(){
    if(!stopped)freeze();
    stopped=!stopped;locate();
    elapsed=0;originX=originY=0;
    sync();
  }
  function restore(){
    changed=false;tracked=false;drag=null;
    if(stopped)camera.angle=camera.roll=camera.tilt=camera.mix=0;
    basis=initial();offsetX=offsetY=goalX=goalY=elapsed=originX=originY=lampX=lampY=0;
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
    canvas.tabIndex=0;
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
    if(!full.open && camera.page>cssH*.22)return;
    if(!full.open && !e.target.closest('#home,header')){release();return}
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
      pinchStart=null;stage.classList.remove('held');schedule();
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
      if(!gl){
        const opts={alpha:true,powerPreference:'low-power'};
        gl=canvas.getContext('webgl2',{...opts,antialias:true,failIfMajorPerformanceCaveat:true});
        economy=!gl;
        if(economy)gl=canvas.getContext('webgl2',{...opts,antialias:false});
      }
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
  scene.classList.add('linked');
  const bounds=new ResizeObserver(resize);
  bounds.observe(canvas);bounds.observe(intro);
  const layout=new ResizeObserver(()=>{measure();schedule()});
  for(const el of [page,bar,...chapters])layout.observe(el);
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',resize);
  window.addEventListener('pageshow',()=>{measure();schedule()});
  measure();start();
})();
