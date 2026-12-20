(() => {
  const root=document.querySelector('#prototype');
  const $=sel=>root.querySelector(sel);
  const t=(cn,en)=>document.documentElement.lang.startsWith('zh')?cn:en;
  const path=new URL('.',document.currentScript.src).href;
  const rig=$('.e12-rig'), controls=$('.e12-controls'), art=$('.e12-art'), motion=$('.e12-motion');
  const movie=document.querySelector('#film'), reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const nav={home:t('桌面','Home'),map:t('通勤','Route'),city:t('探索','Explore'),sky:t('沉浸','Drive'),garage:t('车库','Garage'),stop:t('充电','Charge')};
  const themes={home:t('晨曦','Dawn'),leaves:t('秋日','Autumn'),sport:t('运动','Sport')};
  const slogans=['HAPPY BIRTHDAY','♡ ♡ ♡',"LET’S CHILL!",'NICE TRY :)','ROCK N ROLL','HELLO','HAPPY FRIDAY','NEED COFFEE'];
  const poi=[t('LINE 主题展览','LINE exhibition'),t('恋爱中的涂鸦先生','Mr Doodle in Love')];
  const initial=()=>({scene:'home',theme:'home',halo:5,temps:[23,26],saved:new Set(),hidden:new Set(),
    flags:new Set(),day:0,trip:null,friends:new Set(),message:'',panel:'',playing:false});
  let state=initial(),view='',draft=5;
  const actions=$('.e12-actions'),guide=$('.e12-guide p');
  const close=t('关闭','Close'),back=t('返回','Back'),save=t('保存','Save'),charge=t('前往充电','Find charger');
  const btn=(action,label,cls='')=>'<button type="button" data-do="'+action+'" class="'+cls+'">'+label+'</button>';
  const bounds=(x,y,w,h)=>'left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%';
  function hit(action,label,x,y,w,h,visible='',cls='hit'){
    return '<button type="button" data-do="'+action+'" title="'+label+'" aria-label="'+label+'" class="'+cls+'" style="'+bounds(x,y,w,h)+'">'+visible+'</button>';
  }
  const pill=(action,label,...coords)=>hit(action,label,...coords,label,'glass');
  const rect=(text,cls,...coords)=>'<span class="'+cls+'" style="'+bounds(...coords)+'">'+text+'</span>';
  function setView(name){
    if(view===name)return;
    view=name;
    motion.pause();
    motion.hidden=true;
    motion.onended=null;
    motion.onplaying=null;
    motion.removeAttribute('src');
    const poster=name==='park'?'stop':name;
    art.src=path+poster+'.webp';
    if(!['sky','cabin','park','city'].includes(name)||reduce.matches)return;
    motion.loop=name==='sky'||name==='cabin';
    motion.muted=true;
    motion.onplaying=()=>{if(view===name)motion.hidden=false;};
    motion.onended=()=>{if(view==='park')go('score');};
    motion.src=path+name+'.mp4';
    motion.play().catch(()=>{if(view===name)motion.hidden=true;});
  }
  function go(scene) {
    state.scene=scene;state.panel='';state.message='';
    if(scene==='halo')draft=state.halo;
    render();
  }
  function panel(title,text,options){
    return '<div class="e12-pop"><div class="e12-panel" role="group" aria-label="'+title+'"><button data-do="cancel" class="dismiss" aria-label="'+close+'">×</button><h3>'+title+'</h3><p>'+text+'</p><div class="e12-options">'+
      options.map(([id,name],i)=>btn(id,name,i?'':'primary')).join('')+'</div></div></div>';
  }
  function toggle(set,key){
    if(set.has(key))set.delete(key);else set.add(key);
  }
  const components={front:t('前备箱','Front boot'),rear:t('后备箱','Boot'),port:t('充电口','Charge port')};
  const climate=t('空调','Climate'),theme=t('切换主题','Theme'),garage=nav.garage;
  const sets=t('我的收藏','Saved places'),plan=t('露营计划','Camping trip'),rating=t('驾驶评分','Trip score');
  const names={...nav,score:rating,halo:t('编辑 Halo','Edit Halo'),cabin:t('双屏视角','Cabin view'),
    camp:plan,mark:t('我的印迹','Check-in'),flag:t('我的印迹','Check-in'),people:t('偶遇','Drivers'),points:'EcoCoin',park:t('正在泊车','Parking')};
  const menu=t('车辆设置','Controls');
  function overlay(which){
    const [key,n]=which.split('-');
    if(key==='poi'){
      const i=Number(n);
      const info=i===0?t('256 米 · 朝阳区大悦城 B3 层\n2022 年 3 月 2 日至 6 月 5 日\n10:00 – 20:00，19:30 停止入场','256 m · Chaoyang Joy City, B3\n2 Mar – 5 Jun 2022\n10:00 – 20:00, last entry 19:30'):
        t('86 米 · 热门展览\n把它存进车库，周末再来。','86 m · Nearby exhibition\nSave it to your garage for the weekend.');
      return panel(poi[i],info,[['save-'+i,state.saved.has(i)?t('取消种草','Unsave'):t('种草','Save')],['hide-'+i,t('不感兴趣','Not interested')]]);
    }
    if(key==='saved')return panel(sets,state.saved.size?t('点开展览查看详情。','Select an exhibition for details.'):t('还没有收藏。打开探索地图，选择沿途展览。','Save an exhibition from the Explore map.'),[...[...state.saved].map(i=>['panel-poi-'+i,poi[i]]),['city',nav.city]]);
    if(key==='theme')return panel(theme,t('中控屏和远端屏同步变换。','The centre and panoramic displays change together.'),Object.keys(themes).map(k=>['theme-'+k,themes[k]+(state.theme===k?' ✓':'')]));
    if(key==='controls')return panel(menu,t('选择车身部件，或切换座舱主题。','Choose a vehicle control or a theme.'),[...Object.keys(components).map(k=>['toggle-'+k,components[k]+(state.flags.has(k)?' ✓':'')]),['panel-theme',theme],['halo','Halo'],['panel-climate',climate]]);
    if(key==='climate')return panel(climate,t('主驾','Driver')+'  '+state.temps[0]+'°C      ·      '+t('副驾','Passenger')+'  '+state.temps[1]+'°C',[['temp-0-m',t('主驾 −','Driver −')],['temp-0-p',t('主驾 +','Driver +')],['temp-1-m',t('副驾 −','Passenger −')],['temp-1-p',t('副驾 +','Passenger +')]]);
    if(key==='garage')return panel(garage,t('旅程与成就','Journeys and achievements'),[['panel-saved',sets+' · '+state.saved.size],['camp',plan+(state.trip!==null?' ✓':'')],['people',names.people],['score',rating]]);
    if(key==='music')return panel(t('平凡之路','The Ordinary Road'),t('朴树 · 座舱播放状态演示','Pu Shu · Simulated playback'),[['play',state.playing?t('暂停','Pause'):t('播放','Play')]]);
    if(key==='places')return panel(t('附近展览','Nearby exhibitions'),t('查看附近地点，或找回已收起的推荐。','Open a nearby place or restore dismissed cards.'),[['panel-poi-0',poi[0]],['panel-poi-1',poi[1]],['restore',t('恢复推荐','Restore')]]);
    if(key==='apps')return panel(t('应用','Apps'),t('选择要打开的场景。','Select a scene.'),Object.entries(nav));
    if(key==='eco')return panel('EcoCoin',t('影片中的积分余额为 4，暂时不足以兑换门票。','The film shows a balance of 4 points, below the cost of either ticket.'),[['people',names.people],['mark',names.mark]]);
    if(key==='weather')return panel(t('多云转晴','Partly cloudy'),t('当前 28°C · 最高 30°C · 最低 24°C','28°C now · High 30°C · Low 24°C'),[['camp',plan],['map',nav.map]]);
    if(key==='schedule')return panel(plan,t('金海湖风景区 · 距离 16 km\n选择周末出发的日期。','Jinhai Lake · 16 km\nChoose your departure day.'),[['day-0',t('周六','Sat')],['day-1',t('周日','Sun')]]);
    return '';
  }
  function dock(){
    let out=hit('home',nav.home,0,91.6,8,8.4)+hit('panel-controls',menu,8,91.6,9,8.4)+
      hit('panel-theme',theme,17,91.6,8,8.4)+hit('panel-climate',climate,25,91.6,10,8.4)+
      hit('panel-climate',climate,48,91.6,5,8.4)+hit('panel-climate',climate,60,91.6,13,8.4)+
      hit('panel-music',t('音乐','Music'),73,91.6,18,8.4)+hit('panel-apps',t('应用','Apps'),91,91.6,9,8.4);
    for(const [i,x] of [37.4,53.8].entries()){
      out+=rect(state.temps[i]+'°C','readout',x+1.5,93,4.6,6)+hit('temp-'+i+'-m',t('降温','Cooler'),x-2,92,4,8)+hit('temp-'+i+'-p',t('升温','Warmer'),x+6,92,4,8);
    }
    return out;
  }
  function render(){
    const scene=state.scene,home=scene==='home';
    const name=home?state.theme:scene;
    const group=({halo:'home',camp:'home',people:'garage',cabin:'sky',park:'stop',score:'stop',mark:'stop',flag:'stop',points:'stop'})[scene]||scene;
    setView(name);
    rig.dataset.tone=home?name:group;
    rig.dataset.scene=scene;
    const driving=['map','city','sky','cabin'].includes(scene);
    $('.speed').innerHTML=(driving?'46':scene==='park'?'8':'P')+(driving||scene==='park'?'<small>km/h</small>':'');
    $('.e12-status').textContent=state.message||(home?themes[name]+'  ·  '+slogans[state.halo]:names[scene]);
    $('.e12-nav').innerHTML=Object.entries(nav).map(([key,label])=>'<button data-do="'+key+'" aria-pressed="'+(key===group)+'">'+label+'</button>').join('');
    let html=['cabin','score'].includes(scene)?'':dock(),tip='',choices=[];
    if(home){
      const fall=name==='leaves';
      const positions=fall?[[16,42],[68,37],[31,48]]:[[25,52],[69,34],[50,50]];
      Object.keys(components).forEach((k,i)=>{
        const [x,y]=positions[i],open=state.flags.has(k);
        html+=hit('toggle-'+k,components[k],x-1,y-2,12,9,open?components[k]+' ✓':'',open?'glass on':'hit');
      });
      const haloX=fall?25:23,haloY=fall?36.4:37.5;
      html+=hit('halo',names.halo,haloX,haloY,13,7,state.halo===5?'':slogans[state.halo],state.halo===5?'hit':'glass');
      html+=hit('garage',garage,87,6,12,11)+hit('map',nav.map,1,7,14,9)+hit('panel-controls',menu,0,0,10,6)+hit('panel-theme',theme,0,58,9,18);
      html+=hit('panel-music',t('音乐','Music'),2,77,27,13)+hit('play',t('播放或暂停','Play or pause'),29,78,10,11,state.playing?'Ⅱ':'',state.playing?'glass':'hit');
      html+=hit('panel-controls',menu,40,77,20,13)+hit('panel-weather',t('天气','Weather'),60,77,21,13)+hit('panel-apps',t('应用','Apps'),81,77,19,13);
      tip=t('点车身标记控制前后备箱和充电口。长按桌面切换主题。','Tap the boot or charge port. Hold the background to change the theme.');
      choices=[['panel-theme',theme],['halo',names.halo],['panel-controls',menu],['camp',plan]];
    } else if(scene==='halo'){
      html+=rect(slogans[draft],'halo-text',34.5,44.3,31,4.2);
      html+=rect('','halo-tray',0,57.8,100,23);
      slogans.forEach((text,i)=>{html+=hit('halo-'+i,text,3.3+i%4*24.2,60.2+Math.floor(i/4)*10.5,21,7,text,'halo-choice'+(i===draft?' on':''));});
      html+=rect('','readout',0,80.5,100,11.3)+pill('home',t('取消','Cancel'),32,82,16,7)+pill('apply',save,51,82,16,7);
      tip=t('选择一句问候，在挡风玻璃下方预览，保存到桌面。','Preview a greeting at the base of the windscreen and save it.');
      choices=[['apply',save],['home',back]];
    } else if(scene==='map'){
      html+=hit('city',nav.city,41,4,13,12)+hit('city','3D',0,60,9,9)+hit('sky',nav.sky,88,4,12,14)+hit('sky',nav.sky,1,6,39,45)+hit('park',charge,0,50,9,10)+hit('panel-music',t('音乐','Music'),0,76,41,14);
      tip=t('点「探索」查看沿路展览，或点右上角的风景图标进入沉浸驾驶。','Switch to Explore or tap the landscape in the top right for an immersive drive.');
      choices=[['city',t('开启探索','Explore in 3D')],['sky',t('沉浸驾驶','Immersive drive')],['park',charge]];
    } else if(scene==='city'){
      html+=hit('map',nav.map,1,4,10,12)+hit('panel-places',t('附近','Nearby'),11,4,8,12)+hit('mark',t('挑战','Challenges'),19,4,9,12)+hit('sky',nav.sky,0,40,9,9)+hit('map','2D',0,58,9,10)+hit('park',charge,0,49,9,9)+hit('panel-music',t('音乐','Music'),0,76,41,14);
      poi.forEach((title,i)=>{
        if(!state.hidden.has(i))html+='<button class="e12-poi" data-do="panel-poi-'+i+'" style="left:'+(i?70:3)+'%;top:'+(i?17:27)+'%"><strong>'+title+'</strong><small>'+(i?'86 m':'256 m')+(state.saved.has(i)?t(' · 已种草',' · Saved'):t(' · 查看展览',' · View exhibition'))+'</small></button>';
      });
      tip=t('点开沿途推荐。种草的展览会留在车库里。','Tap a recommendation. Saved exhibitions appear in your garage.');
      choices=[['panel-places',t('附近展览','Nearby')],['panel-saved',sets+' · '+state.saved.size],['park',charge]];
    } else if(scene==='sky'||scene==='cabin'){
      const wide=scene==='cabin';
      html+=wide?hit('sky',t('中控视角','Centre display'),34,39,32,27):hit('map',nav.map,88,2,12,20);
      tip=t('切换视角，看远端屏与中控屏如何延续同一片风景。','Switch views to see the landscape continue across both displays.');
      choices=[[wide?'sky':'cabin',wide?t('中控视角','Centre display'):names.cabin],['pause',motion.paused?t('播放','Play'):t('暂停','Pause')],['map',nav.map]];
    } else if(scene==='garage'){
      html+=hit('people',names.people,14,6,13,10)+hit('panel-garage',garage,0,16,100,68)+hit('panel-saved',sets,84,5,15,11,sets+' · '+state.saved.size,'glass');
      tip=t('点旅程墙查看收藏和出游计划，点社区回看偶遇的车友。','Open the journey wall for saved places and plans, or visit other drivers.');
      choices=[['panel-saved',sets+' · '+state.saved.size],['people',names.people],['camp',plan+(state.trip!==null?' ✓':'')],['score',rating]];
    } else if(scene==='camp'){
      html+=hit('home',close,1,3,10,16)+
        pill('panel-schedule',state.day?t('周日 · 选择日期','Sunday · Change'):t('周六 · 选择日期','Saturday · Change'),65,24,26,9);
      const label=state.trip===state.day?t('已加入日程 ✓','Scheduled ✓'):t('加入日程','Add to calendar');
      html+=pill('book',label,66,69,24,8);
      tip=t('选择周末日期，添加金海湖露营计划。日程只在本次演示中保留。','Plan a weekend at Jinhai Lake. Dates are saved only in this demo.');
      choices=[['book',label],['panel-schedule',t('选择日期','Change date')],['map',t('出发','Start trip')],['home',back]];
    } else if(scene==='park'||scene==='stop'){
      html+=hit('map',nav.map,0,4,20,12)+hit('mark',names.mark,20,4,9,12)+hit('score',rating,30,30,53,48);
      tip=t('沿绿色路线驶入充电车位，查看本次驾驶评分。','Follow the green route to the charging bay, then review your drive.');
      choices=[['score',rating],['mark',names.mark],['park-replay',t('泊车回放','Replay parking')]];
    } else if(scene==='score'){
      html+=hit('stop',close,13,13,11,14);
      tip=t('查看本次行程的驾驶表现，或为充电点留下印迹。','Review your drive or leave a marker at the charging spot.');
      choices=[['mark',names.mark],['points','EcoCoin'],['stop',back]];
    } else {
      const tabs=['score','mark','people','points'];
      tabs.forEach((k,i)=>{html+=hit(k,names[k],2+i*9.5,16,9.5,10);});
      html+=hit('city',nav.city,1,4,18,11)+hit('stop',close,42,28,22,45);
      if(scene==='mark'||scene==='flag'){
        const claimed=state.flags.has('flag');
        const text=claimed?t('已占领 ✓','Claimed ✓'):t('占领','Claim');
        html+=pill('claim',text,28,36,10,8);
        tip=t('在充电点留下印迹，再查看车友和 EcoCoin。','Claim the charging spot, meet drivers and explore EcoCoin.');
        choices=[['claim',text],['people',names.people],['points','EcoCoin'],['stop',back]];
      } else if(scene==='people'){
        for(const [i,person] of ['Bob','Marley'].entries()){
          const label=state.friends.has(person)?t('已添加 ✓','Added ✓'):t('加为好友','Add friend');
          html+=pill('friend-'+person,label,6+i*15,53,13,6)+hit('garage',garage,6+i*15,60,13,7);
        }
        tip=t('点车友卡片添加好友，或从这里访问车库。','Add a driver or visit the garage.');
        choices=[['garage',garage],['mark',names.mark],['points','EcoCoin']];
      } else {
        html+=hit('panel-eco','EcoCoin',3,30,37,31);
        tip=t('点兑换查看门票所需积分。演示不会发起真实兑换。','Check the points needed for a ticket. No real redemption is made.');
        choices=[['panel-eco',t('查看兑换','Check rewards')],['people',names.people],['stop',back]];
      }
    }
    if(state.panel){
      html='<div inert style="inset:0" class="e12-controls">'+html+'</div>'+overlay(state.panel);
      choices=[['cancel',back]];
    }
    controls.innerHTML=html;
    guide.textContent=state.message||tip;
    actions.innerHTML=choices.map(([id,label])=>btn(id,label)).join('')+(state.panel?'':btn('panel-apps',t('切换场景','Scenes'),'e12-scenes'));
  }
  function showFilm(flag){
    if(flag&&root.classList.contains('expanded'))expand();
    movie.hidden=!flag;
    $('.e12-interactive').hidden=flag;
    $('.e12-tools').hidden=flag;
    $('[data-do="film"]').setAttribute('aria-pressed',String(flag));
    $('[data-do="demo"]').setAttribute('aria-pressed',String(!flag));
    if(flag)motion.pause();
    else {movie.querySelector('video').pause();view='';render();}
  }
  function expand(){
    const active=root.classList.toggle('expanded');
    const b=$('[data-do="expand"]');
    b.setAttribute('aria-pressed',String(active));
    b.title=active?t('退出放大','Exit expanded view'):t('放大原型','Expand');
    b.setAttribute('aria-label',b.title);
    b.querySelector('path').setAttribute('d',active?'M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5':'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5');
  }
  function act(id){
    if(id==='film'||id==='demo'){showFilm(id==='film');return;}
    if(id==='expand'){expand();return;}
    if(id==='reset'){state=initial();render();return;}
    if(id==='park-replay'){view='';go('park');return;}
    if(Object.hasOwn(names,id)){go(id==='mark'&&state.flags.has('flag')?'flag':id);return;}
    const [action,val,sign]=id.split('-');
    state.message='';
    switch(action){
      case 'panel':state.panel=id.slice(6);break;
      case 'cancel':state.panel='';break;
      case 'toggle':
        toggle(state.flags,val);
        state.message=components[val]+(state.flags.has(val)?t('已开启',' open'):t('已关闭',' closed'));
        break;
      case 'temp': {
        const n=Number(val);
        state.temps[n]=Math.max(16,Math.min(30,state.temps[n]+(sign==='p'?1:-1)));
        state.message=(n?t('副驾','Passenger'):t('主驾','Driver'))+' · '+state.temps[n]+'°C';
        break;
      }
      case 'theme':state.theme=val;go('home');return;
      case 'halo':draft=Number(val);break;
      case 'apply':state.halo=draft;go('home');return;
      case 'day':state.day=Number(val);state.panel='';break;
      case 'book':state.trip=state.day;state.message=state.day?t('周日 · 露营已加入日程','Sunday trip saved'):t('周六 · 露营已加入日程','Saturday trip saved');break;
      case 'save':
        toggle(state.saved,+val);state.hidden.delete(+val);
        state.message=state.saved.has(+val)?t('已种草 · 可在车库查看','Saved to garage'):t('已取消种草','Removed from saved places');state.panel='';break;
      case 'hide':state.saved.delete(+val);state.hidden.add(+val);state.panel='';state.message=t('已收起推荐','Recommendation hidden');break;
      case 'restore':state.hidden.clear();state.panel='';break;
      case 'claim':state.flags.add('flag');state.scene='flag';state.message=t('已留下充电印迹','Charging spot marked');break;
      case 'friend':state.friends.add(val);state.message=val+t(' · 已添加',' · Added');break;
      case 'play':state.playing=!state.playing;state.message=state.playing?t('播放中 · 平凡之路','Playing · The Ordinary Road'):t('已暂停','Paused');break;
      case 'pause':
        if(motion.paused){if(!motion.getAttribute('src'))motion.src=path+view+'.mp4';motion.hidden=false;motion.loop=true;motion.play().catch(()=>{});}
        else motion.pause();
        return;
    }
    render();
  }
  function updateMotion(){
    const key=$('[data-do="pause"]');
    if(key)key.textContent=motion.paused?t('播放','Play'):t('暂停','Pause');
  }
  motion.addEventListener('play',updateMotion);
  motion.addEventListener('pause',updateMotion);
  root.addEventListener('click',event=>{
    const b=event.target.closest('[data-do]');
    if(!b){if(event.target.matches('.e12-pop'))act('cancel');return;}
    const id=b.dataset.do;
    const from=b.parentElement===actions?actions:b.parentElement===$('.e12-nav')?$('.e12-nav'):controls;
    act(id);
    if(!event.detail&&!b.isConnected){
      const next=controls.querySelector('.e12-panel [data-do="'+id+'"]')||controls.querySelector('.e12-panel button')||from.querySelector('[data-do="'+id+'"]')||actions.querySelector('button');
      next?.focus({preventScroll:true});
    }
  });
  let timer;
  controls.addEventListener('pointerdown',event=>{
    if(event.target!==controls||state.scene!=='home')return;
    timer=setTimeout(()=>act('panel-theme'),550);
  });
  for(const ev of ['pointerup','pointercancel','pointerleave'])controls.addEventListener(ev,()=>clearTimeout(timer));
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    if(state.panel)act('cancel');else if(root.classList.contains('expanded'))expand();
  });
  root.hidden=false;
  showFilm(location.hash==='#film');

})();
