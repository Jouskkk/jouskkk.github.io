/* MenD 2X7J A. Shared cameras, palettes and transitions in molecular coordinates.
   0 ribbon, 1 atoms, 2 molecular surface, 3 Coulombic surface, 4 dispersed particles. */
window.menDView=(()=>{
  'use strict';
  let bytes=null;
  function atomData(){
    if(bytes)return bytes;
    const raw=Uint8Array.from(atob(window.menDAtoms),c=>c.charCodeAt(0));
    if(raw.length!==4507*8)throw Error('Invalid atom view');
    // Bake soft shadows once into the upper bits of the material attribute.
    // The low two bits keep the element, xyz stays unchanged.
    const exposure=atob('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');
    const data=new Int16Array(raw.buffer);
    if(exposure.length*4!==data.length)throw Error('Invalid display lighting');
    for(let i=0;i<exposure.length;i++)data[i*4+3]+=exposure.charCodeAt(i)*4;
    return bytes=raw;
  }

  // Colors are selected for a display. They do not encode charge or activity.
  // Dark reflected light, body, light, edge, accent, and pearl.
  const finishes={
    tide:['101d4a','20569e','37c1db','60ffdb','ffd299','e0f5ff'],
    dusk:['211b52','5742a3','ab96f8','ffbef4','ffa785','fff1ee'],
    bronze:['351c40','a44948','ef9865','ffde96','97efed','fff3d6']
  };
  const control=document.querySelector('.finish');
  const toggle=control.querySelector('[data-colors]');
  const panel=control.querySelector('.finishes');
  const options=Array.from(panel.querySelectorAll('[data-finish]'));
  let tones;
  function choose(value,save){
    const id=Object.hasOwn(finishes,value)?value:'tide';
    const colors=finishes[id];
    tones=new Float32Array(colors.flatMap(color=>color.match(/../g).map(hex=>parseInt(hex,16)/255)));
    const page=document.documentElement;
    page.dataset.finish=id;
    for(const [key,hex] of colors.entries())page.style.setProperty('--tone'+key,'#'+hex);
    for(const button of options)button.setAttribute('aria-pressed',String(id===button.dataset.finish));
    const title=panel.getAttribute('aria-label')+' · '+options.find(b=>b.dataset.finish===id).textContent.trim();
    toggle.title=title;toggle.setAttribute('aria-label',title);
    if(save){
      try{localStorage.setItem('mend-finish',id)}catch{}
      window.dispatchEvent(new Event('mend-color'));
    }
  }
  let saved;
  try{saved=localStorage.getItem('mend-finish')}catch{}
  choose(saved,false);
  function show(open){
    panel.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
  }
  toggle.addEventListener('click',()=>show(panel.hidden));
  for(const button of options)button.addEventListener('click',()=>{
    choose(button.dataset.finish,true);show(false);toggle.focus({preventScroll:true});
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!panel.hidden){show(false);toggle.focus({preventScroll:true})}
  });
  document.addEventListener('click',event=>{if(!panel.hidden&&!control.contains(event.target))show(false)});
  control.addEventListener('focusout',e=>{if(e.relatedTarget&&!control.contains(e.relatedTarget))show(false)});
  window.addEventListener('scroll',()=>{if(!panel.hidden)show(false)},{passive:true});
  const color=`
  uniform vec3 tones[6];
  vec3 silk(float t){
    return mix(tones[1],tones[2],smoothstep(.05,.93,t));
  }`;
  const field=`
  uniform float reveal;
  float front(vec3 q){
    float lane=dot(q,vec3(.40,.82,-.37));
    lane+=1.62*sin(dot(q,vec3(.14,-.12,.20)))+.98*sin(dot(q,vec3(-.24,.19,.16)));
    return reveal-clamp(.465-lane*.0132,.102,.91);
  }
  float skin(vec3 q){
    float p=dot(q,vec3(-.23,-.92,-.32));
    p+=1.72*sin(dot(q,vec3(.165,.14,-.18)))+.86*sin(dot(q,vec3(-.18,.13,.22)));
    return reveal-1.-clamp(.50-p*.0125,.078,.923);
  }`;
  const ribbon=`
  in float phase;
  vec3 trace(vec3 base){
    float d=abs(phase-.034);
    float rim=exp(-d*147.);
    float haze=exp(-d*37.);
    return base+mix(tones[3],tones[5],.58)*rim*.83+tones[3]*haze*.44;
  }`;

  const turns=`
  uniform vec3 turns;
  uniform mat3 rotation;
  mat3 viewBasis(){
    vec3 s=sin(turns),c=cos(turns);
    mat3 rx=mat3(1,0,0, 0,c.x,s.x, 0,-s.x,c.x);
    mat3 ry=mat3(c.y,0,-s.y, 0,1,0, s.y,0,c.y);
    mat3 rz=mat3(c.z,s.z,0, -s.z,c.z,0, 0,0,1);
    return rotation*rz*rx*ry;
  }`;

  const atomVertex=detail=>`#version 300 es
  precision highp float;
  layout(location=0) in vec4 atom;
  ${detail?turns+'uniform vec2 scale;':'uniform mat3 basis; uniform vec2 fit; uniform vec2 centre;'}
  uniform float pixelScale;
  ${field}
  flat out float kind;
  flat out float lightness;
  out vec3 position;
  out float radius;
  out float growth;
  out float boundary;
  void main(){
    vec3 local=atom.xyz/128.-vec3(2.,-1.,2.);
    vec3 v=${detail?'viewBasis()':'basis'}*local;
    float f=front(local)+.009*sin(dot(local,vec3(1.8,-2.1,1.6)));
    growth=smoothstep(-.092,.076,f);
    boundary=skin(local);
    kind=mod(atom.w,4.);
    lightness=.37+.77*smoothstep(.035,.81,floor(atom.w*.25)/255.);
    position=v;
    float blending=1.-smoothstep(.022,.074,boundary);
    radius=(kind<.5?.96:(kind<1.5?.88:(kind<2.5?.86:1.07)))*growth*blending;
    float w=${detail?'1.':'1.-v.z/225.'};
    gl_PointSize=max(1.,2.*pixelScale*radius/w);
    gl_Position=vec4(${detail?'v.xy*scale':'v.xy*fit-centre*w'},-v.z/80.,w);
    if(radius<.012)gl_Position=vec4(0.,0.,2.,1.);
  }`;
  const atomFragment=detail=>`#version 300 es
  precision highp float;
  in vec3 position;
  in float radius;
  in float growth;
  in float boundary;
  flat in float kind;
  flat in float lightness;
  ${detail?'const vec2 lens=vec2(0.);':'uniform vec2 lens;'}
  ${color}
  out vec4 frag;
  void main(){
    vec2 st=gl_PointCoord*2.-1.;
    st.y*=-1.;
    float rr=dot(st,st);
    if(rr>1.)discard;
    float z=sqrt(max(0.,1.-rr));
    vec3 n=vec3(st,z);
    vec3 key=normalize(vec3(-.68+.36*lens.x,.94+.24*lens.y,.92));
    float soft=clamp(.34+.66*dot(n,key),0.,1.);
    float gloss=pow(max(0.,dot(n,normalize(key+vec3(0.,0.,1.)))),30.);
    float along=smoothstep(-31.,28.,position.x-position.y*.37);
    float depth=smoothstep(-25.,29.,position.z);
    float edge=pow(1.-z,2.);
    vec3 carbon=mix(tones[2],tones[5],.57+.21*along);
    vec3 pigment=kind<.5?carbon:kind<1.5?tones[1]:kind<2.5?tones[3]:tones[4];
    float fill=pow(max(0.,dot(n,vec3(.61,-.74,.21))),4.);
    float strip=pow(max(0.,dot(n,vec3(.79,.58,.17))),5.);
    vec3 light=pigment*(.14+.79*soft*soft)+.34*gloss*tones[5];
    light+=mix(tones[1],tones[2],along)*(.45*fill+.24*edge+.28*strip)+.065*tones[0];
    light*=(${detail?'.34':'.225'}+.88*depth)*lightness;
    float d=position.z+z*radius;
    gl_FragDepth=.5-d/${detail?'160.':'(160.*(1.-d/225.))'};
    float flash=1.-smoothstep(.13,.96,growth);
    vec3 spark=mix(tones[1],tones[5],z*z);
    light=mix(light,spark,flash*(.52+.48*depth))+flash*(1.-flash)*tones[3]*.7;
    light+=exp(-abs(boundary)*49.)*tones[3]*(.27+.48*depth);
    frag=vec4(light,1.);
  }`;

  // Both passes sample the same object-space front. The orbit and the pointer
  // only affect released particles, never the progress of the surface front.
  const transport=`
  float wave(vec3 q){
    return 2.7*sin(dot(q,vec3(.11,.18,-.17)))+1.5*sin(dot(q,vec3(-.25,.09,.26)));
  }
  float releaseTime(vec3 q){
    float lane=dot(q,vec3(.55,.78,.21))+wave(q)+1.2*sin(q.z*.82+q.y*.61);
    return clamp(.388-lane*.0094,.065,.77);
  }
  vec3 potentialColor(float value){
    // Fixed diverging scale, independent of the decorative palette.
    vec3 pole=value<0.?vec3(.93,.106,.205):vec3(.045,.255,.97);
    return mix(vec3(.975,.968,1.),pole,abs(value));
  }`;

  // Each wave carries its centre and the two radii swept by this frame, in
  // the same CSS-pixel plane as the pointer. The lit rim and the force share
  // these inputs so neither can run ahead of the other on a slow frame.
  const maxWaves=6;
  const waveField=`
  uniform vec4 fronts[${maxWaves}];
  uniform float span;
  float falloff(float t){return 1.-smoothstep(.12,1.,t);}
  `;
  // A thin strip covers only the moving front, including gaps between stars.
  const crestVertex=`#version 300 es
  precision highp float;
  ${waveField}
  uniform vec2 halfScreen;
  uniform vec4 margins; // right, top, bottom and section visibility
  out float distanceToFront;
  out float energy;
  out float glint;
  void main(){
    vec4 pulse=fronts[gl_InstanceID];
    float radius=pulse.w;
    float t=radius/span;
    float a=6.28318530718*float(gl_VertexID/2)/192.;
    vec2 direction=vec2(cos(a),sin(a));
    float unit=clamp(span/540.,.68,1.55);
    float offset=(gl_VertexID%2==0)?-min(radius,38.*unit):20.*unit;
    vec2 p=pulse.xy+direction*(radius+offset);
    float gap=min(margins.x-p.x,min(margins.y-p.y,p.y-margins.z));
    float visible=smoothstep(0.,.105*span,gap)*margins.w;
    float silk=sin(7.*a-9.*t+.8*sin(3.*a+8.*t));
    glint=.5+.5*sin(17.*a+11.*t+1.8*silk);
    energy=visible*falloff(t)*(.95-.58*t)*(.84+.16*silk);
    distanceToFront=offset/unit;
    gl_Position=vec4(p/halfScreen,0.,1.);
  }`;
  const crestFragment=`#version 300 es
  precision highp float;
  ${color}
  in float distanceToFront;
  in float energy;
  in float glint;
  out vec4 frag;
  void main(){
    float d=distanceToFront;
    float line=exp(-d*d*.88);
    float mist=exp(-abs(d)*(d>0.?.32:.135));
    vec3 rim=mix(tones[3],tones[5],.22+.62*glint);
    vec3 halo=mix(tones[2],tones[3],.34);
    vec3 rgb=energy*((.31+.26*glint)*line*rim+.245*mist*halo);
    frag=vec4(rgb,max(max(rgb.r,rgb.g),rgb.b));
  }`;

  // Every particle starts on a real vertex of the molecular surface. Once
  // released, its motion is graphic, not a molecular dynamics simulation.
  const sparkVertex=`#version 300 es
  precision highp float;
  precision highp int;
  layout(location=0) in vec3 point;
  layout(location=1) in vec3 normal;
  layout(location=2) in float ao;
  layout(location=3) in float potential;
  layout(location=4) in vec4 spring;
  uniform vec4 orbit; // orbital phase, elapsed seconds, brush radius, contact
  uniform vec2 halfScreen;
  ${waveField}
  uniform int waveCount;
  uniform vec4 brush; // previous and current pointer in centred CSS pixels
  out vec4 response;
  uniform mat3 basis;
  uniform vec2 fit;
  uniform vec2 centre;
  uniform float reveal;
  uniform float pixelScale;
  uniform float parallel;
  uniform float resolution;
  uniform vec2 sway;
  uniform float charged;
  out vec4 shade;
  out float flare;
  ${transport}
  ${color}
  vec3 random3(uint seed){
    uvec3 v=uvec3(seed,seed+913u,seed+44373u);
    v^=v>>16;
    v*=0x7feb352du;
    v^=v>>15;
    v*=0x846ca68bu;
    v^=v>>16;
    return vec3(v)/4294967296.;
  }
  // A critically damped spring per point, integrated over the elapsed time.
  // Its rest position moves with the disk. Keeping velocity in spring-time
  // units gives a quick push and a much slower, continuous release.
  vec4 displace(vec2 rest,vec3 seed,float depth,out float shine){
    vec2 target=vec2(0.);
    float pressure=0.;
    if(orbit.w>0.){
      vec2 path=brush.zw-brush.xy;
      vec2 delta=rest-brush.xy;
      float along=clamp(dot(delta,path)/max(dot(path,path),.01),0.,1.);
      delta-=path*along;
      float reach=orbit.z*(.69+.30*seed.y+.18*depth);
      pressure=1.-smoothstep(.0,reach,length(delta));
      // Preserve a particle's side of the wake as the pointer passes through.
      vec2 side=delta+.61*spring.xy+(seed.xy-.5)*1.5;
      side/=max(length(side),.001);
      side+=vec2(-side.y,side.x)*(.08+.32*seed.y);
      // A few distant motes barely move, softening the wake at its centre.
      float weight=(.21+.36*seed.x+.12*depth)*mix(.08,1.,smoothstep(.02,.36,seed.z));
      target=side*reach*pressure*weight;
    }
    float stepTime=orbit.y*mix(4.55+1.75*seed.x,29.+9.*seed.y,smoothstep(.0,.22,pressure));
    vec2 error=spring.xy-target;
    vec2 travel=(spring.zw+error)*stepTime;
    vec4 state=vec4(target,0.,0.)+vec4(error+travel,spring.zw-travel)*exp(-stepTime);
    // Integrate a smooth impulse across the swept band. Test a star's orbit
    // position so a star already kicked outward cannot ride the wave forever.
    shine=0.;
    for(int i=0;i<waveCount;i++){
      vec4 pulse=fronts[i];
      vec2 delta=rest-pulse.xy;
      float radius=length(delta);
      float width=span*(.045+.045*seed.z);
      vec2 swept=smoothstep(0.,width,pulse.zw-radius);
      float gain=falloff(radius/span)*(swept.y-swept.x);
      if(gain>0.){
        vec2 dir=delta+(seed.xy-.5)*2.;
        dir/=max(.001,length(dir));
        dir+=vec2(-dir.y,dir.x)*(.38*seed.z-.19);
        // Repeated clicks can overlap. Taper only the component that would
        // keep driving an already displaced star farther from its orbit.
        float limit=width*(1.68+.72*seed.y);
        gain*=1.-smoothstep(.42*limit,limit,dot(state.xy,dir));
        vec2 kick=dir*width*gain*(.30+.68*seed.x+.29*depth);
        state+=vec4(kick,.35*kick);
      }
      float band=abs(length(delta+state.xy)-pulse.w);
      shine+=falloff(pulse.w/span)*(1.-smoothstep(0.,.51*width,band));
    }
    return state;
  }
  void main(){
    response=vec4(0.);
    vec3 q=point/128.-vec3(2.,-1.,2.);
    float start=releaseTime(q);
    float age=reveal-3.-start;
    if(age<-.027){
      gl_Position=vec4(0.,0.,2.,1.);
      gl_PointSize=1.;shade=vec4(0.);flare=0.;return;
    }
    vec3 rnd=random3(uint(gl_VertexID)+37u);
    vec3 scatter=random3(uint(gl_VertexID)+80213u);
    float t=clamp(age/(1.-start),0.,1.);
    float flight=t*(.58+1.42*t-t*t);
    vec3 v=basis*q;
    vec3 n=basis*normal;
    float facing=.42+.58*max(n.z,0.);
    vec3 dir=normalize(v+vec3(.002,.003,.007));
    // Fine spray first, then curling, widening streams in view space.
    vec3 wind=(.82*dir+.38*n+(rnd-.5)*.94);
    v+=wind*(3.+22.*scatter.x)*smoothstep(0.,.44,t);
    float curl=.032*v.y-.013*v.z+.64*scatter.z;
    float theta=flight*(1.26+curl+.6*rnd.y);
    float c=cos(theta),s=sin(theta);
    v.xy=mat2(c,s,-s,c)*v.xy;
    v+=flight*(vec3(29.,13.,4.)*(rnd.z-.3)+wind*(8.+67.*scatter.y*scatter.y));
    v.xy+=flight*vec2(12.*sin(v.y*.069+.061*v.z),11.*cos(v.x*.062+.04*v.z));
    v.y+=v.x*.14*flight;
    // Material peels off in two streams, with diffuse spray between them.
    float trail=rnd.z;
    float arm=q.x+.47*q.y>0.?0.:3.14159265;
    float u=pow(scatter.x,.82);
    float filament=floor(rnd.y*7.)/7.-.43;
    float width=.046+.99*trail*trail*trail;
    float r=6.+u*58.+21.*trail*trail;
    float phi=arm+4.96-5.36*u+.35*filament+.065*sin(16.*u+filament*4.);
    phi+=.55*(1.-flight)+width*(scatter.y-.5)*4.;
    float z=5.*sin(3.*phi+u*3.)+(rnd.x-.5)*(5.+49.*trail*trail);
    // Turn in the plane of the disk, before tilt, projection and parallax.
    phi+=orbit.x;
    vec2 disk=vec2(r*cos(phi),r*sin(phi)*.64+z*.55);
    vec2 tilt=mat2(.835,.55,-.55,.835)*disk;
    float thread=1.-smoothstep(.06,.30,trail);
    vec3 plume=vec3(tilt,.78*z-12.*sin(phi))*.91+(.155-.126*thread)*(basis*q);
    vec2 cs=cos(sway*1.5),sn=sin(sway*1.5);
    plume.xz=mat2(cs.x,-sn.x,sn.x,cs.x)*plume.xz;
    plume.yz=mat2(cs.y,sn.y,-sn.y,cs.y)*plume.yz;
    float catchUp=smoothstep(.0,1.,t);
    v=mix(v,plume,catchUp*.976);
    float depth=smoothstep(-50.,52.,v.z);
    float w=1.-(1.-parallel)*clamp(v.z,-100.,85.)/225.;
    gl_Position=vec4(v.xy*fit-centre*w,clamp(-v.z/80.,-.988*w,.988*w),w);
    float bright=pow(scatter.z,6.);
    float strength=smoothstep(-.027,.0001,age);
    float initial=(.45+.64*ao)*facing;
    float fade=mix(initial,.30+.68*depth,smoothstep(0.,.22,t));
    float size=mix(1.35,3.1,rnd.x)+bright*3.4;
    flare=smoothstep(.83,.97,scatter.z)*smoothstep(.09,.52,t);
    gl_PointSize=clamp(resolution*size*(.83+.36*depth)*(1.+1.55*flare),1.,32.);
    vec3 tone=mix(tones[1],tones[2],.02+.64*depth);
    tone=mix(tone,tones[3],smoothstep(.23,.85,u)*.74);
    tone=mix(tone,tones[1],.74*(1.-smoothstep(.15,.6,trail))*step(2.,arm));
    tone=mix(tone,tones[3],.48*thread);
    tone=mix(tone,tones[5],bright*.48);
    if(scatter.z>.985)tone=tones[4];
    vec3 before=mix(tones[3],potentialColor(potential),charged);
    vec3 light=mix(mix(before,tones[5],.58),tone,smoothstep(.0,.44,t));
    float spark=1.-smoothstep(.002,.076,age);
    float alpha=(.21+.51*scatter.y+.46*bright+.74*spark)*strength*fade;
    alpha*=mix(1.,(.42+.76*u)*(.8+.41*thread),catchUp);
    if(orbit.z>0.){
      float shine;
      response=displace(gl_Position.xy*halfScreen/w,random3(uint(gl_VertexID)+6751u),depth,shine);
      float visible=catchUp*smoothstep(3.58,3.98,reveal);
      vec2 shift=response.xy*visible;
      gl_Position.xy+=w*shift/halfScreen;
      float edge=smoothstep(.03,.48,length(shift)/orbit.z);
      light=mix(light,tones[5],.38*edge);
      alpha*=1.+.32*edge;
      if(shine>0.){
        float crest=min(1.,shine)*visible;
        light=mix(light,scatter.z>.986?tones[4]:mix(tones[2],tones[3],.19+.64*rnd.y),.85*crest);
        alpha*=1.-.22*crest;
        gl_PointSize=min(32.,gl_PointSize*(1.+.08*crest));
      }
    }
    shade=vec4(light,alpha);
  }`;
  const sparkFragment=`#version 300 es
  precision highp float;
  in vec4 shade;
  in float flare;
  out vec4 frag;
  void main(){
    vec2 st=gl_PointCoord*2.-1.;
    float rr=dot(st,st);
    if(rr>1.)discard;
    float spread=1.+1.55*flare;
    float core=exp(-rr*4.6*spread*spread);
    float a=shade.a*(core+(.115+.064*flare)*exp(-rr*2.14));
    frag=vec4(shade.rgb*a,a);
  }`;

  // The surface pass uses the same camera transform as dots and ribbon.
  const surfaceVertex=detail=>`#version 300 es
  precision highp float;
  layout(location=0) in vec3 point;
  layout(location=1) in vec3 normal;
  layout(location=2) in float ao;
  layout(location=3) in float potential;
  uniform float charged;
  uniform float parallel;
  ${transport}
  ${detail?turns+'uniform vec2 scale;':'uniform mat3 basis; uniform vec2 fit; uniform vec2 centre;'}
  ${field}
  out vec3 position;
  out vec3 normalView;
  out float accessibility;
  out float edge;
  out float tone;
  out vec3 fieldState;
  void main(){
    vec3 q=point/128.-vec3(2.,-1.,2.);
    mat3 frame=${detail?'viewBasis()':'basis'};
    vec3 v=frame*q;
    normalView=frame*normal;
    position=v;
    accessibility=ao;
    edge=skin(q);
    float lane=dot(q,vec3(.55,.78,.21))+wave(q);
    float volts=reveal-2.-clamp(.455+lane*.01055,.12,.88);
    fieldState=vec3(potential,smoothstep(-.116,.116,volts)*charged,reveal-3.-releaseTime(q));
    tone=smoothstep(-24.,29.,dot(q,vec3(.39,.67,-.38)));
    float w=${detail?'1.':'1.-(1.-parallel)*v.z/225.'};
    gl_Position=vec4(${detail?'v.xy*scale':'v.xy*fit-centre*w'},-v.z/80.,w);
  }`;
  const surfaceFragment=detail=>`#version 300 es
  precision highp float;
  in vec3 position;
  in vec3 normalView;
  in float accessibility;
  in float edge;
  in float tone;
  in vec3 fieldState;
  uniform float parallel;
  ${transport}
  ${detail?'const vec2 lens=vec2(0.);':'uniform vec2 lens;'}
  ${color}
  out vec4 frag;
  void main(){
    if(edge<0. || fieldState.z>=0.)discard;
    vec3 n=normalize(normalView);
    vec3 v=${detail?'vec3(0.,0.,1.)':'normalize(vec3(-(1.-parallel)*position.xy,225.-(1.-parallel)*position.z))'};
    vec3 key=normalize(vec3(-.53+.27*lens.x,.87+.24*lens.y,.74));
    float lit=clamp(dot(n,key)*.63+.37,0.,1.);
    float shine=pow(max(0.,dot(n,normalize(key+v))),21.);
    float rim=pow(1.-clamp(dot(n,v),0.,1.),2.45);
    float fill=pow(max(0.,dot(n,vec3(.84,.38,-.25))),3.);
    float bounce=pow(max(0.,dot(n,vec3(.16,-.89,.45))),3.);
    float depth=smoothstep(-30.,27.,position.z);
    float ao=clamp(accessibility,0.,1.);
    float shape=.05+.95*ao;
    float orient=smoothstep(-33.,32.,position.y+.57*position.x);
    float hue=clamp(.92*orient+.59*tone-.34,0.,1.);
    vec3 material=mix(tones[1],tones[3],.78*hue);
    vec3 glazed=mix(material,tones[5],.35*lit*ao+.08*ao*ao);
    vec3 diffuse=glazed*(.28+.79*lit*lit);
    vec3 studio=tones[5]*shine*.29+tones[3]*(.67*fill+.17*bounce);
    vec3 light=(diffuse+studio)*shape+tones[0]*(.40-.24*ao);
    light+=mix(tones[2],tones[5],tone)*rim*(.11+.31*ao);
    light*=${detail?'(.43+.66*depth)':'(.30+.69*depth)'};
    float band=1.-smoothstep(.0,.061,edge);
    float line=1.-smoothstep(.001,.009,edge);
    vec3 border=mix(tones[3],tones[5],.18+.82*line);
    light=mix(light,tones[2],band*.30);
    light+=border*(.39*band+.82*line)*(.59+.54*depth);
    if(fieldState.y>0.){
      vec3 pigment=potentialColor(fieldState.x);
      float form=(.50+.60*lit)*(.26+.77*ao)*(.76+.3*depth);
      vec3 electro=pigment*form+vec3(.22*shine+.105*fill+.10*rim+.06*bounce)*(.29+.71*ao);
      light=mix(light,electro,fieldState.y);
      light+=.36*fieldState.y*(1.-fieldState.y)*(.7+.3*ao);
    }
    float dissolve=1.-smoothstep(.001,.032,-fieldState.z);
    light=mix(light,tones[5],.86*dissolve)+.36*dissolve*tones[3];
    frag=vec4(light,1.);
  }`;
  // Optional field, bound once per WebGL context to the SES vertex array.
  async function attachField(gl,layer,current){
    const values=await window.menDGeometry('potential');
    if(!current()||gl.isContextLost())return false;
    gl.bindVertexArray(layer.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3,1,gl.BYTE,true,0,0);
    gl.bindVertexArray(null);
    layer.charged=true;
    return true;
  }
  return {sway:[0,0],get dock(){return [3.22+this.sway[1],.07+this.sway[0],.86]},attachField,sparkVertex,sparkFragment,maxWaves,crestVertex,crestFragment,atomData,field,ribbon,turns,atomVertex,atomFragment,surfaceVertex,surfaceFragment,
    color,get tones(){return tones},control,progress:0};
})();
