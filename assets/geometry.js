/* PDB 2X7J A. The cover and the detail view share each mesh download.
   PyMOL ribbon first, then the ChimeraX SES and its signed Coulombic field. Both use 1/128 Å coordinates. */
window.menDGeometry = (() => {
  'use strict';
  const pending=new Map();
  async function unpack(encoded,shell){
    const compressed = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
    const data = await new Response(stream).arrayBuffer();
    if(shell==='motion'){
      if(data.byteLength!==322518*2)throw Error('Invalid 2X7J motion mesh');
      const steps=new Int16Array(data),indices=new Uint32Array(steps.length);
      let index=0;
      for(let i=0;i<steps.length;i++){
        index+=steps[i];
        if(index<0||index>=113090)throw Error('Invalid ribbon vertex');
        indices[i]=index;
      }
      return indices;
    }
    if(shell==='potential'){
      if(data.byteLength!==53904)throw Error('Invalid 2X7J field');
      const values=new Int8Array(data);
      if(!values.includes(-127)||!values.includes(127)||values.includes(-128))throw Error('Invalid ESP scale');
      return values;
    }
    const [nv,count] = new Uint32Array(data,0,2);
    if (nv!==(shell?53904:113090) || count!==(shell?323460:645036) || data.byteLength!==8+nv*10+count*2) throw Error('Invalid 2X7J mesh');
    const pos = new Int16Array(nv*3), rgba = new Uint8Array(nv*4);
    const delta = new Int16Array(data,8,nv*3);
    const colors = new Uint8Array(data,8+nv*6,nv*4);
    const indices = shell?new Uint16Array(data,8+nv*10,count):new Uint32Array(count);
    for(let k=0;k<3;k++){
      let val=0;
      for(let i=0;i<nv;i++)pos[3*i+k]=(val+=delta[k*nv+i]);
    }
    for(let k=0;k<4;k++){
      let val=0;
      for(let i=0;i<nv;i++)rgba[4*i+k]=(val+=colors[k*nv+i]);
    }
    if(shell){
      // Each triangle stores the step in its first index and two relative offsets.
      let start=0;
      for(let i=0;i<count;i+=3){
        start+=indices[i];
        indices[i]=start;indices[i+1]+=start;indices[i+2]+=start;
      }
    }else{
      // First-use order keeps signed index deltas small even above 65k vertices.
      const step=new Int16Array(data,8+nv*10,count);
      for(let i=0,index=0;i<count;i++)indices[i]=(index+=step[i]);
    }
    return {pos,rgba,indices};
  }
  return function(shell=false){
    if(pending.has(shell))return pending.get(shell);
    const esp=shell==='potential',motion=shell==='motion';
    const key=motion?'showMenDMotion':esp?'showMenDPotential':shell?'showMenDSurface':'showMenD';
    const task=new Promise((resolve,reject)=>{
      if(!window.DecompressionStream)throw Error('DecompressionStream unavailable');
      const script=document.createElement('script');
      window[key]=text=>{delete window[key];resolve(unpack(text,shell))};
      script.src=motion?'assets/mend-motion.js':esp?'assets/menD-potential.js':shell?'assets/menD-surface.js':'assets/mend.js?v=21';
      if(shell)script.fetchPriority='low';
      script.onload=script.onerror=()=>{
        if(window[key]){delete window[key];reject(Error('2X7J mesh unavailable'))}
      };
      document.head.appendChild(script);
    });
    pending.set(shell,task);
    return task;
  };
})();
