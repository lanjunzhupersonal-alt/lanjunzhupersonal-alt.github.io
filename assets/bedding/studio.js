(() => {
  const demo = document.querySelector('#prototype');
  const $ = sel => demo.querySelector(sel);
  const dialog = $('#shop-drawer');
  const body = $('.drawer-body');
  const foot = $('.drawer-foot');
  const media = new URL('.', document.currentScript.src).href;
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (cn,en) => zh ? cn : en;
  const money = n => t('US$', '$') + n.toFixed(2);
  const names = {
    cover:t('被套','Duvet cover'), fitted:t('床笠','Fitted sheet'),
    flat:t('床单','Flat sheet'), pillows:t('枕套','Pillowcases')
  };
  const titles = {
    cover:t('您的被芯尺寸','Your duvet insert size'), fitted:t('您的床垫尺寸','Your mattress size'),
    flat:t('床单尺寸','Flat sheet size'), pillows:t('枕套尺寸','Pillowcase size')
  };
  const hints = {
    cover:t('请查看被芯标签。Queen 和 King 的尺寸因品牌而异，请以实际宽度和长度为准。','Check the label on your insert. Queen and King sizes vary by brand, so use the actual width and length.'),
    fitted:t('请核对床垫的宽度和长度。测量厚度时，请包含加铺的床垫。','Check the width and length of your mattress. Include any topper when measuring depth.'),
    flat:t('此处为床单本身的尺寸，请为垂边和掖入床垫预留足够空间。','These are the sheet dimensions. Allow extra fabric for drape and tucking.'),
    pillows:t('此处为枕套本身的尺寸，请先核对枕芯大小。枕套成对出售。','Check the dimensions of your pillows. Pillowcases are sold in pairs.')
  };
  const colors = {
    beige:[t('米色格纹','Beige plaid'),t('象牙白底色上交织暖米色与柔灰色的细格纹。','Fine beige and grey checks on an ivory ground.')],
    red:[t('红色格纹','Red plaid'),t('深酒红格纹，交织细致的金色与象牙白线条。','Deep burgundy plaid with fine lines of gold and ivory.')],
    brown:[t('黑棕格纹','Black & brown plaid'),t('黑色与暖棕交织的低饱和格纹，色调变化柔和。','Soft black checks woven with warm brown.')],
    sand:[t('米黑格纹','Beige & black plaid'),t('暖米色底色上的细致黑色格纹。','Fine black checks on warm beige.')],
    mono:[t('白黑格纹','White & black plaid'),t('洁净白色底色上的鲜明黑色格纹。','Crisp black checks on white.')],
    blue:[t('蓝条纹','Blue stripe'),t('浓郁蓝色底上的细浅色条纹。','Fine pale stripes on deep blue.')],
    cream:[t('奶油条纹','Cream stripe'),t('柔和奶油色底上的细灰褐条纹。','Fine taupe stripes on a cream ground.')]
  };
  const stripes = ['blue','cream'];
  const textured = color => ['brown','sand','mono'].includes(color);
  const dimensions = {
    cover:[[90,90],[94,106],[200,230],[220,240]],
    fitted:[[60,80,16],[76,80,16],[150,200,30],[180,200,30]],
    flat:[[102,102],[102,112],[240,250],[245,270]],
    pillows:[[19,29],[20,36],[48,74]]
  };
  const priceLists = [
    {cover:[270,290],sheet:[150,160],pillows:[80,90]},
    {cover:[180,200],sheet:[90,100],pillows:[60,70]}
  ];
  const isSheet = k => k==='flat'||k==='fitted';
  const otherSheet = k => k==='flat'?'fitted':'flat';
  const sizeFor = (key,i) => key==='pillows'?Math.min(2,i):i;
  const price = ({key,color,size,qty}) => qty*priceLists[+textured(color)][isSheet(key)?'sheet':key][size%2];
  const total = rows => rows.reduce((n,line)=>n+price(line),0);
  const physical = item => item.qty*(item.key==='pillows'?2:1);
  const photo = ({key,color}) => media+(color==='red'?'':color+'-')+key+'.jpg';
  const unit = i => i<2?' in':' cm';
  const us = i => i===0?'US Queen':'US King';
  function sizeText(key,i,guide=false) {
    const dims=dimensions[key][i];
    if(guide && key==='fitted')return (i<2?us(i)+' · ':'')+dims.slice(0,2).join(' × ')+unit(i);
    const label=i<2?dims.join('" x ')+'"':dims.join(' x ')+' cm';
    if(key==='pillows')return [t('标准','Standard')+' ', 'King ', ''][i]+label;
    if(i>1)return label;
    return (key==='cover'?'US ':'')+(i===0?'Queen':'King')+' ('+label+')';
  }
  function fit({key,size}) {
    const dims=dimensions[key][size], label=dims.slice(0,2).join(' × ')+unit(size);
    if(key==='cover')return t('适配被芯：','Fits insert ')+label;
    if(key==='fitted')return t('适配床垫：','Fits mattress ')+label+t(' · 厚度不超过 ',' · Depth up to ')+dims[2]+unit(size);
    return label;
  }

  // The December release changed the initial selection. Both versions share the same catalogue.
  const bag=new Map();
  let version=1, mode, profile, sheet, base, items, included, draft;
  const lines=()=>Object.values(items).filter(item=>included.has(item.key));
  function chooseKit(i) {
    mode=i;
    for(const item of Object.values(items)) {
      if(!item.manual)item.size=sizeFor(item.key,profile);
    }
    included=new Set([['cover'],['cover','pillows'],['cover',sheet,'pillows']][i]);
    render();
  }
  function start() {
    profile=0;
    sheet='fitted';
    base='red';
    items=Object.fromEntries(Object.keys(names).map(key=>[key,{key,qty:1,color:base,size:0}]));
    bag.clear();
    updateCount();
    chooseKit(version?0:2);
    product();
  }
  function recommend(i,subject) {
    profile=i;
    for(const item of Object.values(items)) {
      if(item.manual && !isSheet(item.key) && item.key!==subject)continue;
      item.size=sizeFor(item.key,i);
      item.manual=false;
    }
  }

  const button=(act,text,attrs='')=>'<button type="button" data-act="'+act+'" '+attrs+'>'+text+'</button>';
  const link=(act,text,key)=>button(act,text,'class="shop-link" aria-haspopup="dialog" data-key="'+key+'"');
  function swatches(selected,edit=false) {
    function group(stripe) {
      const buttons=Object.keys(colors).filter(c=>stripes.includes(c)===stripe).map(c=>{
        const ext=['red','mono','beige'].includes(c)?'png':'jpg';
        return button(edit?'fabric':'color','<img alt="" src="'+media+c+'-swatch.'+ext+'">',
          'aria-label="'+colors[c][0]+'" title="'+colors[c][0]+'" data-color="'+c+'" aria-pressed="'+(selected===c)+'"');
      });
      return '<div class="swatches"><span>'+(stripe?t('条纹','Stripe'):t('格纹','Plaid'))+'</span>'+buttons.join('')+'</div>';
    }
    const active=stripes.includes(selected);
    return group(active)+'<details class="all-colors"><summary><span>'+t('查看全部颜色','View all colours')+'</span><span>'+t('收起颜色','Show fewer colours')+'</span></summary>'+group(!active)+'</details>';
  }
  const track=$('.photo-track');
  function markPhoto() {
    const page=Math.round(track.scrollLeft/track.clientWidth);
    [...$('.photo-nav').children].forEach((b,i)=>b.setAttribute('aria-current',String(i===page)));
  }
  track.addEventListener('scroll',markPhoto,{passive:true});
  function product() {
    $('#product-name').textContent=textured(base)?t('80支肌理棉 被套','80s Textured Cotton Duvet Cover'):t('120支皮马棉 被套','120s Pima Cotton Duvet Cover');
    $('#pattern').textContent=colors[base][0];
    $('#pattern-note').textContent=colors[base][1];
    $('#patterns').innerHTML=swatches(base);
    const pics=[photo({key:'cover',color:base})];
    if(base==='red')pics.push(...[0,1,2].map(i=>media+'red-detail'+i+'.jpg'));
    track.innerHTML=pics.map((src,i)=>'<img src="'+src+'" alt="'+colors[base][0]+' '+names.cover+' '+(i+1)+'">').join('');
    track.scrollLeft=0;
    $('.photo-nav').innerHTML=pics.length===1?'':pics.map((_,i)=>button('photo','','data-i="'+i+'" aria-label="'+t('商品图 ','Photo ')+(i+1)+'" aria-current="'+(i===0)+'"')).join('');
    track.tabIndex=pics.length===1?-1:0;
  }
  function row(item,index,cart=false) {
    const {key,color,qty}=item;
    const name=key==='pillows'?t('枕套 · 一对','Pillowcases · Pair'):names[key];
    let links='';
    if(!cart && isSheet(key) && !included.has(otherSheet(key))) {
      const alt=otherSheet(key);
      links='<div class="sheet-links">'+link('swap',t('换成'+names[alt],'Switch to '+names[alt].toLowerCase()),alt)+link('edit',t('加购'+names[alt],'Add '+names[alt].toLowerCase()),alt)+'</div>';
    }
    const amount=cart?'<div class="cart-qty">'+['minus','plus'].map((a,i)=>button(a,i?'+':'−','data-i="'+index+'" aria-label="'+(i?t('增加','Increase '):t('减少','Decrease '))+name+'"')).join('<span>'+qty+'</span>')+'</div>':
      qty>1?'<p>'+(key==='pillows'?physical(item)+' '+names.pillows:t('数量 ','Quantity ')+qty)+'</p>':'';
    return '<div class="piece"><img src="'+photo(item)+'" alt=""><div><b>'+name+'</b><p>'+colors[color][0]+'</p><p>'+fit(item)+'</p>'+amount+links+'</div><div>'+money(price(item))+(cart?'':link('edit',t('编辑','Edit'),key))+'</div></div>';
  }
  function render() {
    demo.querySelectorAll('[data-act="version"]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.i===version)));
    const initial=mode===(version?0:2) && included.size===(version?1:3) && sheet==='fitted' &&
      lines().every(item=>item.color==='red' && item.size===0 && item.qty===1);
    $('#entry-note').textContent=initial
      ? (version?t('默认仅被套 · $270','Cover only · $270'):t('默认四件套 · $500','Full set · $500'))
      : t('当前合计 · $','Total · $')+total(lines());
    demo.querySelectorAll('[data-act="kit"]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.i===mode)));
    const current=lines(), set=mode===2, i=set?profile:items.cover.size;
    $('#measure').textContent=titles[set?'fitted':'cover'];
    const dims=set?dimensions.fitted[i].slice(0,2):dimensions.cover[i];
    $('#profile').innerHTML=(i<2?'<small>'+us(i)+'</small>':'')+'<strong>'+(i<2&&!set?dims.join('" x ')+'"':dims.join(' × ')+unit(i))+'</strong>';
    const parts=current.map(item=>physical(item)+' '+names[item.key]).join(' · ');
    $('#kit-note').textContent=parts;
    const extras=Object.keys(items).filter(k=>!included.has(k)&&!(isSheet(k)&&included.has(otherSheet(k))));
    $('#pieces').innerHTML=current.map((item,i)=>row(item,i)).join('')+(extras.length?'<div class="extras">'+extras.map(k=>link('edit','+ '+names[k],k)).join('')+'</div>':'');
    const cost=money(total(current))+' USD';
    $('#total').textContent=cost;
    $('[data-act="add"]').textContent=t('加入购物车','Add to cart')+' — '+cost;
    $('#shop-status').textContent=parts+', '+cost;
  }
  function panel(title,html,actions) {
    $('#drawer-title').textContent=title;
    body.innerHTML=html;
    foot.innerHTML=actions;
    if(!dialog.open)dialog.showModal();
    body.scrollTop=0;
  }
  function diagram(key) {
    const file='nt-size-'+(key==='cover'?'duvet':'mattress')+(zh?'-zh-CN':'')+'.svg';
    return '<img class="measure-image" src="'+media+file+'" alt="'+titles[key]+'">';
  }
  const checkLabel=t('核对我的尺寸','Check my measurements');
  function editPanel() {
    const {key,size,color,qty,guide}=draft;
    const options=dimensions[key].map((_,i)=>
      (i%2?'':'<h4>'+(i===0?t('美式尺寸','US sizes'):t('公制尺寸','Metric sizes'))+'</h4>')+
      button('size',sizeText(key,i,guide),'class="size-option" data-i="'+i+'" aria-pressed="'+(size===i)+'"')
    ).join('');
    const fields='<div class="size-options">'+options+'</div>'+
      (key==='cover'||key==='fitted'?button('custom',t('没有我的尺寸','My size isn’t listed'),'class="shop-link"'):'')+
      '<p class="size-hint">'+hints[key]+'</p>';
    if(guide) {
      panel(titles[key],diagram(key)+fields,button('save',t('查看推荐搭配','See recommendations'),'class="buy"'));
      return;
    }
    const qtyText=key==='pillows'?t('对（每对 2 个枕套）','Pairs (2 cases each)'):t('数量','Quantity');
    const picker='<label class="item-qty">'+qtyText+'<select id="item-count">'+[1,2,3,4,5].map(n=>'<option'+(n===qty?' selected':'')+'>'+n+'</option>').join('')+'</select></label>';
    panel(t('自定义 · ','Customise · ')+names[key],
      '<img class="item-image" src="'+photo(draft)+'" alt="'+names[key]+'">'+
      '<div class="item-detail"><span>'+colors[color][0]+'</span><span id="item-cost" aria-live="polite">'+money(price(draft))+'</span></div>'+
      swatches(color,true)+'<p class="item-size">'+titles[key]+'</p>'+fields+picker,
      button('save',t('保存选择','Save selection'),'class="buy"'));
  }
  function measurements() {
    const labels=[t('宽度','Width'),t('长度','Length'),t('厚度','Depth')];
    const fields=labels.slice(0,draft.key==='cover'?2:3).map(label=>'<label>'+label+'<input type="number" min="0.1" step="any" inputmode="decimal" required></label>');
    panel(checkLabel,diagram(draft.key)+'<form id="measurements"><select id="units" aria-label="'+t('测量单位','Units')+'"><option value="in">'+t('英寸（in）','Inches (in)')+'</option><option value="cm">'+t('厘米（cm）','Centimetres (cm)')+'</option></select>'+
      '<div class="dimensions">'+fields.join('')+'</div><button class="size-option">'+checkLabel+'</button><div role="status" id="result"></div></form>',
      button('back',t('返回尺寸选项','Back to sizes'),'class="size-option"'));
    $('#units').onchange=e=>{
      const ratio=e.target.value==='cm'?2.54:1/2.54;
      body.querySelectorAll('input').forEach(input=>{if(input.value)input.value=+(+input.value*ratio).toFixed(2);});
    };
    $('#measurements').oninput=()=>$('#result').replaceChildren();
    $('#measurements').onsubmit=e=>{
      e.preventDefault();
      const factor=$('#units').value==='cm'?1:2.54;
      const [w,l,d]=[...body.querySelectorAll('input')].map(field=>+field.value*factor);
      const index=dimensions[draft.key].findIndex(([width,length,depth],i)=>{
        const scale=i<2?2.54:1;
        return Math.max(Math.abs(w-width*scale),Math.abs(l-length*scale))<=1.00001 && (!depth||d<=depth*scale+0.00001);
      });
      $('#result').innerHTML=index<0?t('暂无匹配尺寸，请核对测量值。','No matching size. Check your measurements.'):
        t('找到匹配尺寸','Size found')+' · '+sizeText(draft.key,index,draft.guide)+button('use',t('选择此尺寸','Use this size'),'data-i="'+index+'" class="size-option"');
      $('#result').scrollIntoView({block:'nearest',behavior:'instant'});
    };
  }
  function save() {
    const {key,size,color,qty,swap,guide}=draft;
    if(guide)recommend(size,key);
    else {
      if(swap)included.delete(otherSheet(key));
      if(isSheet(key) && !included.has(otherSheet(key)))sheet=key;
      included.add(key);
      if(key==='fitted'||(key==='cover'&&mode!==2)){
        profile=size;
        for(const item of Object.values(items)){
          if(!included.has(item.key)&&!item.manual)item.size=sizeFor(item.key,profile);
        }
      }
      const manual=items[key].manual||items[key].size!==size;
      items[key]={key,size,color,qty,manual};
    }
    dialog.close();
    render();
    $('[data-act="'+(guide?'measure':'edit')+'"]'+(guide?'':'[data-key="'+key+'"]'))?.focus({preventScroll:true});
  }
  function updateCount() {
    $('#bag-count').textContent=[...bag.values()].reduce((n,item)=>n+item.qty,0);
  }
  function cart() {
    updateCount();
    const rows=[...bag.values()];
    const count=rows.reduce((n,item)=>n+physical(item),0);
    panel(t('模拟购物车','Demo cart')+(count?' · '+count+t(' 件',count===1?' piece':' pieces'):''),
      rows.map((r,i)=>row(r,i,true)).join('')||t('购物车里还没有商品。','Your cart is empty.'),
      '<div class="shop-total">'+t('商品小计','Subtotal')+'<span>'+money(total(rows))+' USD</span></div>'+button('close',t('继续选配','Continue shopping'),'class="buy"'));
  }

  demo.addEventListener('change',event=>{
    if(event.target.id==='item-count'){
      draft.qty=Number(event.target.value);
      $('#item-cost').textContent=money(price(draft));
    }
  });
  demo.addEventListener('click',event=>{
    const b=event.target.closest('button[data-act]');
    if(!b)return;
    const {act,key,color}=b.dataset, i=Number(b.dataset.i);
    switch(act) {
      case 'version':
      case 'reset': {
        if(act==='version')version=i;
        start();
        // Keep both flows aligned at the purchase options, even on a small phone.
        const bar=$('.compare-bar');
        const offset=$('.sets').getBoundingClientRect().top-bar.offsetHeight;
        window.scrollBy({top:offset,behavior:'instant'});
        break;
      }
      case 'kit': chooseKit(i); break;
      case 'photo': track.scrollTo({left:track.clientWidth*i,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});break;
      case 'color':
        base=color;
        Object.values(items).forEach(item=>item.color=base);
        product();
        render();
        $('#patterns [aria-pressed="true"]').focus({preventScroll:true});
        break;
      case 'measure': {
        const subject=mode===2?'fitted':'cover';
        draft={key:subject,guide:true,size:subject==='cover'?items.cover.size:profile};
        editPanel(); break;
      }
      case 'edit':
      case 'swap':
        draft={...items[key],swap:act==='swap'};
        editPanel(); break;
      case 'fabric': {
        const top=body.scrollTop;
        draft.color=color;
        editPanel();
        body.scrollTop=top;
        $('.drawer-body [data-act="fabric"][aria-pressed="true"]').focus({preventScroll:true});
        break;
      }
      case 'size':
        draft.size=i;
        body.querySelectorAll('[data-act="size"]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
        if(!draft.guide)$('#item-cost').textContent=money(price(draft));
        break;
      case 'back': editPanel(); break;
      case 'custom': measurements(); break;
      case 'use':draft.size=i;save();break;
      case 'save':save();break;
      case 'close':dialog.close();break;
      case 'add':
        for(const item of lines()){
          const id=[item.key,item.color,item.size].join('/');
          bag.set(id,{...item,qty:(bag.get(id)?.qty||0)+item.qty});
        }
        cart();break;
      case 'cart':cart();break;
      case 'plus':
      case 'minus': {
        const [id,item]=[...bag][i];
        item.qty+=act==='plus'?1:-1;
        if(!item.qty)bag.delete(id);
        const top=body.scrollTop;
        cart();
        body.scrollTop=top;
        (body.querySelector('[data-act="'+act+'"][data-i="'+i+'"]')||$('.drawer-head button')).focus({preventScroll:true});
        break;
      }
    }
  });
  dialog.addEventListener('click',e=>{
    if(e.target===dialog && e.clientX<dialog.getBoundingClientRect().left)dialog.close();
  });
  start();
  demo.hidden=false;
})();
