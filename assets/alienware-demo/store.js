'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const frame=$('#frame'),app=$('#app'),screenBox=$('#screen'),layer=$('#layer'),money=n=>'¥ '+n.toLocaleString('en-US'), reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let visible = true;
let scale,view,stack=[],sheet='',cart=[],orders=[],draft=null,addons=[],order=[],likes=[true,false,false,false],comments=[[],[],[],[]],timer,toastTime,activePost=0,mode='cart',editing=-1,heroDelay=0;
function resize(){
 const mobile=innerWidth<=760;
 scale=mobile?Math.min(innerWidth/750,.64):Math.min(.53,(innerHeight-48)/1624,(innerWidth-400)/750);
 const height=mobile?innerHeight:1624*scale;
 frame.style.cssText='width:'+750*scale+'px;height:'+height+'px';
 app.classList.toggle('compact',height/scale<1480);
 app.style.cssText='height:'+height/scale+'px;transform:scale('+scale+')';
}
resize();window.addEventListener('resize',resize);
const pos=(x,y,w,h)=>'left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
const art=(id,y,h,x=0,w=750,k=1,extra='')=>'<div aria-hidden="true" class="art" style="width:'+w*k+'px;height:'+h*k+'px;background-image:url(assets/'+id+'.webp);background-size:'+(id<10?904:750)*k+'px auto;background-position:'+(-x*k)+'px '+(-y*k)+'px;'+extra+'"></div>';
const btn=(action,text,cls='',extra='')=>'<button class="'+cls+'" data-do="'+action+'" '+extra+'>'+text+'</button>';
const hit=(x,y,w,h,action,label)=>btn(action,'','hit','aria-label="'+label+'" style="'+pos(x,y,w,h)+'"');
const rel=(html,style='')=>'<div class="relative" style="'+style+'">'+html+'</div>';
const at=(x,y,html)=>'<div class="pos" style="left:'+x+'px;top:'+y+'px">'+html+'</div>';
const check=v=>'<i class="check '+(v?'on':'')+'"></i>';
const group=(html,cl='')=>'<div class="scroll '+cl+'">'+html+'</div>';
const act=(x,y)=>x===y?'active':'';
const escapeText=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function toast(text){clearTimeout(toastTime);$('#toast').textContent=text;toastTime=setTimeout(()=>$('#toast').textContent='',1700)}
const models=['x14','x15 R2','x17 R2','AURORA R13','AURORA R14'], prices=[12999,16999,20999,23999,25999], sizes=['14','15.6','17.3'];
const ram=['16GB','32GB'],ssd=['512GB SSD','1TB SSD','2TB SSD'],gpu=['RTX 3050 4GB','RTX 3050Ti 4GB','RTX 3060 6GB'];
const presets=[[0,1,2],[0,0,0],[1,2,2]];
const goods=['服务升级','会员专享','Alienware AW920H','Alienware AW720M','Alienware AW3423DW'];
const info=['升级至 3 年上门服务＋碎屏险','免费个性化贴膜定制服务','三模无线游戏耳机','三模无线游戏鼠标','34.18 英寸 QD-OLED 曲面显示器'];
const cost=[1499,0,799,1599,9999];
const preset=(m=0,i=0)=>({m,c:[...presets[i]],count:1,selected:true});
const accessory=id=>({id,count:1,selected:true});
const price=d=>d.id!=null?cost[d.id]:prices[d.m]+d.c[0]*1500+[0,1000,2500][d.c[1]]+[0,1500,3000][d.c[2]];
const title=d=>d.id!=null?goods[d.id]:'Alienware '+models[d.m]+(d.m<3?' '+sizes[d.m]+' 英寸笔记本':' 台式机');
const specs=d=>d.id!=null?info[d.id]:['星辰','12代i7',ram[d.c[0]],ssd[d.c[1]],gpu[d.c[2]]].join(' / ');
const sum=items=>items.reduce((s,d)=>s+price(d)*d.count,0)-(items.some(d=>d.coupon)?500:0);
const thumb=(d,width=155)=>d.id!=null?(d.id===4?art(25472,5920,250,24,250,width/250):art(28545,[185,410,635,860][d.id],160,128,160,width/160)):d.m>2?art(25472,4190,460,145,460,width/460):art(29913,d.m===0?460:1080,256,48,300,width/300);
const bag=()=>'<div class="bag">'+badge()+'</div>';
function badge(){return cart.length?'<i class="badge pos" style="right:0;top:8px;font-style:normal">'+cart.reduce((n,d)=>n+d.count,0)+'</i>':''}
function topbar(name='',home=false){
 const capsule=at(561,4,art(25472,92,80,561,186))+hit(562,0,100,88,'menu','更多操作')+hit(662,0,88,88,'tab:0','回到首页');
 const left=home?btn('back','','back pos','aria-label="返回" style="left:12px"')+at(86,24,art(25882,112,43,98,46))+hit(75,0,80,88,'tab:0','回到首页'):btn('back','','back pos','aria-label="返回" style="left:13px"');
 const full=at(0,0,art(25472,88,88,0,474))+at(474,0,bag())+hit(0,0,90,88,'tab:0','回到首页')+hit(90,0,280,88,'search','搜索')+hit(380,0,94,88,'help','客服')+hit(474,0,78,88,'cart','购物车');
 return '<div class="bar">'+(!name&&view.tab===0?'<div class="ghost">'+at(28,98,art(25472,98,67,28,50))+'<div class="wx">•••　◎</div></div>':'')+'<div class="status"></div><div class="row">'+(name?left+name:full)+capsule+'</div></div>';
}
function nav(){return '<div class="tabbar">'+['首页','分类','直播','社区','我的'].map((n,i)=>btn('tab:'+i,art(25486,10,64,150*i+42,66)+n,act(i,view.tab))).join('')+'</div>'}
function carousel(panels,id,auto=false,wide=false){
 return '<div class="swipe" data-slider="'+id+'" data-index="0" '+(auto?'data-auto':'')+'><div class="track">'+panels.map(x=>'<div>'+x+'</div>').join('')+'</div><div class="indicator" '+(wide?'style="width:100%"':'')+'><i style="width:'+100/panels.length+'%"></i></div></div>';
}
function move(el,n){const track=el.firstElementChild,len=track.children.length;n=(n+len)%len;el.dataset.index=n;if(el.dataset.slider==="hero")$(".bar").classList.toggle("glass",n===0&&$(".scroll").scrollTop<8);track.style.transition='';track.style.transform='translateX('+(-100*n)+'%)';el.querySelector('.indicator i').style.transform='translateX('+100*n+'%)';Array.from(track.children).forEach((c,i)=>c.inert=i!==n)}
function media(id,x,y,h,off,px,py){
 return rel(art(id,y,h,x)+at(px,py,art(off[0],y+py,104,x+px+off[1],104)));
}
const front=()=>art(25472,1646,551), keys=()=>media(7.596,79,427,551,[7.489,119],411,283);
function gallery(m){
 const angled=()=>rel(art(29913,1044,305,42,310,1.65),'width:512px;margin:24px auto;filter:brightness(1.05)');
 const cover=()=>rel(art(29913,465,268,44,300,1.88),'margin:26px auto;width:564px;filter:brightness(1.05)');
 const pics=m<3?[front(),keys(),cover()]:[art(25472,4130,550),'<img src="assets/20243.webp" width="750" height="550" style="object-fit:cover">'];
 if(m===1)pics.unshift(angled());if(m===2)pics.reverse();
 return pics;
}
function showcase(m){
 const pc=m>2,first=pc?3:0;
 const head='<div class="series">'+(pc?'全新 AURORA 台式机系列':'全新 X 系列笔记本')+'<div>'+models.slice(first,pc?5:3).map((n,i)=>btn('model:'+(i+first),n,act(m,i+first))).join('')+'</div></div>';
 const label=['超次元高手的致胜利器','15.6 英寸，沉浸视野','17.3 英寸，尽享大屏','挑战边界','释放桌面性能'][m];
 const feature=m===0?art(25472,2233,473):'<div class="center" style="height:473px;padding-top:40px"><h2 style="font-size:44px">'+label+'</h2><p class="muted" style="margin:35px 0">'+(pc?'透明侧板　｜　高效散热　｜　免工具拆装':'第 12 代酷睿处理器　｜　Alienware Cryo-Tech™<br>GeForce RTX 30 系列　｜　高刷新率屏幕')+'</p><div class="price">'+money(prices[m])+' <span class="muted">起</span></div><div class="outline" style="margin-top:32px;width:400px;border-color:#9160ff">了解更多</div></div>';
 const hot=[0,1,2].map(i=>rel(thumb(preset(m,i),238)+at(265,2,'<h3>Alienware '+models[m]+' 星辰</h3><div class="tags">'+presets[i].map((v,k)=>'<span>'+[ram,ssd,gpu][k][v]+'</span>').join('')+'</div><div class="price">'+money(price(preset(m,i)))+'</div>')+hit(0,0,670,261,'detail:'+m+':'+i,'热门配置 '+(i+1)),'height:274px'));
 if(m===0)hot[0]=art(25472,2839,272,40,670)+hit(0,0,670,272,'detail:0:0','热门爆款 x14');
 const review=m===0?art(25472,3173,308):'<div class="pad"><h3>玩家星球 · '+models[m]+'</h3><p style="background:#f6f6f6;padding:25px;margin:22px 0">看看玩家如何搭配'+(pc?'桌面主机与外设':'游戏本与显示器')+'　　参与讨论 ›</p></div>';
 return head+carousel(gallery(m).map(a=>rel(a+hit(0,0,750,551,'detail:'+m,'查看 '+models[m]),'height:560px')),'show'+first,true)+rel(feature+hit(0,0,750,473,'detail:'+m,'了解更多 · '+models[m]))+'<div class="pad"><h2 style="margin-bottom:29px">热门爆款</h2>'+carousel(hot,'hot'+first,false,true)+'</div>'+rel(review+hit(0,0,750,310,'discuss:'+m,'参与讨论'))+'<div class="pad"><h2 style="margin-bottom:24px">推荐搭配</h2>'+carousel([2,3,4].map((_,i)=>addonCard(2+(i+m)%3)),'gear'+first,false,true)+'</div>';
}
function addonCard(id){return rel('<div class="flex">'+thumb(accessory(id),218)+'<div><h3>'+goods[id]+'</h3>'+info[id]+'<div class="price" style="margin-top:40px">'+money(cost[id])+'</div></div></div>'+hit(0,0,670,253,'gear:'+id,goods[id]),'height:254px')}
function home(){
 const hero=carousel([art(25472,176,997)+hit(0,0,750,997,'detail:0','立即抢购 x14')+hit(312,345,126,133,'show:0','预览商品'),media(1.523,78,244,977,[1.933,138],411,262)+hit(0,0,750,997,'gear:4','立即抢购显示器')+hit(312,338,126,128,'show:4','预览显示器')],'hero',true,true);
 const event=carousel([art(25472,1183,236)+hit(0,0,750,236,'tab:3','官方社区活动'),'<div class="dark" style="height:236px;padding:64px 33px;background:linear-gradient(90deg,#101116 30%,transparent),url(assets/20243.webp) right center/55% auto no-repeat #12151a"><h2>12 代酷睿游戏本新品发布</h2>外星直播间　›</div>'+hit(0,0,750,236,'tab:2','外星直播间')],'event',true);
 return topbar()+group(hero+event+'<div style="height:36px"></div><div id="xseries">'+showcase(view.model||0)+'</div><div id="pcseries">'+showcase(view.pc||3)+'</div><div class="pad">'+btn('tab:1','了解更多搭配','outline','style="width:100%"')+'</div>')+nav();
}
function categories(){
 const names=['为您推荐','笔记本','台式机','电竞显示器','电竞外设','限时秒杀','全部商品'];
 const list=names.map((name,i)=>{
 let content='';
 if(!i)content=[0,1,2,3].map((_,n)=>{let j=(n+(view.batch||0))%4;return rel(art(26081,[283,526,771,1015][j],243,200,550)+hit(0,0,550,242,['list:0','tab:3','gear:1','gear:3'][j],'查看推荐 '+(j+1)))}).join('');
 else if(i===1)content=rel(art(29203,282,1195,200,550)+[0,1,2,3].map((_,j)=>hit(0,[0,361,603,869][j],550,[361,242,266,326][j],'list:'+(j===3?-1:j),['x14','x15 R2','x17 R2','更多笔记本'][j])).join(''));
 else content=[[3,4],[14],[12,13],[0,1],[0,1,2,3,4,12,13,14]][i-2].map(m=>btn(m>=10?'gear:'+(m-10):'list:'+m,thumb(m>=10?accessory(m-10):preset(m),180)+'<b>'+(m>=10?goods[m-10]:models[m])+'</b>','flex','style="width:480px;background:white;margin:16px 35px;padding:15px;height:227px;text-align:left"')).join('');
 return '<section class="cat"><div class="between" style="background:white;height:106px;padding:0 40px"><h3>'+name+'</h3>'+(i?'':btn('refresh','换一批','muted'))+'</div>'+content+'</section>';
 }).join('');
 return topbar()+'<div class="sides"><div>'+names.map((n,i)=>btn('cat:'+i,n,'side '+act(i,0))).join('')+'</div><div class="scroll" style="background:#f4f4f4">'+list+'</div></div>'+nav()
}
function grid(items){return '<div class="grid">'+items.map(d=>btn('detail:'+d.m+':'+presets.findIndex(c=>String(c)===String(d.c)),rel(thumb(d,316)+at(0,0,'<b style="padding:6px 12px;color:white;background:#fa0038;font-size:20px">限时折扣</b>'),'background:#f6f6f6;height:320px;display:grid;place-items:center')+'<h3>'+models[d.m]+' '+(sizes[d.m]?sizes[d.m]+' 英寸游戏本':'游戏主机')+'<br>12 代酷睿 i7</h3><div class="tags">'+[gpu[d.c[2]],ram[d.c[0]],ssd[d.c[1]]].map(t=>'<span>'+t+'</span>').join('')+'</div><div class="price">'+money(price(d))+'</div>','card')).join('')+'</div>'}
function listing(){
 const m=view.m,items=(m===-1?[0,1,2,3,4]:[m]).flatMap(j=>[1,0,2].map(i=>preset(j,i)));
 if(view.sort)items.sort((a,b)=>view.sort*(price(a)-price(b)));
 return topbar('商品列表',true)+'<div class="tabs">'+(m>2?[3,4].map(i=>btn('filter:'+i,models[i],act(i,m),'style="font-size:25px"')).join(''):['全部',...models.slice(0,3)].map((n,i)=>btn('filter:'+(i-1),n,act(i-1,m))).join(''))+btn('sort',view.sort===1?'价格 ↑':view.sort===-1?'价格 ↓':'排序 ﹀','grow')+'</div>'+group('<div class="pad">'+grid(items)+(m>=0?'<h2 style="margin:56px 0 25px">猜你喜欢</h2>'+grid([preset((m+1)%3),preset((m+2)%3)]):'')+'</div>')
}
function detail(){
 const d=view.product,m=d.m, pc=m>2;
 const tabs='<div class="tabs" id="specTabs"><div class="grow">'+models.map((name,i)=>pc===(i>2)?btn('switch:'+i,pc?name.replace('AURORA ',''):name,act(i,m)): '').join('')+'</div>'+btn('gift',art(29439,196,73,520,73),'','aria-label="赠品"')+btn('help',art(29439,196,73,593,73),'','aria-label="客服"')+btn('cart',bag(),'relative','aria-label="购物车"')+'</div>';
 const pics=gallery(m);if(m===0){pics.pop();pics.unshift(rel(art(29439,289,745,0,750)+'<div class="pos" style="right:0;bottom:0;width:155px;height:91px;background:white"></div>'))}
 const slider=carousel(pics.map((img,i)=>'<div style="height:746px;display:grid;place-items:center">'+img+'</div>'+hit(0,0,750,720,'photo:'+i,'放大查看')+at(620,667,'<span style="background:#0005;border-radius:35px;padding:8px 24px;color:white">'+(i+1)+'/'+pics.length+'</span>')+(i===0&&m===0?hit(630,0,120,115,'share','分享')+hit(25,540,320,190,'gift','赠品'):'')),'detail');
 const product='<div class="pad"><div class="between"><div class="price" style="font-size:49px">'+money(price(d))+' <span style="display:inline-block;font:22px sans-serif;color:#fff;background:#ff2940;border-radius:25px;padding:5px 14px">限时秒杀</span></div><span class="muted">会员专享价</span></div><del class="muted">'+money(price(d)+1000)+'</del><h2 style="margin:16px 0;padding-bottom:16px" class="line">'+title(d)+'</h2>'+btn('config:cart',specs(d)+'　›','muted')+'</div>';
 const links=rel(art(29439,1395,188)+hit(0,0,750,94,'gift','赠品')+hit(0,94,750,94,'discount','优惠'));
 const rating=m===0?rel(art(29439,1584,397)+hit(0,0,750,397,'discuss:'+m,'查看全部评价')):'<div class="pad dark">'+btn('discuss:'+m,'玩家评价 · '+models[m],'link')+'</div>';
 const body=slider+product+links+'<section id="reviews">'+rating+'</section><section id="description">'+(m===0?art(29439,1982,2788):'<h2 class="pad">商品详情</h2><img width="750" src="assets/'+(pc?'20243':'13457')+'.webp"><div class="pad">'+title(d)+'<br>'+specs(d)+'</div>')+'</section><section id="related" class="pad"><h2 style="margin-bottom:30px">猜你喜欢</h2>'+grid([preset(m,1),preset(m,0)])+'</section>';
 return topbar(pc?'全新 AURORA 台式机':'全新 X 系列笔记本')+tabs+group(body)+'<div class="drawer">'+btn('config:cart','上拉选择配置','handle')+'<div class="bottom safe">'+btn('compare','◫  机型对比','grow')+btn('config:cart','加入购物车','outline')+btn('config:buy','立即购买','cta')+'</div></div>';
}
function popup(content,kind='info'){
 const preserve=sheet===kind, scroll=$('.sheet .scroll')?.scrollTop||0;
 sheet=kind;
 layer.innerHTML=btn('close','','shade','aria-label="关闭弹窗"')+'<div class="sheet" role="dialog" aria-modal="true" '+(preserve?'style="animation:none"':'')+'>'+btn('close','','grip','aria-label="收起"')+content+'</div>';
 if(preserve&&$('.sheet .scroll'))$('.sheet .scroll').scrollTop=scroll;
 screenBox.inert=true;
}
function dismiss(){sheet='';layer.innerHTML='';screenBox.inert=false}
function infoSheet(name,body,action='close',label='知道了'){
 popup('<header><h2>'+name+'</h2></header>'+group('<div class="pad" style="line-height:1.8">'+body+'</div>')+'<div class="bottom safe">'+btn(action,label,'cta grow')+'</div>',name)
}
function speed(d){return d.id!=null?'现货，预计 2 个工作日内发货':d.c[1]===2||d.c[0]===1?'定制配置，预计 20–25 个工作日发货':d.c[1]===0?'现货，预计 2–3 个工作日发货':'预计 7–10 个工作日发货'}
function configure(){
 const d=draft;
 const opts=(label,k,choices,sel)=>'<h3 style="font-size:27px">'+label+'</h3><div class="options">'+choices.map((v,i)=>btn('pick:'+k+':'+i,v+(k==='preset'&&!i?'<b>主流推荐</b>':''),act(i,sel),'aria-pressed="'+(i===sel)+'"')).join('')+'</div>';
 const sku=presets.findIndex(c=>String(c)===String(d.c));
 popup('<header class="flex" style="padding:43px 40px 16px">'+thumb(d,134)+'<div><h3>'+title(d)+'</h3><span class="price" aria-live="polite">'+money(price(d))+'</span>　<del class="muted">'+money(price(d)+1000)+'</del></div></header>'+group('<div class="cfg">'+btn('params','更多参数 〉','muted','style="float:right"')+opts('颜色','color',['星辰'],0)+opts('配置','preset',['推荐配置1','推荐配置2','推荐配置3'],sku)+opts('CPU','cpu',['12代i7'],0)+opts('内存',0,ram,d.c[0])+opts('硬盘',1,ssd,d.c[1])+opts('显卡',2,gpu,d.c[2])+'<div class="rule" style="padding:28px 0;border-width:1px">物流　'+speed(d)+'</div></div>')+'<div class="bottom safe">'+btn('coupon','<div class="muted">已选</div><span style="color:var(--red);font-size:22px">'+(d.coupon?'新会员抵用券 −¥500':'小程序新会员 ¥500 元现金抵用券　›')+'</span>','grow','style="text-align:left"')+btn('next','确定','cta')+'</div>','config')
}
function addonRows(selected){return goods.map((name,i)=>btn('extra:'+i,check(selected.includes(i))+thumb(accessory(i),158)+'<div><h3 style="font-size:26px">'+name+'</h3><p style="font-size:24px">'+info[i]+'</p><div class="price" style="font-size:31px;margin-top:15px">'+money(cost[i])+'</div></div>','flex addon','aria-pressed="'+selected.includes(i)+'"')).join('')}
function recommend(){
 popup('<header><h2>走心推荐 <span style="font-size:24px">（可多选）</span></h2></header>'+group('<div class="pad" style="padding-top:10px">'+addonRows(addons)+'</div>')+'<div class="bottom safe">'+thumb(draft,98)+'<div class="grow">'+models[draft.m]+' · '+(addons.length?'加购 '+addons.length+' 件':'仅选主机')+'<div class="price" style="font-size:30px">'+money(sum([draft,...addons.map(accessory)]))+'</div></div>'+btn('finish','确定','cta')+'</div>','addons')
}
function row(d,i,editable){
 return rel((editable?btn('delete:'+i,'删除','delete pos'):'')+'<div class="cartItem flex line" '+(editable?'data-row="'+i+'"':'')+'>'+(editable?btn('select:'+i,check(d.selected),'','aria-label="选择 '+title(d)+'"'):'')+thumb(d,145)+'<div class="grow"><h3 style="font-size:27px">'+title(d)+'</h3>'+btn(editable&&d.id==null?'edit:'+i:'spec:'+i,specs(d)+(editable&&d.id==null?' ﹀':''),'muted','style="text-align:left"')+'<p style="color:#fb4463;font-size:22px;margin:12px 0">'+speed(d)+'</p><div class="between"><strong class="price" style="font-size:32px">'+money(price(d))+'</strong>'+(editable?'<div class="step">'+btn('less:'+i,'−')+'<span>'+d.count+'</span>'+btn('more:'+i,'+')+'</div>':'× '+d.count)+'</div></div></div>')
}
function basket(){
 let selected=cart.filter(d=>d.selected);
 return topbar('购物车',true)+group((cart.length?'<div class="between" style="padding:20px 40px;background:#f7f7f7"><span class="muted">左滑删除商品</span>'+btn('tab:1','去选购 〉','','style="color:var(--red)"')+'</div>'+cart.map((d,i)=>row(d,i,true)).join(''):'<div class="center pad"><h2 style="margin:70px 0">购物车还是空的</h2>'+btn('tab:1','去选购','outline')+'</div>')+'<div class="pad rule"><h2 style="margin-bottom:30px">猜你喜欢</h2>'+grid([preset(0,1),preset(0)])+'</div>')+'<div class="bottom safe">'+btn('all',check(cart.length&&selected.length===cart.length)+' 全选','flex')+'<div class="grow price">'+(selected.some(d=>d.coupon)?'<div class="muted">已抵扣 ¥500</div>':'')+money(sum(selected))+'</div>'+btn('checkout','立即结算','cta')+'</div>'
}
function checkout(){
 const discount=order.some(d=>d.coupon)?500:0;
 return topbar('确认订单',true)+group('<h2 class="pad" style="padding-bottom:0">商品信息</h2>'+order.map((d,i)=>row(d,i,false)).join('')+'<div class="rule pad"><h3>走心推荐 <span class="muted">（可多选）</span></h3>'+addonRows(order.map(d=>d.id))+'</div><div class="pad rule"><h3>配送地址</h3><p style="margin:22px 0">体验用户　138 **** 0000<br>北京市 · 演示地址</p>'+btn('orderCoupon','卡券选项　'+(discount?'新会员 −¥500':'查看可用优惠'),'link line')+btn('invoice','发票信息　'+(view.invoice?'个人电子发票':'不开发票'),'link line')+'<textarea maxlength="100" placeholder="订单备注" aria-label="订单备注">'+escapeText(view.note||'')+'</textarea><p class="muted">本地演示，不会产生真实订单或扣款。</p></div>')+'<div class="bottom safe"><div class="grow">合计　<span class="price">'+money(sum(order))+'</span></div>'+btn('pay','模拟支付','cta')+'</div>'
}
function feed(){
 const tabs=['推荐热帖','PUBG','天涯旅馆','星球杂谈'];
 const posts=[[1070,1730],[1730,2394],[2394,3057],[3057,3528]];
 const ids=view.channel?[view.channel-1,3].filter((n,i,a)=>a.indexOf(n)===i):[0,1,2,3];
 return topbar('玩家星球',true)+group(rel(art(25882,190,661)+hit(0,0,750,345,'list:0','新品推荐')+hit(0,350,250,300,'list:0','新品采购指南')+hit(250,350,250,300,'tab:2','直播间')+hit(500,350,250,300,'gift','专享福利'))+'<h2 style="padding:56px 40px 0">星球频道</h2><div class="tabs">'+tabs.map((n,i)=>btn('channel:'+i,n,act(view.channel||0,i))).join('')+'</div>'+ids.map(i=>{
 const [s,end]=posts[i],h=end-s;
 return rel(art(25882,s,h)+hit(0,0,750,h-100,'comment:'+i,'参与讨论')+at(480,h-94,'<div class="flex" style="background:white;height:80px">'+btn('comment:'+i,'◯ '+(12+comments[i].length),'muted','style="width:112px"')+btn('like:'+i,(likes[i]?'♥ ':'♡ ')+(12+Number(likes[i])),'','style="width:118px;color:'+(likes[i]?'#f03':'#666')+'"')+'</div>'),'border-bottom:1px solid #eee')
 }).join(''))+nav()
}
function live(){
 return topbar('外星直播间',true)+group(rel(art(26865,190,1694)+hit(0,0,750,540,'live:0','立即观看')+hit(0,540,375,380,'detail:0','x14 新品')+hit(375,540,375,380,'gear:4','显示器')+hit(0,920,750,770,'live:1','直播回放')))+nav()
}
function mine(){
 return topbar()+group(rel(art(29715,183,1264)+hit(0,0,750,350,'member','会员信息')+hit(0,350,750,230,'gear:2','浏览记录')+['tab:3','member','discount','help'].map((a,i)=>hit(i*187,580,187,210,a,'会员快捷入口')).join('')+['orders','discount','gift','member'].map((a,i)=>hit(0,790+i*120,750,120,a,['我的订单','我的优惠券','我的礼品','积分补录'][i])).join('')))+nav()
}
const tabs=[home,categories,live,feed,mine];
function render(keep=false,animate=false){
 if(keep)view.y=$('.scroll')?.scrollTop||0;
 $('#toast').textContent='';
 dismiss();clearInterval(timer);
 const run=view.type==='tab'?tabs[view.tab]:{detail,list:listing,cart:basket,checkout}[view.type];
 screenBox.innerHTML='<div class="page '+(animate&&!reduced?'slideIn':'')+'">'+run()+'</div>';
 const sc=$('.scroll');
 const onscroll=()=>{if(!sc.isConnected)return;
 if($('.ghost'))$('.bar').classList.toggle('glass',sc.scrollTop<8 && $('#screen .swipe').dataset.index==='0');
 if(view.type==='tab'&&view.tab===1){
  const cats=$$('.cat');let n=sc.scrollTop<10?0:cats.filter(c=>c.offsetTop<=sc.scrollTop+25).length-1;
  if(sc.scrollTop>0 && sc.scrollTop+sc.clientHeight>=sc.scrollHeight-2)n=cats.length-1;
  $$('.side').forEach((el,i)=>el.classList.toggle('active',i===n));
 }
 if(view.type==='detail'){
  const t=$('#specTabs .grow'),m=view.product.m,anchors=[0,...['reviews','description','related'].map(x=>$('#'+x).offsetTop)];
  if(!view.orig)view.orig=t.innerHTML;
  const idx=sc.scrollTop>sc.scrollHeight-sc.clientHeight-4?3:anchors.filter(a=>a<=sc.scrollTop+40).length-1;
  const key=sc.scrollTop<650?'models':String(idx);
  if(t.dataset.key!==key){t.dataset.key=key;t.innerHTML=key==='models'?view.orig:['商品','评价','详情','推荐'].map((n,i)=>btn('anchor:'+i,n,act(idx,i),'style="margin-right:22px;font-size:27px"')).join('')}
 }
 };
 sc.addEventListener('scroll',onscroll);
 sc.scrollTop=view.y||0;onscroll();requestAnimationFrame(()=>{if(sc.isConnected)onscroll()});
 $$('.swipe').forEach(el=>move(el,view.slides?.[el.dataset.slider]||0));
 heroDelay=Date.now()+2900;
 if(!reduced&&view.type==='tab'&&view.tab===0)timer=setInterval(()=>{
 if(!visible||document.hidden||sheet||gesture||Date.now()<heroDelay||$('.swipe :focus-visible'))return;
 $$('[data-auto]').forEach(el=>{const r=el.getBoundingClientRect(),b=frame.getBoundingClientRect();if(r.top<b.bottom-110&&r.bottom>b.top+130)move(el,+el.dataset.index+1)});
 },3000);
 const navIndex=view.type==='tab'?[0,1,-1,3,-1][view.tab]:view.type==='list'?1:2;
 $$('aside nav button').forEach((b,i)=>b.classList.toggle('current',i===navIndex))
}
function go(next){view.y=$('.scroll').scrollTop;view.slides=Object.fromEntries($$('.swipe').map(el=>[el.dataset.slider,+el.dataset.index]));stack.push(view);view=next;render(false,true)}
function tab(n){stack=[];view={type:'tab',tab:n};render()}
function back(){
 if(sheet){if(sheet==='addons'){configure();return}if(sheet==='params'||sheet==='coupon'){configure();return}dismiss();return}
 if(stack.length){view=stack.pop();render()}else tab(0)
}
function config(which){mode=which;draft=structuredClone(view.product);addons=[];configure()}
function finish(items,which){
 dismiss();
 if(which==='edit'){cart[editing]=items[0];render(true);return}
 if(which==='cart'){cart.push(...items);go({type:'cart'});return}
 order=items;go({type:'checkout',fromCart:which==='checkout'})
}
function handle(a){
 const [cmd,arg,idx]=a.split(':'),i=Number(arg),j=Number(idx);
 switch(cmd){
 case 'reset':cart=[];order=[];orders=[];likes=[true,false,false,false];comments=[[],[],[],[]];tab(0);toast('已重新开始');break;
 case 'hints':document.body.classList.toggle('hints');const h=$('[data-do=hints]');h.setAttribute('aria-pressed',document.body.classList.contains('hints'));h.textContent=document.body.classList.contains('hints')?'隐藏热区':'显示热区';if(sheet==='外星人微信商城')dismiss();break;
 case 'demo':tab(0);handle('detail:0');config('cart');break;
 case 'back':case 'close':back();break;
 case 'tab':tab(i);break;
 case 'model':view[i<3?'model':'pc']=i;$(i<3?'#xseries':'#pcseries').innerHTML=showcase(i);$$(i<3?'#xseries .swipe':'#pcseries .swipe').forEach(el=>move(el,0));heroDelay=Date.now()+4000;break;
 case 'cat':$('.scroll').scrollTo({top:$$('.cat')[i].offsetTop,behavior:reduced?'instant':'smooth'});break;
 case 'refresh':view.batch=(view.batch||0)+1;render(true);break;
 case 'list':go({type:'list',m:i});break;
 case 'filter':view.m=i;view.y=0;render();break;
 case 'sort':view.sort=view.sort===1?-1:1;view.y=0;render();break;
 case 'detail':go({type:'detail',product:preset(i,j||0)});break;
 case 'switch':view.product=preset(i);view.y=0;view.orig='';view.slides={};render();break;
 case 'anchor':$('.scroll').scrollTo({top:i?$('#'+['','reviews','description','related'][i]).offsetTop:0,behavior:reduced?'instant':'smooth'});break;
 case 'show':infoSheet(i?'Alienware AW3423DW':'Alienware x14',i?'<img width="670" src="assets/20253.webp">':carousel(gallery(0),'productViews'),i?'gear:4':'detail:0','查看商品');break;
 case 'photo':infoSheet(title(view.product),carousel(gallery(view.product.m),'zoom'),'close','返回商品');break;
 case 'compare':infoSheet('机型对比','<div class="grid">'+[0,1,2,3].map(n=>btn('switch:'+n,thumb(preset(n),275)+'<h3>'+models[n]+'</h3>'+(sizes[n]?sizes[n]+' 英寸':'台式主机')+'<div class="price">'+money(prices[n])+' 起</div>','card')).join('')+'</div>');break;
 case 'config':config(arg);break;
 case 'edit':editing=i;mode='edit';draft=structuredClone(cart[i]);configure();break;
 case 'pick':if(arg==='preset')draft.c=[...presets[j]];else if(!isNaN(i))draft.c[i]=j;else{toast('此机型仅提供当前选项');break}configure();break;
 case 'params':infoSheet('更多参数',title(draft)+'<br>'+specs(draft)+'<br>'+speed(draft));sheet='params';break;
 case 'coupon':infoSheet('新会员专享','¥500 元现金抵用券，每单限用一张。','apply',draft.coupon?'取消使用':'使用抵用券');sheet='coupon';break;
 case 'apply':draft.coupon=!draft.coupon;configure();break;
 case 'next':if(mode==='edit')finish([draft],mode);else recommend();break;
 case 'extra':if(sheet==='addons'){addons=addons.includes(i)?addons.filter(v=>v!==i):[...addons,i];recommend()}else{if(order.some(d=>d.id===i)){if(order.length===1)return toast('请至少保留一件商品');order=order.filter(d=>d.id!==i)}else order.push(accessory(i));render(true)}break;
 case 'finish':finish([draft,...addons.map(accessory)],mode);break;
 case 'gear':infoSheet(goods[i],'<div class="center">'+rel(thumb(accessory(i),300),'display:inline-block')+'<p>'+info[i]+'</p><strong class="price">'+money(cost[i])+'</strong></div>','add:'+i,'加入购物车');break;
 case 'add':finish([accessory(i)],'cart');break;
 case 'cart':go({type:'cart'});break;
 case 'spec':toast(specs((view.type==='cart'?cart:order)[i]));break;
 case 'select':cart[i].selected=!cart[i].selected;render(true);break;
 case 'all':{const selected=!cart.every(d=>d.selected);cart.forEach(d=>d.selected=selected);render(true);break}
 case 'delete':cart.splice(i,1);render(true);break;
 case 'less':if(cart[i].count===1){infoSheet('移除商品',title(cart[i]),'delete:'+i,'确认移除');break}cart[i].count--;render(true);break;
 case 'more':cart[i].count++;render(true);break;
 case 'checkout':if(!cart.some(d=>d.selected))return toast('请先选择商品');finish(structuredClone(cart.filter(d=>d.selected)),'checkout');break;
 case 'orderCoupon':if(!order.some(d=>d.m!=null))return toast('购买主机可使用抵用券');{const use=!order.some(d=>d.coupon);order.forEach(d=>d.coupon=false);order.find(d=>d.m!=null).coupon=use;render(true)}break;
 case 'invoice':view.invoice=!view.invoice;render(true);break;
 case 'pay':orders.push(structuredClone(order));if(view.fromCart)cart=cart.filter(d=>!d.selected||(d.id!=null&&!order.some(v=>v.id===d.id)));tab(0);infoSheet('模拟下单成功','本次体验已完成，没有实际付款。你可以在「我的」查看模拟订单。','tab:0','回到首页');break;
 case 'discuss':go({type:'tab',tab:3,channel:i===0?0:(i%3)+1,y:i===0?1570:970});break;
 case 'channel':view.channel=i;render(true);break;
 case 'like':likes[i]=!likes[i];render(true);break;
 case 'comment':activePost=i;infoSheet('玩家讨论',art(25882,[1070,1730,2394,3057][i],[545,546,550,344][i],30,690,.965)+comments[i].map(t=>'<p class="line pad">我　'+escapeText(t)+'</p>').join('')+'<input id="reply" placeholder="写下你的评论（仅本地可见）" maxlength="140">','post','发表');break;
 case 'post':{const reply=$('#reply').value.trim();if(!reply)return toast('请填写评论');comments[activePost].push(reply);render(true);toast('评论已保存在本次体验中');break}
 case 'orders':infoSheet('我的订单',orders.length?orders.map(items=>'<div class="rule">模拟订单<br>'+items.map(d=>title(d)+' × '+d.count).join('<br>')+'</div>').join(''):'暂无订单');break;
 case 'live':infoSheet('外星直播间','<img src="assets/27700.webp" width="670"><p>直播预览 · 本地版未接入视频流</p>','list:0','查看同款机型');break;
 case 'member':infoSheet('会员中心','黄金会员　·　3,000 积分','discount','查看会员权益');break;
 case 'menu':infoSheet('外星人微信商城','本地演示，配置价格与配送时间为示例。'+btn('hints','切换热区提示','link line')+btn('cart','购物车','link line')+btn('reset','重新开始','link'));break;
 case 'search':infoSheet('搜索商品','<input type="search" placeholder="输入型号，如 x14" aria-label="搜索商品" id="query"><div id="results"></div>');search('');$('#query').focus();break;
 case 'gift':infoSheet('赠品与服务','<p>会员专享贴膜、耳机和鼠标等可在选定主机配置后查看。</p>'+addonCard(2)+addonCard(3));break;
 case 'discount':infoSheet('新会员专享','新会员可在选择配置或确认订单时使用 ¥500 元抵用券。');break;
 case 'help':infoSheet('选购帮助','<b>如何选择配置？</b><br>进入商品详情，上拉底部面板，选择推荐配置或单独调整内存、硬盘和显卡。<br><br><b>何时发货？</b><br>选择配置后，在下方查看预计发货时间。');break;
 case 'share':toast('本地原型未连接微信分享');break;
 }
}
function search(t){$('#results').innerHTML=[...models,...goods].map((n,i)=>n.toLowerCase().includes(t.trim().toLowerCase())?btn(i<5?'detail:'+i:'gear:'+(i-5),n,'link line'):'').join('')||'<p class="pad">未找到匹配机型</p>'}
document.addEventListener('input',e=>{if(e.target.id==='query')search(e.target.value);if(e.target.matches('textarea'))view.note=e.target.value});
let gesture=null,preventClick=false;
document.addEventListener('click',e=>{if(preventClick){preventClick=false;return}const b=e.target.closest('[data-do]');if(b)handle(b.dataset.do)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')back();if(e.key==='Enter'&&e.target.id==='reply')handle('post')});
app.addEventListener('pointerdown',e=>{
 preventClick=false;
 if(!e.isPrimary||e.button!==0||e.target.matches('input,textarea'))return;
 const sc=e.pointerType==='mouse'?e.target.closest('.scroll'):null;
 const el=e.target.closest('.swipe,.cartItem[data-row],.drawer,.grip')||sc;
 if(!el)return;
 gesture={el,sc,top:sc?.scrollTop,x:e.clientX,y:e.clientY,index:+el.dataset.index||0};
});
document.addEventListener('pointermove',e=>{
 if(!gesture||!e.isPrimary)return;
 const {el,x,y,index}=gesture,dx=(e.clientX-x)/scale,dy=(e.clientY-y)/scale;
 if(gesture.sc&&!gesture.drag&&(gesture.vertical||Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx))){
  gesture.vertical=true;el.setPointerCapture(e.pointerId);gesture.sc.scrollTop=gesture.top-dy;return
 }
 if(Math.abs(dx)>14&&Math.abs(dx)>Math.abs(dy)&&el.matches('.swipe,.cartItem')){
  el.setPointerCapture(e.pointerId);gesture.drag=true;
  const t=el.matches('.swipe')?el.firstElementChild:el;
  t.style.transition='none';t.style.transform='translateX('+(t===el?Math.max(-140,Math.min(0,dx)):(-index*t.offsetWidth+dx))+'px)';
 }
});
function end(e){
 if(!gesture)return;
 const {el,x,y,index,drag,vertical}=gesture;gesture=null;
 const dx=(e.clientX-x)/scale,dy=(e.clientY-y)/scale;
 if(el.matches('.swipe')){move(el,index+(e.type!=='pointercancel'&&drag&&Math.abs(dx)>58?(dx>0?-1:1):0));heroDelay=Date.now()+3300}
 if(el.matches('.cartItem')&&drag){el.style.transition='';el.style.transform=dx<-54?'translateX(-140px)':''}
 if(el.matches('.drawer')&&dy<-45)config('cart');
 else if(el.matches('.grip')&&dy>48)back();
 if(drag||vertical||Math.abs(dy)>40){preventClick=true;setTimeout(()=>preventClick=false,240)}
}
document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
app.addEventListener('wheel',e=>{const s=e.target.closest('.swipe');if(s&&Math.abs(e.deltaX)>Math.abs(e.deltaY)){e.preventDefault();if(Date.now()-(+s.dataset.wheel||0)>350)move(s,+s.dataset.index+Math.sign(e.deltaX));s.dataset.wheel=Date.now()}},{passive:false});
tab(0);

// A scene starts at an actual point in the storefront. Keep the shopping bag
// between scenes, and clear its contents only on an explicit restart.
if (window.parent !== window) {
  document.body.classList.add('embedded');
  const origin = location.protocol === 'file:' ? '*' : location.origin;
  function send(state) { parent.postMessage({ storefront: state }, origin); }
  function jump(scene) {
    if (scene === 'home') tab(0);
    if (scene === 'models') {
      tab(0);
      $('.scroll').scrollTop = $('#xseries').offsetTop;
    }
    if (scene === sheet && mode !== 'edit') return;
    if (scene === 'config' || scene === 'addons') {
      if (scene === 'addons' && sheet === 'config' && mode !== 'edit') {
        recommend();
      } else if (scene === 'config' && sheet === 'addons') {
        configure();
      } else {
        const model = view.type === 'tab' && view.tab === 0 ? view.model || 0 : 0;
        if (view.type !== 'detail') {
          if (view.type !== 'tab' || view.tab !== 0) tab(0);
          handle('detail:' + model);
        }
        config('cart');
        if (scene === 'addons') recommend();
      }
    }
    if (scene === 'reset') {
      if (document.body.classList.contains('hints')) handle('hints');
      handle('reset');
    }
    if (scene === 'hints') handle('hints');
    report();
  }
  let previous = '';
  function report() {
    let scene = '';
    if (view.type === 'tab' && view.tab === 0) {
      scene = $('.scroll').scrollTop >= $('#xseries').offsetTop - 170 ? 'models' : 'home';
    }
    if (view.type === 'detail' || sheet === 'config') scene = 'config';
    if (sheet === 'addons' || view.type === 'cart' || view.type === 'checkout') scene = 'addons';
    const hints = document.body.classList.contains('hints');
    if (previous !== scene + hints) send({ scene, hints });
    previous = scene + hints;
  }
  addEventListener('message', event => {
    if (event.source !== parent || (origin !== '*' && event.origin !== origin)) return;
    const action = event.data?.alienwareScene;
    if (action === 'pause' || action === 'resume') {
      visible = action === 'resume';
    } else if (['models','config','addons','reset','home','hints'].includes(action)) jump(action);
  });
  document.addEventListener('click', report);
  document.addEventListener('keydown', report);
  document.addEventListener('scroll', report, true);
  document.addEventListener('pointerup', report);
  send({ready:true});
  report();
}
