/* 基础脏话过滤；不收集或记录输入内容。 */
const chinese=['傻逼','傻比','煞笔','操你','草你妈','肏','妈的','他妈的','狗日','婊子','贱人','死全家','去死','狗屎'];
const english=['fuck','fucking','fucker','motherfucker','shit','bullshit','bitch','asshole','cunt','dickhead','nigger','faggot'];
export function cleanName(value){if(typeof value!=='string')throw new Error('请输入昵称');const name=value.normalize('NFKC').trim();if([...name].length<1||[...name].length>12||/[<>\p{Cc}\p{Cf}]/u.test(name))throw new Error('昵称需为1–12字，不含控制符');const simple=name.toLowerCase().replace(/[\s._\-\d]/g,'');if(chinese.some(word=>simple.includes(word))||english.some(word=>simple.includes(word)))throw new Error('昵称含不适宜内容，请更换');return name;}
