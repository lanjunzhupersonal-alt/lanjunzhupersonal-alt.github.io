(() => {
  const demo = document.querySelector('#prototype');
  const $ = selector => demo.querySelector(selector);
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (cn, en) => zh ? cn : en;
  const media = new URL('.', document.currentScript.src);
  const money = n => '$' + n.toLocaleString('en-US');
  // Product dimensions and prices from the Red Plaid collection. Pillowcases sell in pairs.
  const profiles = [
    {name:'US Queen', insert:'90 × 90 in', mattress:'60 × 80 in', flat:'102 × 102 in', depth:'16 in', pillow:0, coverPrice:270, sheetPrice:150},
    {name:'US King', insert:'94 × 106 in', mattress:'76 × 80 in', flat:'102 × 112 in', depth:'16 in', pillow:1, coverPrice:290, sheetPrice:160},
    {name:'', insert:'200 × 230 cm', mattress:'150 × 200 cm', flat:'240 × 250 cm', depth:'30 cm', pillow:2, coverPrice:270, sheetPrice:150},
    {name:'', insert:'220 × 240 cm', mattress:'180 × 200 cm', flat:'245 × 270 cm', depth:'30 cm', pillow:2, coverPrice:290, sheetPrice:160}
  ];
  const pillows = ['19 × 29 in','20 × 36 in','48 × 74 cm'];
  const names = {
    cover:t('被套','Duvet cover'), pillows:t('枕套 · 2 只装','Pillowcases · Pair'),
    flat:t('床单','Flat sheet'), fitted:t('床笠','Fitted sheet')
  };
  const kits = [...demo.querySelectorAll('[name="kit"]')];
  const bag = new Map();
  const modal = $('#demo-cart');
  const defaults = () => ({mode:0, profile:0, cover:null, pillow:null, sheet:'fitted'});
  let state = defaults();

  function order(mode) {
    const p = profiles[state.profile];
    const cover = profiles[state.cover ?? state.profile];
    const pair = state.pillow ?? p.pillow;
    const pieces = [{key:'cover', size:cover.insert, price:cover.coverPrice}];
    if (mode === 2) {
      const size = state.sheet === 'flat' ? p.flat :
        p.mattress + t(' · 厚度 ≤ ', ' · Depth ≤ ') + p.depth;
      pieces.push({key:state.sheet, size, price:p.sheetPrice});
    }
    if (mode > 0) pieces.push({key:'pillows', size:pillows[pair], price:pair === 1 ? 90 : 80});
    return pieces;
  }
  const total = rows => rows.reduce((a,r) => a + r.price * (r.qty ?? 1), 0);
  const photo = key => '<img alt="" width="54" height="62" src="' + media + key + '.jpg">';
  function variants(values, selected) {
    return values.map((v,i) => '<option value="' + i + '"' + (i === selected ? ' selected' : '') + '>' + v + '</option>').join('');
  }
  function row({key, size, price}) {
    let choice = '<span>' + size + '</span>';
    if ((key === 'cover' && state.mode === 2) || key === 'pillows') {
      const sizes = key === 'cover' ? profiles.map(p=>p.insert) : pillows;
      choice = '<select data-part="' + key + '" aria-label="' + names[key] + t('尺寸',' size') + '">' +
        variants(sizes, sizes.indexOf(size)) + '</select>';
    }
    if (key === 'fitted' || key === 'flat') {
      choice += '<button type="button" data-act="swap">' + (key === 'fitted' ?
        t('换成床单','Switch to flat sheet') : t('换成床笠','Switch to fitted sheet')) + '</button>';
    }
    return '<div class="piece">' + photo(key) + '<div><b>' + names[key] + '</b>' + choice + '</div><span>' + money(price) + '</span></div>';
  }

  function render(focus) {
    const set = state.mode === 2;
    const rows = order(state.mode);
    kits.forEach((input,i) => {
      input.checked = i === state.mode;
      input.parentElement.querySelector('small').textContent = money(total(order(i)));
    });
    $('#measure').textContent = set ? t('床垫尺寸','Mattress size') : t('被芯尺寸','Duvet insert size');
    const sizes = profiles.map(p=>(p.name ? p.name+' · ' : '') + (set ? p.mattress : p.insert));
    $('#profile').innerHTML = variants(sizes,set ? state.profile : state.cover ?? state.profile);
    const parts = [t('1 件被套','1 cover')];
    if (set) parts.push(zh ? '1 件' + names[state.sheet] : '1 ' + names[state.sheet].toLowerCase());
    if (state.mode) parts.push(t('2 只枕套','2 pillowcases'));
    $('#kit-note').textContent = parts.join(' · ');
    $('#pieces').innerHTML = rows.map(row).join('');
    $('#total').textContent = money(total(rows));
    $('#shop-status').textContent = parts.join(', ') + ', ' + money(total(rows));
    if (focus) $(focus)?.focus({preventScroll:true});
  }
  demo.addEventListener('change', event => {
    const field = event.target;
    const part = field.dataset.part;
    if (field.name === 'kit') {
      state.mode = Number(field.value);
    } else if (field.id === 'profile') {
      state.profile = Number(field.value);
      // Update recommendations, but keep sizes the shopper explicitly edited.
      if (state.mode !== 2) state.cover = null;
    } else if (part) {
      state[part === 'pillows' ? 'pillow' : 'cover'] = Number(field.value);
    } else return;
    render(part ? '[data-part="' + part + '"]' : null);
  });

  function showBag(focus) {
    const lines = [...bag.values()];
    const count = lines.reduce((n,line)=>n+line.qty,0);
    $('#bag-count').textContent = count;
    const pieces = lines.reduce((n,item)=>n + item.qty * (item.key === 'pillows' ? 2 : 1),0);
    $('#bag-title').textContent = t('模拟购物车','Demo cart') +
      (count ? ' · ' + pieces + t(' 件', pieces === 1 ? ' piece' : ' pieces') : '');
    $('#bag-items').innerHTML = lines.map(({key,size,price,qty},i) =>
      '<div class="piece">' + photo(key) + '<div><b>' + names[key] + '</b><span>' + size + '</span>' +
      '<div class="qty"><button data-act="minus" data-i="' + i + '" aria-label="' + (qty === 1 ? t('移除','Remove ') : t('减少','Decrease ')) + names[key] + '">−</button>' +
      qty + '<button data-act="plus" data-i="' + i + '" aria-label="' + t('增加','Increase ') + names[key] + '">+</button></div></div><span>' + money(price*qty) + '</span></div>'
    ).join('') || '<p>' + t('购物车里还没有商品。','Your cart is empty.') + '</p>';
    $('.bag-total strong').textContent = money(total(lines));
    if (!modal.open) modal.showModal();
    if (focus) ($(focus) || $('.bag-heading button')).focus({preventScroll:true});
  }
  demo.addEventListener('click',event=>{
    const button = event.target.closest('button[data-act]');
    if (!button) return;
    const {act,i} = button.dataset;
    if (act === 'reset') {
      state = defaults();
      bag.clear();
      $('#bag-count').textContent = '0';
      render();
    } else if (act === 'swap') {
      state.sheet = state.sheet === 'flat' ? 'fitted' : 'flat';
      render('[data-act="swap"]');
    } else if (act === 'add' || act === 'cart') {
      if (act === 'add') {
        for (const item of order(state.mode)) {
          const id = item.key + item.size;
          bag.set(id,{...item,qty:(bag.get(id)?.qty ?? 0)+1});
        }
      }
      showBag();
    } else if (act === 'plus' || act === 'minus') {
      const [id,line] = [...bag][Number(i)];
      line.qty += act === 'plus' ? 1 : -1;
      if (!line.qty) bag.delete(id);
      showBag('[data-act="'+act+'"][data-i="'+i+'"]');
    } else if (act === 'close') modal.close();
  });
  modal.addEventListener('click',e=>{
    const rect = modal.getBoundingClientRect();
    if (e.target === modal && (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)) modal.close();
  });
  render();
  demo.hidden = false;
})();
