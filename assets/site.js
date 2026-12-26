(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const header=$('header'), menu=$('.menu'), nav=$$('nav a'), lang=$('.lang');
  const en=document.documentElement.lang==='en';
  const baseLang=lang.getAttribute('href');
  const sections=nav.map(a=>$(a.hash));
  const changeMenu=open=>{
    header.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',String(open));
  };
  menu.addEventListener('click',()=>changeMenu(!header.classList.contains('open')));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&header.classList.contains('open')){changeMenu(false);menu.focus()}
  });
  document.addEventListener('click',e=>{if(!menu.contains(e.target))changeMenu(false)});
  header.addEventListener('focusout',e=>{if(!header.contains(e.relatedTarget))changeMenu(false)});
  matchMedia('(max-width:800px)').addEventListener('change',()=>changeMenu(false));
  const tabs=$$('.switches a');
  function showList(hash){
    const patents=hash==='#patents';
    tabs.forEach((t,i)=>{
      const active=(i===1)===patents;
      if(active)t.setAttribute('aria-current','true');
      else t.removeAttribute('aria-current');
      $(t.hash).hidden=!active;
    });
  }
  const ids=tabs.map(t=>t.hash);
  function locationChanged(){
    const target=location.hash;
    showList(target);
    if(ids.includes(target))$('#publications').scrollIntoView({behavior:'instant'});
    if(target&&Array.from($$('.paper')).some(el=>'#'+el.id===target))document.getElementById(target.slice(1)).scrollIntoView();
  }
  tabs.forEach(link=>link.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();showList(link.hash);
    if(location.hash!==link.hash)history.pushState(null,'',link.hash);
    updateBar();
  }));
  $$('a[href="#publications"],.topics a').forEach(a=>a.addEventListener('click',()=>showList(a.hash)));
  window.addEventListener('hashchange',locationChanged);
  locationChanged();
  let scheduled=false;
  function updateBar(){
    scheduled=false;
    header.classList.toggle('scrolled',scrollY>28);
    const top=innerHeight*.34;
    let section=sections.filter(s=>s.getBoundingClientRect().top<top).pop()||sections[0];
    if($('#contact').getBoundingClientRect().top<top||innerHeight+scrollY>=document.documentElement.scrollHeight-4)section=$('#contact');
    for(const a of nav){
      if(a.hash==='#'+section.id)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
    let position='#'+section.id;
    if(section.id==='publications'&&!$('#patents').hidden)position='#patents';
    lang.href=baseLang+(section.id==='home'?'':position);
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(updateBar)}}
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  updateBar();

  const ref=$('#reference'),pre=ref.querySelector('pre'),copy=$('#copy-ref'),copyLabel=copy.querySelector('span');
  const initial=copyLabel.textContent;
  $$('.cite').forEach(button=>button.addEventListener('click',()=>{
    const id=button.dataset.item;
    pre.textContent=$('#bib-'+id).content.textContent;
    copyLabel.textContent=initial;
    const save=$('#save-ref');
    save.download=id+'.bib';
    // Local files have opaque origins in some browsers. Use the embedded citation offline.
    save.href=location.protocol==='file:'
      ?'data:application/x-bibtex;charset=utf-8,'+encodeURIComponent(pre.textContent+'\n')
      :'assets/'+save.download;
    ref.showModal();document.documentElement.classList.add('modal-open');
  }));
  ref.querySelector('[data-close]').addEventListener('click',()=>ref.close());
  ref.addEventListener('close',()=>document.documentElement.classList.remove('modal-open'));
  copy.addEventListener('click',async()=>{
    try{
      await navigator.clipboard.writeText(pre.textContent);
      copyLabel.textContent=en?'Copied':'已复制';
    }catch{
      const sel=window.getSelection(),range=document.createRange();
      range.selectNodeContents(pre);sel.removeAllRanges();sel.addRange(range);
      copyLabel.textContent=en?'Selected · copy manually':'已选中，请手动复制';
    }
  });
  $$('dialog').forEach(d=>d.addEventListener('click',e=>{
    if(e.target!==d)return;
    const {left,right,top,bottom}=d.getBoundingClientRect();
    if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)d.close();
  }));

  $$('.copy-id').forEach(button=>{
    let clear;
    button.addEventListener('click',async()=>{
      const output=button.querySelector('output');
      try{
        await navigator.clipboard.writeText(button.dataset.number);
        output.textContent=en?'Copied':'已复制';
      }catch{
        const selection=window.getSelection(),r=document.createRange();
        r.selectNodeContents(button.querySelector('span'));
        selection.removeAllRanges();selection.addRange(r);
        output.textContent=en?'Select and copy':'请手动复制';
      }
      clearTimeout(clear);
      clear=setTimeout(()=>{output.textContent=''},2200);
    });
  });

  // The points, arcs and line studies are decorative, with no numerical scale.
  const tau=2*Math.PI;
  function decorate(canvas,fn){
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const d=Math.min(2,window.devicePixelRatio||1);
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
      const c=canvas.getContext('2d');
      c.scale(d,d);c.translate(w/2,h/2);fn(c,w,h);
    }
    new ResizeObserver(resize).observe(canvas);
    resize();
  }
  function dot(c,x,y,r,col){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill();
  }
  function shine(c,x,y,r,col){
    const f=c.createRadialGradient(x,y,.1,x,y,r);
    f.addColorStop(0,col+'cc');f.addColorStop(.25,col+'50');f.addColorStop(1,col+'00');
    dot(c,x,y,r,f);dot(c,x,y,r*.145,'#fff5fd');
  }
  decorate($('.particles'),(c,w,h)=>{
    let seed=75432;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    const s=h/1.46;
    c.scale(s/680,s/680);
    const scale=s/680;
    for(let i=0;i<2150;i++){
      const a=tau*rand(),r=(rand()+rand()+rand())*181;
      const x=r*1.05*Math.cos(a), y=r*.84*Math.sin(a)-x*.08;
      const density=Math.max(0,1-Math.pow(Math.hypot(x,y)/555,3));
      const alpha=(.17+rand()*.73)*density;
      const color=x+rand()*270<190?'195,172,255':'255,154,100';
      const size=.25+Math.pow(rand(),5)*1.05;
      if(i%91===0){c.globalAlpha=alpha*.6;shine(c,x,y,7+rand()*5,x>50?'#ffab8b':'#bda4ff');c.globalAlpha=1}
      else dot(c,x,y,size,'rgba('+color+','+alpha+')');
    }
    function arc(rx,ry,tilt,opacity,a0=0,a1=tau){
      c.save();c.rotate(tilt);
      let line=c.createLinearGradient(-rx,0,rx,0);
      line.addColorStop(0,'#c1a7ff');line.addColorStop(.5,'#8e75be51');line.addColorStop(1,'#ffaf8d');
      c.globalAlpha=opacity;c.lineWidth=.83/Math.sqrt(scale);c.strokeStyle=line;
      c.beginPath();c.ellipse(0,0,rx,ry,0,a0,a1);c.stroke();c.restore();
    }
    arc(298,298,0,.38);
    arc(304,304,0,.22,-1.55,-.58);
    arc(304,304,0,.32,1.64,2.47);
    arc(382,169,-.47,.48);
    arc(402,176,-.47,.17);
    arc(330,252,.91,.20);
    for(const [rx,ry,tilt,a,r] of [[382,169,-.47,.34,14],[382,169,-.47,2.7,10],[298,298,0,4.28,10],[298,298,0,2.12,8],[330,252,.91,.31,10],[382,169,-.47,3.5,7]]){
      const x=rx*Math.cos(a)*Math.cos(tilt)-ry*Math.sin(a)*Math.sin(tilt),y=rx*Math.cos(a)*Math.sin(tilt)+ry*Math.sin(a)*Math.cos(tilt);
      shine(c,x,y,r,x>0?'#ff9061':'#ba99ff');
    }
  });
  $$('[data-art]').forEach(canvas=>decorate(canvas,(c,w,h)=>{
    const kind=Number(canvas.dataset.art);
    const size=Math.min(w/285,h/165);c.scale(size,size);
    const [from,to]=[['#ae86ff','#fbcaed'],['#ff8856','#fdc5ae'],['#8d84ff','#a2e1ff']][kind-1];
    let halo=c.createRadialGradient(0,0,1,0,0,105);
    halo.addColorStop(0,from+'20');halo.addColorStop(1,from+'00');dot(c,0,0,105,halo);
    let g=c.createLinearGradient(-80,-55,80,55);
    g.addColorStop(0,from);g.addColorStop(.52,to);g.addColorStop(1,from);
    c.strokeStyle=g;
    for(let j=0;j<25;j++){
      c.beginPath();
      const n=j/24;c.globalAlpha=.3+.45*Math.sin(Math.PI*n);c.lineWidth=.9;
      for(let i=0;i<=250;i++){
        const f=i/250,a=f*tau;
        let x,y;
        if(kind===1){
          x=100*(2*f-1);y=(46-23*n)*Math.sin(a*1.38-1.2+n*2)+18*Math.sin(2*a+n*2-3);
          y-=x*.2;x+=19*Math.sin(a*2+n*3-.5);
        }else if(kind===2){
          const radius=55+14*Math.cos(3*a+n*2.9)+5*Math.sin(5*a+n)-22*n;
          x=radius*Math.cos(a)*1.25;y=radius*Math.sin(a)*1.14;
        }else{
          x=(1-2*f)*98;
          y=(n-.5)*108*Math.cos(a*1.6+.12)+10*Math.cos(a*2.3+j*.11)+x*.11;
          x+=18*Math.sin(a+n*3);
        }
        c.lineTo(x,y);
      }
      c.stroke();
    }
    c.globalAlpha=1;
    if(kind===2){shine(c,-2,-1,22,from);dot(c,-2,-1,4,to)}
  }));
})();
