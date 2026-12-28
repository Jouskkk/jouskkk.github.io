(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const header=$('header'), menu=$('.menu'), nav=$$('nav a'), lang=$('.lang');
  let en=document.documentElement.lang==='en';
  const root=document.documentElement, theme=$('.theme');
  function themeLabel(){
    const toDark=root.dataset.theme==='light';
    const title=en?(toDark?'Switch to dark background':'Switch to white background')
      :(toDark?'切换到深色背景':'切换到白色背景');
    theme.title=title;
    theme.setAttribute('aria-label',title);
  }
  function applyTheme(){
    const night=root.dataset.theme==='dark';
    $('meta[name="theme-color"]').content=night?'#030610':'#ffffff';
    const [slim,wide]=$$('source[data-night]');
    slim.media=night?'(max-width:479px), (orientation:portrait)':'not all';
    wide.media=night?'all':'not all';
    themeLabel();
  }
  applyTheme();
  theme.hidden=false;
  theme.addEventListener('click',()=>{
    root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';
    try{localStorage.setItem('sl-theme',root.dataset.theme)}catch{}
    applyTheme();
    window.dispatchEvent(new Event('mend-theme'));
  });
  let baseLang=lang.getAttribute('href');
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
  // WebKit can blur a link with no new focus target before dispatching
  // its click. Leave those taps to the click handler above.
  header.addEventListener('focusout',e=>{
    if(e.relatedTarget && !header.contains(e.relatedTarget))changeMenu(false);
  });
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
  window.addEventListener('hashchange',()=>{if(languageTraversal!==location.href)locationChanged()});
  // Direct section links also need a single active publication list.
  showList(location.hash);
  locationChanged();
  let scheduled=false;
  function updateBar(){
    scheduled=false;
    header.classList.toggle('scrolled',scrollY>28);
    const barHeight=header.getBoundingClientRect().height;
    const range=document.documentElement.scrollHeight-innerHeight;
    header.style.setProperty('--read',String(Math.min(1,Math.max(0,scrollY/Math.max(1,range)))));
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
  new ResizeObserver(schedule).observe(document.querySelector('main'));
  updateBar();

  // Bind the alternate strings once. Preserve both WebGL contexts, pointer
  // handlers, active tabs and focus by replacing only text nodes and attributes.
  const translations=[];
  for(const node of $$('[data-alt]')){
    const pieces=Array.from(node.childNodes).filter(t=>t.nodeType===3 && t.data.trim());
    for(const [key,other] of JSON.parse(node.dataset.alt)){
      const text=typeof key==='number'?pieces[key]:null;
      const current=text?text.data:node.getAttribute(key);
      translations.push({node,key,text,zh:en?other:current,english:en?current:other});
    }
    node.removeAttribute('data-alt');
  }
  function language(next){
    if(en===next)return;
    en=next;
    root.lang=en?'en':'zh-CN';
    for(const item of translations){
      const value=en?item.english:item.zh;
      if(item.text)item.text.data=value;
      else item.node.setAttribute(item.key,value);
    }
    baseLang=en?'index.html':'en.html';
    for(const output of $$('.copy-id output'))output.textContent='';
    themeLabel();
    setHeadingHeight();
  }
  function readingPlace(){
    const atEnd=scrollY+innerHeight>=root.scrollHeight-3;
    const top=header.getBoundingClientRect().height;
    // Align a section heading at stops, or the item being read between stops.
    const section=sections.findLast(el=>el.getBoundingClientRect().top<top+3)||sections[0];
    let anchor=section;
    if(section.getBoundingClientRect().top<top-18){
      const line=top+.13*(innerHeight-top);
      const row=Array.from(section.querySelectorAll('article')).find(el=>{
        const b=el.getBoundingClientRect();
        return b.height>0 && b.top<=line && b.bottom>=top;
      });
      if(row)anchor=row;
    }
    const offset=anchor.getBoundingClientRect().top;
    return ()=>window.scrollTo({top:atEnd?root.scrollHeight:scrollY+anchor.getBoundingClientRect().top-offset,behavior:'instant'});
  }
  function refreshLanguage(){
    updateBar();
    window.dispatchEvent(new Event('profile-language'));
    requestAnimationFrame(()=>root.classList.remove('translating'));
  }
  lang.addEventListener('click',event=>{
    if(event.button || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey)return;
    event.preventDefault();
    updateBar();
    const restore=readingPlace(),target=lang.href;
    const state={profileLang:!en,patents:!$('#patents').hidden};
    // An offline tab may have an opaque origin. The in-place edition can still
    // be switched and navigated with Back even if rewriting the path is denied.
    try{
      history.replaceState({...history.state,profileLang:en,patents:state.patents,
        languageExit:{y:scrollY,w:innerWidth,h:innerHeight}},'');
      // A direct fragment can override the saved offset on Back. Limit
      // manual restoration to the entry whose scroll offset we recorded.
      const previous=history.scrollRestoration;
      if(previous)history.scrollRestoration='manual';
      try{
        try{history.pushState(state,'',target)}
        catch{history.pushState(state,'')}
      }finally{if(previous)history.scrollRestoration=previous}
    }catch{}
    root.classList.add('translating');
    language(!en);
    restore();
    refreshLanguage();
  });
  let languageTraversal='';
  window.addEventListener('popstate',event=>{
    const next=event.state?.profileLang??location.pathname.endsWith('/en.html');
    if(next===en)return;
    root.classList.add('translating');
    languageTraversal=location.href;
    language(next);
    showList(event.state?.patents?'#patents':location.hash);
    refreshLanguage();
    // On traversal Chromium can snap the first URL to its fragment
    // even when the reader had scrolled further before changing language.
    const exit=event.state?.languageExit;
    if(exit && exit.w===innerWidth && exit.h===innerHeight)window.scrollTo({top:exit.y,behavior:'instant'});
    requestAnimationFrame(()=>{
      if(exit && history.scrollRestoration==='manual')history.scrollRestoration='auto';
      languageTraversal='';
    });
  });
  // Relinquish initial fragment positioning to the browser before enabling
  // smooth scrolling for deliberate navigation inside this document.
  function initialLayout(){
    requestAnimationFrame(()=>requestAnimationFrame(()=>root.classList.add('scroll-ready')));
  }
  if(document.readyState==='complete')initialLayout();
  else window.addEventListener('load',initialLayout,{once:true});

  const ref=$('#reference'),pre=ref.querySelector('pre'),copy=$('#copy-ref'),copyLabel=copy.querySelector('span');

  $$('.cite').forEach(button=>button.addEventListener('click',()=>{
    const id=button.dataset.item;
    pre.textContent=$('#bib-'+id).content.textContent;
    copyLabel.textContent=en?'Copy citation':'复制引用';
    const save=$('#save-ref');
    save.download=id+'.bib';
    // Local files have opaque origins in some browsers. Use the embedded citation offline.
    save.href=location.protocol==='file:'
      ?'data:application/x-bibtex;charset=utf-8,'+encodeURIComponent(pre.textContent+'\n')
      :'assets/'+save.download+'?v=20';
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
})();
