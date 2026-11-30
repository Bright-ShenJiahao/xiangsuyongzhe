// Edit character VFX colors here only. COSMETICS never participates in this table.
window.FXTINT = (() => {
  const TABLE = {
    m: null,
    f: {primary:'#ff7a8a',secondary:'#ffe0e6',bias:'light'},
    e: {primary:'#7fe08a',secondary:'#f4e8a0',bias:'light'},
    v: {primary:'#d8203c',secondary:'#ff9aa8',bias:'dark'},
    s: {primary:'#5a2a8a',secondary:'#7dff9a',bias:'dark'},
    r: {primary:'#35c8ff',secondary:'#e0f8ff',bias:'light'},
    w: {primary:'#b070ff',secondary:'#e8d0ff',bias:'dark'},
    j: {primary:'#ff5a4a',secondary:'#ffffff',bias:'light'},
    q: {primary:'#f0e6a0',secondary:'#c8d8ff',bias:'light'},
    c: {primary:'#ffc23a',secondary:'#fff0b0',bias:'light'},
    k: {primary:'#5aa0ff',secondary:'#e8f0ff',bias:'light'},
  };
  const colors=new Map(),rgbCache=new Map(),images=new WeakMap(),contexts=new WeakMap(),raws=new WeakMap(),trails=new WeakMap(),solids=new WeakMap();
  const parser=document.createElement('canvas').getContext('2d');
  const unpack=hex=>hex.match(/[a-f\d]{2}/gi).map(v=>parseInt(v,16));
  function parse(value){
    if(typeof value!=='string')return null;
    if(colors.has(value))return colors.get(value);
    let c=value.trim(),m,result;
    if((m=/^#([a-f\d]{3,8})$/i.exec(c))){let h=m[1];if(h.length===3||h.length===4)h=[...h].map(v=>v+v).join('');if(h.length!==6&&h.length!==8)return null;const a=unpack(h);result=[...a.slice(0,3),a.length===4?a[3]/255:1];}
    else if((m=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(c)))result=[+m[1],+m[2],+m[3],m[4]==null?1:+m[4]];
    else{parser.fillStyle='#010203';parser.fillStyle=c;const n=parser.fillStyle;if(n===c||n==='#010203')return null;result=parse(n);}
    if(colors.size>1024)colors.clear();colors.set(value,result);return result;
  }
  function rgb(r,g,b,id){
    const t=TABLE[id];if(!t)return [r,g,b];const key=id+':'+r+','+g+','+b;if(rgbCache.has(key))return rgbCache.get(key);
    const main=unpack(t.primary.slice(1)),sub=unpack(t.secondary.slice(1)),lum=(.2126*r+.7152*g+.0722*b)/255;let out;
    if(lum<.025)out=[r,g,b];
    else if(lum<.55){const shade=(t.bias==='dark'?.18:.26)+(lum/.55)*(t.bias==='dark'?.62:.74);out=main.map(v=>Math.round(v*shade));}
    else{const mix=Math.pow(Math.min(1,(lum-.55)/.45),t.bias==='dark'?2.2:1);out=main.map((v,i)=>Math.round(v*(1-mix)+sub[i]*mix));}
    if(rgbCache.size>8192)rgbCache.clear();rgbCache.set(key,out);return out;
  }
  function col(original,id='m'){
    if(!TABLE[id])return original;const c=parse(original);if(!c)return original;return `rgba(${rgb(c[0],c[1],c[2],id).join(',')},${c[3]})`;
  }
  function policy(image,trail){
    const src=(image.currentSrc||image.src||'').split('?')[0];
    if(!/\/art\/fx\/player\//.test(src))return trail&&/\/art\/obj\/gun\/marble\.png$/.test(src)?'full':'none';
    if(/\/bow\/(arrow|short_arrow|split_arrow|heavy_arrow|elf_arrow|rain_arrow)\.png$/.test(src))return trail?'full':'none';
    if(/\/spear\/spear_(javelin|meteor)\.png$/.test(src))return trail?'full':'shaft';
    if(/\/sword\/(guard|huntingblade)\.png$/.test(src)||/\/scythe\/(return|hook_tip)\.png$/.test(src))return trail?'full':'metal';
    return 'full';
  }
  function material(mode,x,y,r,g,b,src){
    if(mode==='shaft'){
      if(src.includes('meteor'))return x>=29&&x<=34&&y>=10&&y<=54||x>=26&&x<=37&&y>=48;
      return y>=29&&y<=34&&x>=9&&x<=54||x>=48&&Math.abs(y-32)<=5;
    }
    // Neutral metal and warm wood retain their native color in mixed physical sprites.
    return mode==='metal'&&(Math.max(r,g,b)-Math.min(r,g,b)<28||r>g*1.12&&g>b*1.12);
  }
  function image(original,id='m',trail=false){
    if(!TABLE[id])return original;const mode=policy(original,trail),w=original.naturalWidth||original.width,h=original.naturalHeight||original.height;if(mode==='none'||!w||!h)return original;
    let cache=images.get(original);if(!cache){cache=new Map();images.set(original,cache);}const key=id+':'+mode+':'+TABLE[id].primary+':'+TABLE[id].secondary+':'+TABLE[id].bias;
    if(cache.has(key))return cache.get(key);
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const g=canvas.getContext('2d');g.drawImage(original,0,0);
    try{const data=g.getImageData(0,0,w,h),p=data.data,src=original.currentSrc||original.src||'';for(let i=0;i<p.length;i+=4){if(!p[i+3]||material(mode,(i/4)%w%64,Math.floor(i/4/w),p[i],p[i+1],p[i+2],src))continue;const out=rgb(p[i],p[i+1],p[i+2],id);p[i]=out[0];p[i+1]=out[1];p[i+2]=out[2];}g.putImageData(data,0,0);}
    catch{cache.set(key,original);return original;}
    // At most three recently used variants per small source sheet, including metal/trail masks.
    if(cache.size>=3)cache.delete(cache.keys().next().value);cache.set(key,canvas);return canvas;
  }
  function context(input,id=input?.__fxHero||'m'){
    const raw=raws.get(input)||input;if(!TABLE[id]&&(!raw.__fxHero||raw.__fxHero===id))return raw;
    let cache=contexts.get(raw);if(!cache){cache=new Map();contexts.set(raw,cache);}if(cache.has(id))return cache.get(id);
    const methods=new Map(),gradientCache=new WeakMap();
    const proxy=new Proxy(raw,{
      get(target,key){
        if(key==='__fxHero')return id;
        if(key==='__fxRaw')return raw;
        if(methods.has(key))return methods.get(key);
        const value=Reflect.get(target,key,target);if(typeof value!=='function')return value;let fn;
        if(key==='drawImage')fn=(source,...args)=>target.drawImage(image(source,id,!!trails.get(raw)),...args);
        else if(key==='createLinearGradient'||key==='createRadialGradient')fn=(...args)=>{const gradient=value.apply(target,args);if(!gradient||typeof gradient!=='object')return gradient;if(gradientCache.has(gradient))return gradientCache.get(gradient);const wrapper=new Proxy(gradient,{get(g,k){if(k==='addColorStop')return (at,c)=>g.addColorStop(at,col(c,id));const v=Reflect.get(g,k,g);return typeof v==='function'?v.bind(g):v;}});gradientCache.set(gradient,wrapper);raws.set(wrapper,gradient);return wrapper;};
        else fn=value.bind(target);methods.set(key,fn);return fn;
      },
      set(target,key,value){if(key==='fillStyle'||key==='strokeStyle'||key==='shadowColor')value=typeof value==='string'?solids.get(raw)?value:col(value,id):(raws.get(value)||value);return Reflect.set(target,key,value,target);}
    });raws.set(proxy,raw);cache.set(id,proxy);return proxy;
  }
  function trail(ctx,draw){const raw=raws.get(ctx)||ctx;trails.set(raw,(trails.get(raw)||0)+1);try{return draw();}finally{trails.set(raw,trails.get(raw)-1);}}
  function physical(ctx,draw){const raw=raws.get(ctx)||ctx;solids.set(raw,(solids.get(raw)||0)+1);try{return draw();}finally{solids.set(raw,solids.get(raw)-1);}}
  function wrap(api){for(const key of Object.keys(api)){const fn=api[key];if(typeof fn!=='function')continue;api[key]=function(...args){if(args[0]?.canvas&&typeof args[0].drawImage==='function')args[0]=context(args[0]);return fn.apply(this,args);};}return api;}
  const owner=(o,hero)=>o.fxHero||(o.sid&&window.DATA?.skills[o.sid]||o.skill||o.spear||o.staff||o.bow||o.tome||o.scythe||o.handheld?hero:'m');
  return {TABLE,col,image,context,trail,physical,wrap,owner};
})();
