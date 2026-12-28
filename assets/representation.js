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
    jade:["043731","047a62","39bfa0","bff3d6","bb7c34","f7fffc"],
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
    const id=Object.hasOwn(finishes,value)?value:(document.documentElement.dataset.theme==='dark'?'tide':'jade');
    const colors=finishes[id];
    tones=new Float32Array(colors.flatMap(color=>color.match(/../g).map(hex=>parseInt(hex,16)/255)));
    const page=document.documentElement;
    page.dataset.finish=id;
    for(const [key,hex] of colors.entries())page.style.setProperty('--tone'+key,'#'+hex);
    for(const button of options)button.setAttribute('aria-pressed',String(id===button.dataset.finish));
    const title=panel.getAttribute('aria-label')+' · '+options.find(b=>b.dataset.finish===id).textContent.trim();
    toggle.title=title;toggle.setAttribute('aria-label',title);
    if(save){
      try{localStorage.setItem(storageKey(),id)}catch{}
      window.dispatchEvent(new Event('mend-color'));
    }
  }
  function storageKey(){
    return document.documentElement.dataset.theme==='dark'?'mend-finish':'mend-finish-light';
  }
  function selectTheme(){
    let saved;
    try{saved=localStorage.getItem(storageKey())}catch{}
    choose(saved,false);
  }
  selectTheme();
  window.addEventListener('mend-theme',()=>{
    selectTheme();
    window.dispatchEvent(new Event('mend-color'));
  });
  window.addEventListener('profile-language',()=>choose(document.documentElement.dataset.finish,false));
  const slider=panel.querySelector('#clarity');
  const restore=panel.querySelector('.restore-sheen');
  const display=panel.querySelector('output[for="clarity"]');
  let clarity;
  function updateClarity(paint=true){
    const pct=slider.value+'%';
    display.textContent=pct;
    slider.setAttribute('aria-valuetext',pct);
    slider.style.setProperty('--clear',pct);
    clarity=slider.valueAsNumber/100;
    if(paint)window.dispatchEvent(new Event('mend-color'));
  }
  function saveClarity(){
    try{
      // Restoring the default should follow future lighting adjustments.
      if(slider.value===slider.defaultValue)localStorage.removeItem('mend-clarity');
      else localStorage.setItem('mend-clarity',slider.value+'%');
    }catch{}
  }
  try{
    const z=localStorage.getItem('mend-clarity');
    // v21 also saved 70 on reset. A newly chosen 70% is an explicit value.
    if(z && z!=='70' && /^([0-9]{1,2}|100)%?$/.test(z))slider.value=parseInt(z,10);
  }catch{}
  updateClarity(false);
  // A touch cancellation or closing the panel can suppress the final change
  // event. Commit each new position as it is displayed, including 0%.
  function commitClarity(){
    updateClarity();
    saveClarity();
  }
  slider.addEventListener('input',commitClarity);
  slider.addEventListener('change',()=>{
    if(clarity!==slider.valueAsNumber/100)commitClarity();
  });
  restore.addEventListener('click',()=>{
    slider.value=slider.defaultValue;commitClarity();
  });
  function show(open){
    panel.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    window.dispatchEvent(new Event('mend-panel'));
  }
  toggle.addEventListener('click',()=>show(panel.hidden));
  for(const button of options)button.addEventListener('click',()=>{
    choose(button.dataset.finish,true);show(false);toggle.focus({preventScroll:true});
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&!panel.hidden){show(false);toggle.focus({preventScroll:true})}
  });
  // In WebKit a native range drag can finish with a click on the body.
  // Dismiss on an outside press, not on where that drag is released.
  function dismiss(event){if(!panel.hidden&&!control.contains(event.target))show(false)}
  document.addEventListener('pointerdown',dismiss,{passive:true});
  document.addEventListener('click',event=>{if(!event.detail)dismiss(event)});
  control.addEventListener('focusout',e=>{if(e.relatedTarget&&!control.contains(e.relatedTarget))show(false)});
  window.addEventListener('scroll',()=>{if(!panel.hidden)show(false)},{passive:true});
  // Two damped stages give the light a soft start, independent of camera lag.
  // Use their exact step response so 30, 60 and 120 Hz feel alike.
  function createLamp(){
    const at=[0,0],lead=[0,0],goal=[0,0];
    let moving=false;
    return {
      at,get moving(){return moving},
      aim(x,y){
        goal[0]=Math.max(-1,Math.min(x,1));
        goal[1]=Math.max(-1,Math.min(y,1));
        moving=moving||goal[0]!==at[0]||goal[1]!==at[1];
      },
      hold(x=at[0],y=at[1]){
        at[0]=lead[0]=goal[0]=x;at[1]=lead[1]=goal[1]=y;moving=false;
      },
      step(ms){
        if(!moving)return;
        const t=ms/155,k=Math.exp(-t);
        moving=false;
        for(let i=0;i<2;i++){
          const d=lead[i]-goal[i];
          at[i]=goal[i]+(at[i]-goal[i]+d*t)*k;
          lead[i]=goal[i]+d*k;
          if(Math.abs(at[i]-goal[i])+Math.abs(d)<.0008)lead[i]=at[i]=goal[i];
          else moving=true;
        }
      }
    };
  }
  const color=`
  uniform vec3 tones[6];
  uniform float daylight;
  uniform float porcelain;
  uniform float clarity;
  vec3 silk(float t){
    return mix(tones[1],tones[2],smoothstep(.05,.93,t));
  }`;
  const studio=`
  const float modelScale=.083;
  uniform vec2 lens;
  // Slide the key across the front, with less travel in the upper diffuser.
  // The lower rim stays put so the silhouette always has a stable edge.
  vec3 keyLight(){
    return vec3(-4.82,5.41,3.)+vec3(3.48*lens.x,2.44*lens.y,1.23*lens.x-.87*lens.y);
  }
  vec3 topLight(){
    return vec3(3.09,3.59,-3.82)+vec3(2.12*lens.x,1.41*lens.y,.86*lens.x+.76*lens.y);
  }
  const vec3 lowLight=vec3(-3.17,-2.72,-3.1);
  vec3 sideLight(){
    return vec3(5.7,-1.6,1.33)+vec3(.36*lens.x,1.88*lens.y,-2.05*lens.x+.37*lens.y);
  }`;
  // Light is evaluated in view space, while the cloudy inclusions are
  // attached to the mesh, so only the reflections move under the lamp.
  const mineral=`
  ${studio}
  float lobe(vec3 r,vec3 center,float power){
    float d=max(0.,dot(r,normalize(center)));
    return pow(d,power);
  }
  // Both the moving lights and the rotating normals are in camera space.
  // Project the reflected ray onto their plane in light-local coordinates.
  // Keeping the cosine in both distances avoids a division near the horizon.
  vec2 studioLight(vec3 r,vec3 p,vec3 center,vec3 along,vec2 size,float blur){
    vec3 z=normalize(center),x=normalize(cross(along,z)),y=cross(z,x);
    float c=max(0.,dot(r,z));
    vec3 delta=center-p;
    float range=dot(delta,z);
    vec3 slope=range*r-c*delta;
    vec2 q=vec2(dot(slope,x),dot(slope,y));
    vec2 halfSize=c*size;
    // Convolve the softbox edges with a rough specular lobe. Integrate across
    // each pixel as well, so a small rotating curve doesn't sparkle in and out.
    vec2 blur2=vec2(blur*blur*range*range);
    #ifdef VERTEX_LIGHT
      blur2+=vec2(.005*range*range);
    #else
      vec2 dx=dFdx(q),dy=dFdy(q);
      blur2+=min(vec2(6.),.18*(dx*dx+dy*dy));
    #endif
    vec2 a=q+halfSize,b=q-halfSize;
    vec2 stripe=.5*(a*inversesqrt(a*a+blur2)-b*inversesqrt(b*b+blur2));
    float disk=halfSize.y*halfSize.y;
    float soft=disk/(.0001+disk+dot(q,q)+.5*(blur2.x+blur2.y));
    return vec2(soft*soft,stripe.x*stripe.y);
  }
  void reflections(vec3 r,vec3 offset,out vec4 soft,out vec4 sheen){
    // A pearl-white key, two cool rims and a long side card. Wide lobes model the
    // underlying stone and narrow reflections move on the polished surface.
    float blur=mix(.172,.041,clarity);
    vec2 a=studioLight(r,offset,keyLight(),vec3(.44,.86,.1),vec2(.429,3.22),blur);
    vec2 b=studioLight(r,offset,topLight(),vec3(-.62,.85,-.28),vec2(.285,3.32),blur);
    vec2 c=studioLight(r,offset,lowLight,vec3(-.85,.55,.32),vec2(.27,2.12),blur*1.14);
    vec2 d=studioLight(r,offset,sideLight(),vec3(.34,.79,.71),vec2(.189,3.49),blur);
    soft=vec4(a.x,b.x,c.x,d.x);
    sheen=vec4(a.y,b.y,c.y,d.y);
  }
  float stone(vec3 p){
    vec3 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    vec4 k=dot(i,vec3(1.,57.,113.))+vec4(0.,1.,57.,58.);
    vec4 n=mix(fract(sin(k)*527.43),fract(sin(k+113.)*527.43),f.z);
    return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y)-.5;
  }
  float banding(vec3 p){
    vec3 f=p*.34+sin(p.yzx*.24+p.zxy*.08)*.83;
    float fleck=.18*stone(f*3.5)+.079*stone(f*7.9)+.037*stone(f*14.5);
    return .50+fleck+.23*sin(f.x+.63*f.y+.71*sin(f.z*2.))
          +.17*sin(f.y*1.87-f.z*1.31+sin(f.x*2.7))
          +.085*sin(f.x*4.27+f.z*3.11+1.73*sin(f.y*5.));
  }
  vec3 polishedColor(vec3 body,vec3 r,float fr,float openness,float depth,float soft,vec4 wash,vec4 streak){
    float window=lobe(r,vec3(-.9,.37,-.45),23.);
    vec3 white=mix(tones[5],vec3(1.),.78);
    float highlight=dot(streak,vec4(2.67,1.86,1.18,1.61))+.32*window+.23*wash.x;
    float clearcoat=(.48+.52*openness)*(.50+.59*depth)*(.56+.43*clarity);
    return mix(body,white,1.-exp(-highlight*clearcoat-.045*soft-.07*fr));
  }
  vec3 coloredJade(vec3 N,vec3 local,vec3 pos,vec3 v,vec2 lamp,float ao,vec4 glass){
    vec3 n=normalize(N);
    if(dot(n,v)<0.)n=-n;
    vec3 r=reflect(-v,n);
    float facing=clamp(dot(n,v),0.,1.);
    float edge=1.-facing;
    float fr=.046+.954*edge*edge*edge*edge*edge;
    vec3 key=normalize(vec3(-.57+.28*lamp.x,.87+.20*lamp.y,.51));
    float wrap=clamp(.48+.52*dot(n,key),0.,1.);
    float through=clamp(.49+.51*dot(-n,key),0.,1.);
    float depth=smoothstep(-28.,28.,pos.z);
    float cloud=banding(local);

    vec4 wash,streak;
    reflections(r,modelScale*pos,wash,streak);
    float sky=lobe(r,vec3(.04,1.,-.38),6.);
    float soft=lobe(r,key,7.);
    float floorLight=lobe(r,vec3(-.33,-.81,.18),4.);
    float grazing=lobe(r,vec3(.64,-.48,-.72),12.);
    float openness=smoothstep(.13,.90,ao);
    float path=glass.w;
    float backLit=dot(glass.rgb,vec3(.26,.58,.16));
    float mottled=smoothstep(.08,.93,cloud);
    float liquid=clamp(.65*mottled+.18*depth+.20*openness+.06*wrap,0.,1.);
    vec3 matrix=mix(tones[0],tones[1],.43+.56*liquid);
    matrix=mix(matrix,tones[2],smoothstep(.12,.78,liquid));
    matrix=mix(matrix,tones[3],smoothstep(.43,1.,liquid)*.76);
    // Thin sheets transmit more of the structure behind them. Dense
    // folds hold a deeper color, with a broad band of scattered light.
    vec3 absorb=vec3(1.76)-1.54*mix(tones[1],tones[2],.58+.32*liquid);
    vec3 transmit=exp(-absorb*(.054+path*(1.05-.49*cloud)));
    vec3 subsurface=glass.rgb*transmit;
    float clear=clamp(.45+.19*openness+.21*cloud-.18*edge,.26,.82);
    float fill=.54+.33*wrap+.16*through+.10*openness;
    vec3 body=matrix*fill;
    body=mix(body,subsurface,clear*(.41+.59*daylight)*(.09+1.26*clarity));
    vec3 glow=mix(tones[2],tones[3],.11+.76*mottled);
    float bend=exp(-23.*(facing-.4)*(facing-.4));
    float softEdge=.068+.12*through+.115*floorLight+.157*bend;
    body+=glow*softEdge*(.38+.62*backLit);
    body*=.67+.33*pow(ao,.64);
    body*=.82+.28*depth;
    float shadow=1.-smoothstep(.02,.62,depth+.12*openness);
    vec3 fog=mix(tones[0]*.67,mix(tones[5],tones[3],.25),daylight);
    body=mix(body,fog,(.073+.255*shadow)*(1.-depth));
    body+=tones[3]*(.084*through*edge+.12*grazing+.066*floorLight);
    vec3 white=mix(tones[5],vec3(1.),.78);
    body=mix(body,glow,.05+.065*through);
    body+=white*(.09+.096*cloud)*bend*(.27+.73*openness);
    float roll=.25*soft+.14*sky+.11*floorLight+.12*grazing;
    float glint=(.26+.66*openness)*roll+.33*fr;
    body=mix(body,white,clamp(glint,0.,.67));
    #ifdef BODY_LIGHTING
      return body;
    #else
      return polishedColor(body,r,fr,openness,depth,soft,wash,streak);
    #endif
  }
  // A view-dependent approximation of the white jade Cycles reference.
  // Normals and light directions are in camera coordinates. The AO and
  // material coordinates stay on the molecule when it turns.
  float ivoryMix(float through,float cream){
    return clarity*(.19+.37*through+.25*clarity*clarity)*(.56+.44*cream);
  }
  vec3 ivoryTransmission(vec3 light,float thickness){
    return light*exp(-thickness*vec3(.231,.117,.152));
  }
  vec3 ivoryTone(vec3 lucent,float cream,float depth,float ao){
    float Y=dot(lucent,vec3(.213,.715,.072));
    lucent=mix(lucent,vec3(Y),(.05+.15*cream)*(.69+.31*depth));
    lucent+=vec3(.018,-.007,.002)*cream;
    lucent+=vec3(.055,.063,.062)*(ao-.63);
    vec3 peak=max(lucent-.81,0.);
    lucent=max(vec3(0.),lucent-peak+peak/(1.+peak*4.3));
    return lucent;
  }
  vec3 polishedIvory(vec3 lucent,float edge,float depth,float ao,vec4 soft,vec4 sheen){
    float fresnel=.029+.971*edge*edge*edge*edge*edge;
    float reach=(.27+.73*ao)*(.56+.53*depth);
    float gloss=dot(sheen,vec4(2.94,2.63,1.29,2.04))+dot(soft,vec4(.36,.27,.11,.09));
    gloss*=reach*(.52+.64*clarity)*(.96+2.45*fresnel);
    vec3 pearl=mix(vec3(.972,1.,.993),vec3(1.,.996,.967),sheen.x);
    return mix(lucent,pearl,1.-exp(-gloss));
  }
  vec3 whiteJade(vec3 normal,vec3 pos,vec3 v,float ao,vec4 glass){
    vec3 n=normalize(normal);
    if(dot(n,v)<0.)n=-n;
    float f=clamp(dot(n,v),0.,1.),edge=1.-f;
    float cream=smoothstep(.12,.89,f);
    float depth=smoothstep(-27.,28.,pos.z);
    vec3 r=reflect(-v,n);
    vec3 offset=pos*modelScale;
    vec3 key=normalize(keyLight()-offset);
    vec3 upper=normalize(topLight()-offset);
    vec3 fill=normalize(vec3(2.03,-1.9,4.30)-offset);
    // Broad ivory faces, with celadon along curved grazing angles.
    vec3 wax=vec3(.2587,.5422,.4605)+vec3(.2165,.1032,.1498)*f
        +vec3(.1197,.0509,.0474)*cream;
    wax+=ao*(vec3(.1565,.1086,.1383)+vec3(.1419,.0747,.09)*edge);
    wax+=depth*(vec3(.026,-.0176,-.0302)+vec3(.0104,.0106,.0176)*cream);
    wax+=vec3(.026,.022,.024)*(pos.x/32.)+vec3(.100,.082,.083)*(pos.y/32.);
    wax+=dot(n,key)*(ao*vec3(.157,.117,.115)-vec3(.019,.021,.017));
    wax+=dot(n,upper)*(ao*vec3(.092,.081,.081)+vec3(.01,-.004,.002));
    wax+=vec3(.025,-.028,-.01)*(edge*edge*edge*edge);
    wax=vec3(.652,.727,.69)+(wax-vec3(.652,.727,.69))*1.19;

    // A refracted, diffused view of the next fold, filtered over the
    // ray's footprint. A thinner path reveals more of the light behind.
    float thickness=clamp(glass.w,.26,2.45);
    float thin=exp(-.69*thickness);
    float through=.28+.72*thin;
    float amount=ivoryMix(through,cream);
    #ifdef BODY_LIGHTING
      wax*=1.-amount;
    #else
      wax=mix(wax,ivoryTransmission(glass.rgb,thickness),amount);
    #endif
    // The white page is added after shading. Light on the back of the
    // fold is diffuse and green, separate from the warm key and white rim.
    float back=clamp(.54+.46*dot(-n,key),0.,1.);
    float rim=exp(-29.*(f-.35)*(f-.35));
    wax+=vec3(.05,.096,.086)*through*back*clarity;
    wax+=vec3(.039,.044,.036)*cream;
    wax-=vec3(.093,.067,.072)*(1.-depth)*(.75+.25*edge);
    wax-=vec3(.075,.052,.055)*(1.-ao)*(.7+.5*edge);
    wax+=vec3(.018,.042,.036)*rim*through;
    wax+=vec3(.105,.132,.126)*clarity*thin*pow(edge,4.);
    wax+=vec3(.034,.032,.031)*pow(max(.0,dot(n,fill)),3.);
    vec4 soft,sheen;
    reflections(r,offset,soft,sheen);
    float lit=.27+.73*ao;
    vec3 warm=vec3(1.,.977,.932),cool=vec3(.83,1.,.982);
    vec3 scattered=warm*(.072*soft.x)+cool*dot(soft.yzw,vec3(.148,.079,.042));
    scattered+=vec3(.049,.063,.061)*lobe(r,fill,24.);
    wax+=scattered*(.49+.56*lit)+vec3(.035,.061,.048)*rim*lit;
    // Soft light caught just under a curved edge, strongest along a thin path.
    float wrap=clamp(.34-.66*dot(n,upper),0.,1.);
    wax+=thin*clarity*vec3(.079,.125,.10)*(wrap*rim+.67*back*edge*edge);
    // Keep the surrounding celadon visible even on nearly white lit faces.
    wax-=vec3(.031,.019,.021)*(.45+.55*clarity)*(.42+.58*f);
    #ifdef BODY_LIGHTING
      return wax;
    #else
      return polishedIvory(ivoryTone(wax,cream,depth,ao),edge,depth,ao,soft,sheen);
    #endif
  }
  vec3 mineralLight(vec3 N,vec3 local,vec3 pos,vec3 v,vec2 lamp,float ao,vec4 glass){
    if(porcelain>.5)return whiteJade(N,pos,v,ao,glass);
    return coloredJade(N,local,pos,v,lamp,ao,glass);
  }`;
  // For the ribbon, resolve the first exit surface and the next ribbon
  // behind it. The two small buffers are private to each WebGL context.
  const exitFragment=`#version 300 es
  precision highp float;
  in float phase;
  void main(){if(phase>.034)discard;}`;
  const belowFragment=`#version 300 es
  precision highp float;
  in float phase;
  centroid in vec3 N;
  centroid in float occlusion;
  centroid in vec3 position;
  uniform highp sampler2D exitMap;
  ${color}
  ${studio}
  out vec4 frag;
  void main(){
    if(phase>.034)discard;
    float d=texelFetch(exitMap,ivec2(gl_FragCoord.xy),0).r;
    if(gl_FragCoord.z<=d+.00008)discard;
    vec3 n=normalize(N);
    float wrap=.48+.5*dot(n,normalize(vec3(-.44,.83,.51)));
    float range=smoothstep(-30.,28.,position.z);
    vec3 body=mix(tones[0],tones[2],.13+.57*wrap+.17*range);
    body=mix(body,tones[3],wrap*wrap*.45);
    body*=.53+.47*occlusion;
    if(porcelain>.5){
      // The layer seen through the front ribbon has its own moving, diffuse
      // reflection. It is filtered once more by the thickness of that ribbon.
      vec3 eye=normalize(vec3(-position.xy,225.-position.z));
      float face=clamp(dot(n,eye),0.,1.);
      vec3 r=reflect(-eye,n),p=modelScale*position;
      vec3 key=normalize(keyLight()-p);
      vec3 top=normalize(topLight()-p);
      float shine=.42*pow(max(dot(r,key),0.),23.)+.26*pow(max(dot(r,top),0.),15.);
      vec3 milk=mix(vec3(.16,.46,.405),vec3(.92,.975,.915),.15+.39*wrap+.11*range+.34*face);
      body=mix(milk*(.59+.41*occlusion),vec3(.98,1.,.965),shine*(.27+.73*occlusion));
    }
    frag=vec4(body,1.);
  }`;
  const refraction=(perspective,atVertex=false)=>`
  uniform highp sampler2D exitMap;
  uniform sampler2D beneath;
  uniform vec4 film;
  vec4 inside(vec3 N,vec3 position,vec3 eye,float ao){
    vec3 n=normalize(N);
    if(dot(n,eye)<0.)n=-n;
    float face=clamp(dot(n,eye),0.,1.);
    float estimated=.42/max(.38,face)+.18*(1.-ao);
    vec3 sky=mix(tones[1]*.45+tones[0],vec3(1.),daylight);
    if(porcelain>.5)sky=mix(vec3(.32,.48,.45),vec3(.985,1.,.98),daylight);
    if(film.x==0.)return vec4(sky,estimated);
    vec2 uv=${atVertex?'(position.xy*fit/(1.-position.z/225.)-centre)*.5+.5':'gl_FragCoord.xy*film.xy'};
    vec2 size=vec2(textureSize(exitMap,0));
    vec2 grid=uv*size-.5;
    vec2 f=fract(grid),p=(floor(grid)+.5)/size;
    // Interpolate the four path lengths after rejecting rays that fall
    // outside this fold. Interpolating raw depth would invent dark seams.
    vec4 d=2.*vec4(texture(exitMap,p).r,
      textureOffset(exitMap,p,ivec2(1,0)).r,
      textureOffset(exitMap,p,ivec2(0,1)).r,
      textureOffset(exitMap,p,ivec2(1,1)).r)-1.;
    vec4 rear=-80.*d${perspective?'/(1.-80.*d/225.)':''};
    vec4 gap=position.z-rear;
    vec4 confidence=smoothstep(.025,.21,gap)*(1.-smoothstep(2.4,3.6,gap))*smoothstep(.08,.52,face);
    vec4 samples=mix(vec4(estimated),gap,.72*confidence);
    float path=mix(mix(samples.x,samples.y,f.x),mix(samples.z,samples.w,f.x),f.y);
    #ifdef BODY_LIGHTING
      // The ivory front resolves the refracted layer per pixel.
      if(porcelain>.5)return vec4(0.,0.,0.,path);
    #endif
    vec3 ray=refract(-eye,n,mix(.62,.709,porcelain));
    vec2 hit=uv+(ray.xy+eye.xy)*film.zw*(.42+min(path,1.8)*.61);
    // Integrate the background over a cone. Its footprint scales with
    // thickness and the projected strand width, not the device pixel ratio.
    float pixels=film.z*float(textureSize(beneath,0).x);
    float cone=max(1.,pixels*(.115+.245*min(path,1.7))*mix(1.64,.46+.215*porcelain,clarity));
    #ifdef MIP_REFRACTION
      vec4 sampleColor=textureLod(beneath,hit,max(1.13,log2(cone)));
    #else
    float lod=max(0.,log2(cone)-1.13);
    vec2 span=.56*cone/vec2(textureSize(beneath,0));
    vec2 a=span*vec2(.93,.36),b=span*vec2(-.36,.93);
    vec4 sampleColor=textureLod(beneath,hit,lod)*.25;
    sampleColor+=.125*(textureLod(beneath,hit+a,lod)+textureLod(beneath,hit-a,lod)+
                       textureLod(beneath,hit+b,lod)+textureLod(beneath,hit-b,lod));
    sampleColor+=.0625*(textureLod(beneath,hit+a+b,lod)+textureLod(beneath,hit-a+b,lod)+
                        textureLod(beneath,hit+a-b,lod)+textureLod(beneath,hit-a-b,lod));
    #endif
    vec3 light=sampleColor.rgb+sky*(1.-sampleColor.a);
    return vec4(light,path);
  }`;
  function optics(gl,owner,compile){
    owner.u.film=gl.getUniformLocation(owner.p||owner.program,'film');
    owner.u.beneath=gl.getUniformLocation(owner.p||owner.program,'beneath');
    const exit=compile(exitFragment),below=compile(belowFragment);
    const fb=gl.FRAMEBUFFER,tex=gl.TEXTURE_2D,rb=gl.RENDERBUFFER;
    const back=gl.createFramebuffer(),rear=gl.createFramebuffer();
    const depth=gl.createTexture(),image=gl.createTexture(),z=gl.createRenderbuffer();
    let w=0,h=0,valid=true;
    function texture(target,filter){
      gl.bindTexture(tex,target);
      gl.texParameteri(tex,gl.TEXTURE_MAG_FILTER,filter);gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,filter);
      gl.texParameteri(tex,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    }
    function allocate(width,height){
      if(width===w&&height===h)return;
      w=width;h=height;
      gl.bindFramebuffer(fb,back);
      texture(depth,gl.NEAREST);
      gl.texImage2D(tex,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
      gl.framebufferTexture2D(fb,gl.DEPTH_ATTACHMENT,tex,depth,0);
      gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
      valid=gl.checkFramebufferStatus(fb)===gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(fb,rear);
      texture(image,gl.LINEAR);
      gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texImage2D(tex,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.framebufferTexture2D(fb,gl.COLOR_ATTACHMENT0,tex,image,0);
      gl.bindRenderbuffer(rb,z);gl.renderbufferStorage(rb,gl.DEPTH_COMPONENT16,w,h);
      gl.framebufferRenderbuffer(fb,gl.DEPTH_ATTACHMENT,rb,z);
      valid=valid && gl.checkFramebufferStatus(fb)===gl.FRAMEBUFFER_COMPLETE;
      gl.bindTexture(tex,null);gl.bindRenderbuffer(rb,null);gl.bindFramebuffer(fb,null);
    }
    return (bind,scaleX,scaleY,front=owner,scale=1)=>{
      const draw=()=>gl.drawElements(gl.TRIANGLES,front.count,gl.UNSIGNED_INT,0);
      const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight;
      const ratio=Math.min(front===owner ? .75 : Math.max(.30,.44*scale),Math.sqrt(1820000/(W*H)));
      gl.activeTexture(gl.TEXTURE0);
      allocate(Math.max(1,Math.round(W*ratio)),Math.max(1,Math.round(H*ratio)));
      if(!valid){bind(front);gl.uniform4f(front.u.film,0,0,0,0);draw();return}
      gl.viewport(0,0,w,h);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.bindFramebuffer(fb,back);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      bind(exit);draw();
      gl.cullFace(gl.BACK);
      gl.bindFramebuffer(fb,rear);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.bindTexture(tex,depth);
      bind(below);draw();
      gl.bindFramebuffer(fb,null);
      gl.viewport(0,0,W,H);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(tex,image);
      gl.generateMipmap(tex);
      const target=scale<1&&front.target?.begin(W,H,scale)?front.target:null;
      bind(front);
      gl.uniform1i(front.u.beneath,1);
      gl.uniform4f(front.u.film,1/(target?target.w:W),1/(target?target.h:H),scaleX,scaleY);
      draw();
      gl.disable(gl.CULL_FACE);
      gl.bindTexture(tex,null);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(tex,null);
      if(target)target.present(bind,W,H,front.count);
    };
  }
  // Antialias the rendered model only. Sample across the contour to
  // suppress isolated highlights, along it to keep narrow strands intact.
  const finishVertex=`#version 300 es
    void main(){
      vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
      gl_Position=vec4(p,0.,1.);
    }`;
  const finishFragment=`#version 300 es
    precision highp float;
    uniform sampler2D frame;
    uniform float daylight;
    out vec4 frag;
    float brightness(vec4 p){return dot(p.rgb,vec3(.24,.66,.1))+(1.-p.a)*daylight;}
    void main(){
      vec2 stepSize=1./vec2(textureSize(frame,0)),uv=gl_FragCoord.xy*stepSize;
      vec4 c=texture(frame,uv);
      vec4 n=textureOffset(frame,uv,ivec2(0,1)),s=textureOffset(frame,uv,ivec2(0,-1));
      vec4 e=textureOffset(frame,uv,ivec2(1,0)),w=textureOffset(frame,uv,ivec2(-1,0));
      float N=brightness(n),S=brightness(s),E=brightness(e),W=brightness(w),C=brightness(c);
      // A travelling glint must never enlarge the silhouette. Along the
      // outside contour, infer the filter direction from coverage alone.
      bool edge=min(c.a,min(min(n.a,s.a),min(e.a,w.a)))<1.;
      if(edge){
        N=.29*n.a;S=.29*s.a;E=.29*e.a;W=.29*w.a;C=.29*c.a;
      }
      float hi=max(C,max(max(N,S),max(E,W))),lo=min(C,min(min(N,S),min(E,W)));
      float contrast=hi-lo;
      if(contrast<.032){frag=c;return;}
      vec4 mean=.25*(n+e+w+s);
      vec2 axis=vec2(N-S,W-E);
      vec2 t=axis*inversesqrt(dot(axis,axis)+.00002)*stepSize*.87;
      vec4 parallel=(texture(frame,uv+t)+texture(frame,uv-t))*.5;
      // An oblique sample inside a covered pixel can still touch a clear
      // diagonal neighbour. Keep the premultiplied colour and alpha paired.
      if(!edge)parallel=vec4(parallel.rgb/max(parallel.a,.001),1.);
      float pin=abs(C-.25*(N+E+W+S));
      float isolated=smoothstep(.09,.46,pin);
      vec4 clean=mix(parallel,mean,.24+.58*isolated);
      frag=mix(c,clean,(.47+.21*isolated)*smoothstep(.035,.245,contrast));
    }`;
  function smoothEdges(gl,compile){
    const pass=compile(finishVertex,finishFragment);
    const tex=gl.TEXTURE_2D,image=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(tex,image);
    gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(tex,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(tex,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindTexture(tex,null);
    let width=0,height=0;
    return day=>{
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(tex,image);
      if(width!==gl.drawingBufferWidth||height!==gl.drawingBufferHeight){
        width=gl.drawingBufferWidth;height=gl.drawingBufferHeight;
        gl.texImage2D(tex,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      }
      gl.copyTexSubImage2D(tex,0,0,0,0,0,width,height);
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(pass.vao);
      gl.useProgram(pass.p||pass.program);
      gl.uniform1f(pass.u.daylight,day);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindTexture(tex,null);
      gl.enable(gl.DEPTH_TEST);
    };
  }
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
  ${studio}
  ${detail?turns+'uniform vec2 scale;':'uniform mat3 basis; uniform vec2 fit; uniform vec2 centre;'}
  uniform float pixelScale;
  ${field}
  flat out float kind;
  flat out float lightness;
  flat out vec3 keyHalf;
  flat out vec3 sideHalf;
  flat out float focus;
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
    vec3 eye=${detail?'vec3(0.,0.,1.)':'normalize(vec3(-v.xy,225.-v.z))'};
    keyHalf=normalize(eye+normalize(keyLight()-modelScale*v));
    sideHalf=normalize(eye+normalize(sideLight()-modelScale*v));
    // Small projected atoms need wider, less intense glints.
    focus=smoothstep(3.,35.,gl_PointSize);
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
  flat in vec3 keyHalf;
  flat in vec3 sideHalf;
  flat in float focus;
  uniform vec2 lens;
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
    float gloss=pow(max(0.,dot(n,keyHalf)),mix(12.,43.,focus));
    float side=pow(max(0.,dot(n,sideHalf)),mix(11.,52.,focus));
    float along=smoothstep(-31.,28.,position.x-position.y*.37);
    float depth=smoothstep(-25.,29.,position.z);
    float edge=pow(1.-z,2.);
    vec3 carbon=mix(tones[2],tones[5],.57+.21*along);
    vec3 pigment=kind<.5?carbon:kind<1.5?tones[1]:kind<2.5?tones[3]:tones[4];
    float fill=pow(max(0.,dot(n,vec3(.61,-.74,.21))),4.);
    float strip=pow(max(0.,dot(n,vec3(.79,.58,.17))),5.);
    // A pinpoint reflection above a softer band of transmitted light.
    vec3 tint=mix(tones[2],tones[5],.21+.56*along);
    float depthFill=mix(.27,.49,daylight)+depth*.71;
    float subsurface=pow(max(0.,dot(n,vec3(.53,-.56,.39))),3.);
    vec3 light=pigment*(.31+.65*soft+(.06+.2*clarity)*subsurface)+.11*tint;
    light*=depthFill*(.36+.60*lightness);
    float reflection=(.37+.26*clarity)*gloss+.29*pow(gloss,4.)+.39*side;
    float pearl=(.042+.125*clarity)*edge+.095*strip+.078*fill;
    light=mix(light,tones[5],min(1.,pearl+reflection*(.54+.46*focus)));
    light=mix(light,tones[5],.17*daylight*(1.-depth));
    light=mix(light,tint,clarity*lightness*(.055+.125*edge));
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
    if(daylight>.5){
      float alpha=energy*((.56+.3*glint)*line+.18*mist);
      frag=vec4(mix(tones[1],tones[2],.2*glint)*alpha,alpha);
    }else frag=vec4(rgb,max(max(rgb.r,rgb.g),rgb.b));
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
    if(daylight>.5){
      // Ink compositing gives individual motes a readable edge on white.
      vec3 ink=mix(tones[0],tones[1],.32+.6*u);
      ink=mix(ink,tones[2],.16+.43*thread);
      if(scatter.z>.986)ink=tones[4]*.88;
      light=mix(mix(before,tones[0],.14),ink,catchUp);
      alpha=min(1.,alpha*(1.+.38*catchUp));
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
    float a=min(1.,shade.a*(core+(.115+.064*flare)*exp(-rr*2.14)));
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
  out vec3 materialPoint;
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
    materialPoint=q;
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
  in vec3 materialPoint;
  in vec3 fieldState;
  uniform float parallel;
  ${transport}
  ${color}
  ${mineral}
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
    vec3 interior=mix(tones[1],tones[5],.2+.41*ao+.17*daylight);
    if(porcelain>.5){
      interior=mix(vec3(.215,.461,.432),vec3(.933,.96,.912),.11+.55*ao+.2*lit+.09*depth);
    }
    vec4 glass=vec4(interior,.75+.35*(1.-ao)+.19*rim);
    vec3 light=mineralLight(n,materialPoint,position,v,lens,ao,glass);
    if(porcelain>.5){
      light*=.73+.26*ao+.10*lit;
      light+=vec3(.06,.08,.077)*rim*clarity;
    }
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
    color,mineral,refraction,optics,smoothEdges,createLamp,get choosing(){return !panel.hidden},get clarity(){return clarity},get porcelain(){return (document.documentElement.dataset.finish||'jade')==='jade'?1:0},get day(){return document.documentElement.dataset.theme==='light'?1:0},get tones(){return tones},control,progress:0};
})();
