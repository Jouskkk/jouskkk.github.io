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
  // Move focus inside an open mobile menu, including when using a keyboard.
  menu.addEventListener('click',()=>{
    if(header.classList.contains('open'))nav[0].focus({preventScroll:true});
  });
  const all=$('.all-bib');
  if(location.protocol==='file:'){
    const bib=$$('template[id^="bib-"]').map(t=>t.content.textContent).join('\n\n')+'\n';
    all.href='data:application/x-bibtex;charset=utf-8,'+encodeURIComponent(bib);
  }
  const tabs=$$('.switches a');
  function showList(hash){
    const patents=hash==='#patents';
    all.hidden=patents;
    tabs.forEach((t,i)=>{
      const active=(i===1)===patents;
      if(active)t.setAttribute('aria-current','true');
      else t.removeAttribute('aria-current');
      $(t.hash).hidden=!active;
    });
  }
  // Browser fragment jumps can occur again after load. Leave both tabs in view.
  const heading=$('.pub-top');
  function setHeadingHeight(){
    heading.parentElement.style.setProperty('--tabs-height',heading.getBoundingClientRect().height+'px');
  }
  setHeadingHeight();
  new ResizeObserver(setHeadingHeight).observe(heading);
  const ids=tabs.map(t=>t.hash);
  function locationChanged(){
    const target=location.hash;
    const paper=$$('.paper').some(el=>'#'+el.id===target);
    if(paper||ids.includes(target)||target==='#publications'||!target)showList(target);
    if(ids.includes(target))$('#publications').scrollIntoView({behavior:'instant'});
    if(paper)document.getElementById(target.slice(1)).scrollIntoView();
  }
  tabs.forEach(link=>link.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();showList(link.hash);
    if(location.hash!==link.hash)history.pushState(null,'',link.hash);
    if(Math.abs($('#publications').getBoundingClientRect().top-header.offsetHeight)>2)$('#publications').scrollIntoView({behavior:'instant'});
    updateBar();
  }));
  $$('a[href="#publications"],.topics a').forEach(a=>a.addEventListener('click',()=>showList(a.hash)));
  window.addEventListener('hashchange',locationChanged);
  locationChanged();
  let scheduled=false;
  function updateBar(){
    scheduled=false;
    header.classList.toggle('scrolled',scrollY>28);
    const barHeight=header.getBoundingClientRect().height;
    const atRule=sections.slice(1).some(s=>Math.abs(s.getBoundingClientRect().top-barHeight)<2);
    header.classList.toggle('ruled',atRule);
    const top=innerHeight*.34;
    let section=sections.filter(s=>s.getBoundingClientRect().top<top).pop()||sections[0];
    if($('#contact').getBoundingClientRect().top<top||innerHeight+scrollY>=document.documentElement.scrollHeight-4)section=$('#contact');
    for(const a of nav){
      if(a.hash==='#'+section.id)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
    let position='#'+section.id;
    if(section.id==='publications'&&!$('#patents').hidden)position='#patents';
    if(section.id==='publications'&&$('#patents').hidden){
      const targeted=$$('.paper').find(el=>'#'+el.id===location.hash);
      if(targeted && targeted.getBoundingClientRect().top<top && targeted.getBoundingClientRect().bottom>header.offsetHeight)position=location.hash;
    }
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
    pre.scrollTop=0; ref.showModal();document.documentElement.classList.add('modal-open');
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
  // The pointer shifts focus between two lens settings rendered from the same camera.
  // The second image is requested only on an eligible fine-pointer interaction.
  const lens=$('.macro'), link=$('.focus-link');
  const canFocus=matchMedia('(min-width:641px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  let depth=null, active=false;
  function clearLens(){
    active=false;
    if(depth)depth.style.opacity='0';
  }
  link.addEventListener('pointermove',e=>{
    if(!canFocus.matches || e.pointerType==='touch' || navigator.connection?.saveData)return;
    const box=lens.getBoundingClientRect();
    if(e.clientY>box.bottom){clearLens();return}
    if(!depth){
      depth=new Image();depth.alt='';depth.className='depth';
      depth.onload=()=>lens.appendChild(depth);
      depth.src='assets/depth.webp';
    }
    const x=(e.clientX-box.left)/box.width;
    const next=x<.46;
    if(next!==active){
      active=next;depth.style.opacity=active?'1':'0';
    }
  },{passive:true});
  link.addEventListener('pointerleave',clearLens);
  link.addEventListener('click',clearLens);
  canFocus.addEventListener('change',clearLens);
})();
