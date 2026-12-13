(() => {
  const root = document.getElementById('review');
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (cn, en) => (zh ? cn : en);
  const month = (i) =>
    zh ? (i || 12) + ' 月' : ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'][i];
  const fmt = (v, d = 0) =>
    v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const cash = (n) => '$' + fmt(n, Number.isInteger(n) ? 0 : 2);
  const pct = (v) => fmt(100 * v, 2) + '%';
  const ratio = (v) => fmt(v, 2) + '×';
  const number = (v) => fmt(v);
  // Fictional store, USD. December supplies the first month-over-month baseline.
  const rows = [
    [3600, 330, 180, 90, 9000, 3600, 1080, 2040, 5150],
    [4000, 400, 200, 100, 10000, 4000, 1200, 2400, 6000],
    [4600, 482, 230, 120, 12700, 5070, 1320, 2740, 7340],
    [6300, 590, 286, 145, 14200, 5700, 2030, 3800, 8550],
    [6900, 710, 354, 168, 17600, 6940, 2184, 3996, 10780],
    [8000, 800, 400, 200, 20000, 8000, 2400, 4800, 12000],
    [10800, 1080, 540, 250, 25000, 10000, 5400, 6000, 15600],
  ].map(([visits, carts, checkouts, orders, sales, goods, shipping, ads, attributed]) => {
    const contribution = sales - goods - shipping - ads;
    return {
      visits,
      carts,
      checkouts,
      orders,
      sales,
      goods,
      shipping,
      ads,
      attributed,
      contribution,
      conversion: orders / visits,
      completion: orders / checkouts,
      roas: attributed / ads,
      perOrder: shipping / orders,
      unit: contribution / orders,
      blended: sales / ads,
    };
  });
  const labels = {
    visits: [t('访问会话', 'Sessions'), number],
    carts: [t('加购会话', 'Added to cart'), number],
    checkouts: [t('进入结账', 'Checkouts'), number],
    orders: [t('订单量', 'Orders'), number],
    conversion: [t('全站购买率', 'Conversion'), pct],
    completion: [t('结账完成率', 'Checkout completion'), pct],
    sales: [t('净销售额', 'Net sales'), cash],
    goods: [t('商品成本', 'Product cost'), cash],
    shipping: [t('实际运费', 'Shipping'), cash],
    ads: [t('广告费', 'Ad spend'), cash],
    attributed: [t('Meta 归因销售额', 'Meta attributed sales'), cash],
    contribution: [t('经营贡献', 'Contribution'), cash],
    roas: [t('Meta 购买 ROAS', 'Meta ROAS'), ratio],
    perOrder: [t('单均运费', 'Shipping per order'), cash],
    unit: [t('单均贡献', 'Contribution per order'), cash],
    blended: [t('净销售额 / 广告费', 'Net sales / ad spend'), ratio],
  };
  const groups = [
    ['visits', 'carts', 'checkouts', 'orders', 'completion', 'conversion'],
    ['ads', 'attributed', 'roas', 'sales', 'blended'],
    ['sales', 'goods', 'shipping', 'ads', 'perOrder', 'unit'],
  ];
  const find = (s) => root.querySelector(s);
  const chart = find('.graph'),
    tabs = [...root.querySelectorAll('.filters button')];
  let current = 6,
    view = 2;
  const series = ['orders', 'contribution'];
  const y = (key, i) => 100 - (rows[i][key] / rows[1][key]) * 40;
  const grid = [250, 200, 150, 100, 50, 0]
    .map((n) => '<span data-tick="' + n + '" style="top:' + (100 - n * 0.4) + '%">' + n + '</span>')
    .join('');
  const paths = series
    .map(
      (k) =>
        '<polyline class="' +
        k +
        '" vector-effect="non-scaling-stroke" points="' +
        rows
          .slice(1)
          .map((_, i) => i * 20 + ',' + y(k, i + 1))
          .join(' ') +
        '"/>',
    )
    .join('');
  chart.innerHTML =
    '<div class="plot">' +
    grid +
    '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    paths +
    '</svg></div>';
  const buttons = rows.slice(1).map((row, index) => {
    const i = index + 1,
      b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<span>' + month(i) + '</span>';
    for (const k of series) {
      const dot = document.createElement('i');
      dot.className = k;
      dot.style.top = y(k, i) + '%';
      b.append(dot);
    }
    b.setAttribute(
      'aria-label',
      month(i) +
        ' · ' +
        labels.orders[0] +
        ' ' +
        row.orders +
        ' · ' +
        labels.contribution[0] +
        ' ' +
        cash(row.contribution),
    );
    b.addEventListener('click', () => {
      current = i;
      render();
    });
    chart.append(b);
    return b;
  });
  function render() {
    const a = rows[current],
      b = rows[current - 1],
      now = month(current),
      prev = month(current - 1);
    buttons.forEach((el, i) => el.setAttribute('aria-pressed', i + 1 === current));
    tabs.forEach((el, i) => el.setAttribute('aria-pressed', i === view));
    const change = (k) => {
      const diff = (a[k] / b[k] - 1) * 100;
      return (diff > 0 ? '+' : diff < 0 ? '−' : '') + fmt(Math.abs(diff), 1) + '%';
    };
    find('.recap').innerHTML =
      '<h3>' +
      now +
      ' <span>' +
      t('对比 ', 'vs ') +
      prev +
      '</span></h3><dl>' +
      ['orders', 'contribution', 'sales', 'roas']
        .map((k) => {
          const [name, format] = labels[k];
          return (
            '<div><dt>' +
            name +
            '</dt><dd>' +
            format(a[k]) +
            '</dd><dd class="' +
            (a[k] < b[k] ? 'down' : 'up') +
            '">' +
            change(k) +
            '</dd></div>'
          );
        })
        .join('') +
      '</dl>';
    find('table').innerHTML =
      '<thead><tr><th scope="col">' +
      t('指标', 'Metric') +
      '</th><th scope="col">' +
      prev +
      '</th><th scope="col">' +
      now +
      '</th></tr></thead><tbody>' +
      groups[view]
        .map((k) => {
          const [name, format] = labels[k];
          return (
            '<tr><th scope="row">' +
            name +
            '</th><td>' +
            format(b[k]) +
            '</td><td>' +
            format(a[k]) +
            '</td></tr>'
          );
        })
        .join('') +
      '</tbody>';
    const delta = (a.completion - b.completion) * 100;
    const lead = [
      delta === 0
        ? t('结账完成率持平', 'Checkout completion held steady')
        : t(
            '结账完成率' + (delta > 0 ? '上升' : '下降') + fmt(Math.abs(delta), 2) + ' 个百分点',
            'Checkout completion ' +
              (delta > 0 ? 'rose' : 'fell') +
              ' by ' +
              fmt(Math.abs(delta), 2) +
              ' percentage points',
          ),
      t(
        '每投放 1 美元，Meta 记录的归因销售额为 ' + cash(a.roas),
        'Meta credits ' + cash(a.roas) + ' in sales per $1 spent',
      ),
      t(
        '每单运费' +
          (a.perOrder > b.perOrder ? '增加' : a.perOrder < b.perOrder ? '减少' : '持平') +
          (a.perOrder === b.perOrder ? '' : ' ' + cash(Math.abs(a.perOrder - b.perOrder))),
        'Shipping per order ' +
          (a.perOrder === b.perOrder
            ? 'held steady'
            : (a.perOrder > b.perOrder ? 'rose' : 'fell') +
              ' by ' +
              cash(Math.abs(a.perOrder - b.perOrder))),
      ),
    ][view];
    const excess = a.shipping - a.orders * b.perOrder;
    const insight = [
      t(
        '访问量环比 ' +
          change('visits') +
          '，订单量环比 ' +
          change('orders') +
          '。' +
          (delta < 0
            ? '我会先查结账页的运费提示和支付失败记录。'
            : '我会按渠道拆开看，判断是哪些访客更容易完成结账。'),
        'Sessions changed by ' +
          change('visits') +
          ' and orders by ' +
          change('orders') +
          '. ' +
          (delta < 0
            ? 'I’d check shipping charges at checkout and failed payments.'
            : 'I’d compare completion by channel to see which visitors were more likely to buy.'),
      ),
      t(
        '全站每 1 美元广告费对应 ' +
          cash(a.blended) +
          ' 净销售额，其中也包含自然流量带来的订单。两种口径不能相加。',
        'Storewide net sales were ' +
          cash(a.blended) +
          ' per ad dollar. This includes organic orders, so I keep the two measures separate.',
      ),
      t(
        '扣除商品成本、运费和投放后，每单剩下 ' +
          cash(a.unit) +
          '，上月为 ' +
          cash(b.unit) +
          '。' +
          (a.perOrder > b.perOrder
            ? '如果单均运费和上月一样，本月可少花 ' + cash(excess) + '。'
            : '再看投放成本和商品组合的变化。'),
        'After product cost, shipping and ads, each order contributed ' +
          cash(a.unit) +
          ' versus ' +
          cash(b.unit) +
          ' last month. ' +
          (a.perOrder > b.perOrder
            ? 'At last month’s rate per order, shipping would have cost ' + cash(excess) + ' less.'
            : 'Next, compare ad costs and product mix.'),
      ),
    ][view];
    find('.finding').innerHTML = '<h3>' + lead + '</h3><p>' + insight + '</p>';
  }
  tabs.forEach((el, i) =>
    el.addEventListener('click', () => {
      view = i;
      render();
    }),
  );
  render();
  find('.review-grid').hidden = false;
  find('.breakdown').hidden = false;
})();
