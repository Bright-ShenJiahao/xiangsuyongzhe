// 像素勇者 · 数据表（武器、敌人、地图、升级）。
// 距离、速度都用「像素格」（sp）：勇者从头到脚约 40 格。世界坐标是地图像素，1 格 = K 个地图像素（见 battle.js）。
window.DATA = {
  // 起手兵器（备战页四选一，不锁定：之后技能书什么系都会出）。type：吃哪项属性的加成
  weapons: {
    gun: { name: '掌机', skill: '连发弹', start: 'g_fast', icon: 'bow', type: 'agi', hidden: false, desc: '操作掌机发射像素弹，连击召出复古游戏物件。', dmg: 1, cd: .7, range: 240 },
    common: { name: '百艺', skill: '震荡掌', start: 'u_palm', icon: 'sword', type: 'str', hidden: true, desc: '通用技能池，不作为正常起手兵器。', dmg: 6, cd: .9, range: 180 },
    sword: { name: '剑', skill: '新月斩', icon: 'sword', type: 'str', desc: '身前大扇面横扫，近身最稳。', cd: .8, dmg: 6, range: 52, arc: 1.35, sys: '剑' },
    spear: { name: '枪', skill: '疾风突刺', icon: 'spear', type: 'str', desc: '朝前方长直线突刺，穿透一整排。', cd: .9, dmg: 7, range: 82, width: 14, sys: '枪' },
    bow: { name: '弓', skill: '速射', icon: 'bow', type: 'agi', desc: '远程直线箭，射最近的敌人，能穿过一个。', cd: .55, dmg: 4, range: 153, pierce: 1, sys: '弓' },
    staff: { name: '法杖', skill: '火球术', icon: 'fire', type: 'int', desc: '砸向远处的敌群，落地炸开一圈。', cd: 1.5, dmg: 9, range: 135, boom: 30, sys: '法杖' },
  },
  /* 12/02 永久装备（皇宫兵器库直买，6 部位每防具部位含力量/敏捷/智力三流派分支，保留旧 id 兼容旧档） */
  gearSlots: { helm: '头盔', armor: '铠甲', belt: '腰带', boots: '鞋子', acc: '配饰' },
  gear: {
    helmP: { slot: 'helm', style: 'str', icon: 'helmP', tag: '头盔', g: '盔', names: ['皮盔', '铁盔', '精钢盔'], st: [{ pdef: 1, dmgStr: .03 }, { pdef: 2, dmgStr: .05 }, { pdef: 3, dmgStr: .07 }] },
    helmA: { slot: 'helm', style: 'agi', icon: 'helmA', tag: '头盔', g: '帽', names: ['猎帽', '游侠帽', '疾风兜帽'], st: [{ agi: 1, dmgAgi: .03 }, { agi: 2, dmgAgi: .05 }, { agi: 3, dmgAgi: .07 }] },
    helmM: { slot: 'helm', style: 'int', icon: 'helmM', tag: '头盔', g: '帽', names: ['布帽', '法帽', '贤者帽'], st: [{ mdef: 1, dmgInt: .03 }, { mdef: 2, dmgInt: .05 }, { mdef: 3, dmgInt: .07 }] },
    plate: { slot: 'armor', style: 'str', icon: 'plate', tag: '铠甲', g: '甲', img: 'art/ui2/heavy_armor.png', names: ['皮甲', '锁甲', '板甲'], st: [{ pdef: 2, hp: 10, dmgStr: .02 }, { pdef: 4, hp: 20, dmgStr: .04 }, { pdef: 6, hp: 32, dmgStr: .06 }] },
    leather: { slot: 'armor', style: 'agi', icon: 'leather', tag: '铠甲', g: '衣', names: ['轻皮衣', '影行衣', '幻影轻甲'], st: [{ agi: 1, hp: 8, dmgAgi: .02 }, { agi: 2, hp: 16, dmgAgi: .04 }, { agi: 3, hp: 26, dmgAgi: .06 }] },
    robe: { slot: 'armor', style: 'int', icon: 'robe', tag: '铠甲', g: '袍', names: ['布袍', '法袍', '星辉袍'], st: [{ mdef: 2, hp: 10, dmgInt: .02 }, { mdef: 4, hp: 20, dmgInt: .04 }, { mdef: 6, hp: 32, dmgInt: .06 }] },
    belt: { slot: 'belt', style: 'str', icon: 'belt', tag: '腰带', g: '带', names: ['皮带', '铁扣带', '金腰带'], st: [{ str: 1, hp: 10, dmgStr: .02 }, { str: 2, hp: 20, dmgStr: .04 }, { str: 3, hp: 32, dmgStr: .06 }] },
    beltA: { slot: 'belt', style: 'agi', icon: 'beltA', tag: '腰带', g: '带', names: ['轻革带', '疾步带', '追风腰带'], st: [{ agi: 1, hp: 8, dmgAgi: .02 }, { agi: 2, hp: 16, dmgAgi: .04 }, { agi: 3, hp: 26, dmgAgi: .06 }] },
    beltM: { slot: 'belt', style: 'int', icon: 'beltM', tag: '腰带', g: '带', names: ['织纹带', '秘法带', '星辰腰带'], st: [{ int: 1, hp: 8, dmgInt: .02 }, { int: 2, hp: 16, dmgInt: .04 }, { int: 3, hp: 26, dmgInt: .06 }] },
    bootsS: { slot: 'boots', style: 'str', icon: 'bootsS', tag: '鞋子', g: '靴', names: ['铁靴', '重战靴', '泰坦战靴'], st: [{ str: 1, pdef: 1, dmgStr: .02 }, { str: 2, pdef: 2, dmgStr: .04 }, { str: 3, pdef: 4, dmgStr: .06 }] },
    boots: { slot: 'boots', style: 'agi', icon: 'boots', tag: '鞋子', g: '靴', img: 'art/ui2/boots.png', names: ['皮靴', '疾行靴', '疾风靴'], st: [{ agi: 1, dmgAgi: .03 }, { agi: 2, dmgAgi: .05 }, { agi: 3, dmgAgi: .07 }] },
    bootsM: { slot: 'boots', style: 'int', icon: 'bootsM', tag: '鞋子', g: '履', names: ['布履', '魔纹靴', '星步靴'], st: [{ int: 1, mdef: 1, dmgInt: .02 }, { int: 2, mdef: 2, dmgInt: .04 }, { int: 3, mdef: 4, dmgInt: .06 }] },
    bracer: { slot: 'acc', style: 'str', icon: 'bracer', tag: '配饰', g: '腕', names: ['铁护腕', '战神护腕', '霸王护腕'], st: [{ str: 1, dmgStr: .03 }, { str: 2, dmgStr: .05 }, { str: 3, dmgStr: .07 }] },
    charmA: { slot: 'acc', style: 'agi', icon: 'charmA', tag: '配饰', g: '饰', names: ['羽饰', '鹰眼吊坠', '追影徽章'], st: [{ agi: 1, dmgAgi: .03 }, { agi: 2, dmgAgi: .05 }, { agi: 3, dmgAgi: .07 }] },
    ring: { slot: 'acc', style: 'int', icon: 'ring', tag: '配饰', g: '戒', names: ['铜戒', '银戒', '智者之戒'], st: [{ int: 1, dmgInt: .03 }, { int: 2, dmgInt: .05 }, { int: 3, dmgInt: .07 }] },
  },
  // 武器三阶：加成该武器系所有招式伤害
  weaponNames: { gun: ['旧掌机','改装掌机','终极掌机'], common: ['旅人手套','冒险手套','大师手套'], sword: ['铁剑', '精钢剑', '传说之剑'], spear: ['铁枪', '精钢枪', '传说之枪'], bow: ['木弓', '复合弓', '传说之弓'], staff: ['木杖', '秘银杖', '传说之杖'] },
  weaponDmg: [.08, .18, .30],
  // 附魔词条：[名字, [低, 中, 高阶石的数值], 钥匙]（百分比）
  affixes: [['暴击率', [2, 4, 7], 'crit'], ['暴击伤害', [8, 16, 28], 'critMul'], ['出手速度', [3, 6, 10], 'spd'], ['范围', [3, 6, 10], 'area'], ['对精英伤害', [4, 8, 14], 'elite']],
  stoneNames: ['', '低阶', '中阶', '高阶'],
  // 回塔顶自动结算的价格（水晶）
  sellWeapon: [1, 3, 8], sellGear: [1, 2, 4], sellStone: [0, 1, 2, 5], sellBook: [0, 1, 2, 4, 6],
  statLabel: { pdef: '物防', mdef: '魔防', hp: '生命', str: '力量', agi: '敏捷', int: '智力', con: '体魄', end: '耐力', dmgP: '物理招式伤害', dmgM: '法术招式伤害', dmgStr: '剑·枪伤害', dmgAgi: '弓·掌机伤害', dmgInt: '法杖·圣典·镰刀伤害' },
  // 属性：开局各 3 点，另有 5 点自由分配（备战页）
  attrs: [
    { id: 'str', name: '力量', desc: '剑、枪招式伤害 +6%、物防 +1、物理暴击伤害 +2% / 点' },
    { id: 'agi', name: '敏捷', desc: '弓、掌机招式伤害 +6% / 点，出手速度 +2%、物理暴击率 +1%、闪避 +0.5% / 点' },
    { id: 'int', name: '智力', desc: '法杖、圣典、镰刀招式伤害 +6%、技能范围 +2%、魔防 +1、魔法暴击率 +1%、魔法暴击伤害 +2% / 点' },
    { id: 'con', name: '体魄', desc: '生命 +10 / 点' },
    { id: 'end', name: '耐力', desc: '物防 +4、魔防 +4 / 点' },   // 11/21 用户加：耐力管两种防御
  ],
  attrBase: 3, attrFree: 5,
  itemTier: it => { const p = (it && it.price) || 0; return p <= 26 ? 1 : p <= 36 ? 2 : p <= 44 ? 3 : 4; },   /* 11/25 宝物分级：按价格 24-26 初阶 / 30-36 进阶 / 38-44 高阶 / 46 顶阶 */
  // 11/23 誓约印记：普通 8 + 身法 6。v = Lv1 数值，等级倍率 oathLv；同名合并升级，最高 Lv5
  oathLv: [1, 1.4, 1.7, 1.9, 2.0],
  oaths: {
    traveler: { name: '旅人步', ch: '旅', mv: 1, d: () => '普通翻滚；闪避 +1%' },
    xianfeng: { name: '先锋之誓', ch: '旗', v: .20, d: m => `每站开打头 10 秒，技能伤害 +${Math.round(20 * m)}%` },
    sanji: { name: '三击之誓', ch: '三', v: .40, d: m => `每放到第 3 招，这一招伤害 +${Math.round(40 * m)}%` },
    jingshou: { name: '静守之誓', ch: '盾', v: .25, d: m => `站着不动 0.6 秒后，下一招伤害 +${Math.round(25 * m)}%` },
    fanji: { name: '反击之誓', ch: '反', v: .20, d: m => `翻滚后的下一招：范围 +${Math.round(20 * m)}%，暴击率 +${Math.round(30 * m)}%` },
    tulong: { name: '屠龙之誓', ch: '龙', v: .12, d: m => `对精英和首领伤害 +${Math.round(12 * m)}%；打倒精英回复 ${Math.round(5 * m)}% 生命` },
    jifeng: { name: '疾风之誓', ch: '风', v: .08, d: m => `出手快 ${Math.round(8 * m)}%` },
    lianzhan: { name: '连斩之誓', ch: '连', v: .12, d: m => `连击到 30 后，6 秒内伤害 +${Math.round(12 * m)}%` },
    pozhu: { name: '破竹之誓', ch: '竹', v: .5, d: m => `每击杀15只，下一招前摇减少${Math.round(50 * m)}%` },
    youlong: { name: '疾风步', ch: '龙', mv: 1, d: m => `翻滚距离 +${Math.round(15 * m)}%；满格翻滚时把附近的铜钱吸过来` },
    canying: { name: '幻影步', ch: '影', mv: 1, d: m => `满格翻滚后 1 秒内：闪避 +${Math.round(15 * m)}%，下一次受击伤害 −${Math.round(20 * m)}%` },
    qingyu: { name: '羽落步', ch: '羽', mv: 1, d: m => `翻滚回格时间减少 ${Math.round(8 * m)}%；连续跑 2 秒后移速 +${Math.round(6 * m)}%` },
    erduan: { name: '二段滚', ch: '二', mv: 1, d: m => `翻滚 +1 次；三格全满时翻滚，带一层护盾挡下一次伤害` },
    zhendi: { name: '震地步', ch: '震', mv: 1, d: m => `满格翻滚：路上的怪被推开，落地让身边的怪僵直 ${(.2 * m).toFixed(2)} 秒（同一只 2 秒一次）` },
    jinghua: { name: '净化步', ch: '净', mv: 1, d: m => `满格翻滚：清掉方向颠倒、减速、持续掉血，并回复 ${Math.round(1 * m)}% 生命` },
    anying: { name: '流光步', ch: '暗', mv: 1, d: m => `怪出招前一刻翻滚：化成黑影 ${(.8 * m).toFixed(1)} 秒（无敌、穿怪、移速 +30%），慢动作 0.3 秒，原地留假身吸引怪 1.5 秒` },
  },
  // 开局宝物（备战页随机三选一，放进物品栏）。fx：生效的加成
  startItems: [
    { id: 'amulet', name: '护身符', icon: '🧿', desc: '生命上限 +20', fx: { hp: 20 }, price: 26 },
    { id: 'boots', name: '轻便靴', icon: '👢', desc: '移动速度 +10%', fx: { move: .1 }, price: 24 },
    { id: 'purse', name: '钱袋', icon: '💰', desc: '每站铜钱 +4；物件铜钱 +25%；每站首碎奖励', fx: { waveCoin: 4, propCoin: .25, firstBreak: 1 }, price: 24 },
    { id: 'whet', name: '磨刀石', icon: '🪨', desc: '所有伤害 +10%', fx: { dmg: .1 }, price: 26 },
    { id: 'magnet', name: '磁石', icon: '🧲', desc: '吸铜钱的范围变大，每站铜钱 +3', fx: { waveCoin: 3 }, price: 24 },
    { id: 'bento', name: '便当', icon: '🍱', desc: '每波开始回复 6% 生命', fx: { waveHeal: .06 }, price: 43 },
    { id: 'hourglass', name: '沙漏', icon: '⏳', desc: '出手速度 +8%', fx: { spd: .08 }, price: 46 },
    { id: 'clover', name: '四叶草', icon: '🍀', desc: '物理、魔法暴击率 +8%', fx: { crit: .08 }, price: 40 },
    { id: 'cloak', name: '斗篷', icon: '🧥', fx: { eva: .04 }, d: m => `闪避 +${Math.round(4 * m)}%（物理、魔法攻击都能躲）`, price: 34 },
    { id: 'blade_oil', name: '锋刃油', icon: '🗡️', fx: { critMulP: .2 }, d: m => `物理暴击伤害 +${Math.round(20 * m)}%`, price: 36 },
    { id: 'mana_lens', name: '法力透镜', icon: '🔮', fx: { manaLens: 1 }, d: () => '魔法暴击后，下一招魔法范围 +15%', price: 36 },
    // 11/23 新宝物（同名合并升级，倍率同誓约印记；fx 随等级涨，cost 固定）
    { id: 'curse_crown', name: '诅咒王冠', fx: { dmg: .15 }, cost: { take: .15 }, d: m => `所有伤害 +${Math.round(15 * m)}%<br><span class="bad">受到伤害 +15%</span>`, price: 42 },
    { id: 'berserk', name: '狂战士项链', fx: { low: .20 }, cost: { healMul: -.3 }, d: m => `生命低于 30% 时，伤害 +${Math.round(20 * m)}%<br><span class="bad">受到治疗 −30%</span>`, price: 38 },
    { id: 'glass_sword', name: '玻璃剑', fx: { dmg: .20 }, cost: { hpMul: -.2 }, d: m => `所有伤害 +${Math.round(20 * m)}%<br><span class="bad">生命上限 −20%</span>`, price: 44 },
    { id: 'heavy_armor', name: '铁壁护符', fx: { take: -.08 }, d: () => '受到伤害 −8%', price: 40 },
    { id: 'greed_bag', name: '贪婪钱袋', fx: { coinMul: .15 }, cost: { take: .15 }, d: m => `铜钱获得 +${Math.round(15 * m)}%<br><span class="bad">受到伤害 +15%</span>`, price: 36 },
    { id: 'guild', name: '商会徽章', fx: { shop: -.08 }, cost: { freeRoll: 1 }, d: m => `商店价格 −${Math.round(8 * m)}%；翻一翻货架第一次免费`, price: 34 },
    { id: 'piggy', name: '存钱罐', fx: { interest: .05, icap: 6 }, d: m => `每站结束按身上铜钱给 ${Math.round(5 * m)}% 利息（最多 ${Math.round(6 * m)}）`, price: 30 },
    { id: 'sheath', name: '剑鞘', w: 'sword', fx: { sspd_sword: .05 }, d: m => `剑系技能出手快 ${Math.round(5 * m)}%`, price: 24 },
    { id: 'sword_edge', name: '磨亮的剑刃', w: 'sword', fx: { sdmg_sword: .08, sarea_sword: .1 }, d: m => `剑系技能伤害 +${Math.round(8 * m)}%<br>剑系招式范围 +${Math.round(10 * m)}%`, price: 30 },
    { id: 'holy_shard', name: '圣剑碎片', w: 'sword', fx: { sdmg_sword: .15 }, d: m => `剑系技能伤害 +${Math.round(15 * m)}%`, price: 46 },
    { id: 'spear_tassel', name: '红枪缨', w: 'spear', fx: { sspd_spear: .05 }, d: m => `枪系技能出手快 ${Math.round(5 * m)}%`, price: 24 },
    { id: 'spear_head', name: '长枪头', w: 'spear', fx: { sdmg_spear: .08, sarea_spear: .15 }, d: m => `枪系技能伤害 +${Math.round(8 * m)}%<br>突刺距离 +${Math.round(15 * m)}%`, price: 30 },
    { id: 'dragon_shaft', name: '龙骑士枪柄', w: 'spear', fx: { sdmg_spear: .15 }, d: m => `枪系技能伤害 +${Math.round(15 * m)}%`, price: 46 },
    { id: 'finger_tab', name: '皮护指', w: 'bow', fx: { sspd_bow: .05 }, d: m => `弓系技能出手快 ${Math.round(5 * m)}%`, price: 24 },
    { id: 'quiver', name: '鹰羽箭袋', w: 'bow', fx: { sdmg_bow: .08, srng_bow: .15 }, d: m => `弓系技能伤害 +${Math.round(8 * m)}%<br>射程 +${Math.round(15 * m)}%`, price: 30 },
    { id: 'elf_string', name: '精灵弓弦', w: 'bow', fx: { sdmg_bow: .15 }, d: m => `弓系技能伤害 +${Math.round(15 * m)}%`, price: 46 },
    { id: 'prism', name: '水晶棱镜', w: 'staff', fx: { sspd_staff: .05 }, d: m => `法杖技能出手快 ${Math.round(5 * m)}%`, price: 24 },
    { id: 'mana_vial', name: '魔力药瓶', w: 'staff', fx: { sdmg_staff: .08, sarea_staff: .12 }, d: m => `法杖技能伤害 +${Math.round(8 * m)}%<br>爆炸范围 +${Math.round(12 * m)}%`, price: 30 },
    { id: 'sage_tome', name: '贤者法典', w: 'staff', fx: { sdmg_staff: .15 }, d: m => `法杖技能伤害 +${Math.round(15 * m)}%`, price: 46 },
  ],
  // 现实习惯（备战页随机抽 3 个选 1，也可以不选）：一好一坏，现实里的小毛病带进了游戏
  // 人物（11/22）：不锁兵器，只管长相 + 一个被动
  heroes: [
    { id: 'm', name: '阿远', title: '阿远', from: '中国', desc: '屏幕外的大学生，凌晨两点打游戏时被吸进卡带的「这一代」勇者。', quote: '……再打一局就睡。', pn: '欧皇附体', perk: '铜钱获得 +10%' },
    { id: 'f', name: '小凛', title: '小凛', from: '日本', desc: '剑道部高中生，在游戏厅摸了那台旧掌机，醒来就在森林里。', quote: '面——！……咦，这里不是道场？', pn: '剑道心得', perk: '技能冷却 −10%' },
    { id: 'e', name: '戈拉斯尔', title: '戈拉斯尔', from: '精灵王国', desc: '精灵王子。战死后魂魄被圣树留住，为父王和族人而战。', quote: '父王，这一次换我来守护森林。', pn: '林间行者', perk: '闪避 +8%' },   // 11/26 精灵王子（素材 art/heroE；先开放方便试玩，要锁就加 locked: true）
    { id: 'v', name: '塞琳娜', title: '吸血鬼公主', from: '吸血鬼城堡', desc: '吸血鬼公主。领主的女儿，反对父亲拿精灵亡魂当燃料，被关在钟楼顶层。', quote: '阳光？……我讨厌它，但我更讨厌被关着。', pn: '血族之吻', perk: '造成伤害的 3% 化为生命' },   // 11/28 吸血鬼公主（素材 art/heroV，全7武器）
    { id: 's', name: '莫尔德', title: '骷髅法师', from: '黑暗之地', desc: '骷髅法师。原是黑暗地牢游戏的最终首领，被烧录后失去魔力，投靠了勇者。', quote: '别误会。我只是……不想一个人待在黑暗里。', pn: '亡灵低语', perk: '击杀时 5% 概率召唤骷髅' },   // 11/28 骷髅法师（素材 art/heroS，全7武器）
    { id: 'r', name: 'K-07', title: '星铠机兵', from: '机巧遗迹', desc: '星铠机兵。科幻游戏里的古代机甲，数据损坏后只记得「保护操作员」。', quote: '指令确认：保护操作员。……你就是操作员。', pn: '星铠装甲', perk: '受到伤害 −6%' },
    { id: 'w', name: '艾琳', title: '银发魔女', from: '暮紫森林', desc: '银发魔女。四处旅行，寻找丢失的那页魔导书，对「烧录」知道得比谁都多。', quote: '这盘卡带的魔力……有人在动手脚。', pn: '魔女之眼', perk: '魔法暴击率 +6%' },
    { id: 'j', name: '雪音', title: '白衣巫女', from: '山间神社', desc: '白衣巫女。山间神社整座被烧录进来，悬在森林上空，她是唯一的守护者。', quote: '神社的结界还在，我就不会退。', pn: '神社结界', perk: '受到伤害时 10% 概率结界抵消' },
    { id: 'q', name: '沈卿月', title: '月冠宗少宗主', from: '月冠宗', desc: '月冠宗少宗主。闭关冲击金丹时宗门被烧录进卡带，认定这是一场劫，要在此界历劫飞升。', quote: '此界灵气稀薄……也罢，就当是一场历练。', pn: '月冠吐纳', perk: '出手速度 +6%' },
    { id: 'c', name: '米卡', title: '猫族寻宝客', from: '猫族商道', desc: '猫族寻宝客。觉得卡带的裂缝里藏着宝藏，偷偷跟着勇者走。', quote: '喵～裂缝的那边，一定有好东西！', pn: '暗巷身手', perk: '背后攻击伤害 +25%' },
    { id: 'k', name: '薇拉', title: '女骑士', from: '皇家骑士团', desc: '皇家骑士团女骑士。露米娜的贴身骑士，皇宫沦陷那晚唯一活下来的骑士。', quote: '骑士团只剩我一个了。……那就够了。', pn: '骑士之躯', perk: '生命上限 +10%' },   // 11/28 皇家骑士团女（素材 art/heroK，全7武器）
    { id: 'p', name: '露米娜', title: '公主', desc: '光之王国的公主，召唤勇者的人。', quote: '……谢谢你一直回来。', pn: '光之祝福', perk: '法杖伤害 +10%', locked: true },   // 11/22 先锁起来（素材都在）
  ],
  habits: [
    { id: 'chips', name: '爱吃薯片', good: '体魄 +1', bad: '力量 −1', line: '手上全是油，剑握不稳。', fx: { con: 1, str: -1 } },
    { id: 'night', name: '熬夜冠军', good: '敏捷 +1', bad: '体魄 −1', line: '反应快，但身体被掏空。', fx: { agi: 1, con: -1 } },
    { id: 'troll', name: '键盘侠', good: '智力 +1', bad: '体魄 −1', line: '嘴上功夫一流。', fx: { int: 1, con: -1 } },
    { id: 'gym', name: '健身卡从没用过', good: '力量 +1', bad: '敏捷 −1', line: '办卡那天练过一次。', fx: { str: 1, agi: -1 } },
    { id: 'takeout', name: '外卖达人', good: '铜钱 +50%', bad: '移速 −10%', line: '钱省下来了，人也胖了。', fx: { coinMul: .5, move: -.1 } },
    { id: 'pad', name: '手柄党', good: '出手速度 +10%', bad: '暴击率 −5%', line: '按键快，准头一般。', fx: { spd: .1, crit: -.05 } },
    { id: 'mouse', name: '键鼠党', good: '暴击率 +10%', bad: '移速 −5%', line: '瞄得准，走位一般。', fx: { crit: .1, move: -.05 } },
    { id: 'bed', name: '赖床专业户', good: '每波开始回复 10% 生命', bad: '每站第 1 波伤害 −20%', line: '起得慢，但睡得香。', fx: { waveHeal: .1, firstWave: -.2 } },
    { id: 'stingy', name: '抠门', good: '行商便宜 20%', bad: '刷新贵一倍', line: '能砍价，不舍得刷。', fx: { shop: -.2, reroll: 1 } },
    { id: 'choosy', name: '选择困难症', good: '修炼多一个选项', bad: '修炼不能刷新', line: '选项越多越纠结。', fx: { xiuOpt: 1, xiuReroll: -99 } },
    { id: 'gamer', name: '网瘾少年', good: '经验 +20%', bad: '生命上限 −10%', line: '越玩越会玩。', fx: { xp: .2, hpMul: -.1 } },
    { id: 'otaku', name: '宅', good: '每波铜钱 +4', bad: '移速 −8%', line: '不想动，钱自己过来。', fx: { waveCoin: 4, move: -.08 } },
  ],
  slotsMax: 5, slotsOpen: 3, bagSize: 16, gearSize: 5, oathSize: 4,
  // 技能书（11/21 第二批定稿，文档：剑 / 枪 / 弓 / 法杖的技能书）。
  // 出招：技能栏 1→2→3 严格轮流；每招 wu 前摇（能走，前摇中翻滚 = 这招作废）→ 出手 → rc 后摇（站定，翻滚可取消）。
  //   hold：占时型持续多久（这段时间不轮到下一招，能走，翻滚不取消）。没有各自冷却。
  // tier 品阶 1 初阶 2 中阶 3 高阶 4 宗师（第一章不出）；w = 勇者拿哪套武器的姿势；dt = 伤害类型 phys / magic；type = 吃哪项属性
  // l3 / l5 / l7 = 熟练度第 3 / 5 / 7 格的变化（说明用）
  skills: {
    g_fast: {"name": "连发弹", "brief": "连射9发数码弹，每发1伤，同目标最多9次，间隔0.05秒。", "rg": 240, "sys": "掌机", "w": "gun", "pose": "bow", "tier": 1, "icon": "fire", "reuseIcon": "bow", "type": "agi", "dt": "magic", "wu": 0.3, "rc": 0.4, "dmg": 1, "hitCap": 9, "tick": 0.05, "duration": 0.4, "poolV2": true, "desc": "连射9发数码弹，每发1伤，同目标最多9次，间隔0.05秒。", "tags": ["数码"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    g_spread: {"name": "扩散弹", "brief": "扇形8发，每发2伤，同目标最多3发。", "rg": 240, "sys": "掌机", "w": "gun", "pose": "bow", "tier": 1, "icon": "fire", "reuseIcon": "fan", "type": "agi", "dt": "magic", "wu": 0.3, "rc": 0.4, "dmg": 2, "hitCap": 3, "tick": 0, "duration": 0, "poolV2": true, "desc": "扇形8发，每发2伤，同目标最多3发。", "tags": ["数码"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    g_bomb: {"name": "十字炸弹", "brief": "走动时放3颗炸弹，1.5秒后十字火焰，每颗7伤，同目标最多2颗；连锁爆炸不触发命中效果。", "rg": 240, "sys": "掌机", "w": "gun", "pose": "bow", "tier": 1, "icon": "fire", "reuseIcon": "staff", "type": "agi", "dt": "magic", "wu": 0.3, "rc": 0.4, "dmg": 7, "hitCap": 2, "tick": 0.3, "duration": 2.1, "poolV2": true, "desc": "走动时放3颗炸弹，1.5秒后十字火焰，每颗7伤，同目标最多2颗；连锁爆炸不触发命中效果。", "tags": ["数码"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    g_head: {"name": "一击爆头", "brief": "锁精英贯穿长直线，基础16伤，必定暴击。", "rg": 240, "sys": "掌机", "w": "gun", "pose": "bow", "tier": 2, "icon": "fire", "reuseIcon": "pierce", "type": "agi", "dt": "magic", "wu": 0.4, "rc": 0.5, "dmg": 16, "hitCap": 1, "tick": 0, "duration": 0, "poolV2": true, "desc": "锁精英贯穿长直线，基础16伤，必定暴击。", "tags": ["数码"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    g_clear: {"name": "方块消除", "brief": "四道方块线各4伤，收尾6伤；同目标最多4道+1次收尾。", "rg": 240, "sys": "掌机", "w": "gun", "pose": "bow", "tier": 2, "icon": "fire", "reuseIcon": "thunder", "type": "agi", "dt": "magic", "wu": 0.4, "rc": 0.5, "dmg": 4, "hitCap": 4, "tick": 0.1, "duration": 0.3, "poolV2": true, "desc": "四道方块线各4伤，收尾6伤；同目标最多4道+1次收尾。", "tags": ["数码"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果", "finisherCap": 1},
    g_chomp: {"name": "吞吞怪", "brief": "汉堡造型召唤物沿直线往返3秒，吞噬普通怪并啃咬精英/首领，基础4伤。", "rg": 240, "sys": "掌机", "w": "gun", "pose": "bow", "tier": 2, "icon": "fire", "reuseIcon": "orbs", "type": "agi", "dt": "magic", "wu": 0.4, "rc": 0.5, "dmg": 4, "hitCap": 1, "tick": 0.05, "duration": 3, "poolV2": true, "desc": "汉堡造型召唤物沿直线往返3秒，最多吞5只普通怪，并释放咀嚼震波对精英/首领造成4伤。", "tags": ["数码"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    g_missile: {"name": "追踪导弹", "brief": "追踪导弹命中爆炸20伤，同目标1次。", "rg": 240, "sys": "掌机", "w": "gun", "pose": "bow", "tier": 3, "icon": "fire", "reuseIcon": "homing", "type": "agi", "dt": "magic", "wu": 0.6, "rc": 0.6, "dmg": 20, "hitCap": 1, "tick": 0, "duration": 0, "poolV2": true, "desc": "追踪导弹命中爆炸20伤，同目标1次。", "tags": ["数码"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    g_claw: {"name": "抓娃娃机", "brief": "半径80内抓起摔下，15伤+8伤，同目标各1次。", "rg": 240, "sys": "掌机", "w": "gun", "pose": "bow", "tier": 3, "icon": "fire", "reuseIcon": "rising", "type": "agi", "dt": "magic", "wu": 0.6, "rc": 0.6, "dmg": 15, "hitCap": 1, "tick": 0.4, "duration": 0.4, "poolV2": true, "desc": "半径80内抓起摔下，15伤+8伤，同目标各1次。", "tags": ["数码"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果", "finisherCap": 1},
    g_tank: {"name": "像素坦克", "brief": "移动坦克：碰撞4+炮弹6×3", "rg": 240, "sys": "掌机", "w": "gun", "pose": "bow", "tier": 3, "icon": "fire", "reuseIcon": "guard", "type": "agi", "dt": "magic", "wu": 0.6, "rc": 0.6, "dmg": 4, "hitCap": 1, "tick": 0.5, "duration": 3, "poolV2": true, "desc": "本体移动碰撞4伤，同目标每次释放1次；四向炮弹每发6伤，同目标最多3发；共享一次命中效果，单体基础上限22。", "tags": ["数码"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果", "shotDmg": 6, "bodyHits": 1, "shellHits": 3},
    g_ko: {"name": "K.O.", "brief": "巨字母落下26伤，同目标只命中1个字母。", "rg": 240, "sys": "掌机", "w": "gun", "pose": "bow", "tier": 4, "icon": "fire", "reuseIcon": "holysword", "type": "agi", "dt": "magic", "wu": 0.8, "rc": 0.8, "dmg": 26, "hitCap": 1, "tick": 0, "duration": 0, "poolV2": true, "desc": "巨字母落下26伤，同目标只命中1个字母。", "tags": ["数码"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    g_marble: {"name": "反弹弹珠", "brief": "两颗钢珠在玩家周围方框内反弹3秒，每次6伤，间隔0.5秒，同目标最多6次。", "rg": 240, "sys": "掌机", "w": "gun", "pose": "bow", "tier": 4, "icon": "fire", "reuseIcon": "cyclone", "type": "agi", "dt": "magic", "wu": 0.8, "rc": 0.8, "dmg": 6, "hitCap": 6, "tick": 0.5, "duration": 3, "poolV2": true, "desc": "两颗钢珠在玩家周围方框内反弹3秒，每次6伤，间隔0.5秒，同目标最多6次。", "tags": ["数码"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    u_palm: {"name": "震荡掌", "brief": "向前气浪穿透击退，6伤。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 2, "icon": "sword", "reuseIcon": "wave", "type": "str", "dt": "phys", "wu": 0.4, "rc": 0.5, "dmg": 6, "hitCap": 1, "tick": 0, "duration": 0, "poolV2": true, "desc": "向前气浪穿透击退，6伤。", "tags": ["斩"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    u_fist: {"name": "碎岩拳", "brief": "石拳沿直线顶飞，12伤。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 3, "icon": "sword", "reuseIcon": "rising", "type": "str", "dt": "phys", "wu": 0.6, "rc": 0.6, "dmg": 12, "hitCap": 1, "tick": 0, "duration": 0, "poolV2": true, "desc": "石拳沿直线顶飞，12伤。", "tags": ["斩"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    u_titan: {"name": "泰坦之拳", "brief": "天降巨石拳砸怪群，30伤。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 4, "icon": "sword", "reuseIcon": "holysword", "type": "str", "dt": "phys", "wu": 0.8, "rc": 0.8, "dmg": 30, "hitCap": 1, "tick": 0, "duration": 0, "poolV2": true, "desc": "天降巨石拳砸怪群，30伤。", "tags": ["斩"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    u_sweep: {"name": "扫腿", "brief": "原地扫腿6伤，摔倒0.6秒。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 2, "icon": "sword", "reuseIcon": "sweep", "type": "str", "dt": "phys", "wu": 0.4, "rc": 0.5, "dmg": 6, "hitCap": 1, "tick": 0, "duration": 0, "poolV2": true, "desc": "原地扫腿6伤，摔倒0.6秒。", "tags": ["斩"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    u_rift: {"name": "裂地踢", "brief": "直线地裂12伤，不位移。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 3, "icon": "sword", "reuseIcon": "leap", "type": "str", "dt": "phys", "wu": 0.6, "rc": 0.6, "dmg": 12, "hitCap": 1, "tick": 0, "duration": 0, "poolV2": true, "desc": "直线地裂12伤，不位移。", "tags": ["斩"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    u_stomp: {"name": "巨人践踏", "brief": "原地3圈冲击波，每圈8伤，间隔0.3秒。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 4, "icon": "sword", "reuseIcon": "whirl", "type": "str", "dt": "phys", "wu": 0.8, "rc": 0.8, "dmg": 8, "hitCap": 3, "tick": 0.3, "duration": 0.6, "poolV2": true, "desc": "原地3圈冲击波，每圈8伤，间隔0.3秒。", "tags": ["斩"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    u_knives: {"name": "飞刀", "brief": "三把飞刀，各3伤，同目标最多3次。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 2, "icon": "sword", "reuseIcon": "fan", "type": "agi", "dt": "phys", "wu": 0.4, "rc": 0.5, "dmg": 3, "hitCap": 3, "tick": 0, "duration": 0, "poolV2": true, "desc": "三把飞刀，各3伤，同目标最多3次。", "tags": ["射"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    u_ring: {"name": "刃环", "brief": "向四周放12道刃环，每道3伤，同目标最多3道。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 3, "icon": "sword", "reuseIcon": "whirl", "type": "agi", "dt": "phys", "wu": 0.6, "rc": 0.6, "dmg": 3, "hitCap": 3, "tick": 0, "duration": 0, "poolV2": true, "desc": "向四周放12道刃环，每道3伤，同目标最多3道。", "tags": ["射"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    u_daggers: {"name": "匕首之雨", "brief": "怪群上方落匕首2秒，每0.25秒3伤，同目标最多8跳。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 4, "icon": "sword", "reuseIcon": "rain", "type": "agi", "dt": "phys", "wu": 0.8, "rc": 0.8, "dmg": 3, "hitCap": 8, "tick": 0.25, "duration": 2, "poolV2": true, "desc": "怪群上方落匕首2秒，每0.25秒3伤，同目标最多8跳。", "tags": ["射"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    u_poison: {"name": "毒瓶", "brief": "毒雾3秒，每0.5秒2伤，同目标最多6跳；不暴击。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 2, "icon": "sword", "reuseIcon": "orbs", "type": "int", "dt": "magic", "wu": 0.4, "rc": 0.5, "dmg": 2, "hitCap": 6, "tick": 0.5, "duration": 3, "poolV2": true, "desc": "毒雾3秒，每0.5秒2伤，同目标最多6跳；不暴击。", "tags": ["毒"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    u_venom: {"name": "毒镖齐射", "brief": "扇形7镖，同目标最多1镖直伤3；中毒6跳各2，间隔0.5秒；移动每跳额外1伤，合计最多21。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 3, "icon": "sword", "reuseIcon": "homing", "type": "int", "dt": "magic", "wu": 0.6, "rc": 0.6, "dmg": 3, "hitCap": 1, "tick": 0.5, "duration": 3, "poolV2": true, "desc": "扇形7镖，同目标最多1镖直伤3；中毒6跳各2，间隔0.5秒；移动每跳额外1伤，合计最多21。", "tags": ["毒"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果", "tickDmg": 2, "poisonHits": 6},
    u_plague: {"name": "瘟疫之源", "brief": "一只怪4秒传毒，每0.5秒3伤，最多8跳；死后毒雾2秒4跳，传染同目标3秒一次。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 4, "icon": "sword", "reuseIcon": "abyss", "type": "int", "dt": "magic", "wu": 0.8, "rc": 0.8, "dmg": 3, "hitCap": 8, "tick": 0.5, "duration": 4, "poolV2": true, "desc": "一只怪4秒传毒，每0.5秒3伤，最多8跳；死后毒雾2秒4跳，传染同目标3秒一次。", "tags": ["毒"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果", "cloudHits": 4},
    u_bash: {"name": "盾击", "brief": "原地扇形冲击波6伤，击退并眩晕0.5秒。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 2, "icon": "sword", "reuseIcon": "sweep", "type": "str", "dt": "phys", "wu": 0.4, "rc": 0.5, "dmg": 6, "hitCap": 1, "tick": 0, "duration": 0, "poolV2": true, "desc": "原地扇形冲击波6伤，击退并眩晕0.5秒。", "tags": ["斩"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    u_wall: {"name": "盾墙", "brief": "正前方举盾推击6伤并击退，盾影持续1.5秒阻挡反弹投射物×2。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 3, "icon": "sword", "reuseIcon": "guard", "type": "str", "dt": "phys", "wu": 0.6, "rc": 0.6, "dmg": 6, "hitCap": 1, "tick": 0, "duration": 1.5, "poolV2": true, "desc": "正前方举盾释放冲击波造成6伤并击退，盾影持续1.5秒阻挡反弹投射物×2。", "tags": ["斩"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果"},
    u_bulwark: {"name": "壁垒震击", "brief": "巨盾砸地25伤并推开，碰撞时追加6伤，每目标各1次。", "rg": 180, "sys": "通用", "w": "common", "pose": "sword", "tier": 4, "icon": "sword", "reuseIcon": "flash", "type": "str", "dt": "phys", "wu": 0.8, "rc": 0.8, "dmg": 25, "hitCap": 1, "tick": 0.12, "duration": 0.12, "poolV2": true, "desc": "巨盾砸地25伤并推开，碰撞时追加6伤，每目标各1次。", "tags": ["斩"], "l3": "熟练度提升，保留同目标命中上限", "l5": "熟练度提升，保留共享命中计数", "l7": "满级，可用于转职；追加攻击不触发命中效果", "finisherCap": 1},
    // ---- 剑（力量，物理）----
    sword: { name: '新月斩', brief: '身前大扇面横扫', rg: 87, sys: '剑', w: 'sword', tier: 1, icon: 'sword', type: 'str', dt: 'phys', wu: .3, rc: .4, dmg: 6, desc: "向身前约135°扇形挥斩。", l3: "斩击半径 +25%，扇角 +20%", l5: '反手再补一刀', l7: '斩完飞出一道新月风刃' },
    whirl: { name: '风刃环', brief: '原地转一圈', rg: 70, sys: '剑', w: 'sword', tier: 1, icon: 'sword', type: 'str', dt: 'phys', wu: .35, rc: .45, dmg: 6, desc: '原地转一圈，打身边一整圈。', l3: '打中的怪减速', l5: '连转两圈', l7: '转完留下小旋风' },
    guard: { name: '守护之刃', brief: "单把飞剑绕身守护", rg: 90, sys: '剑', w: 'sword', tier: 1, icon: 'sword', type: 'str', dt: 'phys', wu: .5, rc: .3, dmg: 2, frame: 'big', desc: "召唤1把飞剑绕身，最多持续6秒，接触敌人6次后消失；再次释放替换旧飞剑。同一目标每次释放最多受击6次。", l5: '碰到的怪流血', l7: "飞剑耗尽或到时，向附近敌人飞出一剑" },
    wave: { name: '裂风刃', brief: "扇形三道新月风刃", rg: 220, sys: '剑', w: 'sword', tier: 2, icon: 'sword', type: 'str', dt: 'phys', wu: .3, rc: .5, dmg: 7, desc: "朝前方射出3道风刃，每道最多命中4名敌人；同一目标每次释放最多受击2次。", l5: "大幅提高每道风刃的穿透次数", l7: "飞出约一半时间后转向返回" },
    phantom: { name: '幻影斩击', brief: '风刃直线 + 留残影', rg: 130, sys: '剑', w: 'sword', tier: 2, icon: 'sword', type: 'str', dt: 'phys', wu: .35, rc: .5, dmg: 9, desc: '瞬间斩出一条直线，尽头留下残影转身斩一圈。', l3: "残影停留2秒，随后剑系出手可触发残影旋斩", l5: "直线斩击可使目标流血", l7: '两端各留一个残影' },
    flash: { name: '断罪一击', brief: '蓄力挥出大半圆', rg: 110, sys: '剑', w: 'sword', tier: 3, icon: 'sword', type: 'str', dt: 'phys', wu: .8, rc: .5, dmg: 20, crit: .3, charge: true, desc: '蓄力后向前砍出一个大半圆，暴击率 +30%。蓄力时翻滚就作废。', l3: '蓄力缩短到 0.5 秒', l5: '半圆扩大 +30%', l7: '挥剑后飞出巨大剑芒' },
    storm: { name: '剑刃风暴', brief: '持续旋转的剑刃风暴', rg: 87, sys: '剑', w: 'sword', tier: 3, icon: 'sword', type: 'str', dt: 'phys', wu: .4, rc: .4, hold: 2, dmg: 3, desc: '旋转 2 秒一路割过去，能走，翻滚不取消。', l3: '旋转时移速 +30%', l5: '持续 3 秒', l7: '结束时爆开一圈风刃' },
    holysword: { name: '圣剑审判', brief: '天降剑雨砸怪群', rg: 220, sys: '剑', w: 'sword', tier: 4, icon: 'sword', type: 'str', dt: 'phys', wu: 1, rc: .8, dmg: 12, frame: 'big', desc: "向敌群落下6把剑，随后落下1把巨剑；同一目标最多受击2次剑雨，巨剑独立结算1次。", l3: "剑雨增至9把" },

    huntingblade: { name: '猎杀之刃', brief: '飞剑锁精英刺击3次，破绽使末刺额外+12伤。', rg: 220, sys: '剑', w: 'sword', pose: 'sword', tier: 3, icon: 'sword', type: 'str', dt: 'phys', wu: .6, rc: .6, dmg: 6, desc: '飞剑锁精英刺击3次，破绽使末刺额外+12伤。' },
    sworddomain: { name: '剑刃领域', brief: "跟随剑域3秒，收尾放射12道剑芒", rg: 220, sys: '剑', w: 'sword', pose: 'sword', tier: 4, icon: 'sword', type: 'str', dt: 'phys', wu: .8, rc: .8, dmg: 4, desc: "领域跟随自身3秒，每0.25秒对圈内目标造成一次技能伤害，同一目标最多12次；结束放射12道基础7伤剑芒，与领域共享命中上限。", hold: 3, hitCap: 12, poolV2: true },
    // ---- 枪（力量，物理）----
    spear: { name: '疾风突刺', brief: '直线突刺穿透一排', rg: 130, sys: '枪', w: 'spear', tier: 1, icon: 'spear', type: 'str', dt: 'phys', wu: .25, rc: .45, dmg: 7, desc: '朝最近的敌人长直线突刺，穿透一排。', l3: '长度 +25%', l5: '连刺两下', l7: '枪芒继续往前飞' },
    sweep: { name: '裂阵横扫', brief: '横扫击晕', rg: 81, sys: '枪', w: 'spear', tier: 1, icon: 'spear', type: 'str', dt: 'phys', wu: .35, rc: .4, dmg: 5, desc: '枪杆横扫身前 160°，把怪击晕 0.3 秒。', l3: "横扫半径 +25%", l5: '眩晕加时到 0.6 秒', l7: '反手再扫回来' },
    javelin: { name: '穿刺投枪', brief: '投枪穿透并减速', rg: 240, sys: '枪', w: 'spear', tier: 1, icon: 'spear', type: 'str', dt: 'phys', wu: .4, rc: .4, dmg: 10, frame: 'big', desc: "投枪最多命中3名敌人，命中施加50%减速2秒；飞行结束留下枪影。", l3: "每支投枪最多命中5名敌人", l5: '钉地处炸开一圈', l7: '一次投 2 支' },
    hundred: { name: '扇影连刺', brief: '扇形六道枪影', rg: 130, sys: '枪', w: 'spear', tier: 2, icon: 'spear', type: 'str', dt: 'phys', wu: .2, rc: .4, dmg: 3, desc: "同时向身前约90°扇形刺出6道枪影，穿透沿线敌人；同一目标每次释放最多受击3次。" },
    rising: { name: '龙牙上挑', brief: '上挑浮空一排', rg: 116, sys: '枪', w: 'spear', tier: 2, icon: 'spear', type: 'str', dt: 'phys', wu: .3, rc: .45, dmg: 6, frame: 'big', desc: '向前上挑，前方一条宽直线的怪全部浮空 0.6 秒，落地再伤。', l3: '直线变长变宽 +25%', l5: '浮空的怪受伤 +30%', l7: '落地砸出冲击' },
    drill: { name: '螺旋贯穿', brief: '慢速钻头穿透', rg: 200, sys: '枪', w: 'spear', tier: 3, icon: 'spear', type: 'str', dt: 'phys', wu: .6, rc: .5, dmg: 3, desc: '刺出一道旋转枪芒缓慢向前，持续搅伤路上的怪。', l3: '枪芒变粗 +30%', l5: '两边的怪被吸向中线', l7: '走到尽头爆炸' },
    leap: { name: '雷龙坠击', brief: "向前跃进，落地震击并放射雷芒", rg: 220, sys: '枪', w: 'spear', pose: 'sword', tier: 4, icon: 'spear', type: 'str', dt: 'phys', wu: .8, rc: .8, dmg: 22, frame: 'big', desc: "沿移动方向跃进160格，无移动输入时沿朝向；获得至少0.5秒无敌，落地基础22伤并向四周放射8道基础4伤雷芒。", l7: "雷芒由8道增至12道", hitCap: 9, poolV2: true },
    dragon: { name: '龙魂之枪', brief: '苍龙盘旋撞怪', rg: 220, sys: '枪', w: 'spear', tier: 4, icon: 'spear', type: 'str', dt: 'phys', wu: 1, rc: .8, hold: 4, dmg: 5, frame: 'big', desc: "龙魂出现3秒，每0.5秒扑向敌群撕咬一次，同一目标最多命中6次。", l3: "龙魂命中半径由16增至22格", l7: "结束在敌群处追加重击，基础伤害为本技能的80%" },

    meteorjavelins: { name: '流星枪雨', brief: "敌群附近落下5支投枪", rg: 220, sys: '枪', w: 'spear', pose: 'sword', tier: 2, icon: 'spear', type: 'str', dt: 'phys', wu: .4, rc: .5, dmg: 4, desc: "在敌群附近落下5支投枪，每支造成技能伤害，同一目标最多命中2支。", hitCap: 2 },
    returningthrust: { name: '回马枪', brief: "前冲后回身刺击", rg: 220, sys: '枪', w: 'spear', pose: 'sword', tier: 2, icon: 'spear', type: 'str', dt: 'phys', wu: .4, rc: .5, dmg: 12, desc: "沿移动方向冲刺100格；无移动输入时朝最近敌人冲刺。0.2秒后从终点向后刺出70格枪芒，造成技能伤害。" },
    knightcharge: { name: '骑士冲锋', brief: '沿移动方向冲锋140格，撞击5伤并以18伤重刺；挂失衡。', rg: 220, sys: '枪', w: 'spear', pose: 'sword', tier: 3, icon: 'spear', type: 'str', dt: 'phys', wu: .6, rc: .6, dmg: 5, desc: '沿移动方向冲锋140格，撞击5伤并以18伤重刺；挂失衡。', hitCap: 1 },

    // ---- 弓（敏捷，物理）----
    bow: { name: '速射', brief: '射最近的怪', rg: 207, sys: '弓', w: 'bow', tier: 1, icon: 'bow', type: 'agi', dt: 'phys', wu: .2, rc: .35, dmg: 4, desc: '射最近的敌人，能穿过 1 只。出手最快。', l3: '穿透 +1', l5: '一次射 2 支', l7: "首次有效命中后向后分裂3支半伤小箭" },
    fan: { name: '扇射', brief: '扇形射 5 箭', rg: 108, sys: '弓', w: 'bow', tier: 1, icon: 'bow', type: 'agi', dt: 'phys', wu: .3, rc: .4, dmg: 5, desc: '朝前方扇形射出5支短程箭；同一目标每次释放最多命中2箭，追加一轮也共享此上限。', l3: '7 支', l5: '击退', l7: '0.3 秒后再补一轮' },
    homing: { name: '精灵追踪箭', brief: '追踪羽箭会弹射', rg: 234, sys: '弓', w: 'bow', tier: 1, icon: 'bow', type: 'agi', dt: 'phys', wu: .3, rc: .4, dmg: 4, desc: "射出3支追踪羽箭，命中后可寻找附近其他敌人弹射；每次弹射后伤害降为前一跳的60%。", l3: '5 支', l5: '命中减速', l7: '弹 2 次' },
    rain: { name: '箭雨', brief: '怪最密处落箭雨', rg: 216, sys: '弓', w: 'bow', tier: 2, icon: 'bow', type: 'agi', dt: 'phys', wu: .45, rc: .45, dmg: 3, frame: 'big', desc: '朝天一箭，0.6 秒后在怪最密处落下箭雨 1.5 秒。', l3: '范围 +25%', l5: '持续 2.5 秒且减速', l7: '同时落两片' },
    barrage: { name: '连射', brief: '连射精英和首领', rg: 216, sys: '弓', w: 'bow', tier: 2, icon: 'bow', type: 'agi', dt: 'phys', wu: .4, rc: .5, dmg: 4, desc: '锁定一只（优先精英），0.8 秒连射 5 箭。', l3: '7 箭', l5: "每次释放首次命中目标时施加易伤", l7: "最后一箭改为高速直线穿透重箭" },
    pierce: { name: '穿甲重矢', brief: '蓄力贯穿一条线', rg: 234, sys: '弓', w: 'bow', tier: 3, icon: 'bow', type: 'agi', dt: 'phys', wu: .7, rc: .5, dmg: 22, charge: true, desc: "蓄力后射出长距离穿透巨箭，飞行约540格，击退沿途敌人。", l3: '蓄力缩短到 0.45 秒', l5: '箭变粗 +50%', l7: '沿途接连爆炸' },
    cyclone: { name: '旋风箭', brief: '慢速龙卷风', rg: 180, sys: '弓', w: 'bow', tier: 3, icon: 'bow', type: 'agi', dt: 'phys', wu: .5, rc: .5, dmg: 2, desc: '射出缓慢的旋风箭，把沿途的怪卷着往前带。', l3: '旋风变大', l5: '尽头炸开', l7: '同时两道' },
    starfall: { name: '星陨之弓', brief: '流星群砸怪', rg: 234, sys: '弓', w: 'bow', tier: 4, icon: 'bow', type: 'agi', dt: 'phys', wu: 1, rc: .8, hold: 3, dmg: 10, frame: 'big', desc: '光箭化作流星群，3 秒内砸向怪群。', l3: "落星间隔由0.2秒缩短为0.13秒", l5: '落点留火坑', l7: '最后落下巨大陨星' },

    falcondive: { name: '猎鹰', brief: "猎鹰分3次俯冲标记目标", rg: 220, sys: '弓', w: 'bow', pose: 'bow', tier: 2, icon: 'bow', type: 'agi', dt: 'phys', wu: .4, rc: .5, dmg: 4, desc: "每隔0.5秒选择一名尚未选中的近处敌人，最多俯冲3次；每次仅命中选中的目标并施加猎物标记。" },
    moonshower: { name: '月华流星', brief: '月亮跟随3秒，每0.5秒落月光箭，最后3支齐落。', rg: 220, sys: '弓', w: 'bow', pose: 'bow', tier: 4, icon: 'bow', type: 'agi', dt: 'phys', wu: .8, rc: .8, dmg: 4, desc: "月亮跟随3秒，每0.5秒向敌群落下月光箭（小范围爆炸）；最后3支齐落并结算一次3倍伤害。同一目标每次释放合计最多受击6次。", hold: 3, hitCap: 6, poolV2: true },
    // ---- 法杖（智力，法术）----
    staff: { name: '火球术', brief: '火球落地爆炸', rg: 198, sys: '法杖', w: 'staff', tier: 1, icon: 'fire', type: 'int', dt: 'magic', wu: .4, rc: .4, dmg: 9, desc: '砸向怪最密处爆炸，点燃。', l3: '爆炸范围 +25%', l5: '留下火海 2 秒', l7: '一次砸 2 颗' },
    nova: { name: '霜冻新星', brief: '身边炸开寒气', rg: 52, sys: '法杖', w: 'staff', tier: 1, icon: 'nova', type: 'int', dt: 'magic', wu: .3, rc: .45, dmg: 8, frame: 'big', desc: '以自己为中心炸开寒气，叠 1 层缓滞（叠满 4 层冻结）。', l3: '范围 +25%', l5: '一次叠 2 层', l7: '飞出 8 根冰刺' },
    chain: { name: '闪电链', brief: '闪电链弹射', rg: 180, sys: '法杖', w: 'staff', tier: 1, icon: 'fire', type: 'int', dt: 'magic', wu: .3, rc: .4, dmg: 6, desc: "命中最近敌人后继续寻找附近目标，最多再弹3名；每跳伤害衰减15%，对缓滞目标每层额外 +15%。", l3: '弹 5 只', l5: '弹跳不衰减', l7: '同时两道' },
    pillar: { name: '天降光柱', brief: '圣光柱砸目标', rg: 216, sys: '法杖', w: 'staff', tier: 2, icon: 'fire', type: 'int', dt: 'magic', wu: .4, rc: .4, dmg: 12, desc: '0.5 秒后在怪脚下降下光柱。', l3: '同时 2 道', l5: "落点留下1.5秒圣光区，持续造成30%技能伤害" },
    orbs: { name: '暗影黑雾', brief: '怪堆里放黑雾', rg: 198, sys: '法杖', w: 'staff', tier: 2, icon: 'nova', type: 'int', dt: 'magic', wu: .3, rc: .3, dmg: 4, desc: "在敌群处放置黑雾5秒，最多同时2团；雾内每0.5秒造成魔法伤害，首次有效命中施加30%减速。", l3: '黑雾变大 +25%', l5: '雾里的怪被诅咒', l7: '雾散时炸开' },
    thunder: { name: '雷霆之怒', brief: '连劈 4 道落雷', rg: 216, sys: '法杖', w: 'staff', tier: 3, icon: 'fire', type: 'int', dt: 'magic', wu: .6, rc: .5, dmg: 6, frame: 'big', desc: "在敌群附近依次落下最多4道雷；同一目标最多受击4次。对缓滞目标，每次释放的首次有效雷击伤害 +30%。", l5: "落雷处留下1.5秒雷区，与落雷共享命中上限", l7: '最后一道巨大天雷' },
    blizzard: { name: '暴风雪', brief: '跟着走的暴风雪', rg: 80, sys: '法杖', w: 'staff', tier: 3, icon: 'nova', type: 'int', dt: 'magic', wu: .4, rc: .4, hold: 2.5, dmg: 4, frame: 'big', desc: '2.5 秒内周围不断落下冰锥叠缓滞，跟着你走。', l3: '范围 +25%', l5: '持续 3.5 秒', l7: '结束时冻住的怪碎裂' },
    abyss: { name: '深渊之门', brief: '深渊之门吸怪', rg: 216, sys: '法杖', w: 'staff', tier: 4, icon: 'nova', type: 'int', dt: 'magic', wu: 1, rc: .8, hold: 4, dmg: 6, frame: 'big', desc: '打开深渊之门 4 秒，吸怪并用触手抽打。', l3: '吸引范围 +30%', l5: '周围的怪被诅咒', l7: '关门大爆炸' },

    magicmissiles: { name: '魔法飞弹', brief: '连续发射4枚2伤魔弹，同目标最多4次。', rg: 220, sys: '法杖', w: 'staff', pose: 'staff', tier: 1, icon: 'fire', type: 'int', dt: 'magic', wu: .3, rc: .4, dmg: 2, desc: '连续发射4枚2伤魔弹，同目标最多4次。', hitCap: 4 },
    fireburst: { name: '炎爆术', brief: "预告后在敌群处炎爆", rg: 220, sys: '法杖', w: 'staff', pose: 'staff', tier: 2, icon: 'fire', type: 'int', dt: 'magic', wu: .6, rc: .3, dmg: 18, desc: "出手后再预告0.6秒，在落点引发半径36格的炎爆，造成技能伤害并点燃。" },
    icewall: { name: '冰川之墙', brief: '冰墙叠缓滞，结束碎裂', rg: 220, sys: '法杖', w: 'staff', pose: 'staff', tier: 2, icon: 'nova', type: 'int', dt: 'magic', wu: .4, rc: .5, dmg: 8, desc: "前方冰墙持续2秒；首次有效命中叠1层缓滞，结束碎裂造成基础8伤。两阶段共享同目标1次命中上限。", hold: 2, hitCap: 1 },
    balllightning: { name: '球状闪电', brief: '电网持续2秒，每0.25秒造成2伤。', rg: 220, sys: '法杖', w: 'staff', pose: 'staff', tier: 2, icon: 'fire', type: 'int', dt: 'magic', wu: .4, rc: .5, dmg: 2, desc: '电网持续2秒，每0.25秒造成2伤。', hold: 2, hitCap: 8 },
    arcaneorb: { name: '奥术光球', brief: '奥术球持续1.8秒，每0.3秒造成3伤。', rg: 220, sys: '法杖', w: 'staff', pose: 'staff', tier: 2, icon: 'nova', type: 'int', dt: 'magic', wu: .4, rc: .5, dmg: 3, desc: "奥术球在目标落点附近随机闪现，持续1.8秒，每0.3秒对光球附近造成技能伤害，同一目标最多6次。", hold: 1.8, hitCap: 6 },
    firestorm: { name: '烈焰风暴', brief: '向敌群吹出4段火浪，每段6伤。', rg: 220, sys: '法杖', w: 'staff', pose: 'staff', tier: 3, icon: 'fire', type: 'int', dt: 'magic', wu: .6, rc: .6, dmg: 6, desc: '向敌群吹出4段火浪，每段6伤。', hitCap: 4 },
    gravitywell: { name: '重力漩涡', brief: '引力漩涡持续吸引并伤害敌人', rg: 220, sys: '法杖', w: 'staff', pose: 'staff', tier: 3, icon: 'nova', type: 'int', dt: 'magic', wu: .6, rc: .6, dmg: 3, desc: "漩涡持续2秒，每0.25秒吸引附近敌人并造成技能伤害；结束追加基础12伤，与持续伤害共享同目标8次命中上限。", hold: 2, hitCap: 8 },
    mirrorbarrage: { name: '镜影弹幕', brief: '三道镜影弹幕，结束爆发', rg: 220, sys: '法杖', w: 'staff', pose: 'staff', tier: 4, icon: 'nova', type: 'int', dt: 'magic', wu: .8, rc: .8, dmg: 2, desc: "三道镜影随自身持续3秒，每0.25秒发射3枚魔弹，约36发；结束在敌群处结算一次基础18伤爆发，与弹幕共享同目标36次命中上限。", hold: 3, hitCap: 36, finisherCap: 3, poolV2: true },
  },
  prof: [8, 20, 36, 56, 80, 110, 150],   // 熟练度：每格要的累计出手次数（7 格）
  tierName: ['', '初阶', '中阶', '高阶', '宗师'], tierPrice: [0, 22, 34, 52, 80],
  // 第一章：8 站 + 首领站，每站 3 波，限时（11/21 定稿，照 Codex 表，数量再 ×countMul，前两站时间更短）
  // G / K / A = 哥布林 / 刀手 / 弓手数量；ex = 额外的精英或小头目；hp = 这一站的血量倍率
  // 11/22 用户定：第一章 9 站把哥布林全家用完（异世界幸存者的 20 种），每站加新怪；下一章换别的怪。
  // 字母 → 兵种：G 哥布林 K 刀手 A 弓手 S 小哥布林 W 野狼 D 盾兵 T 投石兵 B 炸弹兵 H 幽灵 R 狼骑兵 P 野猪骑兵 M 法师 O 岩石哥布林（数量再 ×countMul）
  // ex = 额外的精英 / 小头目；hp = 这一站的血量倍率
  codes: { G: 'goblin', K: 'gob_blade', A: 'gob_archer', S: 'gob_kid', W: 'wolf_free', D: 'gob_shield', T: 'gob_thrower', B: 'gob_bomb', H: 'gob_ghost', R: 'gob_wolf', P: 'gob_boar', M: 'gob_mage', O: 'gob_rock', U: 'gob_shaman', V: 'gob_drum', N: 'gob_necro', Q: 'gob_troll', J: 'gob_giant', E: 'gob_hero', C: 'gob_horn' },
  /* 12/02 难度恢复：去掉每波同屏上限（回到全局 78 / 弓手 18），分批间隔从 9–15 秒缩到 3–4 秒 */
  stations: [
    { hp: 1.00, name: '精灵森林', waves: [
      { G: 6, K: 1, S: 3, batches: 3, interval: 3 },
      { G: 6, K: 1, S: 3, batches: 3, interval: 3, ex: [['elite', 'gob_archer']] },
      { G: 4, S: 2, T: 3, batches: 3, interval: 3 },
      { G: 4, S: 2, T: 2, batches: 2, interval: 4, ex: [['mini', 'gob_captain']] }
    ] },
    { hp: 1.06, name: '焦土前哨', waves: [
      { G: 7, K: 3, S: 3, batches: 3, interval: 3 },
      { G: 5, K: 2, S: 2, B: 4, batches: 3, interval: 3, ex: [['elite', 'gob_bomb']] },
      { G: 5, K: 2, S: 2, T: 3, A: 2, batches: 3, interval: 3 },
      { G: 5, K: 2, S: 2, B: 3, A: 2, batches: 2, interval: 4, ex: [['elite', 'gob_shield']] }
    ] },
    { hp: 1.15, name: '林中兵营', waves: [
      { G: 7, K: 3, S: 1, D: 3, A: 2, batches: 3, interval: 3 },
      { G: 10, K: 4, S: 1, V: 1, batches: 3, interval: 3, ex: [['elite', 'gob_drum']] },
      { G: 5, K: 2, D: 3, V: 1, B: 3, T: 3, C: 1, batches: 3, interval: 3 },
      { G: 7, K: 3, S: 1, D: 2, V: 1, A: 2, batches: 2, interval: 4, ex: [['mini', 'gob_chief']] }
    ] },
    { hp: 1.25, name: '精灵猎场', waves: [
      { G: 5, K: 2, W: 10, A: 2, batches: 3, interval: 3 },
      { G: 4, K: 2, W: 10, R: 3, batches: 3, interval: 3, ex: [['elite', 'wolf_free']] },
      { G: 4, K: 2, W: 4, R: 3, A: 3, T: 3, batches: 3, interval: 3 },
      { G: 4, K: 2, W: 10, A: 3, batches: 2, interval: 4, ex: [['elite', 'gob_wolf'], ['elite', 'gob_wolf']] }
    ] },
    { hp: 1.40, name: '村口广场', waves: [
      { G: 9, K: 4, O: 2, U: 3, A: 2, batches: 3, interval: 3 },
      { G: 8, K: 4, U: 3, B: 4, T: 2, batches: 3, interval: 3, ex: [['elite', 'gob_rock']] },
      { G: 7, K: 3, P: 3, U: 2, V: 2, A: 2, T: 2, batches: 3, interval: 3 },
      { G: 10, K: 5, O: 2, U: 2, A: 3, batches: 2, interval: 4, ex: [['elite', 'gob_boar']] }
    ] },
    { hp: 1.55, name: '精灵圣树', waves: [
      { G: 7, K: 3, H: 7, D: 3, A: 2, M: 1, batches: 3, interval: 3 },
      { G: 9, K: 5, H: 7, M: 2, batches: 3, interval: 3, ex: [['mini', 'gob_paladin']] },
      { G: 7, K: 3, H: 6, R: 3, U: 2, A: 1, batches: 3, interval: 3 },
      { G: 9, K: 5, H: 5, D: 2, M: 2, batches: 2, interval: 4, ex: [['boss', 'gob_king']] }
    ] },
    { hp: 1.75, name: '圣树祭坛', waves: [
      { G: 6, K: 3, N: 3, D: 3, H: 5, A: 2, batches: 3, interval: 3 },
      { G: 8, K: 4, N: 2, V: 2, B: 4, A: 3, batches: 3, interval: 3, ex: [['elite', 'gob_necro']] },
      { G: 7, K: 3, Q: 2, U: 2, M: 3, P: 2, T: 3, batches: 3, interval: 3 },
      { G: 11, K: 5, N: 2, U: 2, H: 3, A: 2, batches: 2, interval: 4, ex: [['elite', 'gob_troll']] }
    ] },
    { hp: 1.95, name: '皇宫外围', waves: [
      { G: 8, K: 4, E: 4, D: 4, A: 2, M: 2, batches: 3, interval: 3 },
      { G: 9, K: 5, E: 3, V: 2, B: 4, A: 2, batches: 3, interval: 3, ex: [['elite', 'gob_mage']] },
      { G: 9, K: 5, J: 2, O: 2, M: 3, U: 2, R: 3, batches: 3, interval: 3 },
      { G: 12, K: 6, E: 2, A: 2, M: 2, batches: 2, interval: 4, ex: [['mini', 'gob_giant'], ['mini', 'gob_hero']] }
    ] },
    { hp: 2.10, name: '皇宫大殿', boss: true, waves: [
      { G: 7, K: 4, E: 4, D: 4, A: 2, M: 2, batches: 3, interval: 3 },
      { G: 7, K: 3, N: 2, H: 6, R: 3, A: 2, batches: 3, interval: 3, ex: [['elite', 'gob_shaman']] },
      { G: 7, S: 11, batches: 2, interval: 4, breather: true },
      { boss: 'gob_emperor' }
    ] },
  ],
  // 11/22 站点卡（月圆之夜式）：每站打完 3 张。第 1 张战斗，第 2 张（第 2 站起）一半是精英，第 3 张是不打仗的卡（每章最多选 restMax 次，用完变战斗）
  restMax: 3,
  rests: [
    { k: 'chest', name: '宝箱', icon: 'chest', desc: '路边一个没上锁的宝箱。三本书选一本。', btn: '打开' },
    { k: 'fire', name: '篝火', icon: 'meat', desc: '噼啪作响的篝火，站在旁边歇一会儿。回复 50% 生命，再随机得到：磨刀 / 冥想 / 守夜之一。', btn: '休息' },
    { k: 'event', name: '奇遇', icon: 'clover', desc: '前面好像有什么……', btn: '查看' },
  ],
  // 事件：二选一。fx 由 battle.js doEvent 执行，返回结果文字
  // 11/23 奇遇（在战场右边摆场景，地上踏板选）：pl = [踏板文字, fx, 条件]。merchant = 走近开店
  events: [],

  // 11/22 卡带世界地图（art/ui2/map.webp 上的位置，按图宽高的比例）：打完一章在这里选下一章。只有第一章能玩，其余锁着
  // 11/22 世界势力（铃兰之剑式）：每章一块领地，地图上叠颜色 + 旗帜 + 关系。x/y 是 art/ui2/map.webp 上的比例位置，rx/ry 是领地染色范围
  chapters: [
    { id: 1, name: '精灵森林', title: '精灵森林·哥布林杀手', intro: '烧录之后，它们从裂缝里涌出，砍倒圣树，盖起兵营。精灵的古树林，被哥布林占领，精灵族人被屠戮殆尽。', land: '西部森林', c: '#9ccf3a', sym: '牙', rel: '敌对', x: .2, y: .42, rx: .14, ry: .2, boss: '哥布林皇帝', open: true },
    { id: 4, name: '暗夜精灵', land: '幽林', c: '#3fae8a', sym: '月', rel: '中立', x: .44, y: .27, rx: .11, ry: .14, boss: '暗夜女祭司' },
    { id: 3, name: '矮人废坑', land: '北方雪山', c: '#d0703a', sym: '镐', rel: '敌对', x: .28, y: .12, rx: .13, ry: .12, boss: '失控熔炉魔像' },
    { id: 2, name: '吸血鬼古堡', land: '东部古堡', c: '#c8283a', sym: '血', rel: '敌对', x: .82, y: .32, rx: .12, ry: .2, boss: '吸血鬼领主' },
    { id: 5, name: '魔导国', land: '南方塔城', c: '#5a7cff', sym: '星', rel: '中立', x: .5, y: .66, rx: .15, ry: .17, boss: '大魔导师' },
    { id: 6, name: '黑暗之地', land: '东南焦土', c: '#a040e0', sym: '冥', rel: '敌对', x: .79, y: .76, rx: .14, ry: .17, boss: '???' },
  ],
  capital: { name: '王都', c: '#ffe07a', sym: '冠', rel: '信赖', x: .59, y: .33 },   // 公主露米娜在这，不打仗
  waveT: 30,
  // 11/22 一站 = 一场连续战斗：3 段不停顿（段落时间如下，越往后越长），第 3 段打完才结算。第 1 站第 3 段前公主出现（三选一）
  phaseT: [[30, 32, 32, 34], [30, 32, 32, 36], [30, 32, 34, 38], [30, 34, 34, 38], [32, 34, 34, 38], [32, 36, 32, 42], [32, 36, 34, 40], [34, 36, 36, 44], [34, 36, 28, 0]],
  countMul: 2.5,   /* 12/02 9 站重做时被改成 1；用户定为旧版密度的 70% 左右 */
  // 精英 / 小头目：血、伤害、体型倍率（群侠四档）
  tiers: { elite: { hp: 2.5, dmg: 1.25, size: 1.15, name: '精英' }, mini: { hp: 7, dmg: 1.5, size: 1.35, reach: 1.2, wind: .1, name: '小头目' } },
  caps: { normal: 78, archer: 18 },   // 11/22 跟着数量加      // archer = 远程怪合计      // 场上同时最多多少只
  // 经济（起始值，Codex）
  econ: { startCoin: 18, waveCoin: [10, 2], perKills: 3, elite: 5, mini: 8, clear: 0, waveHeal: 4,
    waveXp: 8, xpPerKills: 4, xpElite: 3, xpMini: 5, xpClear: 0, xpMul: 1.3, maxLv: 12 },
  // 行商：书价、开格价、刷新价（每站涨 7%）；出售拿基价的 35%
  price: { book: 22, slot4: 60, slot5: 120, slot4At: 2, slot5At: 5, stUp: .07, sell: .35, refresh: [4, 2, 3], refreshMax: 4, itemLimit: 2 },
  // 修炼（照三国终章）：每升一级攒一次，三选一，品阶 普通/精良/稀有/绝世，每次机会可刷新 2 次
  rarity: [{ name: '普通', col: '#e8e0d0', add: 1, p: .55 }, { name: '精良', col: '#6fb8ff', add: 2, p: .3 }, { name: '稀有', col: '#c58cff', add: 3, p: .12 }, { name: '绝世', col: '#ffb347', add: 3, extra: 2, p: .03 }],
  consumables: [{ id: 'meat', name: '烤肉', icon: '🍖', desc: '回复 40% 生命', heal: .4 }],
  // 敌人：用《异世界幸存者》的哥布林（art/goblin/），像素和勇者一样粗细
  enemies: {
    // 怪物属性（11/21）：hp 生命、dmg 攻击、dtype 攻击类型（phys 物理 / magic 法术）、pdef 物防、mdef 魔防（和勇者同一公式：受伤 × 100/(100+防御)，最多减 60%）。
    // 精英 / 小头目 / 首领另有控制抗性（硬控时间减半 / 免疫）。
    // reach = 走到多近开始抬手；arc / r = 劈砍扇面角度和半径；cool = 招后间隔；dtype = 伤害类型（物理 / 魔法）
    goblin: { name: '哥布林', pdef: 5, mdef: 0, hp: 6, spd: 45, reach: 48, arc: 60, r: 48, dmg: 6, wind: .43, cool: 1.35, dtype: 'phys' },
    gob_captain: { name: '刀疤队长', pdef: 15, mdef: 5, hp: 9, spd: 55, reach: 64, arc: 110, r: 61, dmg: 8, wind: .52, cool: 1.65, dtype: 'phys', spr: 'gob_captain' },   /* 12/03 第 1 站专属小头目（原借用刀手） */
    gob_blade: { name: '哥布林刀手', pdef: 15, mdef: 5, hp: 9, spd: 55, reach: 64, arc: 110, r: 61, dmg: 8, wind: .52, cool: 1.65, dtype: 'phys' },
    gob_archer: { name: '哥布林弓手', pdef: 0, mdef: 10, hp: 5, spd: 38, reach: 220, keep: [115, 155], dmg: 5, wind: .7, cool: 1.9, arrow: 105, ranged: true, dtype: 'phys' },
    // 11/22 哥布林全家（异世界幸存者的图）。nw = 走路帧数；k = 体型系数（别比王大）；res = 体质：iron 铁甲（物理减半）/ spirit 灵体（物理减半、法术 +25%）/ magic 魔抗（法术减半）
    // 特殊行为：shield 正面挡几下（之后换成没盾的帧）/ bomb 自爆半径 / charge 冲锋距离 / ghost 穿过别的怪 / aura heal 回血 · drum 加速 / summon 召唤 / ai boss 用首领的招式
    gob_kid: { name: '小哥布林', pdef: 0, mdef: 0, hp: 3, spd: 71, reach: 20, arc: 60, r: 30, dmg: 3, wind: .35, cool: 1.1, dtype: 'phys', nw: 4 },
    wolf_free: { name: '野狼', pdef: 0, mdef: 0, hp: 6, spd: 72, reach: 69, arc: 70, r: 66, dmg: 5, wind: .3, cool: 1.2, dtype: 'phys', nw: 4 },
    gob_shield: { name: '哥布林盾兵', pdef: 10, mdef: 5, hp: 12, spd: 36, reach: 39, arc: 80, r: 40, dmg: 8, wind: .6, cool: 1.8, dtype: 'phys', shield: 8 },
    gob_thrower: { name: '哥布林投石兵', pdef: 0, mdef: 5, hp: 6, spd: 36, reach: 175, keep: [120, 165], dmg: 6, wind: .8, cool: 2.2, arrow: 110, ranged: true, shot: 'rock', dtype: 'phys', nw: 4 },
    gob_bomb: { name: '哥布林炸弹兵', pdef: 0, mdef: 0, hp: 5, spd: 58, reach: 42, dmg: 16, wind: .9, cool: 1, bomb: 44, dtype: 'phys', nw: 4 },
    gob_ghost: { name: '哥布林幽灵', pdef: 0, mdef: 0, hp: 8, spd: 46, reach: 70, arc: 70, r: 70, dmg: 3, wind: .45, cool: 1.4, res: 'spirit', ghost: true, dtype: 'magic', nw: 4 },
    gob_wolf: { name: '哥布林狼骑兵', pdef: 10, mdef: 0, hp: 14, spd: 58, reach: 61, arc: 80, r: 60, dmg: 8, wind: .5, cool: 1.8, charge: 130, dtype: 'phys', nw: 4, k: .85 },
    gob_boar: { name: '哥布林野猪骑兵', pdef: 15, mdef: 0, hp: 18, spd: 40, reach: 45, arc: 80, r: 42, dmg: 10, wind: .55, cool: 2, charge: 170, dtype: 'phys', nw: 4, k: .9 },
    gob_mage: { name: '哥布林法师', pdef: 0, mdef: 30, hp: 7, spd: 34, reach: 220, keep: [110, 160], dmg: 7, wind: .8, cool: 2.2, arrow: 120, ranged: true, shot: 'bolt', res: 'magic', dtype: 'magic', nw: 4 },
    gob_rock: { name: '岩石哥布林', pdef: 20, mdef: 0, hp: 30, spd: 26, reach: 34, arc: 100, r: 35, dmg: 12, wind: .8, cool: 2, res: 'iron', dtype: 'phys', nw: 4, k: .8 },
    gob_shaman: { name: '哥布林萨满', pdef: 0, mdef: 20, hp: 10, spd: 34, reach: 183, keep: [100, 150], dmg: 6, wind: .8, cool: 2.4, arrow: 120, ranged: true, shot: 'bolt', aura: 'heal', dtype: 'magic', k: .85 },
    gob_drum: { name: '哥布林战鼓手', pdef: 10, mdef: 10, hp: 14, spd: 32, reach: 24, arc: 70, r: 36, dmg: 6, wind: .6, cool: 2, aura: 'drum', dtype: 'phys', nw: 4, k: .65 },
    gob_necro: { name: '哥布林死灵法师', pdef: 0, mdef: 25, hp: 12, spd: 30, reach: 220, keep: [110, 155], dmg: 6, wind: .9, cool: 2.6, arrow: 110, ranged: true, shot: 'bolt', summon: 'skeleton', dtype: 'magic', nw: 4, k: .75 },
    skeleton: { name: '骷髅', pdef: 0, mdef: 0, hp: 4, spd: 55, reach: 22, arc: 70, r: 34, dmg: 5, wind: .4, cool: 1.3, dtype: 'phys', nw: 4, k: .7 },
    gob_troll: { name: '哥布林巨魔', pdef: 15, mdef: 5, hp: 40, spd: 22, reach: 74, arc: 150, r: 70, dmg: 16, wind: 1, cool: 2.4, dtype: 'phys', k: .6 },
    gob_giant: { name: '哥布林巨人', pdef: 22, mdef: 8, hp: 52, miniHp: 560, spd: 20, reach: 78, arc: 150, r: 78, dmg: 18, wind: 1, cool: 2.5, dtype: 'phys', k: .62, spr: 'gob_giant', reviveOnce: true, ai: 'boss' },
    gob_hero: { name: '哥布林勇士', pdef: 15, mdef: 10, hp: 20, miniHp: 240, spd: 54, reach: 58, arc: 85, r: 56, dmg: 11, wind: .45, cool: 1.4, dtype: 'phys', k: 1, spr: 'gob_hero', ai: 'boss' },
    gob_horn: { name: '哥布林吹号手', pdef: 5, mdef: 5, hp: 14, spd: 42, reach: 180, dmg: 4, wind: .6, cool: 2.5, dtype: 'phys', horn: true, spr: 'gob_horn', k: 1 },
    gob_chief: { name: '哥布林酋长', pdef: 20, mdef: 10, hp: 322, fixedHp: true, spd: 32, reach: 34, dmg: 10, wind: .8, ai: 'boss', dtype: 'phys', nw: 4, k: .68 },
    gob_paladin: { name: '哥布林圣骑士', pdef: 25, mdef: 20, hp: 477, fixedHp: true, spd: 36, reach: 34, dmg: 11, wind: .8, ai: 'boss', dtype: 'phys', nw: 4, k: .66 },
    gob_king: { name: '哥布林王', pdef: 30, mdef: 20, hp: 420, fixedHp: true, spd: 30, reach: 42, dmg: 14, wind: .85, boss: true, midBoss: true, dtype: 'phys' },
    gob_emperor: { name: '哥布林皇帝', pdef: 25, mdef: 25, hp: 600, fixedHp: true, spd: 40, reach: 72, dmg: 16, wind: .8, boss: true, dtype: 'phys', spr: 'gob_emperor', spr2: 'gob_emperor2', k: .68 },
  },
  // 11/24 称号（精灵森林篇）：解锁后永久，选人界面佩戴 1 个，一加一减。need(rec, run) 判定解锁
  titles: [
    { id: 'collector', name: '万象收藏家', how: '图鉴全部收集完成', fx: {}, d: '全图鉴收集纪念，纯外观称号', need: R => !!R.codex && R.codex.tot > 0 && R.codex.got === R.codex.tot },
    { id: 'rookie', name: '初出茅庐', how: '第一次打完一局', fx: { hp: .05, dmg: -.03 }, d: '生命上限 +5%<br><span class="bad">伤害 −3%</span>', need: (R) => (R.runs || 0) >= 1 },
    { id: 'gobkiller', name: '哥布林杀手', how: '累计击杀 3000 只哥布林', fx: { dmg: .08, take: .05 }, d: '伤害 +8%<br><span class="bad">受到伤害 +5%</span>', need: (R) => (R.kills || 0) >= 3000 },
    { id: 'undying', name: '不死之身', how: '累计倒下 20 次', fx: { hp: .15, dmg: -.05 }, d: '生命上限 +15%<br><span class="bad">伤害 −5%</span>', need: (R) => (R.deaths || 0) >= 20 },
    { id: 'gale', name: '疾风', how: '一局翻滚 300 次', fx: { move: .08, hp: -.08 }, d: '移速 +8%<br><span class="bad">生命上限 −8%</span>', need: (R, r) => (r.rolls || 0) >= 300 },
    { id: 'gambler', name: '赌徒', how: '街机拉出 777', fx: { crit: .05, eva: -.03 }, d: '暴击率 +5%<br><span class="bad">闪避 −3%</span>', need: (R, r) => !!r.s777 },
    { id: 'gollum', name: '小咕噜之友', how: '一局里抓到小咕噜 5 次', fx: { coin: .05, take: .05 }, d: '铜钱获得 +5%<br><span class="bad">受到伤害 +5%</span>', need: (R, r) => (r.thief || 0) >= 5 },
    { id: 'elitehunter', name: '精英猎人', how: '累计击败 50 只哥布林精英', fx: { elite: .12, mob: -.05 }, d: '对精英伤害 +12%<br><span class="bad">对小怪伤害 −5%</span>', need: (R) => (R.elites || 0) >= 50 },
    { id: 'curious', name: '好奇宝宝', how: '找齐高塔和宫殿里 5 个隐藏的小发现', fx: { coin: .08, hp: -.04 }, d: '铜钱获得 +8%<br><span class="bad">生命上限 −4%</span>', need: () => !!(window.EGG && EGG.count() >= 5) },
    { id: 'savior', name: '精灵拯救者', how: '通关第一章', fx: { hp: .10, take: .05 }, d: '生命上限 +10%<br><span class="bad">受到伤害 +5%</span>', need: (R) => (R.wins || 0) >= 1 },
    { id: 'kingbane', name: '哥布林王的克星', how: '击败第 6 站哥布林王', fx: { boss: .10, hp: -.05 }, d: '对首领伤害 +10%<br><span class="bad">生命上限 −5%</span>', need: (R) => (R.wins || 0) >= 1 },
  ],
  // 11/24 流派羁绊：技能栏里同一系 3 本触发 / 5 本加强（12/01 改，八系全有）
  sets: {   // 12/01 三本触发、五本加强；主加成统一为「本系招式伤害」，副加成各系一条
    '剑': [[3, { sdmg_sword: .12, hp: .06 }, '剑系伤害 +12%，生命 +6%'], [5, { sdmg_sword: .28, hp: .14 }, '剑系伤害 +28%，生命 +14%']],
    '枪': [[3, { sdmg_spear: .12, pdef: 10 }, '枪系伤害 +12%，物防 +10'], [5, { sdmg_spear: .28, pdef: 25 }, '枪系伤害 +28%，物防 +25']],
    '弓': [[3, { sdmg_bow: .12, sspd_bow: .06 }, '弓系伤害 +12%，出手快 6%'], [5, { sdmg_bow: .28, sspd_bow: .14 }, '弓系伤害 +28%，出手快 14%']],
    '法杖': [[3, { sdmg_staff: .12, mdef: 10 }, '法杖伤害 +12%，魔防 +10'], [5, { sdmg_staff: .28, mdef: 25 }, '法杖伤害 +28%，魔防 +25']],
    '圣典': [[3, { sdmg_tome: .12, mdef: 10 }, '圣典伤害 +12%，魔防 +10'], [5, { sdmg_tome: .28, mdef: 25 }, '圣典伤害 +28%，魔防 +25']],
    '镰刀': [[3, { sdmg_scythe: .12, hp: .06 }, '镰刀伤害 +12%，生命 +6%'], [5, { sdmg_scythe: .28, hp: .14 }, '镰刀伤害 +28%，生命 +14%']],
    '掌机': [[3, { sdmg_gun: .12, sspd_gun: .06 }, '掌机伤害 +12%，出手快 6%'], [5, { sdmg_gun: .28, sspd_gun: .14 }, '掌机伤害 +28%，出手快 14%']],
    '通用': [[3, { sdmg_common: .06 }, '百艺伤害 +6%'], [5, { sdmg_common: .14 }, '百艺伤害 +14%']],
  },


  meleeBooks: ['sword', 'whirl', 'spear', 'sweep', 'storm', 'leap', 'rising', 'hundred', 'flash'],
  // 地图：第一版只开打谷场
  stationMap: { 2: 'ford', 3: 'logyard', 4: 'hunt', 5: 'village', 6: 'stump', 7: 'altar', 8: 'palace', 9: 'hall' },   // 11/26 1 晴（field）/ 2 薄雾 / 3 雨；   // 11/25 第几站用哪张地图（没写的用 field）
  maps: [
    { id: 'field', name: '精灵森林', img: 'art/map/forest_sun.webp', w: 2508, h: 1412,   // 11/21 精灵森林扩图版：图 1672×941，世界按 1.5 倍算（forest / forest2 / 打谷场 field 都留着）
      open: true, wx: '晴', foes: ['goblin', 'gob_blade', 'gob_archer'], boss: 'gob_king', time: 120,
      // 11/23 地图氛围（原图像素）：火 = 营火锅 + 两支火把；光 = 左上林间光柱；叶 = 从树冠带落下；萤 = 两侧草丛和底部灌木
      amb: { fires: [[903, 184, 1.4, 'fire', 30]]   /* 12/03 去掉下方两角火把的动态火 */, rays: [[150, 20, 300, 360], [470, 40, 240, 300]], leaf: [0, 1672, 0, 160], flies: [[0, 240, 300, 600], [1380, 240, 1672, 600], [0, 820, 1672, 941]] },
      desc: '游戏里的第一站。密林深处的哥布林营地，哥布林从林子里一波波涌出来。',
      // 能走的地面（地图像素）：y0–y1 之间，每一行的左右边界见 pts [y, 左, 右]（11/21 改回原图；加大版 field_big 和 tools/extend_map.py 留着）
      ground: {"y0":412,"y1":1282,"pts":[[412,675,2078],[495,570,2160],[600,450,2212],[720,278,2280],[840,158,2362],[945,38,2475],[1230,30,2478],[1282,90,2430]]}, entries: [[360,360],[1260,360],[180,680],[1490,680]], grade: [['saturate', .94]] },
    // 11/26 森林深处（第 4–6 站）：同一构图三种光线（黄昏 / 夜 / 深夜），可走区域是一个多边形（原图像素 1672×941，js/mech.js 的 simple 模式）
    // 11/26 新外围地图：第 2 站 决口浅河（浅河整片可走）/ 第 3 站 倒木集散场；zone 是布局图里的可走多边形（原图像素 1672×941）
    { id: 'ford', name: '焦土前哨', wx: '戒严', img: 'art/map/outpost_s2.webp', w: 2508, h: 1412, hidden: true, open: false, boss: 'gob_king', time: 120,
      foes: ['goblin', 'gob_blade', 'gob_archer'], desc: '精灵的第一道防线已化作焦土，哥布林在断箭与残垣间搭起了警戒哨塔。', grade: [['saturate', .94]],
      ground: { y0: 427, y1: 1275, pts: [[427, 0, 2508], [1275, 0, 2508]] },
      zone: { simple: true, start: [836, 560], main: [[40,285],[1630,285],[1655,560],[1640,820],[1450,845],[1000,840],[560,845],[180,845],[25,820],[15,560]] },
      amb: { fires: [], rays: [] },
      xtal: [218, 600], gate: [850, 300], entries: [[120,360],[1550,360],[850,300],[150,760],[1520,760]], towers: [[632, 248, 545, 0], [1095, 248, 1010, 0]], skyCrows: true, cliff: [['archer', 632, 95], ['archer', 1095, 95]], cliffScale: 0.8, cliffClip: 72,
      decor: [['1.png',355,395,445],['2.png',1210,410,460],['3.png',90,570,630],['4.png',935,645,695],['5.png',300,705,745],['6.png',1330,695,730]],
      props: [['barrel',90,320],['crate',1580,320],['barrel',140,800],['crate',1530,790]],
      birds: [], totem: [[643,150],[1133,150]], fauna: 'crow' },
    { id: 'logyard', name: '林中兵营', wx: '操练', img: 'art/map/barracks_s3.webp', w: 2508, h: 1412, hidden: true, open: false, boss: 'gob_king', time: 120,
      foes: ['goblin','gob_blade','gob_archer'], desc: '哥布林用精灵的树和石头盖起了正规兵营，操练场上号令不断。', grade: [['saturate',.94]],
      ground: { y0:372,y1:1260,pts:[[372,45,2097],[1260,45,2097]] },
      zone: { simple:true,start:[700,600],main:[[30,248],[1395,248],[1398,840],[30,840]] },
      gate:[950,240],entries:[[950,255],[240,260],[1350,480],[1350,720]],amb:{fires:[],rays:[]},cliff:[],birds:[],skyCrows:true,totem:[[565,110]],
      props:[['target',75,380],['target',75,550],['target',75,720],['dummy',260,770],['dummy',1250,770]],
      mud:[[290,490,85,30],[1110,565,105,35]],fauna:'crow' },
    { id: 'hunt', name: '精灵猎场', wx: '黄昏', img: 'art/map/hunt_s4.webp', w: 2508, h: 1412, hidden: true, open: false, boss: 'gob_king', time: 120,   // 11/30 第4站：精灵猎场（狼窝出怪、笼中狼）
      foes: ['goblin','gob_blade','gob_archer'], desc: '精灵的猎场被哥布林改成了驯狼的地方，兵营的狼骑兵都从这里来。', grade: [['saturate',.94]],
      ground: { y0:300,y1:1290,pts:[[300,45,2463],[1290,45,2463]] },
      zone: { simple:true,start:[836,560],main:[[60,330],[250,235],[560,215],[900,205],[1300,195],[1520,260],[1600,400],[1540,520],[1400,620],[1290,760],[900,860],[700,860],[380,790],[150,660],[50,500]] },
      gate:[220,262],entries:[[220,275],[1460,340],[1420,600],[220,620]],cages:[[430,228],[585,228]],amb:{fires:[],rays:[]},cliff:[],birds:[],skyCrows:true,props:[],fauna:'crow' },
    { id: 'stump', name: '精灵圣树', wx: '黎明', img: 'art/map/stump_s6.webp', w: 2508, h: 1412, hidden: true, open: false, boss: 'gob_king', time: 120,   // 11/30 第6站：圣树被砍倒后的巨大树桩顶面，哥布林从斜坡和钩绳爬上来
      foes: ['goblin', 'gob_blade', 'gob_archer'], desc: '圣树被哥布林砍倒，留下一个巨大的树桩。精灵在这里打了最后一仗。',
      ground: { y0: 190, y1: 1090, pts: [[190, 40, 2468], [1090, 40, 2468]] },
      zone: { simple: true, start: [840, 430], main: [[1528,415],[1504,489],[1435,559],[1326,618],[1184,664],[1018,693],[840,703],[661,693],[496,664],[353,618],[244,559],[175,489],[152,415],[175,340],[244,271],[353,211],[495,165],[661,136],[839,127],[1200,150],[1260,140],[1350,175],[1440,225],[1485,290],[1500,345]] },
      entries: [[350, 585], [1315, 595], [680, 672], [1000, 672]],
      amb: { fires: [], rays: [[1000, 0, 260, 560], [780, 0, 180, 480]], rayCol: '205,225,255', rayDir: -1, leaf: null, flies: null },
      cliff: [], birds: [], skyCrows: true, props: [], fauna: 'crow' },
    { id: 'altar', name: '圣树祭坛', wx: '傍晚', img: 'art/map/altar_s7.webp', w: 2508, h: 1412, hidden: true, open: false, boss: 'gob_king', time: 120,   // 11/30 第7站：圣树旁的浮空石台，亡魂每波放出 2 个符文
      foes: ['goblin', 'gob_blade', 'gob_archer'], desc: '圣树旁的浮空祭坛。哥布林萨满想在这里强行做仪式，精灵的亡魂还留在符文圈里。',
      ground: { y0: 170, y1: 1060, pts: [[170, 40, 2468], [1060, 40, 2468]] },
      zone: { simple: true, start: [826, 420], main: [[1448,405],[1426,477],[1364,545],[1265,602],[1137,647],[986,675],[826,685],[665,675],[515,647],[386,602],[287,545],[225,477],[204,405],[225,332],[287,265],[386,207],[514,162],[665,134],[825,125],[986,134],[1137,162],[1265,207],[1364,264],[1426,332]] },
      entries: [[340, 300], [1335, 298], [665, 665], [1012, 665]],
      spirits: [[528, 446], [1080, 374], [826, 520]],
      amb: { fires: [], rays: [[300, 0, 220, 500]], rayCol: '190,170,255', leaf: null, flies: null },
      cliff: [], birds: [], skyCrows: false, props: [], fauna: 'crow' },
    { id: 'village', name: '村口广场', wx: '深夜', img: 'art/map/village_s5.webp', w: 2508, h: 1412, hidden: true, open: false, boss: 'gob_king', time: 120,
      foes: ['goblin', 'gob_blade', 'gob_archer'], desc: '精灵的村子被烧成废墟，哥布林在废墟上扎了营。', grade: [['saturate', .94]],
      ground: { y0: 427, y1: 1275, pts: [[427, 0, 2508], [1275, 0, 2508]] },
      zone: { simple: true, start: [836, 540], main: [[1545,560],[1540,620],[1470,700],[1330,780],[1180,812],[1090,820],[700,830],[520,820],[380,775],[290,715],[150,660],[110,560],[130,430],[260,350],[400,270],[540,215],[1100,195],[1300,250],[1400,330],[1500,400]] },
      amb: { fires: [], rays: [[1010, 20, 190, 430], [1130, 30, 170, 380]], rayCol: '170,200,255', rayDir: -1, moon: [1150, 28, 120], leaf: null, flies: null },
      cliff: [['archer', 290, 205], ['mage', 1370, 200]],
      props: [["banner", 435, 349], ["banner", 1244, 368], ["rack", 826, 285], ["brazier", 295, 559], ["brazier", 1384, 559]],
      entries: [[830, 220], [180, 560], [1480, 560], [830, 800]], mud: [[640, 520, 145, 55], [1040, 540, 130, 50]],
      birds: [[300, 100], [760, 70], [1300, 110]], totem: [[230, 110], [740, 90], [1330, 125]], fauna: 'bat' },
    { id: 'palace', name: '皇宫外围', wx: '傍晚烟尘', img: 'art/map/palace_s8.webp', w: 2508, h: 1412, hidden: true, open: false, boss: 'gob_king', time: 120,
      foes: ['goblin', 'gob_blade', 'gob_archer'], desc: '宫门紧闭，炼炉冒着烟。哥布林守住了皇宫外围。',
      ground: { y0: 558, y1: 1278, pts: [[558.0, 138.0, 2376.0], [780.0, 132.0, 2385.0], [960.0, 105.0, 2418.0], [1200.0, 78.0, 2427.0], [1272.0, 105.0, 2400.0], [1278.0, 780.0, 1785.0]] },
      zone: { simple: true, start: [826, 700], main: [[92, 372], [1584, 372], [1590, 520], [1612, 640], [1618, 800], [1600, 848], [1190, 852], [1040, 852], [700, 852], [520, 852], [70, 848], [52, 800], [70, 640], [88, 520]] },
      entries: [[110,520],[1560,590],[640,850],[1030,850]], gate: [836, 385], forges: [[320, 420], [1350, 420]], palace: true,
      amb: { fires: [], rays: [], leaf: null, flies: null },
      props: [], cliff: [], birds: [], totem: [], fauna: 'crow' },
    { id: 'hall', indoor: true, name: '宫殿大殿', wx: '殿内', img: 'art/map/forest_hall.webp', w: 2508, h: 1412, hidden: true, open: false, boss: 'gob_emperor', time: 120,
      foes: ['goblin', 'gob_blade', 'gob_archer'], desc: '被哥布林霸占的精灵王宫大殿。', grade: [['saturate', .94]],
      ground: { y0: 427, y1: 1275, pts: [[427, 0, 2508], [1275, 0, 2508]] },
      zone: { simple: true, start: [788, 635], main: [[1536, 592], [1519, 734], [1402, 850], [263, 850], [161, 787], [144, 736], [149, 512], [201, 390], [311, 311], [358, 298], [1326, 300], [1396, 322], [1482, 408]] },
      amb: { fires: [], cracks: [[[600, 510], [638, 511], [638, 524], [680, 524]], [[1015, 675], [1053, 675], [1053, 690], [1090, 690]], [[830, 335], [870, 335], [870, 350], [910, 350]]], rays: [], leaf: null, flies: null },
      cliff: [['archer', 440, 245], ['mage', 1210, 245]],
      props: [["banner", 422, 381], ["banner", 1258, 381], ["brazier", 311, 574], ["brazier", 1369, 574], ["crate", 562, 767]],
      birds: [[540, 60], [1190, 70], [250, 60]], totem: [[850, 150], [860, 65]], fauna: 'bat',
      entries: [[175, 520], [1500, 520], [520, 835], [1150, 835]] },
  ],
  // 骑兵素材的沙盒板块（11/21 对比后定了勇者画风，先从地图选择里拿掉；代码（js/cav.js 已删）和素材 art/cav/ 留着，以后当别的世界还能用）
  sandbox: [
    { id: 'cav', mode: 'cav', feel: 'horse', name: '骑兵战场 · 原版手感', img: 'art/cav/cover.jpg', open: true, time: 120,
      foesImg: ['spara', 'immortal', 'pcav8'], bossName: '敌将',
      desc: '骑白马的少年带 4 名亲卫冲锋。转向有惯性，越快越痛，满速能把步兵撞飞；骑枪固定，不用选好的武器。无尽草原。' },
    { id: 'cav2', mode: 'cav', feel: 'hero', name: '骑兵素材 · 勇者玩法', img: 'art/cav/cover.jpg', open: true, time: 120,
      foesImg: ['spara', 'immortal', 'pcav8'], bossName: '敌将',
      desc: '同样的白马少年，但操作和勇者一样：指哪走哪、空格翻滚，用你选好的武器自动出手。背景可切换无尽草原 / 打谷场。', bgSwitch: true },
    { id: 'cav3', mode: 'cav', feel: 'foot', name: '骑兵画风 · 步行勇者', img: 'art/cav/cover.jpg', open: true, time: 120,
      foesImg: ['spara', 'immortal', 'pcav8'], bossName: '敌将', heroImg: 'art/cav/herofoot/idleE.png',
      desc: '用骑兵画风重画的勇者，八个方向走路。玩法和勇者一样，用你选好的武器。背景可切换无尽草原 / 打谷场。', bgSwitch: true },
  ],
  // 升级三选一
  upgrades: [
    { id: 'dmg', name: '力量', desc: '伤害 +25%' },
    { id: 'spd', name: '敏捷', desc: '出手速度 +20%' },
    { id: 'area', name: '扩张', desc: '攻击范围 +20%' },
    { id: 'move', name: '疾行', desc: '移动速度 +12%' },
    { id: 'hp', name: '体魄', desc: '最大生命 +20，并回复 20' },
    { id: 'heal', name: '烤肉', desc: '回复 40% 生命', repeat: true },
    { id: 'multi', name: '连击', desc: { sword: '再反手补一刀', spear: '多刺一枪', bow: '多射一支箭', staff: '多砸一颗火球' }, max: 3 },
  ],
};

// 备战配置 → 勇者数值（备战页显示、战斗开局都用这一份，避免两边算得不一样）
// b = { weapon, attrs: {str, agi, int, con, end}（含底子 3 点）, item, habit }
// 11/26 外围天气版（第 2 站薄雾 / 第 3 站雨）：和 field 同构图，营火和火把位置不变；晴天光柱已画进 forest_sun，雾雨不要光柱
(function () { const f = window.DATA.maps.find(m => m.id === 'field');
  [['fieldmist', 'forest_mist'], ['fieldrain', 'forest_rain']].forEach(([id, img]) => window.DATA.maps.push(Object.assign({}, f, { id, img: 'art/map/' + img + '.webp', hidden: true, open: false, wx: id === 'fieldrain' ? '雨' : '薄雾', amb: Object.assign({}, f.amb, { rays: [] }, id === 'fieldrain' ? { rain: 1, leaf: null, flies: null } : {}) }))); })();
window.DATA.calc = function (b) {
  const DATA = window.DATA;
  const fx = {}, ga = b.ga || {}, add = o => { for (const k in (o || {})) fx[k] = (fx[k] || 0) + o[k]; };
  for (const e of (b.items || [b.item])) { const id = e && e.id || e, it = DATA.startItems.find(i => i.id === id) || {}, m = 1;
    const f = {}; for (const k in (it.fx || {})) { f[k] = it.fx[k] * (it.d ? m : 1); if (it.cap && it.cap[k] != null) f[k] = it.cap[k] < 0 ? Math.max(it.cap[k], f[k]) : Math.min(it.cap[k], f[k]); } add(f); add(it.cost); } add(b.gfx); add((DATA.habits.find(h => h.id === b.habit) || {}).fx);
  const A = {}; for (const a of DATA.attrs) A[a.id] = (b.attrs && b.attrs[a.id] || 0) + (b.train && b.train[a.id] || 0) + (fx[a.id] || 0);
  const W = DATA.weapons[b.weapon] || DATA.weapons.sword, type = W.type || 'str';
  const out = {
    A, fx,
    dmg: 1 + .06 * A[type] + (fx.dmg || 0),
    spd: Math.min(1.3, 1 + .02 * A.agi + (fx.spd || 0)),
    area: Math.min(1.25, Math.max(.8, 1 + .02 * A.int + (fx.area || 0))),
    move: Math.min(1.3, 1 + (fx.move || 0)),
    critP: Math.min(.35, Math.max(0, .01 + .01 * A.agi + (fx.crit || 0) + (fx.critP || 0))), critM: Math.min(.35, Math.max(0, .01 + .01 * A.int + (fx.crit || 0) + (fx.critM || 0))),
    critMulP: Math.min(2.5, 1.5 + .02 * A.str + (fx.critMul || 0) + (fx.critMulP || 0)), critMulM: Math.min(2.5, 1.5 + .02 * A.int + (fx.critMul || 0) + (fx.critMulM || 0)),
    eva: Math.min(.25, Math.max(0, .005 * A.agi + (fx.eva || 0))),
    pdef: Math.max(0, 4 * A.end + A.str + (fx.pdef || 0)), mdef: Math.max(0, 4 * A.end + A.int + (fx.mdef || 0)),
    hp: Math.round((55 + 10 * A.con + (fx.hp || 0)) * (1 + (fx.hpMul || 0) + (ga.hpMul || 0))),
    xp: 1 + (fx.xp || 0) + (ga.xp || 0), coin: fx.coin || 0, pick: 1 + (fx.pick || 0),
    prof: 1 + (ga.prof || 0), boss: ga.boss || 0, dot: 1 + (ga.dot || 0), takeRed: ga.takeRed || 0,
  };
  const r = c => Math.min(.5, c / (c + 100)), tMul = Math.max(.3, 1 - (ga.takeRed || 0));
  out.pIn = (1 - r(out.pdef)) * tMul; out.mIn = (1 - r(out.mdef)) * tMul;
  return out;
};
// 能掉 / 能买的书：还没拿到的；第一章初阶、中阶一直有，高阶第 4 站起（精英、小头目随时可能掉），宗师第一章不出
window.DATA.setOf = function (slots) { const n = {}; for (const x of (window.JOBS ? slots.flatMap(JOBS.leaves) : slots || [])) { const S = x && window.DATA.skills[x.id]; if (S) n[S.sys] = (n[S.sys] || 0) + 1; } const on = {}; for (const [sys, L] of Object.entries(window.DATA.sets)) { let t = null; for (const tier of L) if ((n[sys] || 0) >= tier[0]) t = tier; if (t) on[sys] = t; } return { n, on }; };   // 11/24 羁绊统计
window.DATA.SYSK = { '剑': 'sword', '枪': 'spear', '弓': 'bow', '法杖': 'staff', '掌机': 'gun', '通用': 'common' };
// 能掉 / 能卖的宝物：武器专属的只在带了这一系技能时出
window.DATA.itemPool = function (run) { const S = window.DATA.skills, has = new Set((window.JOBS ? JOBS.skills(run) : [...run.slots, ...run.bag]).filter(x => x && (x.kind === 'book' || !x.kind) && S[x.id]).map(x => window.DATA.SYSK[S[x.id].sys])); const owned = new Set([...(run.gear || []), ...run.bag].filter(x => x && x.kind === 'item').map(x => x.id)); return window.DATA.startItems.filter(i => !owned.has(i.id) && (!i.w || has.has(i.w))); };
window.DATA.bookPool = function (own, st, rich) {
  const S = window.DATA.skills, ids = Object.keys(S).filter(id => !S[id].debugOnly && !own.has(id) && (S[id].tier < 4 || (S[id].poolV2 && st >= 8)) && (S[id].tier < 3 || st >= 4 || rich));
  const w = id => [0, 3, 2, 1, 1][S[id].tier]; return ids.flatMap(id => Array(w(id)).fill(id));   // 初阶 3 : 中阶 2 : 高阶 1
};


// v2 审核：每站四波，中场固定一只精英。
DATA.stations.forEach((st, i) => {
  const elite = st.waves.flatMap(w => w.ex || []).find(e => e[0] === 'elite');
  for (const w of st.waves) if (w.ex) w.ex = w.ex.filter(e => e[0] !== 'elite');
  const middle = Object.assign({}, st.waves[1]); delete middle.ex;
  st.waves.splice(2, 0, middle);
  st.waves[1] = Object.assign({}, st.waves[1], { ex: [...(st.waves[1].ex || []), ['elite', elite?.[1] || 'gob_blade']] });
  const t = DATA.phaseT[i]; t.splice(2, 0, t[1]);
});

// v2 单次释放的同目标命中上限；投射物/延迟攻击共享计数。
Object.assign(DATA.skills.guard, { hitCap: 6 });
Object.assign(DATA.skills.fan, { hitCap: 2 });
Object.assign(DATA.skills.hundred, { hitCap: 3 });
Object.assign(DATA.skills.wave, { hitCap: 2 });
Object.assign(DATA.skills.thunder, { hitCap: 4 });
Object.assign(DATA.skills.dragon, { hitCap: 6, hold: 3 });
Object.assign(DATA.skills.holysword, { hitCap: 2 });

DATA.oaths.erduan.retired = true; DATA.oaths.jinghua.retired = true;
DATA.oathPool = w => Object.keys(DATA.oaths).filter(id => !DATA.oaths[id].retired && id !== 'traveler' && (!DATA.oaths[id].w || DATA.oaths[id].w === w));

// 通用宗师按职业书展开后的原技能计数。
DATA.commonMasters = slots => slots.filter(Boolean).flatMap(JOBS.leaves).filter(s => DATA.skills[s.id]?.sys === '通用' && DATA.skills[s.id].tier === 4).length;
DATA.newPoolIds = ["g_fast", "g_spread", "g_bomb", "g_head", "g_clear", "g_chomp", "g_missile", "g_claw", "g_tank", "g_ko", "g_marble", "u_palm", "u_fist", "u_titan", "u_sweep", "u_rift", "u_stomp", "u_knives", "u_ring", "u_daggers", "u_poison", "u_venom", "u_plague", "u_bash", "u_wall", "u_bulwark"];

DATA.canEquipCommon = (slots, book, index) => DATA.commonMasters(slots.map((s,i) => i === index ? null : s).concat(book ? [book] : [])) <= 1;
// 定稿系统数据。圣典、镰刀开放选用与正常书池，沿用站点品阶限制。
(() => {
  Object.assign(DATA.weapons, {
    tome: { name: '圣典', start: 'h_pages', skill: '圣页飞舞', icon: 'fire', type: 'int', dmg: 2, cd: .7, range: 220 },
    scythe: { name: '大镰刀', start: 'd_reap', skill: '收割', icon: 'sword', type: 'int', dmg: 6, cd: .7, range: 200 },
  });
  Object.assign(DATA.weaponNames, { tome: ['祷文书','圣典','天启之书'], scythe: ['收割镰','骸骨镰','冥王之镰'] });
  Object.assign(DATA.SYSK, { '圣典': 'tome', '镰刀': 'scythe' });
  const rows = [
    ['h_pages','圣页飞舞','tome',1,2,.3,.4,200,6,.1,.5,'homing','六张追踪书页，命中挂审判。'],
    ['h_sword','审判之剑','tome',1,9,.3,.4,220,1,0,1,'pillar','光剑预警1秒后落下，命中挂审判。'],
    ['h_smite','圣光惩戒','tome',2,12,.4,.4,216,1,0,0,'pillar','目标脚下落光柱，Lv7每次释放回血不超过0.5%。'],
    ['h_shield','信仰之盾','tome',2,5,.4,.5,999,1,0,2,'guard','获得最大生命6%的护盾持续2秒，同时释放圣光震波造成5伤并击退。'],
    ['h_water','圣水洗礼','tome',2,2,.4,.5,200,6,.5,3,'staff','圣焰区域持续3秒，站入区域净化负面。'],
    ['h_beam','天罚之光','tome',3,4,.6,.6,240,6,.25,1.5,'thunder','光束扫射1.5秒，每目标最多6跳，挂审判。'],
    ['h_verdict','神之裁决','tome',3,18,.6,.6,260,1,0,0,'holysword','引爆最多6名审判目标，每名18伤；整次回复上限1.5%。'],
    ['h_seraph','炽天使之剑','tome',4,32,.8,.8,200,1,0,0,'holysword','巨型光剑横扫32伤，圣焰另结算12；两端判定一致。'],
    ['d_reap','收割','scythe',1,6,.3,.4,165,1,0,0,'whirl','前方大弧收割，整次吸血上限1%。'],
    ['d_return','回旋飞镰','scythe',1,5,.3,.4,200,2,.4,.4,'wave','飞镰去回各伤一次，挂诅咒。'],
    ['d_curse','枯萎诅咒','scythe',1,2,.3,.4,200,1,0,3,'orbs','暗影波命中最多3名敌人（Lv3起5名）造成2伤并诅咒：受伤+10%且死后25%召骷髅。'],
    ['d_hook','灵魂钩索','scythe',2,18,.4,.5,240,1,0,0,'javelin','拉目标到前方90格并重斩；首领不位移。'],
    ['d_siphon','灵魂虹吸','scythe',2,1.5,.4,.5,170,6,.25,1.5,'orbs','连接最多5名敌人，6跳吸血；整次回复上限1.5%。'],
    ['d_burst','诅咒爆裂','scythe',2,10,.4,.5,200,1,0,0,'abyss','引爆附近诅咒，每名10伤，无视体质减伤。'],
    ['d_blood','血月斩','scythe',2,20,.4,.5,170,1,0,0,'wave','消耗当前生命3%（残血照常可放，最低扣至1血）；命中吸回，计入回复上限。'],
    ['d_death','死亡印记','scythe',3,10,.6,.6,240,1,0,3,'orbs','释放暗影印记造成10伤并易伤20%；精英低于10%斩杀，首领追加30伤。'],
    ['d_feast','灵魂吞噬','scythe',3,16,.6,.6,220,1,0,0,'abyss','抽取诅咒目标灵魂，每名回血0.3%、整次最多2%；Lv7召骷髅。'],
    ['d_harvest','死神收割','scythe',4,30,.8,.8,200,1,0,0,'flash','全周收割；低于25%普通怪斩杀并变骷髅；整次吸血上限2%。'],
    ['d_grave','永夜墓园','scythe',4,5,.8,.8,220,6,.5,3,'abyss','怪群中心三座墓碑，每0.5秒脉动造成5伤并自动施加诅咒，持续3秒。'],
  ];
  for (const [id,name,w,tier,dmg,wu,rc,rg,hitCap,tick,duration,reuseIcon,desc] of rows) DATA.skills[id] = {
    name,w,sys:w==='tome'?'圣典':'镰刀',pose:w==='tome'?'staff':'sword',type:'int',dt:'magic',tier,dmg,wu,rc,rg,
    hitCap:hitCap||undefined,tick,duration,reuseIcon,icon:w==='tome'?'fire':'sword',tags:[w==='tome'?'圣光':'黑暗'],poolV2:true,
    desc,brief:desc,l3:'强化范围或覆盖，保留共享命中上限',l5:'强化状态表现，保留共享命中上限',l7:'最终形态，可参与转职',
  };
  const activeItems = new Set(['purse','bento','clover','cloak','blade_oil','mana_lens','curse_crown','berserk','glass_sword','heavy_armor','greed_bag','guild','piggy']);
  DATA.retiredItems = Object.fromEntries(DATA.startItems.filter(i=>!activeItems.has(i.id)).map(i=>[i.id,i.price]));
  DATA.startItems = DATA.startItems.filter(i=>activeItems.has(i.id));
  const changed = {
    bento: ['每站开始回复6%生命',{waveHeal:.06}],
    clover: ['宝箱、商店、赐福的选项各 +1',{options:1}],
    cloak: ['闪避后1.5秒移速+20%',{dodgeMove:1}],
    blade_oil: ['物理暴击后2秒出手速度+8%',{critSpeed:1}],
  };
  for(const i of DATA.startItems) if(changed[i.id]) { i.desc=changed[i.id][0];i.d=()=>i.desc;i.fx=changed[i.id][1]; }
  const items = [
    ['miser','守财奴戒指',40,'按身上现有铜钱，每10铜钱伤害 +2%，最多 +16%；花掉铜钱后加成随之降低',{miser:1},'piggy'],
    ['thorn','荆棘护符',36,'实际受伤反击50格内敌人，攻击力150%，冷却3秒',{thorn:1},'amulet'],
    ['doll','替身木偶',44,'免死两次，恢复至10生命并无敌0.5秒，随后破碎',{doll:1},'cloak'],
    ['rift_eye','裂隙之眼',44,'目标有三种状态时额外15伤，不清状态，同目标3秒一次',{riftEye:1},'mana_lens'],
    ['wind_stone','风纹石',34,'每次释放首次命中15%挂1层破绽',{mark_break:1},'sheath'],
    ['balance_seal','太极令',34,'每次释放首次命中15%挂1层失衡',{mark_imbalance:1},'spear_tassel'],
    ['hunter_badge','猎人徽章',34,'每次释放首次命中15%挂1层猎物',{mark_prey:1},'quiver'],
    ['frost_pendant','寒玉坠',34,'每次释放首次命中15%挂1层寒滞',{mark_frost:1},'prism'],
    ['perfect','完美主义徽章',38,'满血时技能伤害+12%',{perfect:.12},'clover'],
    ['snake_bell','蛇铃',36,'中毒目标死亡向两名敌人传毒，不连锁',{snake:1},'mana_vial'],
    ['ember','火种',36,'点燃目标死亡向两名敌人传火，不连锁',{ember:1},'blade_oil'],
  ];
  for(const [id,name,price,desc,fx,reuseIcon] of items) DATA.startItems.push({id,name,price,desc,fx,reuseIcon,d:()=>desc});
  DATA.normalizeItems = r => {
    const seen=new Set(); for(const a of [r.gear,r.bag]) for(let i=0;i<a.length;i++) {const o=a[i];if(o?.kind!=='item')continue;
      if(DATA.retiredItems[o.id]) {r.coins=(r.coins||0)+DATA.retiredItems[o.id];a[i]=null;continue;}
      if(seen.has(o.id)||(o.id==='doll'&&(r.dollUsed||0)>=2)){a[i]=null;continue;} seen.add(o.id);delete o.lv;
    }
  };
  const pool=DATA.itemPool;
  DATA.itemPool = r => pool(r).filter(i=>i.id!=='doll'||(r.dollUsed||0)<2);
  const bookPool=DATA.bookPool;
  DATA.bookPool = (...args) => bookPool(...args).filter(id=>!DATA.skills[id].debugOnly);
  const oath = (name,ch,d,w) => ({name,ch,d,w});
  Object.assign(DATA.oaths, {
    ballistics: oath('弹道之誓','弹',m=>`主修每次释放多一发35%弱弹；辅修伤害+${Math.round(10*m)}%`),
    calamity: oath('灾厄之誓','厄',m=>`目标每种持续伤害对其+${Math.round(4*m)}%，最多两种`),
    backstab: oath('背袭之誓','背',m=>`命中背后或冻结/眩晕/缓滞敌人伤害+${Math.round(20*m)}%`),
    scavenge: oath('搜刮之誓','财',m=>`击杀${Math.round(5*m)}%额外掉铜钱`),
    stone: oath('石肤之誓','石',m=>`受到伤害-${Math.round(8*m)}%`),
    momentum: oath('蓄势之誓','势',m=>`同系连续第二/三/四次释放伤害+${Math.round(10*m)}/${Math.round(20*m)}/${Math.round(30*m)}%`),
    mark_sword: oath('破绽之誓','破',m=>`破绽引爆伤害+${Math.round(20*m)}%`,'sword'),
    mark_spear: oath('失衡之誓','衡',m=>`失衡延长${(1.5*m).toFixed(1)}秒，最多4.5秒；位移挂失衡`,'spear'),
    mark_bow: oath('猎物之誓','猎',m=>`猎物增伤额外+${Math.round(15*m)}%；死亡转移`,'bow'),
    mark_staff: oath('寒霜之誓','霜',m=>`${Math.round(20*m)}%多一层寒滞，融化伤害+${Math.round(50*m)}%`,'staff'),
    mark_gun: oath('连击之誓','连',()=> '连击上限15，受伤只扣3层','gun'),
    mark_tome: oath('审判之誓','审',m=>`审判惩击回复提高${Math.round(50*m)}%`,'tome'),
    mark_scythe: oath('诅咒之誓','咒',()=> '诅咒死亡传染两名敌人','scythe'),
    mist: {...oath('迷雾步','雾',m=>`闪避+${Math.round(5*m)}%，翻滚冷却-${Math.round(4*m)}%；翻滚后${(.5*m).toFixed(1)}秒普通怪丢失目标`),mv:1},
    frosttrail: {...oath('霜痕步','痕',m=>`移速+${Math.round(4*m)}%，翻滚冷却-${Math.round(4*m)}%；翻滚路径减速${Math.round(15*m)}%，持续${m.toFixed(1)}秒`),mv:1},
    sigil: {...oath('符印步','印',m=>`闪避与移速+${Math.round(3*m)}%；穿过标记敌人延长${(.8*m).toFixed(1)}秒；掌机翻滚后下次受伤保留连击`),mv:1},
  });
  DATA.oaths.youlong.d=()=> '移速+5%、翻滚距离+15%；满格穿敌后终点风浪推开小怪';
  DATA.oaths.canying.d=()=> '闪避+5%、移速+3%；满格翻滚在起点留假身1.5秒';
  DATA.oaths.qingyu.d=()=> '回格时间-8%、移速+4%；翻滚后2秒移速+15%';
  DATA.oaths.anying.d=()=> '闪避+8%；精准翻滚触发短暂无敌、穿怪和0.3秒慢动作';
  DATA.heldWeapons = r => new Set([r.weapon,...JOBS.skills(r).map(s=>DATA.skills[s.id]?.w)]);
  DATA.oathPool = r => {const held=typeof r==='string'?new Set([r]):DATA.heldWeapons(r);return Object.keys(DATA.oaths).filter(id=>id!=='traveler'&&!DATA.oaths[id].retired&&(!DATA.oaths[id].w||held.has(DATA.oaths[id].w)));};
  DATA.affixes.push(
    ['标签增伤',[4,8,12],'tag'],['标记目标伤害',[3,6,10],'marked'],['闪避',[1,2,4],'eva'],
    ['移速',[2,4,6],'move'],['翻滚回格',[3,6,10],'roll'],['铜钱获得',[3,6,10],'coin'],
    ['生命上限',[4,8,14],'hpMul'],['受击减伤',[2,4,7],'takeRed'],['对首领伤害',[5,10,18],'boss'],
    ['技能书熟练度',[6,12,20],'prof'],['经验获取',[4,8,14],'xp'],['异常与持续伤害',[6,12,20],'dot']);
  DATA.weaponTags = w => [...new Set(Object.values(DATA.skills).filter(s=>s.w===w).flatMap(s=>s.tags||[]))];
  DATA.rollAffix = (r,used=new Set(),grade,isWeapon=!!r?.weapon) => {
    const choices=DATA.affixes.map((a,i)=>i).filter(i=>!used.has(i)&&(DATA.affixes[i][2]!=='tag'||isWeapon&&DATA.weaponTags(r.weapon).length));
    const weighted=choices.flatMap(i=>Array(DATA.affixes[i][2]==='coin'?1:2).fill(i)); if(!weighted.length)return null;
    const i=weighted[Math.random()*weighted.length|0],tags=DATA.weaponTags(r.weapon);
    return [i,grade||((v)=>v<.5?1:v<.85?2:3)(Math.random()),DATA.affixes[i][2]==='tag'?tags[Math.random()*tags.length|0]:undefined].filter(x=>x!==undefined);
  };
  DATA.affixCount = t => t===1?(Math.random()<.5?1:0):t===2?1:2;
  DATA.makeWeapon = (r,t) => {const w=typeof r==='string'?r:(r?.weapon||'sword');const aff=[];for(let i=0,n=DATA.affixCount(t);i<n;i++){const a=DATA.rollAffix({weapon:w},new Set(aff.map(x=>x[0])),undefined,true);if(a)aff.push(a);}return {k:'w',w,t,aff};};
  /* 永久装备存档（皇宫兵器库购买、勇者属性穿脱强化、出发带入局内只读；新存档 6 格全空） */
  DATA.armoryPrice = { weapon: [60, 150, 600], armor: [40, 100, 400], stone: [10, 25, 60] };
  DATA.slotUnlock = { 2: 100, 3: 300 };
  DATA.slotTierCost = { 1: [0, 80, 200], 2: [0, 120, 260], 3: [0, 160, 320] };
  DATA.gearStore = {
    empty: () => ({ eq: { main: null, helm: null, armor: null, belt: null, boots: null, acc: null }, gbag: [], stones: { 1: 0, 2: 0, 3: 0 } }),
    load() {
      const base = this.empty();
      try {
        const raw = JSON.parse(localStorage.getItem('xsyz-gear') || 'null');
        if (raw && typeof raw === 'object') {
          if (raw.eq && typeof raw.eq === 'object') {
            for (const k of ['main', 'helm', 'armor', 'belt', 'boots', 'acc']) {
              const it = raw.eq[k];
              if (!it) continue;
              if (k === 'main' && it.t) base.eq.main = { k: 'w', w: it.w || 'sword', t: it.t, aff: Array.isArray(it.aff) ? it.aff : [] };
              else if (k !== 'main' && it.id && DATA.gear[it.id]) base.eq[k] = { k: 'g', id: it.id, t: it.t || 1, aff: Array.isArray(it.aff) ? it.aff : [] };
            }
          }
          if (Array.isArray(raw.gbag)) {
            base.gbag = raw.gbag.filter(it => it && ((it.k === 'w' && it.t) || (it.id && DATA.gear[it.id]))).map(it => it.k === 'w' ? { k: 'w', w: it.w || 'sword', t: it.t, aff: Array.isArray(it.aff) ? it.aff : [] } : { k: 'g', id: it.id, t: it.t || 1, aff: Array.isArray(it.aff) ? it.aff : [] });
          }
          if (raw.stones && typeof raw.stones === 'object') {
            for (const t of [1, 2, 3]) base.stones[t] = Math.max(0, +raw.stones[t] || 0);
          }
        }
      } catch (e) {}
      return base;
    },
    save(g) { try { localStorage.setItem('xsyz-gear', JSON.stringify(g)); } catch (e) {} }
  };
})();
// 旧技能补齐标签，与词条和跨系判断使用同一份数据。
for (const [id,s] of Object.entries(DATA.skills)) if(!s.tags) {
  const fire=['staff','meteor','pyroblast','flame'],ice=['nova','blizzard','icewall','winter'],lightning=['chain','thunder','balllightning','stormeye'];
  s.tags=[s.w==='sword'?'斩':s.w==='spear'?'刺':s.w==='bow'?'射':s.w==='gun'?'数码':fire.includes(id)?'火':ice.includes(id)?'冰':lightning.includes(id)?'雷':id==='pillar'?'圣光':s.w==='staff'?'奥术':'斩'];
}

Object.assign(DATA.skills.h_smite,{healCap:.005});Object.assign(DATA.skills.h_verdict,{healCap:.015});Object.assign(DATA.skills.d_reap,{healCap:.01});Object.assign(DATA.skills.d_siphon,{healCap:.015});Object.assign(DATA.skills.d_blood,{healCap:.02});Object.assign(DATA.skills.d_feast,{healCap:.02});Object.assign(DATA.skills.d_harvest,{healCap:.02});

/* 12/02 补齐全部 61 本技能书的线性 Lv3/5/7 进化文案（与 skills.js 实装一致，无分支弹窗） */
(function () {
  const U = {
    huntingblade: ['斩击段数 3→4', '每次命中对周围溅射 45% 伤害', '收尾斩必定爆发并提升至 2.5 倍伤害'],
    sworddomain: ['剑阵半径 +25%', '持续时间 3→4 秒，命中附带流血', '结束时四周飞剑 12→16 道'],
    hundred: ['连刺距离 +25%', '连刺段数增加', '最后一段追加强力冲击波'],
    meteorjavelins: ['流星标数量 5→7', '落点范围扩大并附带缓滞', '结束后中心爆发大型震波'],
    returningthrust: ['突刺与回马枪距离 +25%', '突进过程也造成 50% 伤害且无敌延长', '回马枪命中眩晕 0.4 秒'],
    knightcharge: ['冲锋距离 +25%', '冲锋宽度扩大且无敌延长', '终点爆发范围冲击波'],
    falcondive: ['俯冲波次 3→4', '落点产生范围气浪溅射', '每波猎鹰数量 1→2 只'],
    moonshower: ['月箭落点半径扩大', '箭雨频率加快并附带缓滞', '收尾大月箭范围扩大、伤害提升至 4 倍'],
    magicmissiles: ['飞弹数量 4→6 发', '飞弹自动追踪敌人', '飞弹获得 2 次穿透'],
    fireburst: ['火球爆炸半径扩大', '落点留下 2 秒持续火池', '爆炸后追加一次大范围二段爆燃'],
    icewall: ['冰墙长度 +25%', '持续 2→3 秒且缓滞层数翻倍', '碎裂范围与伤害提升至 1.5 倍'],
    balllightning: ['电球范围扩大', '持续时间延长并附带缓滞', '额外召唤 1 颗电球'],
    arcaneorb: ['奥术弹爆炸半径扩大', '持续延长且每次双发爆发', '额外召唤 1 颗奥术球'],
    firestorm: ['烈焰波次 4→6 道', '火焰宽度大幅增加', '末道火焰触发大范围爆燃'],
    gravitywell: ['引力井半径扩大', '持续延长并附带缓滞', '结束时引力塌缩范围与伤害大幅提升'],
    mirrorbarrage: ['镜像数量 3→5 面', '暗影弹获得 3 次穿透', '收尾奥术爆裂范围与伤害提升'],
    g_fast: ['射速提升、弹丸 +2 发', '弹丸获得穿透效果', '末发发射高伤大像素弹'],
    g_spread: ['散射弹数 5→7 发', '弹丸命中附带短暂缓滞', '额外发射一轮延迟散射'],
    g_bomb: ['爆炸半径 +25%', '爆炸附带灼烧效果', '落地后分裂出 2 颗小炸弹'],
    g_head: ['光束宽度扩大、伤害 +15%', '命中后向周围溅射破片伤害', '击杀目标时触发震波扩散'],
    g_clear: ['方块线长度 +25%', '命中附带缓滞', '收尾消除伤害提升并扩大范围'],
    g_chomp: ['吞噬上限 5→8 只', '召唤物往返持续延长并扩大啃咬震波', '结束时释放大范围咀嚼冲击波'],
    g_missile: ['导弹爆炸半径 +25%', '额外发射 1 枚追踪导弹', '命中后留下持续燃烧区'],
    g_claw: ['抓取范围扩大', '摔落伤害提升并附带眩晕', '落地后追加一次范围震荡'],
    g_tank: ['坦克持续延长、炮弹加速', '炮弹爆炸附带小范围溅射', '结束时触发自爆冲击波'],
    g_ko: ['巨字母范围扩大', '命中附带眩晕 0.6 秒', '追加一层大范围冲击震波'],
    g_marble: ['钢珠数量 2→3 颗', '反弹范围扩大且伤害 +20%', '每次弹跳额外释放电火花震波'],
    u_palm: ['气浪射程 +25%', '击退增强并附带缓滞', '末端触发二段气浪冲击'],
    u_fist: ['石拳宽度扩大、伤害 +15%', '命中附带 0.5 秒眩晕', '路径终点爆发碎岩震波'],
    u_titan: ['巨拳砸击范围扩大', '落点留下减速裂地', '追加一次二段地震余波'],
    u_sweep: ['扫腿半径扩大', '摔倒控制时间延长至 1 秒', '扫腿后追加一圈范围气浪'],
    u_rift: ['地裂长度 +25%', '地裂宽度扩大并附带缓滞', '地裂沿线追加二次喷发'],
    u_stomp: ['冲击波半径 +20%', '冲击波次数 3→4 圈', '末圈附加眩晕与双倍伤害'],
    u_knives: ['飞刀数量 3→5 把', '飞刀获得穿透效果', '命中附带流血效果'],
    u_ring: ['刃环数量 12→16 道', '刃环飞行距离 +25%', '命中附带流血并提升伤害'],
    u_daggers: ['匕首雨范围扩大', '持续延长且附带缓滞', '结束时落下一波强化匕首齐射'],
    u_poison: ['毒雾范围 +25%', '毒雾持续 3→4 秒', '毒雾内敌人受到缓滞且毒伤 +25%'],
    u_venom: ['毒镖数量 7→9 支', '中毒持续延长、每跳伤害提升', '齐射后追加第二波毒镖'],
    u_plague: ['传染半径扩大', '传染间隔缩短且毒伤提升', '死亡毒雾范围与持续时间翻倍'],
    u_bash: ['扇形冲击范围扩大', '眩晕时间 0.5→0.9 秒', '命中同时获得短暂护盾'],
    u_wall: ['盾墙推击范围扩大', '盾墙持续延长并附带缓滞', '盾墙结束时再爆发一次反弹冲击波'],
    u_bulwark: ['巨盾砸地范围扩大', '推开碰撞伤害提升 50%', '砸地后追加一圈外扩地震波'],
    h_pages: ['追踪书页 6→8 张', '书页命中触发小范围圣光溅射', '书页增至 10 张且伤害 +20%'],
    h_sword: ['落剑预警缩短至 0.7 秒', '额外降下 1 道偏置审判光剑', '落剑命中必定附带审判印记'],
    h_smite: ['圣光柱范围 +25%', '额外劈落 1 道圣光柱', '命中回血并附带 1.2 秒缓滞'],
    h_shield: ['护盾值 6%→9% 最大生命', '圣光震波范围 +30% 并附带缓滞', '护盾期间额外再爆发一次圣光震波'],
    h_water: ['圣水区域范围 +25%', '持续时间 3→4 秒', '圣水区域内敌人持续受到缓滞'],
    h_beam: ['光束宽度 35→50', '扫射持续时间 +30%', '扫射终点降下一道圣光柱爆发'],
    h_verdict: ['审判引爆上限 6→8 名', '无印记时也会对最近 2 敌降下天罚', '裁决伤害 +30%'],
    h_seraph: ['横扫范围 200→240', '圣焰终结伤害 +30%', '额外追加一次炽天使半程横扫'],
    d_reap: ['收割扇形半径 +20%', '命中附带流血效果', '吸血上限翻倍并追加一道收割余波'],
    d_return: ['飞镰射程 200→250', '飞镰判定宽度 30→44', '回程伤害 +35% 并附带缓滞'],
    d_curse: ['诅咒目标上限 3→5 名', '施放时自身周围扩散暗影震波', '暗影直伤 +35% 并附带 2 秒缓滞'],
    d_hook: ['灵魂钩索目标 +1 名', '拉回后在目标周围触发暗影斩溅射', '命中必定附带诅咒印记'],
    d_siphon: ['虹吸连接上限 5→7 名', '虹吸索敌与维持半径 +25%', '持续延长 0.5 秒且每跳伤害 +10%'],
    d_burst: ['诅咒爆裂范围扩大并溅射周围', '无诅咒怪时也会对最近敌人触发暗影爆', '爆裂伤害 +30%'],
    d_blood: ['血月斩半径 +20%', '命中附带流血效果', '追加一道血月余波且吸血 +50%'],
    d_death: ['死神印记额外标记 +1 名目标', '易伤延长至 5 秒、精英斩杀线提至 18%', '印记暗影直伤 +40% 并附带诅咒'],
    d_feast: ['索敌半径 220→270', '无诅咒时也会吸取最近 3 敌魂火', '伤害 +25% 且命中直接召唤骷髅'],
    d_harvest: ['普通怪斩杀线 25%→32%', '全周收割范围 200→245', '额外追加一道全周收割余波'],
    d_grave: ['墓碑数量 3→4 座', '墓碑脉冲半径 38→52', '墓碑持续 3→4.5 秒并附带缓滞']
  };
  for (const [id, [l3, l5, l7]] of Object.entries(U)) {
    if (DATA.skills[id]) Object.assign(DATA.skills[id], { l3, l5, l7 });
  }
})();

// 各技能共用的熟练度成长；独有效果只列实际存在的等级分支。
DATA.skillGrowthText = '通用熟练度：第2、4、6格各增加10%基础伤害；第7格前摇、后摇各缩短0.05秒（受攻速影响）。伤害还受属性、装备与敌方防御影响。';

// Extend this list as later chapters become available. Replay never writes a seen marker.
DATA.storyChapters = [{ id: 1, name: '第一章 · '+(DATA.chapters[0].title||DATA.chapters[0].name), src: 'demo/chapter.html' }];

// 12/01 技能强度校准：按 AI 站桩 240 秒实测，把各阶输出拉到同一档（1 阶 1900 / 2 阶 2200 / 3 阶 2500 / 4 阶 3000），系数 = 目标 ÷ 实测，限制在 0.65–1.5。
// 12/01 第二轮：按靶场实测（同阶单体目标 10/14/18/25，群体区间 60–200/120–400/250–700/500–2000）再乘一次系数，范围 0.5–2。
// 只缩放每段伤害 dmg，并同步改说明里「N伤」的数字。想调某个技能，改这张表即可（1 = 不变）。
(function () {
  const F = {"starfall":0.85,"orbs":0.65,"d_blood":0.358,"h_seraph":0.9,"mirrorbarrage":3.5,"g_claw":0.637,"chain":1.073,"g_clear":0.64,"thunder":1.8,"pillar":1.0,"u_poison":1.24,"homing":1.155,"rain":0.8,"g_chomp":0.85,"gravitywell":0.95,"h_beam":0.95,"d_harvest":0.8,"h_water":0.85,"abyss":3.25,"u_titan":1.2,"moonshower":3.36,"u_daggers":1.56,"g_ko":1.26,"pierce":1.05,"d_siphon":2.376,"drill":1.992,"g_tank":1.47,"u_ring":2.7,"rising":1.045,"sworddomain":1.625,"staff":0.8,"u_plague":1.82,"sword":0.85,"u_fist":3.08,"hundred":1.662,"d_return":0.85,"g_marble":2.525,"sweep":1.402,"g_fast":0.85,"u_stomp":1.35,"d_reap":0.54,"spear":1.125,"wave":1.785,"meteorjavelins":2.1,"whirl":0.81,"u_bulwark":1.45,"u_palm":1.925,"fireburst":1.1,"h_pages":1.9,"phantom":1.54,"javelin":0.95,"barrage":2.3,"holysword":1.5,"arcaneorb":1.2,"flash":1.147,"storm":1.4,"d_grave":1.5,"falcondive":1.938,"magicmissiles":1.1,"u_rift":3.044,"g_head":1.04,"g_missile":2.03,"nova":1.15,"h_smite":1.4,"u_sweep":1.45,"huntingblade":1.5,"blizzard":2.5,"u_venom":3.0,"dragon":3.0,"guard":3.0,"u_knives":1.5,"d_curse":1.5,"leap":1.55,"u_bash":2.0,"knightcharge":3.5,"returningthrust":1.15,"cyclone":2.0,"bow":1.65,"g_bomb":0.65,"d_hook":2.0};
  const r1 = v => Math.round(v * 10) / 10;
  for (const [id, k] of Object.entries(F)) { const S = window.DATA.skills[id]; if (!S || !S.dmg) continue;
    S.dmg = r1(S.dmg * k);
    for (const key of ['brief', 'desc']) if (typeof S[key] === 'string') S[key] = S[key].replace(/(\d+(?:\.\d+)?)伤/g, (m, n) => r1(+n * k) + '伤'); }
  window.DATA.balance = F;
})();

// 12/02 头目 / 精英的称号和名字（屏幕上方血条显示「称号 · 名字」）；参考西方奇幻风格，不用叠词
DATA.bossNames = {
  gob_emperor: ['裂隙之主', '莫尔加斯'], gob_king: ['腐冠之王', '格鲁巴克'], gob_chief: ['铁颚酋长', '拉格诺'], gob_paladin: ['白狼骑士', '塞弗里克'],
  gob_giant: ['宫门守卫', '布隆德'], gob_troll: ['祭坛屠夫', '莫格罗'], gob_hero: ['禁卫百夫长', '卡瑞克'], gob_necro: ['唤骨祭司', '维克萨'],
  gob_shaman: ['浊泉巫婆', '默拉'], gob_drum: ['战鼓督军', '托姆巴尔'], gob_archer: ['林梢冷箭', '斯里克'], gob_bomb: ['爆破手', '法兹尔'],
  gob_wolf: ['猎场头领', '瓦尔格'], gob_boar: ['冲撞队长', '博格达'], gob_rock: ['泥岩巨像', '格兰尼克'], wolf_free: ['银背头狼', '芬里斯'],
  gob_captain: ['刀疤队长', '斯卡格'], gob_blade: ['碎刃', '斯卡格'], gob_shield: ['铁壁', '霍尔德'], gob_mage: ['焦焰术士', '泽格'], gob_thrower: ['碎石手', '戈恩'], gob_ghost: ['林中怨灵', '欧瑞斯'],
};
DATA.stationLines = {
  1: { h: '这像素画风……我真掉进游戏里了？', e: '我回来了……这里已不再属于精灵。', p: '勇者，先活下来！我帮你引出力量！' },
  2: { h: '哨塔上有人放冷箭，先把塔拆了！', e: '这里，曾是我们第一道防线。', p: '那是精灵的第一道防线……全烧了。' },
  3: { h: '敲鼓的真吵，快截住吹号手！', e: '它们砍倒古树，盖起自己的兵营。', p: '别让吹号手读完条，援军会涌来！' },
  4: { h: '满地狼脚印，小心别被包抄。', e: '这是我们的猎场……现在成了它们的狼窝。', p: '王子曾在这里练箭……注意狼群！' },
  5: { h: '村子烧成这样……它们还在废墟上扎营。', e: '门上刻着族人的字：我们去圣树下了。', p: '屋顶上有弓手和法师，小心脚下的泥地！' },
  6: { h: '腐冠之王就在圣树下等着我们！', e: '圣树已被砍倒……父王和族人……', p: '小心白狼骑士和哥布林王！' },
  7: { h: '骷髅打不完，先把死灵法师拆了！', e: '连圣树祭坛也被裂缝污染了。', p: '祭坛被裂缝污染，皇宫就在前方！' },
  8: { h: '锻造炉在喷火，正好用来烤铁甲！', e: '皇宫外围已被重兵把守。', p: '小心锻造炉火焰，敌我都会受伤！' },
  9: { h: '王座后就是裂缝……最后一战了！', e: '父王守到了最后，这一战交给我！', p: '打倒哥布林皇帝，裂缝就能合上！' }
};
DATA.bossLines = {
  gob_chief: { enter: '这营地归大爷了！小的们上！', half: '有点本事，再吃我一锤！', skill: '都别偷懒！给我围死他！', die: '可恶……大王会替我报仇的……' },
  gob_paladin: { enter: '白狼听令！碾碎这个外来者！', half: '尝尝圣树暗盾的滋味！', skill: '幽灵们！从阴影里撕碎他！', die: '白狼……快跑……大王小心……' },
  gob_king: { enter: '连圣骑士都输了？本王亲自来！', half: '别太得意！这片森林是我的！', skill: '部落的崽子们，全部压上去！', die: '哼！这账记着，我去搬救兵！' },
  gob_giant: { enter: '吼——！谁也不准进皇宫！', half: '好痛！我要把你拍成肉饼！', skill: '吃我一记攻城重砸！', die: '咕咚……门……守不住了……' },
  gob_hero: { enter: '皇家禁卫在此，受死吧！', half: '身手不错，躲得过连斩吗？', skill: '禁卫列阵，封死他的退路！', die: '陛下……属下尽力了……' },
  gob_emperor: { enter: '哥布林王真没用，本皇亲自收场！', half: '乱码沸腾！整个卡带归我管！', skill: '裂缝的奴仆们，全部涌出来！', die: '王冠……碎了？裂缝怎么关了……' }
};
DATA.terms = [
  ['缓滞', '每层使敌人移速降低 15%，最多 3 层；第 4 次挂上时触发冰冻，并造成 6 点法术伤害。同一个敌人 2 秒内只会冰冻一次。', '状态'],
  ['冰冻', '由缓滞触发，定身 1 秒并打断抬手。精英时间减半；小头目免疫；首领不会冰冻，改为挂上失衡。', '状态'],
  ['减速', '一次性的减速效果，不叠层、不会冰冻，持续时间结束就恢复。', '状态'],
  ['灼烧', '持续 3 秒，每 0.5 秒造成一次法术伤害，每次为命中伤害的 20%。', '状态'],
  ['流血', '最多 5 层，持续 4 秒，每 0.5 秒按层数造成伤害（每层为命中伤害的 12%）。', '状态'],
  ['易伤', '每层让目标多受 5% 伤害，可以叠加。', '状态'],
  ['浮空', '被挑飞的敌人短暂无法行动；带「浮空易伤」的技能打中浮空目标，伤害 +30%。', '状态'],
  ['硬控', '眩晕、定身、浮空、冰冻的统称。被硬控后 3 秒内不会再被硬控；精英时间减半，小头目和首领免疫。', '状态'],
  ['破绽', '剑系标记，叠满 3 层自动引爆（剑+剑职业为 5 层）。幻影斩击、断罪一击、猎杀之刃会直接引爆。', '标记'],
  ['失衡', '枪系标记，持续 2.5 秒，叠满自动引爆。扇影连刺、螺旋贯穿命中失衡目标时追加 8 点伤害。', '标记'],
  ['猎物', '弓系标记，同一时间只能标记 1 个敌人（弓+弓职业 2 个）。穿甲重矢、流星箭会引爆，追加 8 点伤害。', '标记'],
  ['审判', '圣典标记，叠满自动引爆，造成法术伤害（圣典+圣典职业为 5 层）；装备圣典时引爆还会回复 0.5% 生命。', '标记'],
  ['诅咒', '镰刀标记，挂着诅咒的敌人受到的伤害 +10%；叠满引爆，引爆时扩散给附近敌人。', '标记'],
  ['引爆', '把敌人身上的标记一次结算成伤害，引爆伤害无视铁甲和魔抗。', '标记'],
  ['元素反应', '火击冰冻触发「融化」：对目标及周围 30 范围内敌人造成基础 10 点法术伤害，随主技能加成放大，法杖印记可再提高；三阶法杖范围为 39。雷击缓滞触发「感电」：闪电链会消耗缓滞。法杖+法杖职业保留缓滞和冰冻，反应后下一次法术范围 +20%。没有其他火、冰、雷组合反应。', '标记'],
  ['铁甲', '受到的物理伤害 −30%，建议用法术克制。', '体质'],
  ['魔抗', '受到的法术伤害减半，建议用物理克制。', '体质'],
  ['灵体', '物理伤害 −30%、法术伤害 +20%，可以穿过其他怪物。', '体质'],
  ['弱点', '怪物怕某类技能时，该类技能伤害 ×1.5，命中时头上会跳「弱点!」。', '体质'],
  ['盾兵', '正面挡下 70% 伤害，挡够次数盾会碎；从背后打不挡。', '体质'],
  ['精英 / 小头目 / 首领', '敌人的三档强度。精英受硬控时间减半，小头目和首领免疫硬控（首领会改挂失衡）。', '体质'],
  ['羁绊', '技能栏里同一系技能书凑够 3 本或 5 本时，激活本系伤害加成和一条额外属性。', '系统'],
  ['主修辅修', '誓约印记第 1 格为主修（100% 效果），其余格为辅修（50% 效果）。', '系统'],
  ['连击', '掌机系打中敌人累积连击，打中有异常状态的敌人多叠 1 层；部分技能消耗 3 层连击打出额外伤害。上限：普通 10 层，带掌机流派印记时 15 层，掌机+掌机职业 20 层（职业上限优先）。', '系统'],
  ['熟练度', '技能书练级用的经验，练满就能转职。', '系统'],
  ['转职 / 职业连携', '两本技能书合成一本职业书；不同组合有专属联动，例如弓+圣典时，引爆猎物会挂上 1 层审判。', '系统'],
  ['数量强化', '技能分投射、挥砍、落点、召唤四类，「数量 +1」类效果只对对应类别的技能生效。', '系统'],
  ['刻印', '在矮人商人那里花 5 铜钱，让某本技能书本局不再出现在掉落和商店里。', '系统'],
  ['背刺', '从敌人背后攻击。背袭之誓：命中背后或被冻结、眩晕、缓滞的敌人时，伤害 +20%（按印记等级和主修辅修倍率计算）；猫族寻宝客米卡：从背后攻击伤害 +25%。', '系统']
];
/* 12/02 全部技能的数量强化分类（shot 投射 / slash 挥砍 / drop 落点范围 / summon 召唤持续） */
(function () {
  const Q = {
    /* 掌机 */
    g_fast: 'shot', g_spread: 'shot', g_bomb: 'drop', g_head: 'shot', g_clear: 'drop',
    g_chomp: 'summon', g_missile: 'shot', g_claw: 'drop', g_tank: 'summon', g_ko: 'drop', g_marble: 'summon',
    /* 通用 */
    u_palm: 'slash', u_fist: 'slash', u_titan: 'drop', u_sweep: 'slash', u_rift: 'slash',
    u_stomp: 'drop', u_knives: 'shot', u_ring: 'shot', u_daggers: 'drop', u_poison: 'drop',
    u_venom: 'shot', u_plague: 'summon', u_bash: 'slash', u_wall: 'summon', u_bulwark: 'drop',
    /* 剑 */
    sword: 'slash', whirl: 'slash', guard: 'summon', wave: 'shot', phantom: 'slash',
    flash: 'slash', storm: 'summon', holysword: 'drop', huntingblade: 'shot', sworddomain: 'summon',
    sword_burst: 'drop', sword_gale: 'shot',
    /* 枪 */
    spear: 'slash', sweep: 'slash', javelin: 'shot', hundred: 'slash', rising: 'slash',
    drill: 'shot', leap: 'drop', dragon: 'summon', meteorjavelins: 'drop', returningthrust: 'slash', knightcharge: 'slash',
    thousand_spears: 'drop',
    /* 弓 */
    bow: 'shot', fan: 'shot', homing: 'shot', rain: 'drop', barrage: 'shot',
    pierce: 'shot', cyclone: 'shot', starfall: 'drop', falcondive: 'summon', moonshower: 'drop',
    frost_arrow: 'drop', meteor_arrows: 'shot',
    /* 法杖 */
    staff: 'drop', nova: 'drop', chain: 'shot', pillar: 'drop', orbs: 'drop',
    thunder: 'drop', blizzard: 'summon', abyss: 'summon', magicmissiles: 'shot', fireburst: 'drop',
    icewall: 'summon', balllightning: 'summon', arcaneorb: 'summon', firestorm: 'slash', gravitywell: 'summon', mirrorbarrage: 'summon',
    /* 圣典 */
    h_pages: 'shot', h_sword: 'drop', h_smite: 'drop', h_shield: 'summon', h_water: 'drop',
    h_beam: 'summon', h_verdict: 'drop', h_seraph: 'slash',
    prayer_ring: 'summon', gospel_bell: 'drop', seraph_wings: 'slash', final_judgment: 'drop',
    /* 镰刀 */
    d_reap: 'slash', d_return: 'shot', d_curse: 'drop', d_hook: 'shot', d_siphon: 'summon',
    d_burst: 'drop', d_blood: 'slash', d_death: 'drop', d_feast: 'drop', d_harvest: 'slash', d_grave: 'summon',
    undead_march: 'summon',
    /* 掌机补齐 */
    rolling_pipe: 'summon'
  };
  /* 12/02 新增 11 本技能书（对齐每系至少 12 本，含 Lv3/Lv5/Lv7 修炼与占位图标 reuseIcon） */
  const NEW11 = {
    sword_burst: {
      name: '剑气喷发', sys: '剑', w: 'sword', tier: 2, type: 'str', dt: 'phys', icon: 'sword', reuseIcon: 'wave',
      wu: .35, rc: .45, rg: 160, dmg: 5.5, hitCap: 4, tags: ['斩'], poolV2: true,
      brief: '四周连刺 4 波大范围剑气', desc: '身边四周凭空刺出多道剑气，连刺 4 下，随机刺向周围怪群。',
      l3: '剑气长度与宽度 +25%', l5: '每波多刺出 1 道剑气', l7: '第 4 波额外触发全周剑气震爆'
    },
    sword_gale: {
      name: '乱舞剑风', sys: '剑', w: 'sword', tier: 2, type: 'str', dt: 'phys', icon: 'sword', reuseIcon: 'whirl',
      wu: .3, rc: .45, rg: 240, dmg: 11.5, tags: ['斩'], poolV2: true,
      brief: '向 4 个方向齐发穿透剑风', desc: '向随机 4 个方向发射高速宽幅剑气，直飞屏幕边缘并穿透沿途敌人。',
      l3: '剑气宽度 +25%', l5: '命中附加流血', l7: '发射方向增至 6 个'
    },
    frost_arrow: {
      name: '霜华之矢', sys: '弓', w: 'bow', tier: 2, type: 'agi', dt: 'magic', icon: 'bow', reuseIcon: 'nova',
      wu: .4, rc: .45, rg: 220, dmg: 5.5, tags: ['射', '冰'], poolV2: true,
      brief: '冰箭落地炸开寒气并叠缓滞', desc: '射出冰箭砸向怪群炸开大范围寒气，叠加缓滞并留存 2 秒寒霜领域。',
      l3: '寒气与冰雾范围 +25%', l5: '落地爆炸额外多叠 1 层缓滞', l7: '冰雾结束时引发碎冰二次爆发'
    },
    meteor_arrows: {
      name: '流星散矢', sys: '弓', w: 'bow', tier: 3, type: 'agi', dt: 'phys', icon: 'bow', reuseIcon: 'fan',
      wu: .5, rc: .5, rg: 250, dmg: 18, tags: ['射'], poolV2: true,
      brief: '远射大箭炸裂 8 支散矢', desc: '大箭射向远处炸开分裂出 8 支穿透小箭，命中精英或首领时分裂翻倍。',
      l3: '爆炸范围与小箭射程 +25%', l5: '小箭可额外穿透 2 名敌人', l7: '基础分裂增至 12 支小箭'
    },
    prayer_ring: {
      name: '祈祷之环', sys: '圣典', w: 'tome', pose: 'staff', tier: 1, type: 'int', dt: 'magic', icon: 'fire', reuseIcon: 'h_water',
      wu: .3, rc: .4, rg: 180, dmg: 4.2, tick: .5, duration: 3, hitCap: 6, tags: ['圣光'], poolV2: true,
      brief: '3 秒圣光环持续伤害并挂审判', desc: '围绕自身展开 3 秒祈祷光环，每 0.5 秒造成大范围圣光伤害并施加审判。',
      l3: '光环半径 +25%', l5: '光环持续延长至 4 秒', l7: '结束时圣光震爆并额外造成一次伤害'
    },
    gospel_bell: {
      name: '福音圣钟', sys: '圣典', w: 'tome', pose: 'staff', tier: 2, type: 'int', dt: 'magic', icon: 'fire', reuseIcon: 'h_smite',
      wu: .4, rc: .45, rg: 220, dmg: 8.5, hitCap: 3, tags: ['圣光'], poolV2: true,
      brief: '天降圣钟外扩声波并眩晕', desc: '天降大钟砸地眩晕敌人 0.4 秒，钟声一圈圈向外扩散冲击整片怪群。',
      l3: '钟声外扩半径 +25%', l5: '外扩声波命中同时施加审判', l7: '声波扩散增至 3 圈并震退敌人'
    },
    seraph_wings: {
      name: '熾天之翼', sys: '圣典', w: 'tome', pose: 'staff', tier: 3, type: 'int', dt: 'magic', icon: 'fire', reuseIcon: 'h_seraph',
      wu: .5, rc: .55, rg: 185, dmg: 9, hitCap: 2, tags: ['圣光'], poolV2: true,
      brief: '展开巨型光翼横扫大片扇形', desc: '身后展开炽白光翼向前方交叉抽打两下，扫荡超大扇形范围内的敌人。',
      l3: '光翼扫荡范围 +25%', l5: '光翼命中附加审判', l7: '第二击向前喷射 5 枚穿透圣羽'
    },
    final_judgment: {
      name: '终焉审判', sys: '圣典', w: 'tome', pose: 'staff', tier: 4, type: 'int', dt: 'magic', icon: 'fire', reuseIcon: 'h_verdict',
      wu: .7, rc: .7, rg: 260, dmg: 5.5, tick: .25, duration: 3, hitCap: 12, tags: ['圣光'], poolV2: true,
      brief: '3 秒十字光柱轰击，审判目标双倍伤', desc: '3 秒内连续降下巨型十字光柱轰击怪群，优先锁定审判目标且伤害翻倍。',
      l3: '十字光柱宽度与长度 +25%', l5: '落点留下 1.5 秒圣焰持续灼烧', l7: '结束时降下超大终焉十字轰击怪群'
    },
    thousand_spears: {
      name: '千枪地刺', sys: '枪', w: 'spear', tier: 3, type: 'str', dt: 'phys', icon: 'spear', reuseIcon: 'rising',
      wu: .5, rc: .5, rg: 180, dmg: 9.2, hitCap: 2, tags: ['刺'], poolV2: true,
      brief: '地面连爆 3 波地刺向外推并挑飞', desc: '身边地面刺出密林长枪向外推进 3 波，大范围伤害并将敌人挑飞。',
      l3: '每波地刺半径 +25%', l5: '挑飞目标落地额外受到震地伤害', l7: '向外推进增至 4 波地刺'
    },
    undead_march: {
      name: '亡者行军', sys: '镰刀', w: 'scythe', pose: 'sword', tier: 3, type: 'int', dt: 'magic', icon: 'sword', reuseIcon: 'd_grave',
      wu: .55, rc: .55, rg: 240, dmg: 18.5, hitCap: 2, tags: ['黑暗'], poolV2: true,
      brief: '幽魂士兵列阵踏过怪群并挂诅咒', desc: '召唤一列幽魂士兵沿直线踏过怪群，施加诅咒且死亡时有几率化作骷髅。',
      l3: '幽魂军阵宽度 +25%', l5: '行军至终点后折返再踏一次', l7: '行军结束额外召唤 2 只骷髅助战'
    },
    rolling_pipe: {
      name: '滚动管道', sys: '掌机', w: 'gun', pose: 'bow', tier: 2, type: 'agi', dt: 'phys', icon: 'bow', reuseIcon: 'g_tank',
      wu: .4, rc: .45, rg: 240, dmg: 6.2, hitCap: 3, tags: ['数码'], poolV2: true,
      brief: '复古金属管道向前碾压并撞边弹回', desc: '掷出像素金属管道向前高速滚动碾过整排怪物，撞到边缘后弹回一次。',
      l3: '管道宽度与碾压范围 +25%', l5: '弹回后的碾压伤害与速度 +25%', l7: '最多可撞边弹回 2 次'
    }
  };
  /* 12/02 正式图标已画好（art/ui2/sk/<id>.png），不再借用占位 */
  Object.assign(DATA.skills, NEW11);
  DATA.skillQty = Q;
  for (const id of Object.keys(DATA.skills)) DATA.skills[id].qty = Q[id] || 'drop';
})();

/* Skill finishing pass: automatic, single-track milestones only. */
(() => {
  const ranges={nova:95,whirl:105,blizzard:120,sweep:115,sword:115,storm:115,guard:120,fan:145,flash:140};
  for(const [id,rg] of Object.entries(ranges))DATA.skills[id].rg=rg;
  const milestones={
    guard:{l3:'飞剑增至2把，每把接触次数由6增至8次',l5:'飞剑持续时间增至7.5秒，碰到的怪流血'},
    wave:{l3:'风刃速度与飞行距离 +25%'},
    holysword:{l5:'剑雨半径由24增至30格，命中叠1层缓滞',l7:'收尾巨剑半径由60增至80格，伤害翻倍'},
    leap:{l3:'落地震击半径 +25%',l5:'落点留下2秒雷区，每0.4秒造成15%技能伤害、短暂麻痹并附加失衡'},
    dragon:{l3:'龙魂撕咬范围由34增至40格',l5:'龙魂持续时间 +30%，撕咬附带流血'},
    pillar:{l7:'同时降下3道光柱'},
    thunder:{l3:'落雷命中半径由24增至30格'}
  };
  for(const [id,values] of Object.entries(milestones))Object.assign(DATA.skills[id],values);
  for(const id of ['u_fist','u_rift','u_ring','u_venom','u_wall'])Object.assign(DATA.skills[id],{wu:.45,rc:.45});
  for(const id of ['u_titan','u_stomp','u_daggers','u_plague','u_bulwark'])Object.assign(DATA.skills[id],{wu:.55,rc:.55});
})();

/* Positive weaknesses only; no additional resistance dimensions. */
DATA.chapters[0].profScale=1;
for(const [id,weak] of Object.entries({gob_ghost:['圣光'],skeleton:['圣光'],gob_necro:['圣光'],gob_troll:['火'],wolf_free:['火'],gob_rock:['雷','刺'],gob_shield:['雷','刺'],gob_mage:['斩','射'],gob_shaman:['斩','射']}))DATA.enemies[id].weak=weak;
DATA.enemyTrait=T=>[(T.res==='iron'?'硬甲':T.res==='magic'?'魔抗':T.res==='spirit'?'灵体':T.pdef>=6?'高物防':T.ranged?'远程攻击':'近身攻击'),T.weak?.length?'弱'+T.weak.join('/'):''].filter(Boolean).join(' · ');
DATA.skills.frost_arrow.dt='phys';DATA.skills.rolling_pipe.dt='magic';
(() => {
 const fmt=n=>Number(n.toFixed(2)),s=DATA.skills;
 s.u_venom.brief=`毒镖直伤${fmt(s.u_venom.dmg)}，附带持续毒伤`;
 s.u_venom.desc=`扇形7镖，同目标最多1镖直伤${fmt(s.u_venom.dmg)}；中毒6跳各${fmt(s.u_venom.dmg*2/3)}，间隔0.5秒；移动时每跳额外${fmt(s.u_venom.dmg/3)}。`;
 s.huntingblade.brief=`连续3斩，每斩${fmt(s.huntingblade.dmg)}伤`;
 s.huntingblade.desc=`连续3次追猎斩，每次基础${fmt(s.huntingblade.dmg)}伤；首击挂破绽，收尾对破绽目标追加${fmt(s.huntingblade.dmg*2)}伤。`;
 s.sworddomain.brief=`剑阵每跳${fmt(s.sworddomain.dmg)}伤，结束飞剑`;
 s.sworddomain.desc=`剑阵持续3秒，每0.25秒造成${fmt(s.sworddomain.dmg)}基础伤害；结束向四周放12道飞剑，每道${fmt(s.sworddomain.dmg*7/4)}伤。`;
 s.gravitywell.brief=`引力井每跳${fmt(s.gravitywell.dmg)}伤，结束塌缩`;
 s.gravitywell.desc=`引力井持续2秒，每0.25秒造成${fmt(s.gravitywell.dmg)}基础伤害；结束塌缩造成${fmt(s.gravitywell.dmg*4)}基础伤害。`;
 s.mirrorbarrage.brief=`三面镜影，每弹${fmt(s.mirrorbarrage.dmg)}伤`;
 s.mirrorbarrage.desc=`三面镜影持续3秒，每0.25秒各发1枚${fmt(s.mirrorbarrage.dmg)}伤魔弹；结束在敌群处爆发${fmt(s.mirrorbarrage.dmg*9)}基础伤害。弹幕共享同目标36次上限。`;
})();

/* Shared weapon detail text follows the actual equipped tier. */
DATA.weaponEffect=(w,t)=>[t>=1&&'本系熟练度 +10%',t>=2&&'本系施加的标记持续 +0.5秒',t>=3&&({sword:'引爆破绽时追加飞剑',spear:'位移结束追击附近敌人',bow:'击杀猎物时追加追踪箭',staff:'火焰反应爆炸半径 +30%',gun:'连击满10时追加一发数码弹',tome:'审判光柱命中时，对周围敌人追加一次小光柱（伤害为原光柱的 40%）',scythe:'传播诅咒时附加暗影伤害'}[w]||'本系伤害强化，无额外触发效果')].filter(Boolean).join('；');
DATA.shopOathPool=r=>{const held=new Set((r.slots||[]).filter(Boolean).flatMap(b=>window.JOBS?JOBS.leaves(b):[b]).map(s=>DATA.skills[s.id]?.w));return DATA.oathPool(r).filter(id=>!/^mark_(sword|spear|bow|staff|gun|tome|scythe)$/.test(id)||held.has(DATA.oaths[id].w||id.slice(5)));};

/* Four chapter-one guardians use existing packed art and the miniboss HUD. */
(() => {
 const specs=[['gob_beacon','烽火督军','伯恩加尔',2,300,38,11,'phys'],['gob_tamer','血鞭驯兽师','卡兹洛克',4,380,52,13,'phys'],['gob_burner','焚村者','斯科尔奇',5,420,30,14,'magic'],['gob_riftpriest','裂隙祭司','莫瑞丝',7,500,32,15,'magic']];
 for(const [id,title,name,st,hp,spd,dmg,dtype] of specs){DATA.enemies[id]={name:title,pdef:8,mdef:8,hp,miniHp:hp,fixedHp:true,newBoss:true,spd,reach:60,arc:90,r:55,dmg,wind:.8,cool:2.2,dtype,k:1,spr:id,ai:'boss'};DATA.bossNames[id]=[title,name];const waves=DATA.stations[st-1].waves;waves.at(-1).ex=[...(waves.at(-1).ex||[]),['mini',id]];}
 DATA.enemies.gob_tamer.spr2='gob_tamer2';
 DATA.enemies.gob_tamer2={...DATA.enemies.gob_tamer,name:'徒步驯兽师',spr:'gob_tamer2',spd:30};DATA.bossNames.gob_tamer2=DATA.bossNames.gob_tamer;
 Object.assign(DATA.bossLines,{
 gob_beacon:{enter:'哨塔点火！把这家伙钉死在焦土上！',half:'烽火不灭……援军马上就到！',skill:'警戒号！所有弓手，放箭！',die:'烽火……灭了……'},
 gob_tamer:{enter:'我的狼饿了三天了——上！',half:'没用的畜生！……那我亲自来！',skill:'全体——咬住他！',die:'狼……都散了……'},
 gob_burner:{enter:'这个村子还没烧干净呢！',half:'哈哈哈！再烧旺一点！',skill:'火盆，炸吧！',die:'啊……火……熄了……'},
 gob_riftpriest:{enter:'仪式不容打断，外来者！',half:'精灵的亡魂……都是我的祭品！',skill:'裂缝，开！',die:'仪式……还没……完成……'},
 gob_captain:{enter:'这片林子，归哥布林了！小的们，跟我上！',half:'这道疤……就是这么来的！',skill:'看我的回旋斩！',die:'大哥……我先走一步……'},
 gob_blade:{enter:'这片林子，归哥布林了！',half:'刀……还没钝呢！',skill:'看我的回旋斩！',die:'大哥……我先走一步……'}
 });
})();

/* 称号兼成就：三组、20项，首次奖励总计150永久水晶。 */
(() => {
 const groups={collector:'收集探索',rookie:'通关进度',gobkiller:'战斗挑战',undying:'战斗挑战',gale:'战斗挑战',gambler:'收集探索',gollum:'收集探索',elitehunter:'战斗挑战',curious:'收集探索',savior:'通关进度',kingbane:'通关进度'};
 const rewards={collector:20,savior:20,kingbane:10,elitehunter:10};
 for(const t of DATA.titles){t.group=groups[t.id];t.reward=rewards[t.id]||5;t.icon=t.id;}
 Object.assign(DATA.titles.find(t=>t.id==='collector'),{fx:{dmg:.05,hp:.05},d:'毕业加成：伤害 +5%、生命上限 +5%'});
 Object.assign(DATA.titles.find(t=>t.id==='rookie'),{fx:{hp:.05,dmg:-.01},d:'生命上限 +5%<br><span class="bad">伤害 −1%</span>'});
 Object.assign(DATA.titles.find(t=>t.id==='kingbane'),{how:'击败第6站哥布林王',need:r=>!!r.ach?.king6});
 Object.assign(DATA.titles.find(t=>t.id==='savior'),{how:'通关第一章，击败哥布林皇帝',need:r=>!!r.ach?.emperor||(r.wins||0)>=1});
 const list=[
 ['firstboss','破阵先锋','通关进度','击败任意首领或小头目','boss',5],
 ['career','职业初成','通关进度','完成1次一转','career',5],
 ['finalcareer','百炼成宗','通关进度','完成1次最终转职','finalcareer',10],
 ['fivebond','同道之力','战斗挑战','激活任意流派5件套羁绊','fivebond',5],
 ['flawless','毫发无伤','战斗挑战','从首领出场到击败它期间不受伤','flawless',10],
 ['speedrun','疾行勇者','战斗挑战','15分钟内通关第一章','speedrun',5],
 ['masterbook','炉火纯青','战斗挑战','把任意技能练到Lv7','masterbook',5],
 ['explorer','遍历战区','收集探索','到访第一章全部9站','explorer',5],
 ['bookworm','博览群书','收集探索','收集30种技能书','bookworm',5]];
 for(const[id,name,group,how,flag,reward]of list)DATA.titles.push({id,name,group,how,reward,icon:'rookie',fx:{},d:'成就纪念称号 · 无数值加减',need:r=>!!r.ach?.[flag]});
})();

/* 跨页面共用的故事与无尽称号。 */
for(const[id,name,how]of [['hero37','第37位勇者','遇到笔记、存档幽灵与墓碑'],['metauthor','见过作者的人','遇到非常稀有的作者奇遇']])DATA.titles.push({id,name,how,group:'收集探索',icon:'curious',reward:5,fx:{},d:'故事纪念称号',need:r=>!!r.eventStory?.[id]});
DATA.titles.push({id:'endlesswalker',name:'无尽行者',how:'无尽模式守住第30波',group:'战斗挑战',reward:10,icon:'gale',fx:{},d:'踏过深渊30层的纪念',need:()=>Number(JSON.parse(localStorage.getItem('xsyz-challenges')||'{}').endless||0)>=30});

/* 12/03 审定台词，逐字取自待办文档三批原文。 */
Object.assign(DATA.bossLines,{"gob_chief": {"enter": "谁让你们停下来的？！军饷不想要了是吧！", "half": "一个人都打不过？今天全体加练！", "skill": "全部给我上！谁后退扣一个月口粮！", "die": "我的……军饷……还没发……"}, "gob_paladin": {"enter": "报上名来，外来者！骑士只与有名之人决斗！", "half": "好剑法……可惜，骑士从不认输！", "skill": "以白狼之名——冲锋！", "die": "输给你……不丢人……白狼，回家吧……"}, "gob_king": {"enter": "圣骑士那个废物……算了，本王亲自出手！", "half": "哼，本王今天只是腰不太好！", "skill": "崽子们！谁替本王挡刀，赏一整只烤羊！", "die": "这……这不算！本王是让着你的！"}, "gob_giant": {"enter": "卡瑞克，这个小不点交给我！", "half": "好痛……卡瑞克，你没事吧？！", "skill": "不准欺负我兄弟！！！", "die": "卡瑞克……门……交给你了……"}, "gob_hero": {"enter": "……拔剑。", "half": "……有点意思。", "skill": "……斩。", "die": "……好剑。"}, "gob_emperor": {"enter": "欢迎来到本皇的卡带。存档？你已经没有存档了。", "half": "够了！让你看看这盘卡带真正的样子——", "skill": "按暂停也没用！这一关由本皇说了算！", "die": "告诉那个写代码的……下一章……本皇还会回来……"}});
DATA.eliteLines={"gob_archer": "别动，我还没瞄准。", "gob_bomb": "别靠近我！我自己都怕炸！", "gob_shield": "你打你的，我挡我的。", "gob_thrower": "接好了——别用脸接！", "gob_drum": "咚！咚！给我跑起来！", "gob_wolf": "嗷呜——！它们闻到你的味道了！", "gob_boar": "让开让开！刹车坏了！", "gob_rock": "……（地面在震）", "gob_shaman": "嘻嘻……你的血，闻起来真甜。", "gob_necro": "别躺了，都起来加班！", "gob_mage": "我念咒很慢，但很疼。", "gob_ghost": "好冷……陪我一起冷吧……", "gob_troll": "新鲜的肉！今天加餐！", "wolf_free": "（一声长嚎，铁笼都在震）"};
DATA.merchantLines={"greet": ["嘿嘿，要买点什么？", "好货不等人！", "铜钱带够了吗？", "今天的货，昨天还在哥布林手里呢。", "别问来路，问就是捡的。", "我这儿的东西，比皇宫的便宜……一点点。"], "buy": "成交！下次再来啊！", "poor": "没钱？那就别摸我的货。", "sale": "快看那件！亏本甩卖，就今天！"};
DATA.lowHealthBlessLine="你伤得好重……先喝药，赐福等一下也不迟。";
