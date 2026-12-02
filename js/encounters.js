/* 1–21奇遇定稿；14、17删除。场景占位、踏板、演出与联动共用同一份数据。 */
window.ENCOUNTERS=(()=>{
 const list=[
 [1,'rift_mer','裂缝旅商','从别的游戏过来的货，要不要看看？',[]],
 [2,'fairy','仙女的泉水','投点东西进来吧，我会还你更好的。',[['投宝物：换更高一级宝物','fairy_item'],['投书：换高一阶技能书','fairy_book'],['投30铜钱：最大生命+10%','fairy_hp']]],
 [3,'repair','卡带修理匠','卡带不灵？吹一吹就好了！',[['免费清灰：书升一阶，30%变别系','repair_book'],['道谢：离开','leave']]],
 [4,'forge','像素铁匠的残炉','自助锻造，投币即可。',[['付60铜钱：技能伤害+6%','forge_damage'],['投宝物：技能范围+12%','forge_area'],['敲铁锤：宝物升级，10%敲坏','forge_item']]],
 [5,'notes','精灵古树洞','第36位勇者：如果你读到这个，说明我没能出去。',[['撕秘籍页：大师手册，下站怪伤+15%','notes_master'],['留一本书：随机宝物','notes_item'],['读一读：本局经验+10%','notes_read']]],
 [6,'altar','诅咒祭坛','献上你的东西……换取力量。',[['献25%当前生命：栏内书升一阶','altar_book'],['献宝物：誓约印记','altar_oath'],['推倒祭坛：生命-30%，下站宝物+30%','altar_break']]],
 [7,'horn','遗落的军号','这号角……还是热的。',[['砸碎：接下来2站增援减半','horn_break'],['吹响：下站首波增援，铜钱+50%','horn_blow'],['卖号角：铜钱+35','horn_sell']]],
 [8,'gamble','小咕噜的赌局','猜中了就给你！猜错了……嘿嘿。',[['押20铜钱：猜60铜钱或宝物','gamble_small'],['押80铜钱：猜高级宝物或高阶书','gamble_big']]],
 [9,'arcade','坏掉的抓娃娃机','INSERT COIN',[['投30铜钱：抓一次奖品','claw_play'],['踹一脚：50%40币，50%触电','claw_kick'],['拔插头：铜钱+30','claw_unplug']]],
 [10,'glitch','乱码宝箱','ITEM_ERR_404（滋滋……读取失败……）',[['强开：高阶书/80币/20%爆炸','glitch_force'],['拍箱子：铜钱或血瓶，无爆炸','glitch_safe']]],
 [11,'gacha','暴走扭蛋机','绝版技能书（咔哒咔哒……）',[['扭一次35币：任意书，25%高阶','gacha_any'],['保底70币：已有系中高阶书','gacha_same']]],
 [12,'saveghost','存档点幽灵','我的存档……就停在这里了。你要拿走什么吗？',[['继承遗物：宝物/高阶书，下站多精英','ghost_item'],['继承意志：随机3点属性，生命-15%','ghost_will'],['删除存档：幸运+1，无负面','ghost_delete']]],
 [13,'knight','受伤的骑士','勇者……能帮帮我吗？',[['治疗：-15%当前生命，得印记','knight_heal'],['拿断剑：伤害+12%，本章赐福少1项','knight_sword'],['拿银甲：受伤-12%，本章赐福少1项','knight_armor']]],
 [15,'wolf','走失的小狼','（小灰狼低吼，断掉的项圈垂在胸前。）',[['喂肉20币：获得会成长的小狼','wolf_feed'],['赶走：卖项圈15铜钱','wolf_sell']]],
 [16,'deserter','哥布林逃兵','别杀我！我知道皇帝的秘密！',[['放他：下站首领生命-30%','deserter_secret'],['买命钱：铜钱+50','deserter_coin'],['带路：下站必出数据裂隙门','deserter_key']]],
 [18,'cheat','卡带金手指残片','检测到作弊码 CHEAT_0x7F……是否启用？',[['无敌：下站开局10秒，站后生命上限-10%','cheat_god'],['全武器：15秒出手翻倍，本章熟练-20%','cheat_all'],['穿墙：下站翻滚瞬移/半冷却，铜钱-50%','cheat_phase']]],
 [19,'room','屏幕外的房间','……（滋滋的电子噪音）',[['够台灯：生命-20%，伤害+10%','room_lamp'],['大喊：全属性+1','room_shout'],['离开：现在还不是时候，回满生命','room_leave']]],
 [20,'grave','前代勇者的墓碑','如果你能出去，替我看看外面的天。',[['拔生锈剑：伤害+8%，濒危再+15%','grave_sword'],['献花：幸运+1','grave_flower'],['静立：回复15%生命','grave_rest']]],
 [21,'author','遇到作者','等一下，这个bug我马上修好……咦？你怎么跑到这里来了？',[['这关太难：下站怪物-10%','author_easy'],['给点好东西：随机TODO强力宝物','author_item'],['我想回家：回满生命、经验+15%','author_home'],['报告bug：30铜钱','author_bug']]]
 ];
 DATA.events=list.map(([number,id,name,line,pl])=>({number,id,name,lines:[line],pl:pl.some(p=>p[1]==='leave')?pl:[...pl,['离开：不取任何东西','leave']]}));
 const specials=[['elf_broken_sword','精灵断剑',{dmg:.12},'本局伤害 +12%'],['elf_silver_armor','精灵银甲',{take:-.12},'本局受到伤害 −12%'],['home_obsession','回家的执念',{dmg:.10},'本局伤害 +10%'],['predecessor_sword','前代勇者的剑',{dmg:.08,low:.15},'伤害 +8%，生命低于30%时再 +15%'],['author_todo_dmg','TODO方块·力道',{dmg:.20},'本局伤害 +20%'],['author_todo_speed','TODO方块·迅捷',{spd:.20},'本局出手速度 +20%'],['author_todo_guard','TODO方块·守护',{take:-.20},'本局受到伤害 −20%']];
 for(const[id,name,fx,desc]of specials)DATA.startItems.push({id,name,fx,desc,d:()=>desc,price:0,eventOnly:true,icon:'■'});
 const oldPool=DATA.itemPool;DATA.itemPool=(...args)=>oldPool(...args).filter(i=>!i.eventOnly);
 for(const[id,name,how]of [['hero37','第37位勇者','遇到笔记、存档幽灵与墓碑'],['metauthor','见过作者的人','遇到非常稀有的作者奇遇']])DATA.titles.push({id,name,how,group:'收集探索',icon:'curious',reward:5,fx:{},d:'故事纪念称号',need:r=>!!r.eventStory?.[id]});
 EGG.LIST.push({id:'author',where:'奇遇',name:'作者',say:'咦？你怎么跑到这里来了？',text:'像素森林里的现代电脑桌，背后坐着正在修bug的作者。',bonus:true});
 const story=()=>{try{return JSON.parse(localStorage.getItem('xsyz-eventStory')||'{}');}catch{return {};}};
 function remember(k){const s=story();s[k]=true;if(s.notes&&s.saveghost&&s.grave)s.hero37=true;if(k==='author')s.metauthor=true;localStorage.setItem('xsyz-eventStory',JSON.stringify(s));const r=JSON.parse(localStorage.getItem('xsyz-rec')||'{}');r.eventStory=s;localStorage.setItem('xsyz-rec',JSON.stringify(r));for(const id of ['hero37','metauthor'])if(s[id])EGG.unlockTitle(id);return s;}
 function fx(a){const r=a.run();r.eventFx||={};return r.eventFx;}
 function at(a,key){const v=fx(a)[key];return v&&v.chapter===(a.run().chapter||1)&&v.st===a.g().st;}
 function schedule(a,key,extra=0){fx(a)[key]={chapter:a.run().chapter||1,st:a.g().st+1,...(extra?{until:a.g().st+extra}:{} )};}
 function create(a,E,x,y){remember(E.id);if(E.id==='author'){SEEN.add('f:author');const eggs=JSON.parse(localStorage.getItem('xsyz-eggs')||'{}');eggs.author=1;localStorage.setItem('xsyz-eggs',JSON.stringify(eggs));}let msg=E.lines[0];if(E.id==='grave'){const s=story();msg+=' '+(s.deleted?'他终于可以休息了。':s.inherited?'你带着我的东西走下去吧。':s.notes?'谢谢你读完我的笔记。':'这里躺着第36位被吸进来的勇者。');}const o={k:'ev',E,x,y,t:0,st:0,msg,variant:Math.random(),pl:[]};let choices=E.pl;if(E.id==='rift_mer'){const owned=RIFT_GOODS.state(a.rift()).owned,goods=RIFT_GOODS.catalog.filter(c=>!owned.includes(c.id)).sort(()=>Math.random()-.5).slice(0,3);choices=goods.map(c=>[c.name+'：扣最大生命'+Math.round(c.cost*100)+'%', 'riftbuy_'+c.id]);choices.push(['离开：不购买','leave']);}o.pl=choices.map(([t,id],i,L)=>{const p=a.walk(x-65*a.K+(i%2)*105*a.K,y+58*a.K+Math.floor(i/2)*52*a.K);a.clamp(p);return {t,fx:id,need:id,...p,st:0,lock:1};});return o;}
 function select(a,forced){const used=a.run().evUsed||=[],all=DATA.events.filter(e=>!used.includes(e.id));if(forced)return DATA.events.find(e=>e.id===forced);const pool=all.length?all:DATA.events.filter(e=>e.id!=='author');if(pool.some(e=>e.id==='author')&&Math.random()<.035)return DATA.events.find(e=>e.id==='author');const weighted=pool.filter(e=>e.id!=='author').flatMap(e=>e.id==='rift_mer'&&a.g().st>=2&&a.g().st<=4?[e,e,e,e]:[e]);return weighted[Math.floor(Math.random()*weighted.length)];}
 function can(a,id){const r=a.run(),books=r.bag.filter(b=>b?.kind==='book'&&!b.job),items=[...r.gear,...r.bag].filter(i=>i?.kind==='item'),slots=r.slots.slice(0,r.open).filter(b=>b&&!b.job&&DATA.skills[b.id]?.tier<4);const cost={fairy_hp:30,forge_damage:60,gamble_small:20,gamble_big:80,claw_play:30,gacha_any:35,gacha_same:70,wolf_feed:20}[id];if(cost&&r.coins<cost)return false;if(['fairy_item','forge_area','forge_item','altar_oath'].includes(id)&&!items.length)return false;if(['fairy_book','repair_book'].includes(id)&&!books.some(b=>DATA.skills[b.id]?.tier<4))return false;if(id==='notes_item'&&!books.length)return false;if(id==='altar_book'&&!slots.length)return false;if(id==='wolf_feed'&&r.wolfBuddy)return false;if(id.startsWith('riftbuy_')){const c=RIFT_GOODS.catalog.find(c=>c.id===id.slice(8));return c&&!RIFT_GOODS.state(a.rift()).owned.includes(c.id)&&a.hero().maxHp*(1-c.cost)>=1;}return true;}
 function run(a,id,o){if(!can(a,id))return '条件不足。';const r=a.run(),h=a.hero(),g=a.g(),F=fx(a),K=a.K,pick=L=>L[Math.floor(Math.random()*L.length)],books=r.bag.filter(b=>b?.kind==='book'&&!b.job),items=[...r.gear,...r.bag].filter(i=>i?.kind==='item');const take=x=>{for(const arr of [r.bag,r.gear,r.slots]){const i=arr.indexOf(x);if(i>=0){arr[i]=null;break;}}},give=x=>a.give(x),hurt=p=>{h.hp=Math.max(1,h.hp-h.hp*p);},item=(tier)=>{const L=a.items(),T=tier?L.filter(i=>DATA.itemTier(i)>=tier):L;const x=pick(T.length?T:L);if(x)give({kind:'item',id:x.id});},book=(tier,sys)=>{let L=Object.keys(DATA.skills).filter(id=>!DATA.skills[id].debug&&(!tier||DATA.skills[id].tier===tier)&&(!sys||DATA.skills[id].sys===sys));const id=pick(L);if(id)give({kind:'book',id});},upgrade=(b,other=false)=>{const S=DATA.skills[b.id],L=Object.keys(DATA.skills).filter(id=>!DATA.skills[id].debug&&DATA.skills[id].tier===S.tier+1&&(other?DATA.skills[id].sys!==S.sys:DATA.skills[id].sys===S.sys));const id=pick(L);if(!id)return false;if(r.slots.includes(b))Object.assign(b,{id,xp:0,lv:1});else{take(b);give({kind:'book',id});}return true;},oath=()=>{const id=pick(DATA.oathPool(r));if(id)give({kind:'oath',id});},buff=(k,n)=>{F[k]=(F[k]||0)+n;};
 if(id.startsWith('riftbuy_'))return RIFT_GOODS.buy(a.rift(),id.slice(8))?'异界货物到手，本章有效。':'无法购买。';
 if(id==='leave')return '';
 const cost={fairy_hp:30,forge_damage:60,gamble_small:20,gamble_big:80,claw_play:30,gacha_any:35,gacha_same:70,wolf_feed:20}[id];if(cost)r.coins-=cost;
 let text='';
 switch(id){
 case 'fairy_item':{const x=pick(items),tier=DATA.itemTier(DATA.startItems.find(i=>i.id===x.id));take(x);item(Math.min(4,tier+1));text='泉水喷起水柱，更高阶的宝物落下来。';break;}
 case 'fairy_book':upgrade(pick(books.filter(b=>DATA.skills[b.id].tier<4)),Math.random()<.5);text='泡泡破开，高一阶的书浮出水面。';break;
 case 'fairy_hp':buff('hp',.10);text='泉水涌起，最大生命 +10%。';break;
 case 'repair_book':{const other=Math.random()<.3;upgrade(pick(books.filter(b=>DATA.skills[b.id].tier<4)),other);text=other?'叮！清坏了一点……变成别系的高阶书！':'呼——叮！卡带里弹出高一阶的书！';break;}
 case 'forge_damage':buff('dmg',.06);text='炉火跳动：本局技能伤害 +6%。';break;
 case 'forge_area':take(pick(items));buff('area',.12);text='炉中方块升起：本局技能范围 +12%。';break;
 case 'forge_item':{const x=pick(items);if(Math.random()<.1){take(x);text='当！宝物碎了……';}else{x.lv=Math.min(5,(x.lv||1)+1);text='叮！宝物升了一级。';}break;}
 case 'notes_master':give({kind:'manual',id:'master'});schedule(a,'danger');text='秘籍页化作大师手册；下一站怪物伤害 +15%。';break;
 case 'notes_item':take(pick(books));item();text='留下一本书，树洞吐出一件宝物。';break;
 case 'notes_read':buff('xp',.10);text='你读完第36位勇者的笔记，本局经验 +10%。';break;
 case 'altar_book':hurt(.25);upgrade(pick(r.slots.slice(0,r.open).filter(b=>b&&!b.job&&DATA.skills[b.id]?.tier<4)));text='献血完成，栏内技能书升了一阶。';break;
 case 'altar_oath':take(pick(items));oath();text='紫烟凝成一个誓约印记。';break;
 case 'altar_break':hurt(.30);schedule(a,'drop');text='祭坛坍塌，下一站宝物掉落率 +30%。';break;
 case 'horn_break':schedule(a,'quiet',2);text='号角碎裂，接下来两站增援波减半。';break;
 case 'horn_blow':schedule(a,'horn');text='远处回应了！下一站首波增援，铜钱 +50%。';break;
 case 'horn_sell':r.coins+=35;text='卖掉号角，铜钱 +35。';break;
 case 'gamble_small':case 'gamble_big':if(Math.random()<1/3){if(id==='gamble_small'){if(Math.random()<.5)r.coins+=60;else item();}else{if(Math.random()<.5)item(3);else book(3);}text='猜中了！小咕噜不情愿地交出奖品。';}else{o.dance=true;text='没猜中！小咕噜跳起舞：嘿嘿，眼睛跟不上吧！';}break;
 case 'claw_play':{const n=Math.random();if(n<.25)text='机械爪一松，奖品掉回柜子里了……';else if(n<.50){r.coins+=40;text='机械爪夹到40铜钱！';}else if(n<.85){item();text='机械爪夹出一件宝物！';}else{book(3);text='大奖！高阶技能书！';}break;}
 case 'claw_kick':if(Math.random()<.5){r.coins+=40;text='哐当！掉出40铜钱。';}else{hurt(.15);text='滋！触电扣15%生命。';}break;
 case 'claw_unplug':r.coins+=30;text='拔掉插头，零钱盒吐出30铜钱。';break;
 case 'glitch_force':{const n=Math.random();if(n<.5){book(3);text='读取成功：高阶书！';}else if(n<.8){r.coins+=80;text='读取成功：80铜钱！';}else{hurt(.20);o.explode=true;text='ERR ERR ERR！宝箱炸成一地像素，生命 −20%。';}break;}
 case 'glitch_safe':if(Math.random()<.5){r.coins+=30;text='故障转轮掉出30铜钱。';}else{a.heal(h.maxHp*.30);text='故障转轮掉出血瓶，回复30%生命。';}break;
 case 'gacha_any':book(Math.random()<.25?3:1);text='啪！随机技能书出炉！';break;
 case 'gacha_same':{const sys=pick(JOBS.skills(r).map(b=>DATA.skills[b.id]?.sys).filter(Boolean));book(Math.random()<.5?2:3,sys);text='啪！已有流派的中阶/高阶书！';break;}
 case 'ghost_item':if(Math.random()<.5)item();else book(3);schedule(a,'elite');remember('inherited');text='你带着我的东西走下去吧。';break;
 case 'ghost_will':{const main=DATA.weapons[r.eq?.main?.w||r.weapon]?.type||'str';for(let i=0;i<3;i++){const a0=Math.random()<.6?main:pick(DATA.attrs).id;r.train[a0]=(r.train[a0]||0)+1;}hurt(.15);remember('inherited');text='意志化作3点属性，当前生命 −15%。';break;}
 case 'ghost_delete':r.luck=(r.luck||0)+1;remember('deleted');o.deleted=true;text='他终于可以休息了。幸运 +1。';break;
 case 'knight_heal':hurt(.15);oath();text='谢谢你，勇者。愿圣树保佑你。';break;
 case 'knight_sword':case 'knight_armor':give({kind:'item',id:id==='knight_sword'?'elf_broken_sword':'elf_silver_armor'});F.lessBlessChapter=r.chapter||1;text='……你和哥布林有什么区别。';break;
 case 'wolf_feed':r.wolfBuddy={start:g.st,age:0,x:h.x,y:h.y,cd:0,rest:0,howl:0};text='小灰狼吃完肉，跟在了你的身后。';break;
 case 'wolf_sell':r.coins+=15;text='小狼钻进树林，项圈卖了15铜钱。';break;
 case 'deserter_secret':schedule(a,'weakBoss');text='它的弱点……我都告诉你！';break;
 case 'deserter_coin':r.coins+=50;text='饶命！这50铜钱都给你。';break;
 case 'deserter_key':schedule(a,'shortcut');text='我带你走捷径，下一站门里有数据裂隙。';break;
 case 'cheat_god':schedule(a,'god');text='CHEAT ACTIVATED · 无敌模式';break;
 case 'cheat_all':h.cs=null;h.sequence=null;h.gap=0;F.fastUntil=g.t+15;F.profPenaltyChapter=r.chapter||1;a.resetSkills();text='CHEAT ACTIVATED · 全武器';break;
 case 'cheat_phase':schedule(a,'phase');text='CHEAT ACTIVATED · 穿墙模式';break;
 case 'room_lamp':hurt(.20);give({kind:'item',id:'home_obsession'});text='你被弹了回来。回家的执念化作力量。';break;
 case 'room_shout':for(const a0 of DATA.attrs)r.train[a0.id]=(r.train[a0.id]||0)+1;text='没人回应。全属性 +1。';break;
 case 'room_leave':a.heal(h.maxHp);text='现在还不是时候。回复全部生命。';break;
 case 'grave_sword':give({kind:'item',id:'predecessor_sword'});text='你拿起第36位勇者的生锈剑。';break;
 case 'grave_flower':r.luck=(r.luck||0)+1;text='碑上亮起「别放弃。」幸运 +1。';break;
 case 'grave_rest':a.heal(h.maxHp*.15);text='你静静站了一会儿，回复15%生命。';break;
 case 'author_easy':schedule(a,'easy');text='是吗？那我调一下……不对，数值不平衡了。先改回一半。';break;
 case 'author_item':give({kind:'item',id:pick(['author_todo_dmg','author_todo_speed','author_todo_guard'])});text='这个还没测过，你先帮我试试。';break;
 case 'author_home':a.heal(h.maxHp);buff('xp',.15);text='……我也想啊。回满生命，本局经验 +15%。';break;
 case 'author_bug':{const s=story();r.coins+=30;text=['啊，四叶草那个已经修了。','啊，切后台没声音那个已经修了。','啊，挑战构筑空白那个已经修了。'][(s.bugs||0)%3];s.bugs=(s.bugs||0)+1;localStorage.setItem('xsyz-eventStory',JSON.stringify(s));break;}
 }
 if(o.E.id==='grave'){const s=story();if(s.deleted){r.coins+=20;a.heal(h.maxHp*.10);text+=' 他终于可以休息了（额外20铜钱、回复10%）。';}else if(s.notes&&!s.inherited){r.coins+=10;text+=' 谢谢你读完我的笔记（额外10铜钱）。';}}
 if(id.startsWith('cheat_')){F.cheatToast=g.t+2;a.say('CHEAT ACTIVATED');SFX.play('lv');}
 o.resultColor=/高阶|大奖/.test(text)?'#ffd77a':/#/.test(text)?'#d8ecff':'#8ecfff';a.recompute();a.save();return text;
 }
 function animate(a,o,p){const id=p.fx;if(!can(a,id))return;const duration=/^(claw|gacha|glitch|gamble)/.test(id)?2.3:/^(fairy|repair|ghost)/.test(id)?1.5:.5;o.anim={id,t:0,T:duration,p};SFX.play('pick');}
 function tickEvent(a,o,dt){if(o.anim){o.anim.t+=dt;if(o.anim.t>=o.anim.T){o.msg=run(a,o.anim.id,o);a.say(o.msg);o.anim=null;o.done=o.E.id==='author'?2.5:1.8;if(o.E.id==='author')o.postit=true;}return true;}return false;}
 function stage(a){const F=fx(a),g=a.g(),h=a.hero();if(F.god&&F.god.chapter===(a.run().chapter||1)&&g.st>F.god.st&&!F.god.paid){F.god.paid=true;a.run().hpCut=(a.run().hpCut||0)+(1-(a.run().hpCut||0))*.10;a.recompute();}if(at(a,'god'))h.inv=Math.max(h.inv,10);if(at(a,'elite'))a.spawn('gob_blade',a.walk(h.x+100*a.K,h.y),'elite');}
 function tick(a,dt){const r=a.run(),g=a.g(),h=a.hero(),b=r.wolfBuddy;if(!b||h.dead)return;const age=Math.min(2,Math.floor(Math.max(0,g.st-b.start)/2));if(age>b.age){b.age=age;a.say('小狼长大了！');SFX.play('lv');}b.rest=Math.max(0,(b.rest||0)-dt);b.cd-=dt;b.howl=(b.howl||0)-dt;const foes=a.foes().filter(z=>!z.dead),z=foes.sort((x,y)=>Math.hypot(x.x-h.x,x.y-h.y)-Math.hypot(y.x-h.x,y.y-h.y))[0];let target={x:h.x-h.f*18*a.K,y:h.y+8*a.K};if(!b.rest&&z&&b.cd<=0){target=z;if(Math.hypot(z.x-b.x,(z.y-b.y)*a.YS)<22*a.K){const sk=JOBS.skills(r)[0];a.damage(z,(sk?a.skillDamage(DATA.skills[sk.id],sk):8)*[.3,.5,.8][age]);if(age>=1){z.slowL=Math.max(z.slowL||0,1);z.slowT=Math.max(z.slowT||0,1);}b.cd=1.5;}}const d=Math.hypot(target.x-b.x,target.y-b.y);if(d>4*a.K){const sp=Math.min(1,dt*(target===z?10:5));b.x+=(target.x-b.x)*sp;b.y+=(target.y-b.y)*sp;b.moving=true;}else b.moving=false;if(!b.rest&&foes.some(z=>z.st==='strike'&&Math.hypot(z.x-b.x,z.y-b.y)<30*a.K)){b.rest=3;SFX.mobHurt('wolf_free');}if(age===2&&b.howl<=0){b.howl=10;for(const z of foes)if(Math.hypot(z.x-b.x,z.y-b.y)<100*a.K){z.kbx+=(z.x-b.x)*.3;z.kby+=(z.y-b.y)*.3;}SFX.mobHurt('wolf_free');}for(const c of g.gc||[])if(Math.hypot(c.x-b.x,c.y-b.y)<45*a.K)c.pull=1;if(g.st===4&&!b.cageReply){b.cageReply=true;SFX.mobHurt('wolf_free');a.say('笼中的狼朝小狼嚎叫，小狼也嚎了一声。');}}
 function drawBuddy(a,ctx,X,Y,u){const b=a.run().wolfBuddy;if(b){ctx.save();ctx.filter='brightness(1.2)';SPR.draw(ctx,'wolf_free',b.rest?'hurt':b.moving?'walk'+Math.floor(a.g().t*6)%4:'idle'+Math.floor(a.g().t*2)%2,0,X(b.x),Y(b.y),b.x>a.hero().x,u,{k:[.5,.7,.9][b.age||0]});ctx.filter='none';ctx.fillStyle='#da403d';ctx.fillRect(X(b.x)-5*u,Y(b.y)-12*u,10*u,2*u);ctx.restore();}if(fx(a).cheatToast>a.g().t){ctx.save();ctx.fillStyle='#86ff9c';ctx.font='bold 14px monospace';ctx.fillText('CHEAT ACTIVATED',12,85);ctx.restore();}}
 function draw(a,o,ctx,x,y,u){const t=a.g().t,id=o.E.id,P=(c,xx,yy,w,h)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x+xx*u),Math.round(y+yy*u),Math.max(1,w*u),Math.max(1,h*u));},anim=o.anim,p=anim?Math.min(1,anim.t/anim.T):0;ctx.save();ctx.imageSmoothingEnabled=false;
 if(o.done&&id==='gacha'&&o.resultColor){ctx.fillStyle=o.resultColor+'33';ctx.fillRect(0,0,ctx.canvas.width,5*u);ctx.fillRect(0,ctx.canvas.height-5*u,ctx.canvas.width,5*u);ctx.fillRect(0,0,5*u,ctx.canvas.height);ctx.fillRect(ctx.canvas.width-5*u,0,5*u,ctx.canvas.height);}
 if(o.postit){P('#e4d895',-9,-9,18,9);P('#5d5032',-6,-6,12,1);ctx.restore();return;}
 if(['arcade','gacha','glitch'].includes(id)){P(id==='glitch'?(Math.floor(t*12)%2?'#a8367a':'#327cbe'):'#9c503d',-24,-55,48,55);P('#151b30',-20,-49,40,34);if(id==='arcade'){P('#b8d9dd',-18,-46,36,24);for(let i=0;i<4;i++)P(['#deab49','#c98df0','#82bada'][i%3],-14+i*8,-26,6,6);P('#d1c6a4',-1,-48+Math.sin(p*Math.PI)*23,2,15);P('#d1c6a4',-7,-32+Math.sin(p*Math.PI)*23,14,2);}else if(id==='glitch'){for(let i=0;i<3;i++){P('#07111c',-17+i*12,-43,10,20);P(i%2?'#50f4ea':'#f678d3',-15+i*12+Math.sin(t*19+i)*2,-37,5,5);}ctx.fillStyle='#e8f6f8';ctx.font=`${6*u}px monospace`;ctx.fillText('ITEM_ERR_404',x-22*u,y-6*u);}else{for(let i=0;i<8;i++)P(i%2?'#e7c779':'#a4d4f4',-17+(i*7)%32,-40+Math.sin(t*8+i)*8,5,5);if(anim)P('#efd7ab',-5+Math.sin(t*6)*12,-8+p*22,10,8);}if(o.explode)for(let i=0;i<16;i++)P(i%2?'#df578a':'#73c3ec',Math.cos(i)*35,-20+Math.sin(i)*35,4,4);}
 else if(['room','author'].includes(id)){P('#6a493c',-38,-28,76,5);P('#49362b',-33,-23,5,23);P('#49362b',28,-23,5,23);P('#191b27',-25,-57,33,27);P(id==='author'?'#426744':o.variant<.5?'#36374c':'#22383b',-22,-54,27,21);for(let i=0;i<6;i++)P('#93c69b',-19,-51+i*4,9+(i*3)%12,1);P('#b6aa80',19,-47,3,19);P(o.variant<.5?'#ffdf82':'#6b6471',11,-49,19,5);P('#555662',-20,-33,28,3);P('#dfd8b7',14,-30,6,o.variant<.5?7:3);P(o.variant>.7&&Math.sin(t*2)>0?'#8edaff':'#272a37',28,-29,5,3);if(id==='author'){P('#242631',-7,-33,15,30);P('#f1eadd',-10,-34,21,16);P('#e0bb9a',-6,-47,13,13);P('#252531',-7,-51,15,7);P('#272b2e',-5,-42,10,2);P('#383833',-10,-6,7,7);P('#383833',6,-6,7,7);}}
 else if(id==='wolf'){SPR.draw(ctx,'wolf_free','hurt',0,x,y,false,u,{k:.5});P('#bc4244',-5,-11,10,2);}
 else if(id==='rift_mer'){P('#56374f',-12,-38,24,38);P('#c4ab85',-8,-32,16,8);P('#594433',12,-36,20,36);for(let i=0;i<4;i++)P(['#82d8d8','#f5cc79','#be8ed3'][i%3],16,-30+i*6,10,4);}
 else if(id==='fairy'){P('#737c8f',-27,-8,54,8);P('#5ecadc',-24,-6,48,4);P('#9de5ef',-10,-14-(anim?Math.sin(p*Math.PI)*35:0),20,10);P('#dfc5e8',-2,-40+Math.sin(t*3)*3,5,9);P('#d2f7f5',-12,-42,9,8);P('#d2f7f5',4,-42,9,8);P('#3e4564',-8,-6,16,2);}
 else if(['notes','grave','saveghost'].includes(id)){P(id==='notes'?'#644e37':'#655d74',-20,-35,40,35);P('#b8b28f',-16,-29,32,21);for(let i=0;i<4;i++)P('#514755',-12,-24+i*4,24-i*3,1);if(id==='saveghost'){ctx.globalAlpha=o.deleted?Math.max(0,1-(o.done||0)):.6;P('#c2c5e6',-9,-62,18,22);P('#ddd7f6',-6,-71,12,12);}if(id==='grave'){P('#84956a',-22,-8,14,5);P('#aaa7a7',24,-37,2,35);} }
 else if(id==='horn'){P('#ba9657',-20,-14,28,9);P('#d4b26a',-26,-19,8,19);P('#b8483e',1,-9,7,19);}
 else if(id==='forge'){P('#635450',-25,-26,50,26);P('#191c24',-14,-20,28,20);for(let i=0;i<7;i++)P(i%2?'#f6b854':'#e77437',-12+i*4,-(8+Math.sin(t*9+i)*4),3,9);P('#b6b5bd',25,-33,11,7);P('#76573b',28,-26,3,25);}
 else if(id==='repair'){P('#866b53',-17,-28,34,28);P('#d6b991',-10,-48,20,20);P('#e2d4b3',-12,-35,24,10);P('#31374c',12,-32,18,12);if(anim)for(let i=0;i<4;i++)P('#c9dfdc',5+i*5,-29-i,3,1);}
 else if(id==='gamble'){P('#70513c',-30,-14,60,6);for(let i=0;i<3;i++)P('#b09064',-24+i*19+Math.sin(t*(5+a.g().st)+i)*(anim?5:0),-27,11,13);SPR.draw(ctx,'gob_thief',o.dance?'walk'+Math.floor(t*9)%4:'idle0',0,x+35*u,y,false,u*.8,{});}
 else if(id==='knight'){SPR.draw(ctx,'gob_paladin','hurt',0,x,y,false,u,{k:.7});P('#bdb7c3',18,-30,2,22);}
 else if(id==='deserter'){SPR.draw(ctx,'goblin','hurt',0,x,y,false,u,{k:.8});P('#6b4c35',-25,-44,2,44);P('#ad4744',-23,-43,19,12);}
 else if(id==='cheat'){for(let i=0;i<12;i++)P(i%2?'#6edca2':'#53ad90',-25+(i*7)%50,-35+(i*11)%28,3,3);ctx.fillStyle='#8affa0';ctx.font=`${7*u}px monospace`;ctx.fillText('CHEAT_0x7F',x-27*u,y-42*u);}
 else{P('#413c52',-20,-15,40,15);P('#a36de1',-6,-25,12,10);for(let i=0;i<5;i++)P('#9766c8',-20+i*9,-25-Math.sin(t*4+i)*8,3,3);}
 if(anim&&/^(gacha|glitch)/.test(anim.id)){const col=anim.id==='gacha_same'?'#f2d177':'#a6cafa';P(col,-5,-10+Math.sin(p*Math.PI)*20,10,10);}ctx.restore();}
 return {list,create,select,can,run,animate,tickEvent,stage,tick,draw,drawBuddy,fx,at};
})();
