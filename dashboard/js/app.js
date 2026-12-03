/* ==========================================================
   FreshScan – Manager Dashboard
   Plain JavaScript, no libraries. Pages are rendered from the
   data in data.js and switched with the URL hash (#overview …)
   ========================================================== */
// Sets up the dashboard and its page controls.
(() => {
  'use strict';

  /* ---------- Icons (simple line icons) ---------- */
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',
    box: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M10 13h4"/>',
    activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.6 0 4.5 1.8 4.5 4.5"/>',
    bars: '<path d="M4 20h16M6 20V10M10 20V6M14 20v-8M18 20v-5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    store: '<path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="3.5"/>',
    alert: '<path d="M12 3 2 21h20z"/><path d="M12 10v5M12 18h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="M5 12.5 10 17 19 7"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    tag: '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    pin: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>',
    chevDown: '<path d="m6 9 6 6 6-6"/>',
    chevUp: '<path d="m6 15 6-6 6 6"/>',
    chevRight: '<path d="m9 6 6 6-6 6"/>',
    chevLeft: '<path d="m15 6-6 6 6 6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M4 20h16"/>',
    list: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    doc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>',
    dots: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
  };
  // Builds an icon for the page.
  const icon = (name, cls = '') => `<span class="ic ${cls}"><svg viewBox="0 0 24 24">${ICONS[name] || ''}</svg></span>`;

  /* ---------- Labels ---------- */
  const COND = {
    good:   { label: 'Good',        cls: 'good', action: 'keep',     color: '#7BAF41' },
    slight: { label: 'Slightly bad', cls: 'warn', action: 'discount', color: '#D9A13A' },
    bad:    { label: 'Too bad',     cls: 'bad',  action: 'remove',   color: '#B94646' },
  };
  const ACTION = {
    keep:     { label: 'Keep',     icon: 'check' },
    discount: { label: 'Discount', icon: 'tag' },
    remove:   { label: 'Remove',   icon: 'trash' },
  };
  const STATUS = {
    completed: { label: 'Completed',        cls: 'good', icon: 'check' },
    progress:  { label: 'In progress',      cls: 'grey', icon: 'refresh' },
    pending:   { label: 'Pending',          cls: 'warn', icon: 'clock' },
    none:      { label: 'No action needed', cls: 'grey', icon: null },
  };

  /* ---------- Helpers ---------- */
  // Finds the first element that matches.
  const $ = sel => document.querySelector(sel);
  // Adds a zero to single digits.
  const pad = n => String(n).padStart(2, '0');
  // Shows seconds as hours, minutes, and seconds.
  const hms = s => s == null ? '–' : `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  // Shows seconds as hours and minutes.
  const hm = s => s == null ? '–' : hms(s).slice(0, 5);
  // Works out the percentage.
  const pct = (v, t) => t ? Math.round(v / t * 1000) / 10 : 0;
  // Makes text safe to show in HTML.
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Finds an employee by name.
  const empByName = name => EMPLOYEES.find(e => e.name === name);
  // Keeps the detections that need attention.
  const flagged = () => EVENTS.filter(e => e.cond !== 'good');
  const today = new Date();
  const todayLabel = today.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  // Draws a banana for the fruit condition.
  const banana = cond => {
    const fill = { good: '#F3C531', slight: '#E3B640', bad: '#7B5425' }[cond];
    const spots = cond === 'slight'
      ? '<circle cx="17" cy="14.5" r="1.3" fill="#7a5222"/><circle cx="26" cy="16.5" r="1.5" fill="#7a5222"/><circle cx="34" cy="14.5" r="1.1" fill="#7a5222"/>'
      : cond === 'bad'
        ? '<circle cx="15" cy="13.5" r="2" fill="#3e2a12"/><circle cx="24" cy="16.5" r="2.4" fill="#3e2a12"/><circle cx="33" cy="14.5" r="1.8" fill="#3e2a12"/>'
        : '';
    return `<svg class="banana" viewBox="0 0 50 26" aria-hidden="true"><path d="M5 6c5 12 24 16 40 5 1.2-.8 2 .3 1.2 1.2C34 25 9 22 3.5 8 3 6.5 4.4 4.8 5 6z" fill="${fill}" stroke="#5b3f17" stroke-width="1.2" stroke-linejoin="round"/><path d="M2.5 5 5.5 6.3" stroke="#4a3313" stroke-width="2.2" stroke-linecap="round"/>${spots}</svg>`;
  };
  // Builds a badge for the fruit condition.
  const condBadge = c => `<span class="badge ${COND[c].cls}">${icon(c === 'good' ? 'check' : 'alert', 'xs')}${COND[c].label}</span>`;
  // Shows the fruit condition with a dot.
  const condDot = c => `<span class="cond-dot ${COND[c].cls}">${COND[c].label}</span>`;
  // Shows what to do with the fruit.
  const actionCell = c => { const a = COND[c].action; return `<span class="action ${a}">${icon(ACTION[a].icon, 'sm')}${ACTION[a].label}</span>`; };
  // Builds a badge for the task status.
  const statusBadge = s => `<span class="badge ${STATUS[s].cls}">${STATUS[s].icon ? icon(STATUS[s].icon, 'xs') : ''}${STATUS[s].label}</span>`;
  // Shows the shelf name in a label.
  const shelfChip = s => `<span class="shelf-chip">${s}</span>`;
  // Shows the fruit name and icon.
  const fruitCell = e => `<span class="fruit">${banana(e.cond)}${esc(e.fruit)}</span>`;
  // Builds the options for a dropdown.
  const options = (list, value) => list.map(([v, l]) => `<option value="${v}" ${v === value ? 'selected' : ''}>${l}</option>`).join('');
  const SHELF_OPTS = [['all', 'All shelves'], ...SHELVES.map(s => [s.id, 'Shelf ' + s.id])];
  const COND_OPTS = [['all', 'All conditions'], ['good', 'Good'], ['slight', 'Slightly bad'], ['bad', 'Too bad']];
  const STATUS_OPTS = [['all', 'All statuses'], ['pending', 'Pending'], ['progress', 'In progress'], ['completed', 'Completed'], ['none', 'No action needed']];

  /* ---------- Charts (SVG) ---------- */
  // Draws a donut chart.
  function donut(parts, total, label, size = 240, width = 40) {
    const r = (size - width) / 2, c = 2 * Math.PI * r;
    let off = 0;
    const ring = `<circle r="${r}" cx="${size / 2}" cy="${size / 2}" fill="none" stroke="#E6DAC3" stroke-width="${width}"/>`;
    const segs = ring + parts.map(p => {
      const len = total ? p.value / total * c : 0;
      const s = `<circle r="${r}" cx="${size / 2}" cy="${size / 2}" fill="none" stroke="${p.color}" stroke-width="${width}" stroke-dasharray="${len} ${c - len}" stroke-dashoffset="${-off}"><title>${p.label}: ${p.value}</title></circle>`;
      off += len;
      return s;
    }).join('');
    return `<div class="donut" style="width:${size}px;height:${size}px"><svg viewBox="0 0 ${size} ${size}">${segs}</svg><div class="donut-center"><b>${total}</b><span>${label}</span></div></div>`;
  }

  // Shows what the chart colors mean.
  function legend(parts, total) {
    return `<ul class="legend">${parts.map(p => `<li><i class="sw" style="background:${p.color}"></i>${p.label}<b>${p.value} (${Math.round(pct(p.value, total))}%)</b></li>`).join('')}</ul>`;
  }

  // Draws a line chart.
  function lineChart(labels, values) {
    const W = 700, H = 310, pl = 46, pr = 18, pt = 14, pb = 36;
    const max = Math.max(50, Math.ceil(Math.max(...values) / 50) * 50);
    // Finds the horizontal spot for a chart point.
    const x = i => pl + i * (W - pl - pr) / (labels.length - 1);
    // Finds the vertical spot for a chart value.
    const y = v => pt + (H - pt - pb) * (1 - v / max);
    let grid = '';
    for (let v = 0; v <= max; v += max / 5) {
      grid += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="#E6DAC3"/><text x="${pl - 10}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
    }
    const pts = values.map((v, i) => `${x(i)},${y(v)}`);
    const step = labels.length > 10 ? 5 : 1;
    const xl = labels.map((l, i) => (i % step === 0 || i === labels.length - 1) ? `<text x="${x(i)}" y="${H - 10}" text-anchor="middle">${l}</text>` : '').join('');
    const dots = labels.length <= 10 ? values.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="6" fill="#376641" stroke="#FAF5EA" stroke-width="2"><title>${labels[i]}: ${v}</title></circle>`).join('') : '';
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}">${grid}
      <path d="M${pts.join(' L')} L${x(values.length - 1)},${y(0)} L${x(0)},${y(0)} Z" fill="#A8C95A" opacity=".35"/>
      <path d="M${pts.join(' L')}" fill="none" stroke="#376641" stroke-width="3.5" stroke-linejoin="round"/>${dots}${xl}</svg></div>`;
  }

  // Draws a small trend line.
  function sparkline(values, color) {
    const W = 90, H = 26, max = Math.max(...values), min = Math.min(...values);
    const pts = values.map((v, i) => `${(i / (values.length - 1)) * W},${H - 3 - ((v - min) / (max - min || 1)) * (H - 6)}`).join(' ');
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/></svg>`;
  }

  // Draws a chart with stacked bars.
  function stackedBars(rows) {
    const W = 700, H = 320, pl = 46, pr = 18, pt = 14, pb = 36;
    const max = Math.max(50, Math.ceil(Math.max(...rows.map(r => r.good + r.slight + r.bad)) / 50) * 50);
    const bw = (W - pl - pr) / rows.length;
    // Finds the vertical spot for a chart value.
    const y = v => pt + (H - pt - pb) * (1 - v / max);
    let grid = '';
    for (let v = 0; v <= max; v += max / 5) grid += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="#E6DAC3"/><text x="${pl - 10}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
    const bars = rows.map((r, i) => {
      const x = pl + i * bw + bw * 0.22, w = bw * 0.56;
      let acc = 0, out = '';
      [['good', COND.good.color], ['slight', COND.slight.color], ['bad', COND.bad.color]].forEach(([k, col]) => {
        const top = y(acc + r[k]), h = y(acc) - top;
        out += `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${col}"><title>${r.day} · ${COND[k].label}: ${r[k]}</title></rect>`;
        acc += r[k];
      });
      return out + `<text x="${x + w / 2}" y="${H - 10}" text-anchor="middle">${r.day}</text>`;
    }).join('');
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}">${grid}${bars}</svg></div>`;
  }

  /* ---------- State ---------- */
  const state = {
    trend: '7d',
    shelfLoc: 'all',
    shelfQ: 'all',
    openShelves: new Set(['B1']),
    st: { shelf: 'all', cond: 'all', status: 'all', q: '', page: 1, view: 'table' },
    emp: { emp: 'all', shelf: 'all', cond: 'all', limit: 8 },
    settings: loadSettings(),
  };
  const PER_PAGE = 10;

  // Reads the settings saved in this browser.
  function loadSettings() {
    const defaults = { push: true, email: false, sound: true, threshold: '3' };
    try { return { ...defaults, ...JSON.parse(localStorage.getItem('freshscan-settings') || '{}') }; }
    catch { return defaults; }
  }
  // Saves the settings in this browser.
  function saveSettings() {
    try { localStorage.setItem('freshscan-settings', JSON.stringify(state.settings)); } catch { /* ignore */ }
  }

  /* ---------- Header ---------- */
  const PAGES = {
    overview:  { title: 'Overview', sub: 'Real-time fruit quality monitoring for the supermarket', controls: ['store'] },
    products:  { title: 'Products & Shelves', sub: 'Camera-monitored shelves and fruit quality', controls: ['date'] },
    status:    { title: 'General status', sub: 'Live and past camera detections with employee actions', controls: ['date'] },
    employees: { title: 'Employees', sub: 'Employee tasks and shelf assignments from camera detections', controls: ['store'] },
    stats:     { title: 'Statistics & Reports', sub: 'Weekly trends, response times and team performance', controls: ['store'] },
    help:      { title: 'Help', sub: 'How FreshScan works and what the dashboard shows', controls: [] },
    settings:  { title: 'Settings', sub: 'Notifications and alert rules for this store', controls: [] },
  };

  // Shows the header for the current page.
  function renderHeader(page) {
    const p = PAGES[page];
    const openCount = flagged().filter(e => e.status === 'pending').length;
    const ctrl = p.controls.map(c => c === 'store'
      ? `<label class="pill">${icon('store')}<select aria-label="Store"><option>${STORE_NAME}</option></select>${icon('chevDown', 'sm chev')}</label>`
      : `<label class="pill">${icon('calendar')}<select aria-label="Date"><option>Today, ${todayLabel}</option></select>${icon('chevDown', 'sm chev')}</label>`).join('');
    const who = page === 'overview' || page === 'employees' ? '' : `<span class="who">Store manager</span>${icon('chevDown', 'sm')}`;
    $('#topbar').innerHTML = `
      <div class="title-wrap">
        <button class="menu-btn" data-action="menu" aria-label="Open menu">${icon('list')}</button>
        <div><h1>${p.title}</h1><p class="subtitle">${p.sub}</p></div>
      </div>
      <div class="controls">
        ${ctrl}
        <button class="round-btn" data-action="bell" aria-label="Notifications">${icon('bell')}${openCount ? '<span class="dot"></span>' : ''}</button>
        <button class="avatar-btn" aria-label="Account"><span class="circle">${icon('user')}</span>${who}</button>
      </div>`;
  }

  /* ---------- Page: Overview ---------- */
  // Builds the overview page.
  function pageOverview() {
    const fl = flagged();
    const q = { good: 0, slight: 0, bad: 0 };
    EVENTS.forEach(e => q[e.cond]++);
    const parts = [
      { label: 'Good', value: q.good, color: COND.good.color },
      { label: 'Slightly bad', value: q.slight, color: COND.slight.color },
      { label: 'Too bad', value: q.bad, color: COND.bad.color },
    ];
    const kpis = [
      ['camera', 'green', 'Fruits detected', EVENTS.length],
      ['alert', 'amber', 'Flagged fruits', fl.length],
      ['clock', 'amber', 'Pending actions', fl.filter(e => e.status !== 'completed').length],
      ['check', 'green', 'Completed actions', fl.filter(e => e.status === 'completed').length],
    ];
    let labels, values;
    if (state.trend === '7d') {
      labels = WEEK.map(d => d.day);
      values = WEEK.map(d => d.good + d.slight + d.bad);
    } else {
      labels = []; values = [];
      for (let i = 29; i >= 0; i--) {
        const d = new Date(today); d.setDate(d.getDate() - i);
        labels.push(d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }));
        values.push(0);
      }
    }
    const alerts = fl.slice(0, 5);
    return `
      <div class="kpis">${kpis.map(([ic, col, l, v]) => `
        <div class="card kpi"><span class="bubble ${col}">${icon(ic)}</span><div><div class="label">${l}</div><div class="value">${v}</div></div></div>`).join('')}
      </div>
      <div class="overview-row">
        <div class="card">
          <div class="card-head"><h2>Fruit quality distribution</h2></div>
          <div class="donut-row">${donut(parts, EVENTS.length, 'Total')}${legend(parts, EVENTS.length)}</div>
        </div>
        <div class="card">
          <div class="card-head"><h2>Detection trend</h2>
            <label class="pill sm"><select data-change="trend" aria-label="Trend range">${options([['7d', 'Last 7 days'], ['30d', 'Last 30 days']], state.trend)}</select>${icon('chevDown', 'xs chev')}</label>
          </div>
          ${lineChart(labels, values)}
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h2>Recent alerts</h2><a class="link" href="#status">View all →</a></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Time</th><th>Shelf</th><th>Product</th><th>Detected condition</th><th>Suggested action</th><th>Status</th></tr></thead>
          <tbody>${alerts.map(e => `<tr><td>${hm(e.detected)}</td><td>${shelfChip(e.shelf)}</td><td>${fruitCell(e)}</td><td>${condDot(e.cond)}</td><td>${actionCell(e.cond)}</td><td>${statusBadge(e.status)}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">No alerts yet – nothing has been detected.</td></tr>'}</tbody>
        </table></div>
      </div>`;
  }

  /* ---------- Page: Products & Shelves ---------- */
  // Works out the status of a shelf.
  const shelfStatus = s => (s.good + s.discount + s.remove === 0 ? 'nodata' : s.remove >= Number(state.settings.threshold) ? 'urgent' : 'good');

  // Builds a bar for the fruit counts.
  function stackBar(g, d, r) {
    const t = g + d + r || 1;
    // Builds one part of the bar.
    const seg = (v, c) => { const p = Math.round(v / t * 100); return v ? `<div class="seg ${c}" style="flex:${v}" title="${p}%">${p >= 8 ? p + '%' : ''}</div>` : ''; };
    return `<div class="stack">${seg(g, 'good')}${seg(d, 'warn')}${seg(r, 'bad')}</div>`;
  }

  // Builds the products and shelves page.
  function pageProducts() {
    const list = SHELVES.filter(s => (state.shelfLoc === 'all' || s.id === state.shelfLoc) && (state.shelfQ === 'all' || shelfStatus(s) === state.shelfQ));
    const total = SHELVES.reduce((a, s) => a + s.good + s.discount + s.remove, 0);
    const fl = SHELVES.reduce((a, s) => a + s.discount + s.remove, 0);
    const cards = list.map(s => {
      const tot = s.good + s.discount + s.remove;
      const st = shelfStatus(s);
      const open = state.openShelves.has(s.id);
      const priority = tot === 0 ? ['grey', 'No data yet'] : s.remove > 0 ? ['bad', 'Check removal first'] : s.discount > 0 ? ['warn', 'Apply discounts'] : ['good', 'No action needed'];
      return `
      <div class="card shelf-card">
        <div class="row">
          <div class="photo">${icon('image')}Shelf photo</div>
          <div class="shelf-info">
            <div class="top"><h3>Shelf ${s.id} · ${s.fruit}</h3>${st === 'urgent' ? `<span class="badge bad">${icon('alert', 'xs')}Urgent</span>` : st === 'good' ? `<span class="badge good">${icon('check', 'xs')}Good</span>` : '<span class="badge grey">No data yet</span>'}</div>
            <div class="muted" style="margin-top:6px">Last observation: ${s.last || '–'}</div>
            ${stackBar(s.good, s.discount, s.remove)}
            <div class="counts">
              <div><span class="cond-dot good">Good</span><b>${s.good}</b></div>
              <div><span class="cond-dot warn">To discount</span><b>${s.discount}</b></div>
              <div><span class="cond-dot bad">To remove</span><b>${s.remove}</b></div>
            </div>
          </div>
        </div>
        <button class="outline-btn" data-action="toggle-shelf" data-shelf="${s.id}">${open ? 'Hide' : 'View'} shelf details ${icon(open ? 'chevUp' : 'chevDown', 'sm')}</button>
        ${open ? `<div class="details">
          <div><h4>Shelf ${s.id} details</h4>
            <div class="kv"><span>Estimated bananas</span><b>${tot}</b></div>
            <div class="kv"><span>Flagged for attention</span><b>${s.discount + s.remove}</b></div>
            <div class="kv"><span>Priority</span><span class="badge ${priority[0]}">${priority[1]}</span></div>
          </div>
          <div><h4>Recent detections</h4><div class="thumbs">${s.recent.length ? s.recent.map(c => `<div title="${COND[c].label}">${banana(c)}</div>`).join('') : [1, 2, 3].map(() => `<div>${icon('image')}</div>`).join('')}</div></div>
        </div>` : ''}
      </div>`;
    }).join('');
    return `
      <div class="prod-top">
        <div class="filters">
          <div class="field"><label>${icon('pin', 'sm')}Location</label><div class="select-box"><select data-change="shelf-loc">${options(SHELF_OPTS, state.shelfLoc)}</select>${icon('chevDown', 'chev')}</div></div>
          <div class="field"><label>${icon('tag', 'sm')}Quality filter</label><div class="select-box"><select data-change="shelf-q">${options([['all', 'All conditions'], ['urgent', 'Urgent'], ['good', 'Good'], ['nodata', 'No data yet']], state.shelfQ)}</select>${icon('chevDown', 'chev')}</div></div>
        </div>
        <div class="summary-strip">
          <div><span class="bubble green">${icon('camera')}</span><div><b>${SHELVES.length}</b><span class="t">Shelves monitored</span></div></div>
          <div><span class="bubble amber">${icon('box')}</span><div><b>${total}</b><span class="t">Products detected</span></div></div>
          <div><span class="bubble red">${icon('alert')}</span><div><b>${fl}</b><span class="t">Flagged (${Math.round(pct(fl, total))}%)</span></div></div>
        </div>
      </div>
      ${list.length ? `<div class="shelves">${cards}</div>` : `<div class="card empty">${SHELVES.length ? 'No shelves match these filters.' : 'No shelves are being monitored yet. Shelves appear here once a camera is installed.'}</div>`}`;
  }

  /* ---------- Page: General status ---------- */
  // Keeps the detections that match the filters.
  function filteredEvents() {
    const f = state.st, q = f.q.trim().toLowerCase();
    return EVENTS.filter(e =>
      (f.shelf === 'all' || e.shelf === f.shelf) &&
      (f.cond === 'all' || e.cond === f.cond) &&
      (f.status === 'all' || e.status === f.status) &&
      (!q || e.shelf.toLowerCase().includes(q) || (e.employee || '').toLowerCase().includes(q) || e.id.toLowerCase().includes(q)));
  }

  // Builds the buttons for switching pages.
  function pager(total, page) {
    const n = Math.max(1, Math.ceil(total / PER_PAGE));
    const set = new Set([1, n, page - 1, page, page + 1]);
    if (page <= 3) { set.add(2); set.add(3); }
    const list = [...set].filter(p => p >= 1 && p <= n).sort((a, b) => a - b);
    let html = `<button class="pg" data-action="page" data-p="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Previous">${icon('chevLeft', 'sm')}</button>`;
    let prev = 0;
    list.forEach(p => {
      if (p - prev > 1) html += '<span class="pg dots">…</span>';
      html += `<button class="pg ${p === page ? 'on' : ''}" data-action="page" data-p="${p}">${p}</button>`;
      prev = p;
    });
    return html + `<button class="pg" data-action="page" data-p="${page + 1}" ${page === n ? 'disabled' : ''} aria-label="Next">${icon('chevRight', 'sm')}</button>`;
  }

  // Updates the list of detections.
  function renderEventsCard() {
    const list = filteredEvents();
    const n = Math.max(1, Math.ceil(list.length / PER_PAGE));
    state.st.page = Math.min(Math.max(1, state.st.page), n);
    const start = (state.st.page - 1) * PER_PAGE;
    const rows = list.slice(start, start + PER_PAGE);
    const body = state.st.view === 'table'
      ? `<div class="table-wrap"><table>
          <thead>
            <tr><th rowspan="2">#</th><th class="group" colspan="4">Camera detection (system)</th><th class="group sep">Required action</th><th class="group sep" colspan="2">Employee action (confirmation)</th><th class="group sep" colspan="3">Timestamp</th></tr>
            <tr><th>Event ID</th><th>Fruit</th><th>Shelf</th><th>Detected condition</th><th class="sep">Action</th><th class="sep">Assigned employee</th><th>Action status</th><th class="sep">Detected at</th><th>Confirmed at</th><th></th></tr>
          </thead>
          <tbody>${rows.map((e, i) => `<tr>
            <td class="muted">${pad(start + i + 1).padStart(3, '0')}</td><td>${e.id}</td><td>${fruitCell(e)}</td><td>${shelfChip(e.shelf)}</td><td>${condBadge(e.cond)}</td>
            <td class="sep">${actionCell(e.cond)}</td>
            <td class="sep">${e.employee ? `<span class="fruit">${icon('user', 'sm')}${esc(e.employee)}</span>` : '–'}</td><td>${statusBadge(e.status)}</td>
            <td class="sep">${hms(e.detected)}</td><td>${hms(e.confirmed)}</td>
            <td>${e.cond !== 'good' ? `<button class="dots-btn" data-action="rowmenu" data-id="${e.id}" aria-label="Actions">${icon('dots', 'fill')}</button>` : ''}</td>
          </tr>`).join('') || `<tr><td colspan="11" class="empty">${EVENTS.length ? 'No detection events match these filters.' : 'No detections yet – events appear here when the cameras detect fruit.'}</td></tr>`}</tbody>
        </table></div>`
      : `<ul class="timeline">${rows.map(e => `<li class="${COND[e.cond].cls}">
          <span class="time">${hms(e.detected)}</span>${e.id} · ${e.fruit} on shelf <b>${e.shelf}</b> detected as <b>${COND[e.cond].label}</b>
          → ${ACTION[COND[e.cond].action].label}${e.employee ? ` · ${esc(e.employee)}: ${STATUS[e.status].label.toLowerCase()}${e.confirmed ? ' at ' + hms(e.confirmed) : ''}` : ''}
        </li>`).join('') || `<li>${EVENTS.length ? 'No detection events match these filters.' : 'No detections yet.'}</li>`}</ul>`;
    $('#events-card').innerHTML = `
      <div class="card-head"><h2>Detection events (${list.length})</h2>
        <div class="toggle-group">
          <button class="tbtn ${state.st.view === 'table' ? 'on' : ''}" data-action="view" data-v="table">${icon('list', 'sm')}Table view</button>
          <button class="tbtn ${state.st.view === 'timeline' ? 'on' : ''}" data-action="view" data-v="timeline">${icon('activity', 'sm')}Timeline view</button>
        </div>
      </div>
      ${body}
      <div class="pager-row"><span class="muted">Showing ${list.length ? start + 1 : 0}–${start + rows.length} of ${list.length} events</span><div class="pager">${pager(list.length, state.st.page)}</div></div>`;
  }

  // Builds the detection status page.
  function pageStatus() {
    const c = { good: 0, slight: 0, bad: 0 };
    EVENTS.forEach(e => c[e.cond]++);
    const t = EVENTS.length;
    const cards = [
      ['tint-green', 'camera', t, 'Total detections', WEEK.map(d => d.good + d.slight + d.bad), '#376641', ''],
      ['tint-green', 'check', c.good, 'Good · keep', WEEK.map(d => d.good), '#7BAF41', pct(c.good, t) + '%'],
      ['tint-amber', 'tag', c.slight, 'Slightly bad · discount', WEEK.map(d => d.slight), '#D9A13A', pct(c.slight, t) + '%'],
      ['tint-red', 'trash', c.bad, 'Too bad · remove', WEEK.map(d => d.bad), '#B94646', pct(c.bad, t) + '%'],
    ];
    const f = state.st;
    // Builds a dropdown filter.
    const fbox = (label, key, opts) => `<label class="fbox"><small>${label}</small><select data-change="st-${key}">${options(opts, f[key])}</select>${icon('chevDown', 'chev')}</label>`;
    setTimeout(renderEventsCard);
    return `
      <div class="kpis">${cards.map(([tint, ic, v, l, sp, col, p]) => `
        <div class="card kpi ${tint}"><span class="bubble white">${icon(ic)}</span><div class="kv"><div class="value">${v}</div><div class="label">${l}</div></div>
        <div class="spark">${sparkline(sp, col)}<span>${p}</span></div></div>`).join('')}
      </div>
      <div class="status-filters">
        <label class="fbox"><small>Fruit type</small><select aria-label="Fruit type"><option>Banana</option></select>${icon('chevDown', 'chev')}</label>
        ${fbox('Shelf location', 'shelf', SHELF_OPTS)}
        ${fbox('Detected condition', 'cond', COND_OPTS)}
        ${fbox('Action status', 'status', STATUS_OPTS)}
        <label class="search">${icon('search')}<input type="search" placeholder="Search shelf or employee…" value="${esc(f.q)}" data-input="st-q"></label>
        <button class="btn" data-action="export">${icon('download')}Export</button>
      </div>
      <div class="card" id="events-card"></div>`;
  }

  // Downloads the filtered detections as a CSV.
  function exportCSV() {
    const rows = [['Event ID', 'Fruit', 'Shelf', 'Detected condition', 'Action', 'Assigned employee', 'Action status', 'Detected at', 'Confirmed at']];
    filteredEvents().forEach(e => rows.push([e.id, e.fruit, e.shelf, COND[e.cond].label, ACTION[COND[e.cond].action].label, e.employee || '', STATUS[e.status].label, hms(e.detected), e.confirmed ? hms(e.confirmed) : '']));
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'freshscan-detections.csv';
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Page: Employees ---------- */
  // Builds the employee tasks page.
  function pageEmployees() {
    const tasks = flagged().filter(e => e.employee);
    const done = tasks.filter(e => e.status === 'completed').length;
    const pend = tasks.filter(e => e.status === 'pending').length;
    const prog = tasks.filter(e => e.status === 'progress').length;
    const kpis = [
      ['users', 'green', 'Total employees', EMPLOYEES.length],
      ['doc', 'green', 'Active tasks', pend + prog],
      ['clock', 'amber', 'Pending', pend],
      ['activity', 'amber', 'In progress', prog],
      ['check', 'green', 'Completed today', done],
    ];
    const parts = [
      { label: 'Completed', value: done, color: COND.good.color },
      { label: 'In progress', value: prog, color: COND.slight.color },
      { label: 'Pending', value: pend, color: COND.bad.color },
    ];
    const f = state.emp;
    const list = tasks.filter(e => (f.emp === 'all' || e.employee === f.emp) && (f.shelf === 'all' || e.shelf === f.shelf) && (f.cond === 'all' || e.cond === f.cond));
    const shown = list.slice(0, f.limit);
    // Builds a dropdown for an employee filter.
    const sel = (key, opts) => `<label class="pill sm"><select data-change="emp-${key}">${options(opts, f[key])}</select>${icon('chevDown', 'xs chev')}</label>`;
    return `
      <div class="kpis five">${kpis.map(([ic, col, l, v]) => `
        <div class="card kpi"><span class="bubble ${col}">${icon(ic)}</span><div><div class="label">${l}</div><div class="value">${v}</div></div></div>`).join('')}
      </div>
      <div class="emp-row">
        <div class="card">
          <div class="card-head"><h2>Employee overview</h2></div>
          <ul class="emp-list">${EMPLOYEES.map(emp => {
            const mine = tasks.filter(t => t.employee === emp.name);
            const p = mine.length ? Math.round(mine.filter(t => t.status === 'completed').length / mine.length * 100) : 0;
            return `<li>
              <span class="av">${emp.id}</span><span class="name">${emp.name}</span>
              <span class="avail ${emp.availability}">${emp.availability[0].toUpperCase() + emp.availability.slice(1)}</span>
              <span class="muted">${mine.length} task${mine.length === 1 ? '' : 's'}</span>
              <span class="progress"><small>${p}%</small><div class="bar"><i style="width:${p}%"></i></div></span>
              <button class="chev-btn" data-action="filter-emp" data-emp="${emp.name}" aria-label="Show tasks of ${emp.name}">${icon('chevRight')}</button>
            </li>`;
          }).join('')}</ul>
        </div>
        <div class="card">
          <div class="card-head"><h2>Task progress <small>(today)</small></h2></div>
          <div class="donut-row">${donut(parts, tasks.length, 'Tasks today', 230, 38)}${legend(parts, tasks.length)}</div>
        </div>
      </div>
      <div class="card" id="tasks">
        <div class="card-head"><h2>Task assignments</h2>
          <div class="emp-filters">
            ${sel('emp', [['all', 'All employees'], ...EMPLOYEES.map(e => [e.name, e.name])])}
            ${sel('shelf', SHELF_OPTS)}
            ${sel('cond', COND_OPTS.filter(o => o[0] !== 'good'))}
          </div>
        </div>
        <div class="table-wrap"><table>
          <thead><tr><th>Task ID</th><th>Employee</th><th>Shelf location</th><th>Detected condition</th><th>Suggested action</th><th>Status</th><th>Assigned at</th><th>Completed at</th><th></th></tr></thead>
          <tbody>${shown.map(e => `<tr>
            <td><b>TS-${e.id.slice(3)}</b></td>
            <td><span class="fruit"><span class="mini-avatar">${empByName(e.employee)?.id || ''}</span>${esc(e.employee)}</span></td>
            <td><span class="fruit">${icon('pin', 'sm')}<b>${e.shelf}</b></span></td>
            <td>${condBadge(e.cond)}</td><td>${actionCell(e.cond)}</td><td>${statusBadge(e.status)}</td>
            <td>${hm(e.detected)}</td><td>${hm(e.confirmed)}</td>
            <td><button class="dots-btn" data-action="rowmenu" data-id="${e.id}" aria-label="Actions">${icon('dots', 'fill')}</button></td>
          </tr>`).join('') || `<tr><td colspan="9" class="empty">${tasks.length ? 'No tasks match these filters.' : 'No tasks yet.'}</td></tr>`}</tbody>
        </table></div>
        ${list.length > shown.length ? `<div class="more-row"><button class="tbtn" data-action="more-tasks">Show more (${list.length - shown.length} left)</button></div>` : ''}
      </div>`;
  }

  /* ---------- Page: Statistics & Reports ---------- */
  // Builds the statistics page.
  function pageStats() {
    const fl = flagged();
    const done = fl.filter(e => e.confirmed);
    const avg = done.length ? done.reduce((a, e) => a + (e.confirmed - e.detected), 0) / done.length / 60 : 0;
    const weekTotal = WEEK.reduce((a, d) => a + d.good + d.slight + d.bad, 0);
    const weekBad = WEEK.reduce((a, d) => a + d.bad, 0);
    const weekSlight = WEEK.reduce((a, d) => a + d.slight, 0);
    const kpis = [
      ['camera', 'green', 'Detections this week', weekTotal],
      ['timer', 'green', 'Avg. response time', avg.toFixed(1) + ' min'],
      ['tag', 'amber', 'Discount rate', pct(weekSlight, weekTotal) + '%'],
      ['trash', 'red', 'Removal rate', pct(weekBad, weekTotal) + '%'],
    ];
    const team = EMPLOYEES.map(emp => {
      const mine = done.filter(e => e.employee === emp.name);
      return { ...emp, count: mine.length, avg: mine.length ? mine.reduce((a, e) => a + (e.confirmed - e.detected), 0) / mine.length / 60 : null };
    }).sort((a, b) => b.count - a.count);
    const shelves = SHELVES.map(s => {
      const ev = EVENTS.filter(e => e.shelf === s.id);
      return { id: s.id, p: pct(ev.filter(e => e.cond !== 'good').length, ev.length) };
    }).sort((a, b) => b.p - a.p);
    return `
      <div class="kpis">${kpis.map(([ic, col, l, v]) => `
        <div class="card kpi"><span class="bubble ${col}">${icon(ic)}</span><div><div class="label">${l}</div><div class="value">${v}</div></div></div>`).join('')}
      </div>
      <div class="stats-row">
        <div class="card">
          <div class="card-head"><h2>Detections per day</h2><span class="muted">Last 7 days</span></div>
          ${stackedBars(WEEK)}
          <div class="chart-legend"><span><i style="background:${COND.good.color}"></i>Good</span><span><i style="background:${COND.slight.color}"></i>Slightly bad</span><span><i style="background:${COND.bad.color}"></i>Too bad</span></div>
        </div>
        <div class="card">
          <div class="card-head"><h2>Flagged share per shelf</h2></div>
          <ul class="rank">${shelves.length ? '' : '<li class="muted" style="display:block">No shelves are being monitored yet.</li>'}${shelves.map(s => `<li>${shelfChip(s.id)}<div class="bar"><i style="width:${Math.min(100, s.p * 2)}%;background:${s.p > 30 ? COND.bad.color : COND.slight.color}"></i></div><b>${s.p}%</b></li>`).join('')}</ul>
          <p class="muted" style="margin-top:16px">Share of detections on each shelf that needed a discount or removal.</p>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h2>Team performance</h2><button class="link" data-action="export">${icon('download', 'sm')} Export detections (CSV)</button></div>
        <div class="table-wrap"><table>
          <thead><tr><th>Employee</th><th>Availability</th><th>Completed actions</th><th>Avg. response time</th></tr></thead>
          <tbody>${team.map(t => `<tr><td><span class="fruit"><span class="mini-avatar">${t.id}</span>${t.name}</span></td><td><span class="avail ${t.availability}">${t.availability[0].toUpperCase() + t.availability.slice(1)}</span></td><td><b>${t.count}</b></td><td>${t.avg == null ? '–' : t.avg.toFixed(1) + ' min'}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>`;
  }

  /* ---------- Page: Help ---------- */
  // Builds the help page.
  function pageHelp() {
    return `<div class="info-grid">
      <div class="card"><h2>How it works</h2><p>AI cameras above the produce racks take pictures 24/7 and a humidity sensor at the bottom of each rack measures the air. FreshScan classifies every fruit as <b>Good</b>, <b>Slightly bad</b> or <b>Too bad</b>.</p></div>
      <div class="card"><h2>What to do with alerts</h2><p><span class="action discount">${icon('tag', 'sm')}Discount</span> slightly bad fruit so it still gets sold. <span class="action remove">${icon('trash', 'sm')}Remove</span> fruit that is too bad. It is sorted into farm feed, compost or disposal.</p></div>
      <div class="card"><h2>Task statuses</h2><p>${statusBadge('pending')} nobody started yet<br><br>${statusBadge('progress')} an employee is on it<br><br>${statusBadge('completed')} the employee confirmed it in the app</p></div>
    </div>`;
  }

  /* ---------- Page: Settings ---------- */
  // Builds the settings page.
  function pageSettings() {
    const s = state.settings;
    // Builds a switch for one setting.
    const sw = (key, title, text) => `<div class="setting"><div><b>${title}</b><p>${text}</p></div><label class="switch"><input type="checkbox" data-change="setting" data-key="${key}" ${s[key] ? 'checked' : ''}><span></span></label></div>`;
    return `<div class="card" style="max-width:820px">
      <h2 style="margin-bottom:8px">Notifications</h2>
      ${sw('push', 'Push notifications to employees', 'Send a task to the employee app when the camera flags a fruit.')}
      ${sw('email', 'Daily report by email', 'Receive a summary of detections and actions every evening.')}
      ${sw('sound', 'Alert sound on dashboard', 'Play a sound when a new "Too bad" fruit is detected.')}
      <h2 style="margin:28px 0 8px">Alert rules</h2>
      <div class="setting"><div><b>Mark shelf as urgent</b><p>When this many bananas on one shelf need to be removed.</p></div>
        <label class="pill sm"><select data-change="setting" data-key="threshold">${options([['1', '1 or more'], ['2', '2 or more'], ['3', '3 or more'], ['5', '5 or more']], s.threshold)}</select>${icon('chevDown', 'xs chev')}</label></div>
    </div>`;
  }

  /* ---------- Router ---------- */
  const RENDER = { overview: pageOverview, products: pageProducts, status: pageStatus, employees: pageEmployees, stats: pageStats, help: pageHelp, settings: pageSettings };
  // Gets the page name from the URL.
  const currentPage = () => { const p = location.hash.slice(1); return RENDER[p] ? p : 'overview'; };

  // Shows the current page.
  function render() {
    const page = currentPage();
    closePopover();
    document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.dataset.page === page));
    renderHeader(page);
    $('#content').innerHTML = RENDER[page]();
    document.title = `FreshScan – ${PAGES[page].title}`;
  }

  /* ---------- Popover (row menu + notifications) ---------- */
  const pop = $('#popover');
  // Opens a small menu next to a button.
  function openPopover(target, html) {
    pop.innerHTML = html;
    pop.hidden = false;
    const r = target.getBoundingClientRect();
    const w = pop.offsetWidth;
    pop.style.top = (window.scrollY + r.bottom + 8) + 'px';
    pop.style.left = Math.max(8, window.scrollX + r.right - w) + 'px';
  }
  // Closes the small menu.
  function closePopover() { pop.hidden = true; }

  /* ---------- Events ---------- */
  // Handles clicks on the dashboard.
  document.addEventListener('click', ev => {
    const t = ev.target.closest('[data-action]');
    if (!t) { if (!ev.target.closest('#popover')) closePopover(); return; }
    const a = t.dataset.action;

    if (a === 'menu') {
      $('#sidebar').classList.toggle('open');
      $('#backdrop').classList.toggle('show');
    } else if (a === 'toggle-shelf') {
      const id = t.dataset.shelf;
      state.openShelves.has(id) ? state.openShelves.delete(id) : state.openShelves.add(id);
      render();
    } else if (a === 'page') {
      state.st.page = Number(t.dataset.p);
      renderEventsCard();
    } else if (a === 'view') {
      state.st.view = t.dataset.v;
      renderEventsCard();
    } else if (a === 'export') {
      exportCSV();
    } else if (a === 'filter-emp') {
      state.emp.emp = t.dataset.emp;
      state.emp.limit = 8;
      render();
      $('#tasks').scrollIntoView();
    } else if (a === 'more-tasks') {
      state.emp.limit += 8;
      render();
      $('#tasks').scrollIntoView({ block: 'end' });
    } else if (a === 'bell') {
      ev.stopPropagation();
      const open = flagged().filter(e => e.status === 'pending').slice(0, 5);
      openPopover(t, `<h5>Pending alerts</h5>${open.map(e => `<a href="#status"><span>${COND[e.cond].label} · shelf ${e.shelf}<br><span class="note">${hm(e.detected)} · ${esc(e.employee || 'Unassigned')}</span></span>${icon('chevRight', 'sm')}</a>`).join('') || '<p class="note" style="padding:0 12px">No pending alerts 🎉</p>'}`);
    } else if (a === 'rowmenu') {
      ev.stopPropagation();
      const e = EVENTS.find(x => x.id === t.dataset.id);
      openPopover(t, `<h5>${e.id} · shelf ${e.shelf}</h5>${['pending', 'progress', 'completed'].map(s => `<button data-action="set-status" data-id="${e.id}" data-s="${s}">Mark as ${STATUS[s].label.toLowerCase()}${e.status === s ? icon('check', 'sm') : ''}</button>`).join('')}`);
    } else if (a === 'set-status') {
      const e = EVENTS.find(x => x.id === t.dataset.id);
      e.status = t.dataset.s;
      e.confirmed = e.status === 'completed' ? (e.confirmed || e.detected + 300) : null;
      render();
    }
  });

  // Updates the page when a choice changes.
  document.addEventListener('change', ev => {
    const t = ev.target, c = t.dataset.change;
    if (!c) return;
    const v = t.value;
    if (c === 'trend') state.trend = v;
    else if (c === 'shelf-loc') state.shelfLoc = v;
    else if (c === 'shelf-q') state.shelfQ = v;
    else if (c.startsWith('st-')) { state.st[c.slice(3)] = v; state.st.page = 1; renderEventsCard(); return; }
    else if (c.startsWith('emp-')) { state.emp[c.slice(4)] = v; state.emp.limit = 8; }
    else if (c === 'setting') {
      state.settings[t.dataset.key] = t.type === 'checkbox' ? t.checked : v;
      saveSettings();
      return;
    }
    render();
  });

  // Updates the search when the user types.
  document.addEventListener('input', ev => {
    if (ev.target.dataset.input === 'st-q') { state.st.q = ev.target.value; state.st.page = 1; renderEventsCard(); }
  });

  // Changes pages when the URL changes.
  window.addEventListener('hashchange', () => {
    $('#sidebar').classList.remove('open');
    $('#backdrop').classList.remove('show');
    render();
    window.scrollTo(0, 0);
  });
  window.addEventListener('resize', closePopover);

  /* ---------- Start ---------- */
  document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[el.dataset.icon]}</svg>`; });
  render();
})();
