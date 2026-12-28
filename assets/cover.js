/* Real-time MenD cover. Mouse and touch change the camera, never the coordinates. */
(() => {
  'use strict';
  const view=window.menDView;
  if(!view)return;
  const frame=document.querySelector('.stage-frame');
  const stage=frame.querySelector('.macro');
  const canvas=stage.querySelector('.protein');
  const full=document.querySelector('#stage-full');
  const scene=stage.querySelector('.scene');
  const page=document.querySelector('main');
  const chapters=['publications','research','about','contact'].map(id=>document.getElementById(id));
  const bar=document.querySelector('header');
  const idle=stage.querySelector('[data-spin]');
  const cloudControl=chapters[3].querySelector('.cloud-control');
  const cue=chapters[3].querySelector('.wave-cue');
  const aimMark=chapters[3].querySelector('.wave-aim');
  const intro=document.querySelector('#home .intro');
  const portrait=matchMedia('(max-width:479px), (orientation:portrait)');
  const home=stage.querySelector('[data-home]');
  const fitting=stage.querySelector('[data-fit]');
  const looks=Array.from(stage.querySelectorAll('[data-look]'));
  const mode=stage.querySelector('.representations');
  const espChip=stage.querySelector('.esp-chip');
  const chargeFrame=document.querySelector('.charge-frame');
  const chargeView=chargeFrame.querySelector('.charge-view');
  const chargeKey=chargeFrame.querySelector('.charge-key');
  const timeline=chapters[2].querySelector('.timeline');
  const near=stage.querySelector('[data-near="in"]');
  const far=stage.querySelector('[data-near="out"]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // Reading MediaQueryList.matches inside every frame can consume a pending
  // change in Chromium. Sample it once, then only accept preference events.
  let reduceMotion=reduced.matches;
  const text=(cn,en)=>document.documentElement.lang==='en'?en:cn;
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
  const lightModel=fast=>`
${fast?'#define VERTEX_LIGHT':''}
${view.mineral}
${fast?'':view.refraction(true)}
vec3 illuminate(vec3 N,vec3 surface,vec3 position,float occlusion){
  vec3 v=normalize(vec3(-position.xy,225.-position.z));
  vec4 glass=${fast?'vec4(mix(tones[1],tones[5],(.28+.72*daylight)*(.38+.58*occlusion)),.85+.47*(1.-occlusion))':'inside(N,position,v,occlusion)'};
  return mineralLight(N,surface,position,v,lens,occlusion,glass);
}`;
  const vertex=(fast,motion=false)=>`#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in float ao;
uniform mat3 basis;
uniform vec2 fit;
uniform vec2 centre;
centroid out vec3 position;
out float phase;
${view.field}
${fast?view.color+lightModel(true)+'centroid out vec3 shaded;':'centroid out vec3 N; centroid out vec3 surface; centroid out float occlusion;'}
${motion?`#define VERTEX_LIGHT
#define BODY_LIGHTING
#define MIP_REFRACTION
${view.color}
${view.mineral}
${view.refraction(true,true)}
centroid out vec3 body;`:''}
void main(){
  vec3 local=point/128. - vec3(2.,-1.,2.);
  vec3 v=basis*local;
  position=v;
  phase=front(local);
  ${fast?'shaded=illuminate(basis*normal,local,v,ao);':'N=basis*normal; surface=local; occlusion=ao;'}
  ${motion?`vec3 eye=normalize(vec3(-v.xy,225.-v.z));
  body=mineralLight(N,local,v,eye,lens,ao,inside(N,v,eye,ao));`:''}
  float w=1.-v.z/225.;
  gl_Position=vec4(v.xy*fit-centre*w,-v.z/80.,w);
}`;
  const fragment=fast=>`#version 300 es
precision highp float;
centroid in vec3 position;
${view.color}
${view.ribbon}
out vec4 frag;
${fast?'centroid in vec3 shaded;':lightModel(false)+'centroid in vec3 N; centroid in vec3 surface; centroid in float occlusion;'}
void main(){
 if(phase>.034)discard;
 vec3 color=${fast?'shaded':'illuminate(N,surface,position,occlusion)'};
 frag=vec4(trace(color),1.);
}`;

  // Interpolate broad body lighting. Trace the ivory transmission and polish
  // per pixel so overlapping folds and narrow reflections stay sharp in motion.
  const motionFragment=`#version 300 es
precision highp float;
centroid in vec3 position;
centroid in vec3 N;
centroid in vec3 body;
centroid in float occlusion;
${view.color}
${view.ribbon}
${view.mineral}
#define MIP_REFRACTION
${view.refraction(true)}
out vec4 frag;
void main(){
  if(phase>.034)discard;
  vec3 eye=normalize(vec3(-position.xy,225.-position.z));
  vec3 n=normalize(N);
  if(dot(n,eye)<0.)n=-n;
  vec3 r=reflect(-eye,n);
  float edge=1.-clamp(dot(n,eye),0.,1.);
  vec4 soft,sheen;
  reflections(r,position*modelScale,soft,sheen);
  vec3 finish;
  if(porcelain>.5){
    vec4 glass=inside(n,position,eye,occlusion);
    float path=clamp(glass.w,.26,2.45),cream=smoothstep(.12,.89,1.-edge),depth=smoothstep(-27.,28.,position.z);
    float through=.28+.72*exp(-.69*path);
    vec3 wax=body+ivoryMix(through,cream)*ivoryTransmission(glass.rgb,path);
    finish=polishedIvory(ivoryTone(wax,cream,depth,occlusion),edge,depth,occlusion,soft,sheen);
  }else{
    vec3 key=normalize(vec3(-.57+.28*lens.x,.87+.20*lens.y,.51));
    finish=polishedColor(body,r,.046+.954*pow(edge,5.),smoothstep(.13,.90,occlusion),
                         smoothstep(-28.,28.,position.z),lobe(r,key,7.),soft,sheen);
  }
  frag=vec4(trace(finish),1.);
}`;

  // Soft background lights with parallax. Independent of the protein's atom data.
  const dustVertex=`#version 300 es
precision highp float;
uniform vec2 lens;
uniform float pixelScale;
uniform float reveal;
out vec4 shade;
out float softness;
${view.color}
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
 vec3 color=mix(tones[1],tones[5],pick(id-11.74));
 shade=vec4(color,alpha*(1.-.73*smoothstep(2.,2.14,reveal)));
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
${view.field}
${view.color}
void main(){
 vec3 local=atom.xyz/128.-vec3(2.,-1.,2.);
 vec3 v=basis*local;
 float band=1.-smoothstep(.012,.113,abs((reveal>1.?skin(local):front(local))+.012));
 float w=1.-v.z/225.;
 gl_Position=vec4(v.xy*fit-centre*w,.97*w,w);
 gl_PointSize=min(220.,pixelScale*13./w);
 vec3 light=mix(tones[1],tones[2],smoothstep(-20.,20.,v.x-v.y));
 float facing=smoothstep(-15.,22.,v.z);
 shade=vec4(mix(light,tones[3],band),(.032+.083*facing+.21*band*facing)*(1.-smoothstep(3.,3.96,reveal)));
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

  let gl, ribbon, quick, dots, hull, dust, aura, surface, sparks;
  let economy=false,light=false,slowFrames=0;
  let scaled=false,polished=false;
  function program(vs,fs,shared,feedback){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src); gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p,shader); gl.deleteShader(shader);
    }
    if(feedback)gl.transformFeedbackVaryings(p,[feedback],gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    const vao=shared||gl.createVertexArray();
    gl.bindVertexArray(vao);
    const u={};
    for(const name of ['fit','centre','basis','lens','reveal','pixelScale','charged','resolution','parallel','sway','daylight','porcelain','clarity'])u[name]=gl.getUniformLocation(p,name);
    if(feedback)for(const name of ['orbit','brush','waveCount'])u[name]=gl.getUniformLocation(p,name);
    if(feedback || vs===view.crestVertex){
      u.fronts=gl.getUniformLocation(p,'fronts[0]');
      for(const name of ['halfScreen','span','margins'])u[name]=gl.getUniformLocation(p,name);
    }
    u.tones=gl.getUniformLocation(p,'tones[0]');
    return {p,vao,u};
  }
  function data(target,array){
    const buffer=gl.createBuffer();
    gl.bindBuffer(target,buffer);
    gl.bufferData(target,array,gl.STATIC_DRAW);
    return buffer;
  }
  function attribute(slot,n,kind,normalized,stride,offset){
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot,n,kind,normalized,stride,offset);
  }
  function meshBuffers(layer,mesh){
    data(gl.ARRAY_BUFFER,mesh.pos);attribute(0,3,gl.SHORT,false,0,0);
    data(gl.ARRAY_BUFFER,mesh.rgba);attribute(1,3,gl.BYTE,true,4,0);attribute(2,1,gl.UNSIGNED_BYTE,true,4,3);
    layer.elements=data(gl.ELEMENT_ARRAY_BUFFER,mesh.indices);layer.count=mesh.indices.length;
  }
  // Under pressure, shade a smaller image of the current pose. Draw that image
  // back onto the actual triangles: the display grid and its multisample edge
  // coverage never change during a drag.
  function motionTarget(owner){
    const front=program(vertex(false),`#version 300 es
precision highp float;
in float phase;
centroid in float occlusion;
uniform vec2 displaySize;
uniform sampler2D frame;
${view.color}
out vec4 frag;
void main(){
  if(phase>.034)discard;
  vec2 size=vec2(textureSize(frame,0));
  vec2 pixel=gl_FragCoord.xy/displaySize*size-.5;
  vec2 f=fract(pixel);
  vec2 uv=(floor(pixel)+mix(f,smoothstep(vec2(0.),vec2(1.),f),.45)+.5)/size;
  vec4 c=texture(frame,uv);
  // At a subpixel tip the material image can have zero coverage. Supply a
  // local stone color while the native geometry determines true visibility.
  vec3 edge=porcelain>.5?mix(vec3(.43,.64,.58),vec3(.84,.90,.85),occlusion):mix(tones[1],tones[2],occlusion);
  frag=vec4(c.a>.025?c.rgb/max(c.a,.001):edge,1.);
}`,owner.vao);
    const size=gl.getUniformLocation(front.p,'displaySize');
    const fb=gl.createFramebuffer(),image=gl.createTexture(),depth=gl.createRenderbuffer();
    let w=0,h=0,complete=false;
    return {
      begin(W,H,scale){
        const width=Math.max(1,Math.round(W*scale)),height=Math.max(1,Math.round(H*scale));
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        if(w!==width||h!==height){
          w=width;h=height;
          // Preserve the optical textures bound to units 0 and 1.
          gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,image);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
          gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,image,0);
          gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
          gl.bindRenderbuffer(gl.RENDERBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE1);
          complete=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
        }
        if(!complete){gl.bindFramebuffer(gl.FRAMEBUFFER,null);return false}
        gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);return true;
      },
      get w(){return w},get h(){return h},
      present(bind,W,H,count){
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);
        gl.bindTexture(gl.TEXTURE_2D,image);bind(front);gl.uniform2f(size,W,H);
        gl.enable(gl.CULL_FACE);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);gl.disable(gl.CULL_FACE);
        gl.bindTexture(gl.TEXTURE_2D,null);
      }
    };
  }
  async function loadMotion(owner,pending){
    if(!pending||!owner.optics)return;
    try{
      const indices=await pending;
      if(!indices||!available||owner!==ribbon||gl.isContextLost())return;
      const layer=program(vertex(false,true),motionFragment,owner.vao);
      layer.u.film=gl.getUniformLocation(layer.p,'film');
      layer.u.beneath=gl.getUniformLocation(layer.p,'beneath');
      layer.count=indices.length;
      layer.elements=data(gl.ELEMENT_ARRAY_BUFFER,indices);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,owner.elements);
      gl.bindVertexArray(null);
      owner.motion=layer;
      try{layer.target=motionTarget(owner)}
      catch(error){console.warn('MenD · native motion shading only',error)}
      schedule();
    }catch(error){console.warn('MenD · full ribbon mesh in motion',error)}
  }
  async function loadCharge(owner){
    try{
      if(!await view.attachField(gl,owner,()=>available&&surface===owner))return;
      looks[3].disabled=false;
      stage.classList.add('with-potential');
      sync();
    }catch(error){
      if(owner!==surface)return;
      stage.classList.add('without-potential');
      console.warn('MenD · Coulombic field unavailable',error);
    }
  }
  async function loadSurface(owner){
    try{
      const mesh=await window.menDGeometry(true);
      if(!available||owner!==ribbon||gl.isContextLost())return;
      const layer=program(view.surfaceVertex(false),view.surfaceFragment(false));
      meshBuffers(layer,mesh);
      gl.bindVertexArray(null);
      surface=layer;
      looks[2].disabled=false;
      stage.classList.add('with-surface');
      try{
        sparks=program(view.sparkVertex,view.sparkFragment,layer.vao,'response');
        sparks.count=mesh.pos.length/3;
        try{sparks.rim=program(view.crestVertex,view.crestFragment)}
        catch(error){console.warn('MenD · wave light unavailable',error)}
        gl.bindVertexArray(null);
      }catch(error){console.warn('MenD · particles unavailable',error)}
      loadCharge(layer);
      sync();
    }catch(error){
      if(owner!==ribbon)return;
      stage.classList.add('without-surface');
      space(false);
      console.warn('MenD · surface unavailable',error);
    }
  }
  function setup(mesh){
    surface=sparks=null;
    looks[2].disabled=looks[3].disabled=true;
    stage.classList.remove('with-surface','without-surface','with-potential','without-potential');
    space(!stopped);
    ribbon=program(vertex(false),fragment(false));
    meshBuffers(ribbon,mesh);
    ribbon.multisampled=gl.getParameter(gl.SAMPLES)>1;
    try{ribbon.optics=view.optics(gl,ribbon,fs=>program(vertex(false),fs,ribbon.vao))}
    catch(error){console.warn('MenD · analytic light only',error)}
    try{ribbon.resolve=view.smoothEdges(gl,program)}
    catch(error){console.warn('MenD · hardware antialiasing only',error)}
    quick=null;
    scaled=polished=false;slowFrames=0;
    if(economy)quick=program(vertex(true),fragment(true),ribbon.vao);
    hull=window.menDBounds;
    if(!hull || hull.length<3)throw Error('Missing frame');
    const bytes=view.atomData();
    dots=program(view.atomVertex(false),view.atomFragment(false));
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
    const span=b-a;
    const t=clamp((y-a)/(span>0?span:1),0,1);
    return t*t*(3-2*t);
  }
  const detail=document.querySelector(".exhibit");
  const viewport=detail.querySelector('.viewport');
  const route={};
  let hiddenBackdrop=false;
  const camera={page:0,angle:0,tilt:0,roll:0,x:0,y:0,scale:1,mix:0};
  let movingPage=false,finishScroll=0;
  function space(active){
    page.classList.toggle('journey',active);
    if(!active){page.classList.remove('carry');camera.ortho=false;camera.frame=0;detail.classList.remove('docked')}
    chargeFrame.hidden=!active;
  }
  function measure(){
    if(full.open)return;
    const y=scrollY;
    const top=bar.getBoundingClientRect().height;
    route.h=Math.max(1,innerHeight-top);
    route.fold=frame.getBoundingClientRect().bottom+y;
    const plot=detail.getBoundingClientRect();
    route.detailIn=plot.top+y-top;
    route.detailOut=route.detailIn+viewport.offsetHeight;
    route.end=Math.max(1,document.documentElement.scrollHeight-innerHeight);
    route.mobile=innerWidth<=960;
    route.narrow=innerWidth<=800;
    route.pinned=!stopped&&page.classList.contains('journey')&&innerWidth>800;
    page.classList.toggle('carry',route.pinned);
    route.starts=chapters.map(el=>el.getBoundingClientRect().top+y-top);
    route.inspection=plot.top+y-route.starts[1]+plot.width*.5;
    route.span=plot.width;
    const a=chargeView.getBoundingClientRect();
    const contactTitle=chapters[3].querySelector('h2').getBoundingClientRect();
    route.top=top;
    const list=timeline.getBoundingClientRect();
    route.timeline=list.top+y;
    route.copy=list.left;
    route.target={width:a.width,height:a.height,cx:a.left+a.width*.5,
      cy:a.top+y-route.starts[2]+a.height*.5};
    if(route.pinned){
      // Pin at the final centre as soon as the inline model reaches it.
      // The browser owns both the approach and the stationary part.
      const stickStart=route.starts[1]+route.inspection-route.target.cy;
      detail.style.setProperty('--dock-top',(route.target.cy-plot.width*.5)+'px');
      const travel=Math.max(0,route.starts[2]-stickStart)+'px';
      detail.style.setProperty('--dock-distance',travel);
      chargeFrame.style.setProperty('--dock-distance',travel);
      chargeFrame.style.setProperty('--legend-top',(route.target.cy-a.height*.5-12-chargeKey.offsetHeight)+'px');
      detail.style.setProperty('--mid-dock',plot.width*.5+'px');
    }
    // The contact heading marks the right edge of the art on short landscape
    // phones. In portrait the available space ends just above the heading.
    route.side=route.narrow&&contactTitle.left>innerWidth*.25?contactTitle.left:0;
    route.finishY=route.side?top+.42*route.h:
      Math.max(top+50,(top+contactTitle.top+y-Math.min(route.starts[3],route.end))*.5);
    route.right=route.narrow?(route.side||innerWidth):contactTitle.left;
    route.bottom=route.narrow&&!route.side?2*route.finishY-top:
      document.querySelector('footer').getBoundingClientRect().top+y-Math.min(route.starts[3],route.end);
    locate();
  }
  function locate(){
    if(!route.starts || full.open)return;
    const {h,end,mobile,starts:[pub,research,about,contact]}=route;
    const y=clamp(scrollY,0,end);
    const opening=smooth(0,pub,y);
    const reading=smooth(pub,research,y);
    const middle=smooth(research,about,y);
    const last=Math.min(contact,end);
    const close=smooth(about,last,y);
    scene.style.setProperty('--art-boundary',mix(route.copy,route.right,close)+'px');
    const focus=smooth(route.detailIn-h*1.19,route.detailIn-h*.71,y)*
      (1-smooth(route.detailOut-h*.57,route.detailOut-h*.02,y));
    const shade=smooth(0,Math.min(pub*.48,h*.45),y);
    const past=y>=pub-1;
    const moved=y!==camera.page;
    camera.page=y;
    let clarity=0,sky=0;
    camera.ortho=false;
    if(!stopped){
      // Scroll alone drives the four reversible passes. Only the released
      // particles have their own clock, independent of the camera.
      const t=clamp(y/Math.max(1,pub-1),0,1);
      const second=clamp((y-pub-1)/Math.max(1,research-pub-2),0,1);
      const entry=clamp(route.detailIn-h*1.03,pub+1,research-2);
      const inside=clamp((y-entry)/Math.max(1,research-entry-1),0,1);
      // The detail and background canvases use the same wave as the surface
      // moves between the two sections. Hold a complete field at Experience.
      const charge=clamp((y-research-1)/Math.max(1,about-research-2),0,1);
      const arrive=clamp(about+route.target.cy-innerHeight-.22*route.target.height,research+1,about-h*.24);
      const local=clamp((y-arrive)/Math.max(1,about-arrive-1),0,1);
      const breakUp=clamp((y-about-1)/Math.max(1,last-about-2),0,1);
      const reveal=t+(mobile ? .15 : -.19)*t*(1-t)+.36*second+.64*inside*inside+
        (route.narrow? .08*charge+.92*local**1.44 : .38*charge+.62*charge**2)+breakUp;
      if(moved||pagePhase!==reveal)followPage(reveal);
      camera.mix=smooth(pub*.15,pub,y);
      camera.angle=1.17*opening+.84*reading+.88*middle+.39*close;
      camera.tilt=-.38*opening+.48*reading-.28*middle+.32*close;
      camera.roll=.26*opening+.32*reading-.48*middle-.34*close;
      camera.x=mobile ? .9-.77*reading : -.86+.14*reading-.34*focus;
      camera.y=mobile ? .06+.2*reading : -.56+.33*reading;
      camera.scale=mobile ? .94-.2*reading : .76+.08*reading;
      // Track the open space beneath the Experience heading, then let the
      // model float as the type scrolls away and the particles fill the page.
      const target=route.target;
      const enter=target.cy+about-innerHeight-target.height*.5;
      // Without a surface the hidden Experience frame reports a zero
      // rectangle. It must not move the camera or cover the still image.
      camera.frame=chargeFrame.hidden?0:smooth(Math.min(research,enter-h*.25),Math.max(research+1,enter),y);
      const cy=target.cy+Math.max(0,about-y);
      camera.anchorY=mix(cy,route.top+h*.45,close);
      clarity=chargeFrame.hidden?0:smooth(Math.min(enter,about-h*.42),Math.min(about,enter+h*.44),y);
      if(route.pinned){
        // Carry the research viewer into the next section. At the handoff both
        // canvases use the same orientation, orthographic scale and screen centre.
        const raised=route.inspection;
        const landing=target.cy;
        const held=Math.max(landing,raised+research-y);
        const magnification=mix(1,Math.min(1,target.height/route.span),middle);
        detail.style.setProperty('--mag-dock',magnification);
        const fade=smooth(about-44,about-1,y);
        sky=middle;
        detail.style.setProperty('--look-through',1-smooth(.5,1,fade));
        detail.classList.toggle('docked',fade===1);
        const keys=smooth(.24,.60,charge);
        chargeFrame.style.visibility=keys>0?'visible':'hidden';
        chargeFrame.style.setProperty('--label',keys);
        camera.ortho=y>=research;
        if(camera.ortho){
          camera.frame=1;
          camera.anchorY=mix(held,route.top+h*.45,close);
          camera.turn=close;
          clarity=smooth(0,.5,fade);
        }
      }
      if(!route.pinned)chargeFrame.style.visibility='';
      if(route.narrow){
        camera.landing=smooth(0,1,(breakUp-.47)/.53);
        const hold=route.top+target.height*.5+8;
        camera.anchorY=mix(Math.max(hold,target.cy+about-y),route.finishY,camera.landing);
        const cut=camera.anchorY+target.height*.49+12-(route.timeline-y);
        timeline.style.setProperty('--cut',Math.max(-26,cut)+'px');
      }
    }
    const low=(mobile ? .59 : .98)-focus*(mobile ? .53 : .965);
    const strength=stopped ? .31 : mix(camera.ortho ? 0 : low,1.,clarity);
    scene.style.setProperty('--veil',(1-Math.max(sky,clarity)).toFixed(4));
    const opacity=mix(1,strength,shade).toFixed(4);
    hiddenBackdrop=Number(opacity)===0;
    scene.style.setProperty('--strength',opacity);
    scene.style.setProperty('--still',mix(1,.16,shade).toFixed(4));
    scene.style.setProperty('--fold',Math.max(0,route.fold-y)+'px');
    scene.classList.toggle('past',past);
    const tab=available&&!past?0:-1;
    if(canvas.tabIndex!==tab)canvas.tabIndex=tab;
  }
  function onScroll(){
    if(full.open)return;
    if(drag && scrollY>cssH*.23)releaseDrag();
    const last=camera.page;
    locate();
    if(last===camera.page||!available||stopped)return;
    movingPage=true;
    clearTimeout(finishScroll);
    finishScroll=setTimeout(()=>{movingPage=false;schedule()},160);
    schedule();
  }

  // Perspective bounds of the real geometry, including the atom layer.
  // Framing is independent of the displayed representation and never stretches it.
  function paint(mat,seconds){
    const white=view.day;
    if(!available)return;
    const parallel=camera.ortho&&!full.open;
    if(parallel){
      const t=camera.turn;
      const [pitch,yaw,roll]=view.dock;
      mat=rotate(identity,yaw,pitch,roll);
      if(view.inspectRotation){
        const R=view.inspectRotation;
        mat=mat.map((_,k)=>{
          const i=k%3,j=k-i;
          return R[i]*mat[j]+R[i+3]*mat[j+1]+R[i+6]*mat[j+2];
        });
      }
      mat=rotate(mat,.52*t,-.28*t,-.33*t);
    }
    // Keep the projection in the CSS aspect ratio. Rounding an adaptive
    // buffer by one pixel must not shift the model under a moving light.
    const w=canvas.width,h=cssH*w/cssW;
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
    let s=zoom*Math.min(usableW/(x1-x0+4.6),usableH/(y1-y0+4.6),Math.min(usableH,usableW)/47);
    let dx=0,dy=0;
    if(framing<1){
      const overview=s;
      // Fixed focal length at each viewport size. The silhouette may extend beyond the frame.
      const vertical=portrait.matches;
      const distance=vertical?Math.min(w*1.91/86,headroom*h*1.98/64):Math.min(.95*w/86,h*1.25/64);
      s=distance*(vertical?(white?.95:1.08):(white?1.055:1.25));
      dx=vertical?(white?.056:.075):(white?.41:.36);
      dy=vertical?1-(white?1.16:1.34)*headroom:.024;
      if(exhibit>0){
        const t=exhibit*exhibit*(3-2*exhibit);
        dx=mix(dx,.018,t);
        dy=mix(dy,.012,t);
        const fit=Math.min(.948*w/(x1-x0+3.),.79*h/(y1-y0+3.));
        s=mix(s,vertical?Math.min(s*1.18,fit*1.52):Math.min(s,fit),t);
      }
      const readingScale=route.mobile ? Math.min(w/57,h/52) : Math.min(w/93,h/53);
      s=mix(s,readingScale*camera.scale,camera.mix);
      dx=mix(dx,camera.x,camera.mix);
      dy=mix(dy,camera.y,camera.mix);
      if(camera.frame>0&&route.target.width){
        const target=route.target;
        const scale=parallel?Math.min(target.width,target.height)*w/cssW/96:Math.min(target.width*w/cssW/(x1-x0+6),target.height*h/cssH/(y1-y0+6));
        s=mix(s,scale,camera.frame);
        dx=mix(dx,2*target.cx/cssW-1,camera.frame);
        dy=mix(dy,1-2*camera.anchorY/cssH,camera.frame);
        // Open up the left column only as the surface comes apart. The
        // protein is still centred on its original frame at Experience.
        if(parallel&&camera.turn){
          const boxH=route.bottom-route.top;
          const size=Math.min(route.right/140,boxH/132);
          s=mix(s,size*w/cssW,camera.turn);
          dx=mix(dx,.98*route.right/cssW-1,camera.turn);
          dy=mix(dy,1-(route.top+route.bottom)/cssH,camera.turn);
        }
        if(route.narrow&&camera.landing){
          if(route.side)dx=mix(dx,route.side/cssW-1,camera.landing);
          const fit=route.side?Math.min(route.side,route.h)/113:Math.min(cssW/130,(route.finishY-route.top)/55);
          s=mix(s,Math.min(s,fit*w/cssW),camera.landing);
          if(!route.side){
            dx=mix(dx,s*(x0+x1)/w,camera.landing);
            dy=mix(dy,1-2*route.finishY/cssH+s*(y0+y1)/h,camera.landing);
          }
        }
      }
      // Ease the same camera between the cover and the full-chain view.
      // Recompute the fit when the protein turns or the viewport changes.
      if(framing>0){
        const t=framing*framing*(3-2*framing);
        s=mix(s,overview,t);
        dx*=1-t;dy*=1-t;
      }
    }
    const amount=Math.min(view.progress,surface?(sparks?4:3):1);
    // Fade the studio movement before the quantitative red/blue field.
    const travel=1-smooth(2,2.93,amount);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const centreX=(parallel?0:s*(x0+x1)/w)-dx;
    const centreY=(parallel?0:s*(y0+y1)/h)-dy;
    function bind(layer){
      const {p,vao,u}=layer;
      gl.useProgram(p);gl.bindVertexArray(vao);
      gl.uniformMatrix3fv(u.basis,false,mat);
      gl.uniform2f(u.fit,2*s/w,2*s/h);
      gl.uniform2f(u.centre,centreX,centreY);
      if(u.parallel)gl.uniform1f(u.parallel,parallel?1:0);
      if(u.lens)gl.uniform2f(u.lens,travel*lamp.at[0],travel*lamp.at[1]);
      if(layer===sparks)gl.uniform2f(u.sway,view.sway[0],view.sway[1]);
      if(u.reveal)gl.uniform1f(u.reveal,amount);
      if(u.charged)gl.uniform1f(u.charged,surface?.charged?1:0);
      if(u.resolution){
        const density=layer===sparks&&route.narrow?clamp(s*cssW/w/3,.73,1):1;
        gl.uniform1f(u.resolution,w/cssW*clamp(cssW/1350,.62,1.6)*density);
      }
      if(u.tones)gl.uniform3fv(u.tones,view.tones);
      if(u.daylight)gl.uniform1f(u.daylight,white);
      if(u.porcelain)gl.uniform1f(u.porcelain,view.porcelain);
      if(u.clarity)gl.uniform1f(u.clarity,view.clarity);
      if(u.pixelScale)gl.uniform1f(u.pixelScale,s);
    }
    if(!full.open&&!white){
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(dust.p);gl.bindVertexArray(dust.vao);
      gl.uniform3fv(dust.u.tones,view.tones);
      gl.uniform1f(dust.u.reveal,amount);
      gl.uniform2f(dust.u.lens,.46*lamp.at[0]+.64*camera.angle,.38*lamp.at[1]-.87*camera.roll);
      gl.uniform1f(dust.u.pixelScale,w/cssW*clamp(cssW/1140,.86,1.6));
      gl.drawArrays(gl.POINTS,0,Math.round(clamp(cssW*cssH/2400,125,860)));
      if(amount<3.98){bind(aura);gl.drawArrays(gl.POINTS,0,aura.count)}
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
    }
    if(amount<1){
      const front=polished?ribbon.motion:ribbon;
      if(ribbon.boundElements!==front.elements){
        gl.bindVertexArray(ribbon.vao);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,front.elements);
        ribbon.boundElements=front.elements;
      }
      if(!light&&ribbon.optics){
        // Reserve at least one material sample per CSS pixel on large displays.
        const scale=polished&&drag&&moved&&watch?Math.min(1,Math.max(dragLevels[dragLevel],cssW/w)):1;
        ribbon.optics(bind,s/w,s/h,front,scale);
      }
      else{
        bind(light?quick:ribbon);
        gl.enable(gl.CULL_FACE);
        gl.drawElements(gl.TRIANGLES,ribbon.count,gl.UNSIGNED_INT,0);
        gl.disable(gl.CULL_FACE);
      }
    }
    if(amount>1&&amount<4){
      bind(surface);gl.enable(gl.CULL_FACE);
      gl.drawElements(gl.TRIANGLES,surface.count,gl.UNSIGNED_SHORT,0);
      gl.disable(gl.CULL_FACE);
    }
    if(amount>0&&amount<2){bind(dots);gl.drawArrays(gl.POINTS,0,dots.count)}
    if(!light && (!polished||!ribbon.multisampled) && amount<=3 && ribbon.resolve)ribbon.resolve(white);
    if(amount>3){
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,white?gl.ONE_MINUS_SRC_ALPHA:gl.ONE);
      gl.depthMask(false);
      const span=126*s*cssW/w;
      cloud.x=(1-centreX)*cssW*.5;
      cloud.y=(1+centreY)*cssH*.5;
      cloud.radius=.72*span;
      if(waves.length)drawFronts(seconds,span);
      bind(sparks);
      drawCloud(seconds,span);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
  }

  // Store the click in viewport coordinates. Animate only with the cloud's
  // clock, including during pause, resume and a return to the protein.
  const waves=[];
  const fronts=new Float32Array(4*view.maxWaves);
  let press=null,resting=null;
  function uploadFronts(u,span){
    gl.uniform4fv(u.fronts,fronts,0,4*waves.length);
    gl.uniform1f(u.span,span);
  }
  function drawFronts(seconds,span){
    const radius=t=>span*t*(1.32-.32*t);
    for(let i=0;i<waves.length;i++){
      const pulse=waves[i],offset=4*i;
      fronts[offset]=pulse.x*cssW;
      fronts[offset+1]=pulse.y*cssH;
      fronts[offset+2]=radius(pulse.age);
      pulse.age=Math.min(1,pulse.age+seconds/1.32);
      fronts[offset+3]=radius(pulse.age);
    }
    // The star motion still works if the optional rim cannot be compiled.
    const rim=sparks.rim;
    if(!rim)return;
    gl.useProgram(rim.p);gl.bindVertexArray(rim.vao);
    uploadFronts(rim.u,span);
    gl.uniform2f(rim.u.halfScreen,cssW*.5,cssH*.5);
    gl.uniform3fv(rim.u.tones,view.tones);
    gl.uniform1f(rim.u.daylight,view.day);
    gl.uniform4f(rim.u.margins,route.right-cssW*.5,cssH*.5-route.top,
      cssH*.5-route.bottom,smooth(0,1,(view.progress-3.76)/.24));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,386,waves.length);
  }

  // Allocate the two GPU buffers on first interaction. Stop updating
  // them once the last displaced point has settled.
  const cloud={angle:0,paused:false,tip:null,prior:null,ending:false,tail:0,live:false};
  function hideAim(){
    if(!aimMark.hidden)aimMark.hidden=true;
    aimMark.classList.remove('pressing');
  }
  function showAim(e){
    const touch=e.pointerType!=='mouse';
    if(cue.contains(e.target)||(touch&&!press)){hideAim();return}
    aimMark.classList.toggle('touch',touch);
    aimMark.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)';
    if(aimMark.hidden)aimMark.hidden=false;
  }
  function liftBrush(){
    hideAim();
    if(cloud.tip===cloud.prior)cloud.tip=cloud.prior=null;
    else cloud.ending=true;
  }
  function forgetBrush(){
    hideAim();
    press=resting=null;waves.length=0;
    cloud.tip=cloud.prior=null;
    cloud.tail=0;cloud.ending=false;
  }
  function drawCloud(seconds,span){
    const {u,count}=sparks;
    const {tip,prior}=cloud;
    const update=seconds>0 && (!!tip || waves.length>0 || cloud.tail>0);
    gl.uniform1i(u.waveCount,waves.length);
    if(waves.length)uploadFronts(u,span);
    const reach=clamp(Math.min(cssW,cssH)*.15,route.side?60:80,150);
    gl.uniform4f(u.orbit,cloud.angle,seconds,update||cloud.tail>0?reach:0,tip?1:0);
    gl.uniform2f(u.halfScreen,cssW*.5,cssH*.5);
    if(tip){
      const a=prior||tip;
      gl.uniform4f(u.brush,a.x-cssW*.5,cssH*.5-a.y,tip.x-cssW*.5,cssH*.5-tip.y);
    }
    if(update&&!sparks.history){
      sparks.history=[gl.createBuffer(),gl.createBuffer()];
      for(const buffer of sparks.history){
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,count*16,gl.DYNAMIC_COPY);
      }
    }
    // A disabled attribute can still point at the next output buffer. Rebind
    // the input even on the first frame of a new stroke, before capture.
    if(update||cloud.tail>0){
      gl.bindBuffer(gl.ARRAY_BUFFER,sparks.history[0]);
      gl.vertexAttribPointer(4,4,gl.FLOAT,false,0,0);
    }
    if(cloud.tail>0)gl.enableVertexAttribArray(4);
    else{
      gl.disableVertexAttribArray(4);
      gl.vertexAttrib4f(4,0,0,0,0);
    }
    if(update){
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,sparks.history[1]);
      gl.beginTransformFeedback(gl.POINTS);
    }
    gl.drawArrays(gl.POINTS,0,count);
    if(update){
      gl.endTransformFeedback();
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null);
      sparks.history.reverse();
      cloud.tail=tip||waves.length?2.6:Math.max(0,cloud.tail-seconds);
      while(waves.length && waves[0].age>=1)waves.shift();
      cloud.prior=tip;
      if(cloud.ending){cloud.tip=cloud.prior=null;cloud.ending=false}
    }
  }

  let available=false,starting=false,job=0,stamp=0,cssH=1,cssW=1;
  let exhibit=0,desiredExhibit=0,framing=0;
  let headroom=.45;
  const lamp=view.createLamp();
  let driftX=0,driftY=0;
  let stopped=reduceMotion,drag=null,moved=false,tracked=false,changed=false;
  let zoom=1,zoomGoal=1,sweep=0,look=0,elapsed=0,originX=0,originY=0;
  let offsetX=0,offsetY=0,goalX=0,goalY=0,basis=identity,returnFocus=null;
  let pagePhase=-1,choice=null,lastMode=null;
  function display(value){
    // If the deferred surface is still loading, keep the intact atoms visible.
    value=surface?value:Math.min(1,value);
    const hideCue=value<=3.9||stopped||cloud.paused||!sparks||full.open;
    if(cue.hidden!==hideCue)cue.hidden=hideCue;
    if(value<=3.58)forgetBrush();
    else if(value<=3.9){press=resting=null;liftBrush()}
    if(value<=3)cloud.angle=0;
    if(view.progress!==value){
      view.progress=value;
      mode.style.setProperty('--fraction',Math.min(1,value).toFixed(5));
      mode.style.setProperty('--skin',clamp(value-1,0,1).toFixed(5));
      mode.style.setProperty('--charge',clamp(value-2,0,1).toFixed(5));
      window.dispatchEvent(new Event('mend-view'));
    }
    const state=Number.isInteger(value)?value:Math.floor(value)+.5;
    espChip.hidden=state!==3||!surface?.charged;
    if(lastMode===state)return;
    lastMode=state;
    stage.classList.toggle('atomic',state===1);
    stage.classList.toggle('surface',state===2);
    stage.classList.toggle('charging',state>2);
    stage.classList.toggle('dispersing',state>3);
    stage.classList.toggle('enclosing',state>1);
    for(const [i,el] of looks.entries()){
      el.setAttribute('aria-pressed',Math.abs(state-i)===.5?'mixed':String(state===i));
    }
  }
  function followPage(value){
    pagePhase=value;
    // An explicit selection is an extra stop. Rejoin the automatic route
    // at the next compatible endpoint, without jumping on a one-pixel scroll.
    if(choice){
      const {at,to}=choice;
      if(value===at)value=to;
      else if(value>at){
        const end=Math.min(4,Math.max(to,Math.floor(at)+1));
        if(value>=end)choice=null;
        else value=mix(to,end,(value-at)/(end-at));
      }else{
        const start=Math.max(0,Math.min(to,Math.ceil(at)-1));
        if(value<=start)choice=null;
        else value=mix(start,to,(value-start)/(at-start));
      }
    }
    look=sweep=value;
    display(value);
  }
  function initial(){
    return rotate(identity,.35,1.30,-.68);
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h)return;
    cssW=w;cssH=h;measure();
    if(reduceMotion||stopped||camera.page>0)framing=Number(full.open);
    if(!full.open){
      headroom=clamp(intro.offsetTop/h,.22,.75);
      const edge=intro.offsetLeft+intro.offsetWidth;
      stage.style.setProperty('--copy-edge',edge+'px');
      stage.style.setProperty('--copy-top',intro.offsetTop+'px');
    }
    if(!available)return;
    resolution((!stopped && !tracked && !view.choosing && camera.page===0) || movingPage || Boolean(drag || pinchStart));
    draw();
  }
  // Sample display callbacks separately from pointer events. A slow hand or
  // a stationary click should never look like a slow graphics processor.
  const dragLevels=[1,.74,.58,.48];
  let dragLevel=0,lastInput=-Infinity,watch=0,lastFrame=0,observed=0,missed=0;
  function sampleDrag(now){
    watch=0;
    if(!drag||!moved||!available||document.hidden||now-lastInput>160){
      const heldStill=lastFrame&&drag&&moved&&available&&!document.hidden;
      lastFrame=observed=missed=0;
      if(heldStill)schedule();
      return;
    }
    const dt=now-lastFrame;
    if(lastFrame&&dt>0&&dt<160){
      observed+=dt;
      if(dt>21)missed+=dt;
      if(observed>=285){
        if(missed>observed*.19&&dragLevel<dragLevels.length-1){
          dragLevel++;
          schedule();
        }
        observed=missed=0;
      }
    }
    lastFrame=now;watch=requestAnimationFrame(sampleDrag);
  }
  function timeDrag(){
    const now=performance.now();
    if(now-lastInput>14000)dragLevel=0;
    lastInput=now;
    if(!watch&&ribbon.motion?.target&&view.progress<1)watch=requestAnimationFrame(sampleDrag);
  }
  function polishedMotion(moving){
    return !!(moving&&!economy&&ribbon.motion&&(view.progress===0||(drag&&view.progress<1)));
  }
  function resolution(moving){
    light=moving&&economy;
    scaled=moving&&!economy;
    polished=polishedMotion(moving);
    const w=cssW,h=cssH;
    const budget=light?1500000:economy?3350000:scaled&&!polished?Math.max(1250000,Math.min(2400000,w*h*1.18)):6050000;
    const dpr=Math.min(Math.max(devicePixelRatio || 1,cssW<860?2.65:2),3,4096/w,3096/h,Math.sqrt(budget/(w*h)));
    const nx=Math.round(w*dpr),ny=Math.round(h*dpr);
    if(canvas.width!==nx || canvas.height!==ny){canvas.width=nx;canvas.height=ny}
    gl.viewport(0,0,nx,ny);
  }
  // Keep the full material while moving. Use the cheaper shader only if the
  // reduced buffer still misses several frames in a row on a slow GPU.
  function motionQuality(moving,ms){
    const usePolish=polishedMotion(moving);
    if(!usePolish&&!economy&&moving&&!view.choosing&&view.progress<3&&ms>0&&ms<400){
      slowFrames=ms>68?slowFrames+1:0;
      if(slowFrames>=8&&quick!==false){
        try{quick=program(vertex(true),fragment(true),ribbon.vao);economy=true}
        catch{quick=false}
      }
    }else slowFrames=0;
    if(light!==(moving&&economy)||scaled!==(moving&&!economy)||polished!==usePolish)resolution(moving);
  }
  function draw(seconds=0){
    if(hiddenBackdrop&&!full.open)return;
    const lean=!camera.ortho&&route.narrow&&!full.open?smooth(2.,3.,view.progress):0;
    const pose=rotate(basis,offsetX+lean*view.sway[0],offsetY+lean*view.sway[1]);
    paint(camera.angle===0?pose:rotate(pose,camera.angle,camera.tilt,camera.roll),seconds);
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
    if(!canRun()){stamp=0;cloud.live=false;return}
    const elapsedMs=stamp?now-stamp:0;
    const dt=stamp?Math.min(economy?115:55,elapsedMs):16;
    const idleMove=!tracked&&!drag&&!stopped&&!view.choosing&&(full.open||camera.page===0);
    const orbiting=!!sparks&&!stopped&&!cloud.paused&&!full.open&&view.progress>3.9;
    if(orbiting && cloud.live && !cloud.tip && !cloud.tail && !waves.length && view.progress===4 &&
       !movingPage && dt<(economy?40:30)) {schedule();return}
    if(stamp&&idleMove&&dt<(economy?30:15)&&look===sweep&&zoom===zoomGoal){schedule();return}
    stamp=now;
    // Hover on the cover takes control of the model. Contact has its own orbit.
    if(idleMove){
      elapsed+=dt*.001;
      goalX=.27*Math.sin(elapsed*.4);
      goalY=.13*Math.sin(elapsed*.56);
    }
    const k=1-Math.exp(-dt/94);
    function settle(from,to){return Math.abs(from-to)<.00033?to:from+(to-from)*k}
    offsetX=settle(offsetX,goalX);offsetY=settle(offsetY,goalY);
    lamp.step(dt);
    zoom=reduceMotion?zoomGoal:settle(zoom,zoomGoal);
    if(sweep!==look){
      sweep=reduceMotion?look:sweep+clamp(look-sweep,-dt/560,dt/560);
      display(sweep);
    }
    const yaw=view.sway[0],pitch=view.sway[1];
    if(!stopped&&!full.open&&(yaw!==driftX||pitch!==driftY)){
      view.sway[0]=settle(yaw,driftX);
      view.sway[1]=settle(pitch,driftY);
      if(camera.ortho&&view.progress<3)window.dispatchEvent(new Event('mend-sway'));
    }
    if(exhibit!==desiredExhibit){
      exhibit=clamp(exhibit+(desiredExhibit?dt/570:-dt/675),0,1);
    }
    const target=Number(full.open);
    if(framing!==target){
      framing=reduceMotion||stopped||camera.page>0 ? target : clamp(framing+(target?dt/480:-dt/540),0,1);
    }
    const active=framing!==target||exhibit!==desiredExhibit||(!stopped&&!full.open&&(view.sway[0]!==driftX||view.sway[1]!==driftY)) ||
      idleMove || offsetX!==goalX || offsetY!==goalY || zoom!==zoomGoal || look!==sweep;
    const seconds=dt*.001;
    if(orbiting && cloud.live){
      const gain=smooth(0,1,(view.progress-3.9)*10);
      cloud.angle=(cloud.angle+seconds*gain*Math.PI*2/84)%(Math.PI*2);
    }
    cloud.live=orbiting;
    const wake=!stopped&&!cloud.paused&&!full.open&&!!sparks&&
      view.progress>3.58&&(!!cloud.tip||waves.length>0||cloud.tail>0);
    const moving=active || orbiting || wake || lamp.moving || movingPage || Boolean(drag || pinchStart);
    if(!hiddenBackdrop||full.open)motionQuality(moving,elapsedMs);
    draw(wake?seconds:0);
    if(active || orbiting || wake || lamp.moving)schedule();
    else stamp=0;
  }
  function label(el,value){el.title=value;el.setAttribute('aria-label',value)}
  function sync(){
    stage.classList.toggle('stopped',stopped);
    cloudControl.hidden=stopped||!sparks;
    cloudControl.classList.toggle('paused',cloud.paused);
    label(cloudControl,cloud.paused?text('继续星云动画','Resume nebula motion'):text('暂停星云动画','Pause nebula motion'));
    display(sweep);
    label(idle,stopped?text('开启鼠标跟随、滚动切换和自动转动','Resume pointer, scroll and idle motion'):text('暂停鼠标跟随、滚动切换和自动转动','Pause pointer, scroll and idle motion'));
    label(fitting,full.open?text('退出大图','Exit expanded view'):text('展开三维模型','Expand 3D view'));
    near.disabled=zoomGoal>=2.75;far.disabled=zoomGoal<=.75;
    schedule();
  }
  function toggle(){
    releaseDrag();
    if(!stopped){freeze();lamp.hold()}
    forgetBrush();cloud.live=false;
    stopped=!stopped;
    if(!stopped)pagePhase=-1;
    space(!stopped&&!stage.classList.contains('without-surface'));
    measure();
    elapsed=0;originX=originY=0;
    sync();
  }
  function restore(){
    releaseDrag();
    changed=false;tracked=false;drag=null;
    if(stopped)camera.angle=camera.roll=camera.tilt=camera.mix=0;
    basis=initial();offsetX=offsetY=goalX=goalY=elapsed=originX=originY=0;
    lamp.hold(0,0);
    driftX=driftY=view.sway[0]=view.sway[1]=0;
    zoomGoal=1;sync();
  }
  function magnify(amount){zoomGoal=clamp(zoomGoal+amount,.75,2.75);sync()}
  for(const el of stage.querySelectorAll('button[aria-label]'))el.title=el.getAttribute('aria-label');
  idle.addEventListener('click',toggle);
  cloudControl.addEventListener('click',()=>{
    cloud.paused=!cloud.paused;
    hideAim();
    press=resting=null;
    cloud.tip=cloud.prior=null;
    cloud.ending=cloud.live=false;
    sync();
  });
  home.addEventListener('click',restore);
  near.addEventListener('click',()=>magnify(.25));
  far.addEventListener('click',()=>magnify(-.25));
  for(const el of looks)el.addEventListener('click',()=>{
    look=looks.indexOf(el);
    choice={at:Math.max(0,pagePhase),to:look};
    sync();
  });

  function expand(){
    releaseDrag();
    if(full.open){full.close();return}
    if(!available)return;
    returnFocus=document.activeElement===fitting?fitting:canvas;
    canvas.tabIndex=0;
    tracked=true;goalX=offsetX;goalY=offsetY;
    full.append(stage);
    full.showModal();
    if(!reduceMotion&&!stopped&&camera.page===0)hero.classList.add('inspecting');
    document.documentElement.classList.add('modal-open');
    canvas.focus({preventScroll:true});
    resize();sync();
  }
  fitting.addEventListener('click',expand);
  full.addEventListener('close',()=>{
    fingers.clear();pinchStart=null;stage.classList.remove('held');
    frame.append(stage);
    document.documentElement.classList.remove('modal-open');
    hero.classList.remove('inspecting');
    freeze();elapsed=originX=originY=0;drag=null;
    zoomGoal=1;
    if(stopped||reduceMotion)zoom=1;
    resize();sync();
    returnFocus?.focus({preventScroll:true});
  });
  full.addEventListener('wheel',e=>{
    if(e.target!==canvas || e.ctrlKey)return;
    e.preventDefault();
    if(e.deltaY)magnify(-Math.sign(e.deltaY)*Math.min(.25,Math.abs(e.deltaY)*.004));
  },{passive:false});
  function aim(e){
    const r=canvas.getBoundingClientRect();
    return [clamp(2*(e.clientX-r.left)/r.width-1,-1,1),clamp(2*(e.clientY-r.top)/r.height-1,-1,1)];
  }
  function release(){
    press=resting=null;liftBrush();
    lastX=lastY=undefined;
    if(!stopped&&!view.choosing&&!drag){
      lamp.aim(0,0);
      if(lamp.moving)schedule();
    }
    if(!tracked||full.open)return;
    tracked=false;elapsed=0;originX=originY=0;schedule();
  }
  let lastX,lastY;
  function overCloud(e,includeCue=false){
    const x=e.clientX,y=e.clientY;
    return !full.open && view.progress>3.9 && !cloud.paused && sparks && !stopped &&
      e.isPrimary && e.target instanceof Element && canRun() &&
      ((includeCue && cue.contains(e.target)) ||
       (x>=0 && x<route.right && y>=route.top && y<route.bottom &&
        Math.hypot(x-cloud.x,y-cloud.y)<=cloud.radius &&
        !e.target.closest('header,a,button,footer,.invitation,#contact-label,dialog')));
  }
  function brush(e){
    const x=e.clientX,y=e.clientY;
    if(!overCloud(e)){liftBrush();return}
    showAim(e);
    // Let the centre refill under a stationary cursor after a click. Small
    // duplicate move events can also arrive after a tap or layout change.
    if(resting && Math.hypot(x-resting.x,y-resting.y)<3)return;
    resting=null;
    cloud.tip={x,y};
    cloud.ending=false;
    schedule();
  }
  function launch(e){
    aimMark.classList.remove('pressing');
    const start=press;
    press=null;
    if(!start || e.pointerId!==start.id || !overCloud(e,true) ||
       Math.hypot(e.clientX-start.x,e.clientY-start.y)>start.slop ||
       (e.pointerType==='touch'&&e.timeStamp-start.time>550))return;
    ripple(e.clientX,e.clientY);
  }
  function ripple(x,y){
    cue.classList.add('used');
    // Release the brush independently. Leaving the cloud does not cancel
    // pulses already propagating through it.
    cloud.tip=cloud.prior=null;cloud.ending=false;
    resting={x,y};
    if(waves.length===view.maxWaves)waves.shift();
    waves.push({x:x/cssW-.5,y:.5-y/cssH,age:0});
    schedule();
  }
  cue.addEventListener('click',e=>{
    // Pointer releases already went through the same travel and duration
    // checks as the rest of the cloud. Anchor keyboard activation to the pin.
    if(e.detail||cue.hidden||!canRun())return;
    const pin=cue.querySelector('.wave-pin').getBoundingClientRect();
    ripple(pin.left+pin.width*.5,pin.top+pin.height*.5);
  });
  function follow(e){
    if(press && Math.hypot(e.clientX-press.x,e.clientY-press.y)>press.slop){
      press=null;
      aimMark.classList.remove('pressing');
    }
    if(!full.open&&view.progress>3.9){brush(e);return}
    if(e.pointerType==='touch')return;
    // WebKit can repeat the last position as the page scrolls beneath it.
    // Only a change in screen position should change the viewing angle.
    if(lastX===e.clientX && lastY===e.clientY)return;
    lastX=e.clientX;lastY=e.clientY;
    if(!available || stopped || view.choosing || drag || e.buttons || !canRun())return;
    if(!(e.target instanceof Element) || e.target.closest('header,button:not(.charge-key),.stage-actions,.representations'))return;
    const [u,v]=aim(e);
    if(view.progress<3){
      lamp.aim(u,-v);
      schedule();
    }
    // In the enlarged view, inspect the highlights at a fixed angle.
    // Only an explicit drag or keyboard action should turn the chain.
    if(full.open){
      tracked=true;goalX=offsetX;goalY=offsetY;
      return;
    }
    if(camera.page>cssH*.22){
      if(camera.frame===1&&view.progress>=2.55){
        driftX=.34*clamp((e.clientX-route.target.cx)/Math.max(320,.46*cssW),-1,1);
        driftY=.24*clamp(2*e.clientY/cssH-1,-1,1);
        schedule();
      }
      return;
    }
    if(!e.target.closest('#home')){release();return}
    tracked=true;
    goalX=(u-originX)*.53;
    goalY=(v-originY)*.31;
    schedule();
  }
  window.addEventListener('pointermove',follow,{passive:true});
  window.addEventListener('pointerdown',e=>{
    press=null;
    if(e.button!==0 || e.ctrlKey || e.metaKey || e.altKey || !overCloud(e,true))return;
    press={x:e.clientX,y:e.clientY,id:e.pointerId,slop:e.pointerType==='touch'?12:6,time:e.timeStamp};
    showAim(e);
    if(!aimMark.hidden)aimMark.classList.add('pressing');
  },{passive:true});
  window.addEventListener('pointerup',e=>{
    if(e.pointerType!=='mouse')liftBrush();
    launch(e);
  },{passive:true});
  window.addEventListener('pointercancel',()=>{press=null;liftBrush()},{passive:true});
  document.documentElement.addEventListener('pointerleave',release);
  window.addEventListener('blur',release);
  // Inline, keep vertical page scrolling. In the expanded viewer two fingers zoom the model.
  const fingers=new Map();
  let pinchStart=null;
  const hero=intro.closest('.hero');
  function showStructure(active){
    if(full.open)return;
    const focus=active && camera.page<cssH*.23;
    desiredExhibit=focus && !reduceMotion?1:0;
    hero.classList.toggle('inspecting',focus);
  }
  function releaseDrag(){
    if(!drag&&!pinchStart&&!fingers.size)return;
    const id=drag?.id;
    fingers.clear();pinchStart=null;drag=null;
    stage.classList.remove('held');showStructure(false);
    if(id!==undefined && canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    schedule();
  }
  window.addEventListener('blur',releaseDrag);
  window.addEventListener('pagehide',releaseDrag);
  window.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Tab')releaseDrag()});
  function distance(){
    const [p,q]=fingers.values();
    return Math.hypot(p.x-q.x,p.y-q.y);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!available || e.button!==0 || e.ctrlKey || e.metaKey)return;
    lamp.hold();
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
    if(!moved){freeze();showStructure(true)}
    changed=moved=true;timeDrag();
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
    drag=null;showStructure(false);
    stage.classList.remove('held');
    schedule();
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,end);
  canvas.addEventListener('click',e=>{
    // WebKit can retarget a tap on the panel padding to the canvas below.
    if(view.choosing)return;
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
    releaseDrag();
    fingers.clear();pinchStart=null;
    forgetBrush();cloud.live=false;cue.hidden=cloudControl.hidden=true;
    available=starting=false;canvas.tabIndex=-1;
    space(false);view.control.hidden=true;
    stage.classList.remove('ready','held');drag=null;
    if(full.open)full.close();
    if(job)cancelAnimationFrame(job);
    job=stamp=0;
  }
  async function start(){
    if(starting||available)return;
    if(!window.DecompressionStream)return fallback();
    starting=true;
    try{
      if(!gl){
        const opts={alpha:true,powerPreference:'low-power'};
        gl=canvas.getContext('webgl2',{...opts,antialias:true,failIfMajorPerformanceCaveat:true});
        economy=!gl;
        if(economy)gl=canvas.getContext('webgl2',{...opts,antialias:false});
      }
      if(!gl)return fallback();
      // Software implementations can still accept a context with no
      // performance caveat. Only keep the boolean, never the device name.
      const info=gl.getExtension('WEBGL_debug_renderer_info');
      if(info && /swiftshader|llvmpipe|software rasterizer|basic render driver/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))
        economy=true;
      const fullMesh=window.menDGeometry();
      // Start the low-priority triangle download while the full ribbon loads.
      const motion=economy?null:window.menDGeometry('motion').catch(error=>{
        console.warn('MenD · full ribbon mesh in motion',error);return null;
      });
      const mesh=await fullMesh;
      if(gl.isContextLost())return fallback();
      setup(mesh);available=true;
      cssW=canvas.clientWidth;cssH=canvas.clientHeight;
      if(!changed)basis=initial();
      canvas.tabIndex=0;
      resize();stage.classList.add('ready');view.control.hidden=false;sync();
      loadMotion(ribbon,motion);
      loadSurface(ribbon);
    }catch(error){console.warn('MenD · static view',error);fallback()}
  }
  reduced.addEventListener('change',event=>{
    reduceMotion=event.matches;
    if(reduceMotion&&!stopped)toggle();
  });
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()});
  canvas.addEventListener('webglcontextrestored',start);
  window.addEventListener('mend-panel',()=>{
    // Compare finishes at exactly the same angle, including on touch screens.
    if(view.choosing){
      goalX=offsetX;goalY=offsetY;
      lamp.hold();
      [driftX,driftY]=view.sway;
    }
    schedule();
  });
  window.addEventListener('mend-color',schedule);
  window.addEventListener('profile-language',()=>{
    for(const el of stage.querySelectorAll('button[aria-label]'))el.title=el.getAttribute('aria-label');
    resize();sync();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){releaseDrag();forgetBrush();cloud.live=false;stamp=0}
    else schedule();
  });
  for(const d of document.querySelectorAll('dialog'))d.addEventListener('close',schedule);
  scene.classList.add('linked');
  const bounds=new ResizeObserver(resize);
  bounds.observe(canvas);bounds.observe(intro);
  window.addEventListener('mend-turn',schedule);
  const layout=new ResizeObserver(()=>{measure();schedule()});
  for(const el of [page,bar,chargeKey,...chapters])layout.observe(el);
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',resize);
  window.addEventListener('pageshow',()=>{measure();schedule()});
  space(!stopped);measure();start();
})();
