/* PDB 2X7J A. Shared material for both cameras. Only visibility and
   illustrative sphere radii change. Positions always come from the same chain. */
window.menDView=(()=>{
  'use strict';
  let bytes=null;
  function atomData(){
    if(bytes)return bytes;
    const raw=Uint8Array.from(atob(window.menDAtoms),c=>c.charCodeAt(0));
    if(raw.length!==4507*8)throw Error('Invalid atom view');
    return bytes=raw;
  }

  // Evaluate a softly curved wave in the molecule's frame so that a change
  // of viewing angle cannot bring a different set of atoms into the wave.
  const field=`
  uniform float reveal;
  float front(vec3 q){
    float lane=dot(q,vec3(.40,.82,-.37));
    lane+=1.62*sin(dot(q,vec3(.14,-.12,.20)))+.98*sin(dot(q,vec3(-.24,.19,.16)));
    float arrival=clamp(.465-lane*.0132,.102,.91);
    return reveal-arrival;
  }`;

  const ribbon=`
  in float phase;
  vec3 trace(vec3 color){
    float d=phase-.034;
    float ice=exp(-abs(d)*139.);
    float haze=exp(-abs(d)*33.);
    return color+vec3(.51,.96,1.)*ice+vec3(.025,.45,.73)*haze;
  }`;

  // Orthographic detail and perspective background use identical object coordinates.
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
  out vec3 position;
  out float radius;
  out float growth;
  void main(){
    vec3 local=atom.xyz/128.-vec3(2.,-1.,2.);
    vec3 v=${detail?'viewBasis()':'basis'}*local;
    float f=front(local)+.009*sin(dot(local,vec3(1.8,-2.1,1.6)));
    growth=smoothstep(-.092,.076,f);
    kind=atom.w;
    position=v;
    radius=(kind<.5?.91:(kind<1.5?.84:(kind<2.5?.81:1.02)))*growth;
    float w=${detail?'1.':'1.-v.z/225.'};
    gl_PointSize=max(1.,2.*pixelScale*radius/w);
    gl_Position=vec4(${detail?'v.xy*scale':'v.xy*fit-centre*w'},-v.z/80.,w);
    if(growth<.012)gl_Position=vec4(0.,0.,2.,1.);
  }`;
  const atomFragment=detail=>`#version 300 es
  precision highp float;
  in vec3 position;
  in float radius;
  in float growth;
  flat in float kind;
  ${detail?'const vec2 lens=vec2(0.);':'uniform vec2 lens;'}
  out vec4 frag;
  void main(){
    vec2 st=gl_PointCoord*2.-1.;
    st.y*=-1.;
    float rr=dot(st,st);
    if(rr>1.)discard;
    float z=sqrt(max(0.,1.-rr));
    vec3 n=vec3(st,z);
    vec3 up=normalize(vec3(-.51+.28*lens.x,.75+.20*lens.y,1.12));
    vec3 halfWay=normalize(up+vec3(0.,0.,1.));
    float bright=max(0.,dot(up,n));
    float gloss=pow(max(0.,dot(halfWay,n)),43.);
    float edge=pow(1.-z,2.);
    float frontLight=smoothstep(-29.,27.,position.z);
    float tint=smoothstep(-24.,23.,position.x-.47*position.y);
    vec3 pearl=mix(vec3(.62,.66,.94),vec3(.64,.872,1.),tint);
    vec3 material=kind<.5?pearl:kind<1.5?vec3(.08,.34,1.):kind<2.5?vec3(1.,.238,.18):vec3(1.,.73,.06);
    vec3 rim=mix(vec3(.4,.20,.99),vec3(.02,.815,1.),tint);
    float bounce=pow(max(0.,dot(n,vec3(.71,-.64,.27))),6.);
    float strip=pow(max(0.,dot(n,vec3(.84,.48,.19))),5.);
    vec3 color=material*(.14+.78*bright*bright)+.74*gloss;
    color+=rim*(.33*bounce+.14*edge+.41*strip)+.035*material;
    color*=${detail?'(.405+.76*frontLight)':'(.245+.90*frontLight)'};
    float d=position.z+z*radius;
    gl_FragDepth=.5-d/${detail?'160.':'(160.*(1.-d/225.))'};
    float glow=1.-smoothstep(.13,.97,growth);
    vec3 spark=mix(vec3(.065,.40,.94),vec3(.72,1.,1.),z*z);
    color=mix(color,spark,glow*(.55+.45*frontLight))+glow*(1.-glow)*vec3(.04,.52,.75);
    frag=vec4(color,1.);
  }`;
  return {atomData,field,ribbon,turns,atomVertex,atomFragment,progress:0};
})();
