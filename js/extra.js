// Slot-local presentation, collection progress and score-only challenges.
(() => {
  const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}};
  const write=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
  const mobile=()=>matchMedia('(pointer:coarse)').matches;
  window.PREFS={get(){return {quality:mobile()?'medium':'high',brightness:.7,control:'keyboard',...read('xsyz-settings',{})};},set(k,v){const p=this.get();p[k]=v;write('xsyz-settings',p);window.dispatchEvent(new Event('preferenceschange'));}};
  let prefs=PREFS.get(),downgraded=false,slow=0,last=0,parity=0,warmUntil=0;
  const colorCtx=document.createElement('canvas').getContext('2d'),colorCache=new Map();
  const transparent={addColorStop(){},toString(){return 'rgba(0,0,0,0)';}};
  const dim=color=>{
    const key=prefs.brightness+':'+color;if(colorCache.has(key))return colorCache.get(key);
    colorCtx.fillStyle=color;const normalized=colorCtx.fillStyle;let result=normalized;
    if(normalized.startsWith('#')){const h=normalized.slice(1),rgb=h.slice(0,6).match(/../g).map(v=>parseInt(v,16)),alpha=h.length===8?parseInt(h.slice(6),16)/255:1;result=`rgba(${rgb.join(',')},${alpha*prefs.brightness})`;}
    else result=normalized.replace(/rgba\(([^,]+),([^,]+),([^,]+),([^\)]+)\)/,(_,r,g,b,a)=>`rgba(${r},${g},${b},${Number(a)*prefs.brightness})`);
    if(colorCache.size>512)colorCache.clear();colorCache.set(key,result);return result;
  };
  addEventListener('preferenceschange',()=>{prefs=PREFS.get();});
  addEventListener('visibilitychange',()=>{last=0;slow=0;warmUntil=document.hidden?0:performance.now()+1000;});
  window.FXQUALITY={
    begin(){prefs=PREFS.get();downgraded=false;last=0;slow=0;parity=0;warmUntil=performance.now()+1000;},
    sample(active){const now=performance.now();if(!active||document.hidden||now<warmUntil){last=0;slow=0;return;}const dt=last?(now-last)/1000:0;last=now;if(dt>1/40)slow+=dt;else slow=0;if(slow>=2)downgraded=true;},
    get level(){return downgraded?'low':prefs.quality;},
    get light(){return !downgraded&&prefs.quality!=='low'&&prefs.brightness>0;},
    list(max,particles=false){const a=[];Object.defineProperty(a,'push',{value(...items){for(const item of items){if(particles&&FXQUALITY.level!=='high'&&++parity%2)continue;const cap=Math.max(1,Math.floor(max*(FXQUALITY.level==='low'?.5:1)));if(a.length>=cap)continue;Array.prototype.push.call(a,item);}return a.length;}});return a;},
    install(ctx){if(ctx.__quality)return;ctx.__quality=true;for(const key of ['createRadialGradient','createLinearGradient']){const native=ctx[key].bind(ctx);ctx[key]=(...args)=>{if(!FXQUALITY.light)return transparent;const g=native(...args),add=g.addColorStop.bind(g);g.addColorStop=(at,color)=>add(at,dim(color));return g;};}const desc=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'shadowBlur');if(desc)Object.defineProperty(ctx,'shadowBlur',{get:()=>desc.get.call(ctx),set:v=>desc.set.call(ctx,FXQUALITY.light?v*prefs.brightness:0)});},
  };
  // Count real ownership, not debug-mode visibility. The completion title excludes itself.
  window.PROGRESS={summary(){const seen=new Set(window.SEEN?.keys?.()||read('xsyz-seen',[])),titles=new Set(read('xsyz-titles',[])),eggs=new Set(Object.keys(read('xsyz-eggs',{})));let got=0,tot=0;const add=v=>{tot++;if(v)got++;};
    DATA.heroes.forEach(()=>add(true));Object.keys(DATA.enemies).forEach(k=>add(seen.has('e:'+k)));for(let i=0;i<5;i++)add(true);
    Object.keys(DATA.skills).forEach(k=>add(seen.has('s:'+k)));DATA.startItems.forEach(i=>add(seen.has('i:'+i.id)));Object.keys(DATA.oaths).filter(k=>!DATA.oaths[k].retired).forEach(k=>add(seen.has('o:'+k)));
    if(window.JOBS){Object.keys(JOBS.careers).forEach(k=>add(seen.has('j:'+k)));Object.keys(JOBS.finals).forEach(k=>add(seen.has('j:'+k)));}
    DATA.titles.filter(t=>t.id!=='collector').forEach(t=>add(titles.has(t.id)));(window.EGG?.LIST||[]).forEach(e=>add(eggs.has(e.id)));for(let i=1;i<=9;i++)add(seen.has('place:'+i));return {got,tot,percent:tot?Math.floor(got/tot*100):0};},
    sync(){const p=this.summary(),r=read('xsyz-rec',{});r.codex=p;r.ach||={};const keys=window.SEEN?.keys?.()||[];if(keys.filter(k=>k.startsWith('s:')).length>=30)r.ach.bookworm=true;if(Array.from({length:9},(_,i)=>i+1).every(i=>keys.includes('place:'+i)))r.ach.explorer=true;write('xsyz-rec',r);for(const t of DATA.titles)if(t.need(r,{}))EGG.unlockTitle(t.id);if(p.tot&&p.got===p.tot){const own=read('xsyz-titles',[]);if(!own.includes('collector')){EGG.unlockTitle('collector');}}return p;},
  };
  const dyes=[{id:'base',name:'原色',angle:0,cost:0},{id:'blue',name:'青蓝',angle:100,cost:30},{id:'gold',name:'赤金',angle:260,cost:60},{id:'violet',name:'紫影',angle:180,cost:0,win:true}];
  const cache=new WeakMap();
  function recolor(image,angle){const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const g=c.getContext('2d');g.drawImage(image,0,0);const data=g.getImageData(0,0,c.width,c.height),p=data.data;const a=angle*Math.PI/180,co=Math.cos(a),si=Math.sin(a);
    for(let i=0;i<p.length;i+=4){const r=p[i],b=p[i+2],v=p[i+1],hi=Math.max(r,v,b),lo=Math.min(r,v,b);if(!p[i+3]||hi-lo<25||hi<48||r>v*1.12&&v>b*1.1)continue;const y=.299*r+.587*v+.114*b,u=-.147*r-.289*v+.436*b,w=.615*r-.515*v-.1*b,uu=u*co-w*si,vv=u*si+w*co;p[i]=y+1.14*vv;p[i+1]=y-.395*uu-.581*vv;p[i+2]=y+2.032*uu;}
    g.putImageData(data,0,0);return c;
  }
  window.COSMETICS={dyes,current(hero){return read('xsyz-dyes',{})[hero]||'base';},available(hero,id){const d=dyes.find(x=>x.id===id);return !!d&&(id==='base'||read('xsyz-dyeOwn',[]).includes(hero+':'+id)||(d.win&&(read('xsyz-rec',{}).wins||0)>0));},select(hero,id){const d=dyes.find(x=>x.id===id);if(!d)return false;if(!this.available(hero,id)){if(d.win)return false;const money=Number(localStorage.getItem('xsyz-crystal')||0);if(money<d.cost)return false;localStorage.setItem('xsyz-crystal',String(money-d.cost));const own=read('xsyz-dyeOwn',[]);own.push(hero+':'+id);write('xsyz-dyeOwn',own);}const chosen=read('xsyz-dyes',{});chosen[hero]=id;write('xsyz-dyes',chosen);return true;},image(image,id){const d=dyes.find(x=>x.id===id);if(!d?.angle)return image;let m=cache.get(image);if(!m){m={};cache.set(image,m);}return m[id]||(m[id]=recolor(image,d.angle));},preview(canvas,hero){const im=this.image(canvas,this.current(hero));if(im!==canvas){const g=canvas.getContext('2d');g.clearRect(0,0,canvas.width,canvas.height);g.drawImage(im,0,0);}}};
  const nativeRandom=Math.random.bind(Math);let run=null,visual=0;
  function seeded(){let t=run.rng=(run.rng+0x6D2B79F5)>>>0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;}
  Math.random=()=>run?.challenge&&!visual?seeded():nativeRandom();
  window.CHALLENGE={date(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());},seed(date){let h=2166136261;for(const c of 'pixel-hero:'+date)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;},activate(r){run=r?.challenge?r:null;if(run&&run.rng==null)run.rng=run.challenge.seed;},visual(fn){visual++;try{return fn();}finally{visual--; }},records(){return read('xsyz-challenges',{});},record(r,g,win){if(!r.challenge)return;const all=this.records();if(r.challenge.mode==='endless'){all.endless=Math.max(all.endless||0,r.endlessWave||0);}else{const key=r.challenge.date,p={stage:g.st,kills:g.kills,time:g.t,damage:Object.values(r.dmgAll||{}).reduce((a,b)=>a+b,0),win:!!win,seed:r.challenge.seed},old=all[key];if(!old||Number(p.win)>Number(old.win)||p.win===old.win&&(p.stage>old.stage||p.stage===old.stage&&(p.kills>old.kills||p.kills===old.kills&&p.time<old.time)))all[key]=p;}write('xsyz-challenges',all);}};
})();
