/* ═══════════════════════════════════════════
   QUANTARA — Investor Dashboard JS
   ═══════════════════════════════════════════ */

/* ── Aurora (reuse same as main) ── */
(function initAurora() {
  const canvas = document.getElementById('aurora-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  resize(); window.addEventListener('resize', resize);
  const blobs = [
    { x:0.1,  y:0.1,  r:0.5, color:'rgba(124,58,237,ALPHA)', dx:0.0003, dy:0.0002, t:0 },
    { x:0.9,  y:0.2,  r:0.4, color:'rgba(34,211,238,ALPHA)', dx:-0.0002,dy:0.0003, t:2 },
    { x:0.5,  y:0.85, r:0.35,color:'rgba(168,85,247,ALPHA)', dx:0.0004, dy:-0.0002,t:4 },
  ];
  function draw(time) {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const W=canvas.width,H=canvas.height;
    blobs.forEach(b => {
      const t=time*.001+b.t;
      const cx=(b.x+Math.sin(t*b.dx*1000+b.t)*.15)*W;
      const cy=(b.y+Math.cos(t*b.dy*1000+b.t)*.12)*H;
      const rad=b.r*Math.max(W,H)*.5;
      const g=ctx.createRadialGradient(cx,cy,0,cx,cy,rad);
      g.addColorStop(0,b.color.replace('ALPHA','0.25'));
      g.addColorStop(0.5,b.color.replace('ALPHA','0.08'));
      g.addColorStop(1,b.color.replace('ALPHA','0'));
      ctx.fillStyle=g;
      ctx.beginPath();
      ctx.ellipse(cx,cy,rad,rad*.75,t*.1,0,Math.PI*2);
      ctx.fill();
    });
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();

/* Navbar scroll */
window.addEventListener('scroll', () => {
  document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 60);
}, {passive:true});

/* ── Reveal observer ── */
const revealObs = new IntersectionObserver(entries => {
  entries.forEach(e => { if(e.isIntersecting) e.target.classList.add('visible'); });
}, {threshold:0.12});
document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

/* ── Time ── */
function updateTime() {
  const el = document.getElementById('dash-time');
  if (el) el.textContent = new Date().toLocaleString('en-US', {
    month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'
  });
}
updateTime();

/* ── Mock portfolio data ── */
const PORTFOLIO = {
  total: 69420,
  pnl: 19420,
  initialDeposit: 50000,

  strategies: [
    {
      traderId: 1,
      invested: 25000,
      current: 31850,
      startDate: 'Jan 2025',
    },
    {
      traderId: 6,
      invested: 15000,
      current: 17410,
      startDate: 'Feb 2025',
    },
    {
      traderId: 3,
      invested: 10000,
      current: 10820,
      startDate: 'Mar 2025',
    },
  ],

  equityMonthly: {
    '1M': [50000,51200,52800,51400,53900,55100,56800,54900,57200,59100,61400,65000,67200,69420],
    '3M': [50000,51500,52000,53000,54500,55000,54000,56000,57500,59000,61500,64000,67000,69420],
    '6M': [50000,52000,53500,55000,53000,57000,59000,58000,61000,63500,65000,67500,68500,69420],
    '1Y': [50000,51000,53000,52000,55000,57000,54000,58000,60000,63000,65000,64000,67000,69420],
  },

  monthlyPnl: [1200,-400,1600,1100,2100,-1100,1900,2300,1900,-800,2300,2420],

  activity: [
    { type:'profit', icon:'💰', title:'Viktor Sorokin payout', sub:'Quantum Alpha AI · USDT', val:'+$1,240', time:'2h ago', pos:true },
    { type:'trade',  icon:'⚡', title:'James Whitmore — BTC Long', sub:'Treasury Alpha BTC', val:'+0.6 BTC', time:'4h ago', pos:true },
    { type:'profit', icon:'💰', title:'David Park payout', sub:'Stable Yield Market-Neutral', val:'+$410', time:'1d ago', pos:true },
    { type:'trade',  icon:'⚡', title:'Viktor Sorokin — ETH Short', sub:'Quantum Alpha AI', val:'+1.1%', time:'1d ago', pos:true },
    { type:'deposit',icon:'↓',  title:'Deposit confirmed', sub:'Via MetaMask · Vault #001', val:'+$5,000', time:'3d ago', pos:true },
    { type:'fee',    icon:'%',  title:'Performance fee deducted', sub:'Viktor Sorokin · 15%', val:'-$186', time:'3d ago', pos:false },
  ],
};

/* ── KPI counters ── */
function animCount(el, target, prefix='', suffix='', dur=1800) {
  const start = performance.now();
  function tick(now) {
    const p = Math.min((now-start)/dur, 1);
    const e = 1-Math.pow(1-p,4);
    const v = Math.round(target*e);
    el.textContent = prefix + v.toLocaleString('en-US') + suffix;
    if (p<1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function initKPIs() {
  const totalEl = document.getElementById('kpi-total');
  const pnlEl   = document.getElementById('kpi-pnl');

  if (totalEl) animCount(totalEl, PORTFOLIO.total, '$');
  if (pnlEl)   animCount(pnlEl, PORTFOLIO.pnl, '+$');

  // Strategy icons
  const iconsEl = document.getElementById('kpi-strategy-icons');
  if (iconsEl) {
    PORTFOLIO.strategies.forEach(s => {
      const tr = TRADERS.find(t => t.id === s.traderId);
      if (!tr) return;
      const img = document.createElement('img');
      img.src = tr.avatar;
      img.style.cssText = 'width:28px;height:28px;border-radius:50%;border:2px solid rgba(255,255,255,0.1);object-fit:cover;margin-right:-6px';
      img.onerror = function() { this.style.display='none'; };
      iconsEl.appendChild(img);
    });
  }

  // Mini sparklines
  renderMiniSparkline('kpi-spark-total', PORTFOLIO.equityMonthly['1M'].slice(-8), '#10B981');
  renderMiniSparkline('kpi-spark-pnl',   PORTFOLIO.monthlyPnl.slice(-8), '#10B981');
}

function renderMiniSparkline(containerId, data, color) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const W=90, H=28, pad=3;
  const min=Math.min(...data), max=Math.max(...data), range=max-min||1;
  const pts = data.map((v,i) => [
    pad + (i/(data.length-1))*(W-pad*2),
    H - pad - ((v-min)/range)*(H-pad*2)
  ]);
  const pathD = pts.map((p,i) => `${i===0?'M':'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none">
    <path d="${pathD}" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>
  </svg>`;
}

/* ── Equity Chart (canvas) ── */
let currentTimeframe = '1M';

function drawEquityChart(tfKey) {
  const canvas = document.getElementById('equity-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const data = PORTFOLIO.equityMonthly[tfKey] || PORTFOLIO.equityMonthly['1M'];

  canvas.width = canvas.offsetWidth * window.devicePixelRatio;
  canvas.height = 200 * window.devicePixelRatio;
  canvas.style.height = '200px';
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

  const W = canvas.offsetWidth;
  const H = 200;
  const pad = { top:20, right:20, bottom:40, left:64 };
  const pw = W - pad.left - pad.right;
  const ph = H - pad.top - pad.bottom;

  const min = Math.min(...data) * 0.995;
  const max = Math.max(...data) * 1.005;
  const range = max - min;

  const pts = data.map((v,i) => ({
    x: pad.left + (i/(data.length-1))*pw,
    y: pad.top + (1-(v-min)/range)*ph
  }));

  ctx.clearRect(0,0,W,H);

  // Grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let i=0; i<5; i++) {
    const y = pad.top + (i/4)*ph;
    ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W-pad.right, y); ctx.stroke();
    const val = max - (i/4)*range;
    ctx.fillStyle = 'rgba(136,146,170,0.7)';
    ctx.font = '11px Inter,system-ui';
    ctx.textAlign = 'right';
    ctx.fillText('$'+Math.round(val/1000)+'K', pad.left-8, y+4);
  }

  // Area fill
  const grad = ctx.createLinearGradient(0, pad.top, 0, H-pad.bottom);
  grad.addColorStop(0, 'rgba(16,185,129,0.25)');
  grad.addColorStop(1, 'rgba(16,185,129,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, ph + pad.top);
  pts.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.lineTo(pts[pts.length-1].x, ph+pad.top);
  ctx.closePath();
  ctx.fill();

  // Line
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach((p,i) => { if(i===0) ctx.moveTo(p.x,p.y); else ctx.lineTo(p.x,p.y); });
  ctx.stroke();

  // Dots
  pts.forEach((p,i) => {
    if (i === 0 || i === pts.length-1 || i % 3 === 0) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI*2);
      ctx.fillStyle = '#04020E';
      ctx.fill();
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });

  // X-axis labels
  const labels = tfKey === '1M'
    ? ['W1','W2','W3','W4','W5','W6','W7','W8','W9','W10','W11','W12','W13','Now']
    : ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','',''];

  ctx.fillStyle = 'rgba(136,146,170,0.7)';
  ctx.font = '11px Inter,system-ui';
  ctx.textAlign = 'center';
  const step = Math.floor(pts.length / 6);
  pts.forEach((p,i) => {
    if (i % step === 0 || i === pts.length-1) {
      ctx.fillText(labels[i] || '', p.x, H-pad.bottom+18);
    }
  });
}

function setTimeframe(tf, btn) {
  document.querySelectorAll('.tf-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentTimeframe = tf;
  drawEquityChart(tf);
}

/* ── Allocation Doughnut (canvas) ── */
function drawAllocChart() {
  const canvas = document.getElementById('alloc-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = 200, H = 200;
  canvas.width = W * window.devicePixelRatio;
  canvas.height = H * window.devicePixelRatio;
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

  const slices = PORTFOLIO.strategies.map(s => {
    const tr = TRADERS.find(t => t.id === s.traderId);
    return {
      name: tr ? tr.name.split(' ')[0] : 'Unknown',
      value: s.current,
      color: tr ? (COINS[tr.acceptCoin]?.color || '#7C3AED') : '#7C3AED',
      coin: tr?.acceptCoin || 'USDT',
    };
  });

  const total = slices.reduce((s,x) => s+x.value, 0);
  const cx = W/2, cy = H/2, r = 80, inner = 52;

  let angle = -Math.PI/2;
  slices.forEach(sl => {
    const sweep = (sl.value/total) * Math.PI*2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, angle, angle+sweep);
    ctx.closePath();
    ctx.fillStyle = sl.color;
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;

    // gap
    ctx.strokeStyle = '#04020E';
    ctx.lineWidth = 2;
    ctx.stroke();
    angle += sweep;
  });

  // Donut hole
  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI*2);
  ctx.fillStyle = '#07040F';
  ctx.fill();

  // Center text
  ctx.fillStyle = '#FAFBFF';
  ctx.font = 'bold 18px Space Grotesk,sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('$' + (total/1000).toFixed(1) + 'K', cx, cy-6);
  ctx.font = '11px Inter,sans-serif';
  ctx.fillStyle = '#8892AA';
  ctx.fillText('Portfolio', cx, cy+12);

  // Legend
  const legendEl = document.getElementById('alloc-legend');
  if (legendEl) {
    legendEl.innerHTML = slices.map(sl => `
      <div class="alloc-leg-item">
        <div class="alloc-leg-color" style="background:${sl.color}"></div>
        <span class="alloc-leg-name">${sl.name}</span>
        <span class="alloc-leg-pct" style="color:${sl.color}">${((sl.value/total)*100).toFixed(0)}%</span>
        <span style="font-size:11px;color:var(--muted);margin-left:4px">${sl.coin}</span>
      </div>
    `).join('');
  }
}

/* ── Monthly PnL Bar Chart ── */
function drawMonthlyChart() {
  const canvas = document.getElementById('monthly-chart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const data = PORTFOLIO.monthlyPnl;
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  canvas.width = canvas.offsetWidth * window.devicePixelRatio;
  canvas.height = 160 * window.devicePixelRatio;
  canvas.style.height = '160px';
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

  const W = canvas.offsetWidth;
  const H = 160;
  const pad = {top:16, right:16, bottom:32, left:52};
  const pw = W - pad.left - pad.right;
  const ph = H - pad.top - pad.bottom;

  const max = Math.max(...data.map(Math.abs)) * 1.2;
  const barW = pw / data.length * 0.6;
  const zeroY = pad.top + ph/2;

  ctx.clearRect(0,0,W,H);

  // Zero line
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(pad.left, zeroY); ctx.lineTo(W-pad.right, zeroY); ctx.stroke();

  data.forEach((v, i) => {
    const x = pad.left + (i / data.length) * pw + (pw/data.length - barW)/2;
    const barH = (Math.abs(v) / max) * (ph/2);
    const y = v >= 0 ? zeroY - barH : zeroY;

    const grad = ctx.createLinearGradient(0, y, 0, y + (v>=0?-barH:barH));
    if (v >= 0) {
      grad.addColorStop(0, 'rgba(16,185,129,0.9)');
      grad.addColorStop(1, 'rgba(16,185,129,0.4)');
    } else {
      grad.addColorStop(0, 'rgba(244,63,94,0.4)');
      grad.addColorStop(1, 'rgba(244,63,94,0.9)');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, v>=0 ? zeroY-barH : zeroY, barW, barH, [4,4,0,0]);
    ctx.fill();

    // Month label
    ctx.fillStyle = 'rgba(136,146,170,0.7)';
    ctx.font = '10px Inter,system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(months[i], x + barW/2, H-pad.bottom+16);
  });

  // Y-axis labels
  ctx.fillStyle = 'rgba(136,146,170,0.7)';
  ctx.font = '10px Inter,system-ui';
  ctx.textAlign = 'right';
  ctx.fillText('+$' + (max/1000).toFixed(1)+'K', pad.left-4, pad.top+4);
  ctx.fillText('-$' + (max/1000).toFixed(1)+'K', pad.left-4, H-pad.bottom-4);
}

/* ── Strategy Table ── */
function buildStrategyTable() {
  const tbody = document.getElementById('strat-tbody');
  if (!tbody) return;

  tbody.innerHTML = PORTFOLIO.strategies.map(s => {
    const tr = TRADERS.find(t => t.id === s.traderId);
    if (!tr) return '';
    const coin = COINS[tr.acceptCoin] || COINS.USDT;
    const pnl = s.current - s.invested;
    const pnlPct = ((pnl / s.invested) * 100).toFixed(1);

    return `<tr>
      <td>
        <div class="strat-manager">
          <div class="strat-avatar">
            <img src="${tr.avatar}" alt="${tr.name}" onerror="this.style.display='none'"/>
          </div>
          <div>
            <div class="strat-name">${tr.name}</div>
            <div class="strat-coin" style="color:${coin.color}">${coin.icon} ${tr.acceptCoin}</div>
          </div>
        </div>
      </td>
      <td style="font-size:13px;color:var(--muted);max-width:160px">${tr.strategy}</td>
      <td style="font-family:'JetBrains Mono',monospace">$${s.invested.toLocaleString()}</td>
      <td style="font-family:'JetBrains Mono',monospace;font-weight:700">$${s.current.toLocaleString()}</td>
      <td class="${pnl>=0?'pos':'neg'}" style="font-family:'JetBrains Mono',monospace">
        ${pnl>=0?'+':''}\$${Math.abs(pnl).toLocaleString()}
      </td>
      <td class="${pnl>=0?'pos':'neg'}">${pnl>=0?'+':''}${pnlPct}%</td>
      <td style="color:${coin.color};font-weight:700">${tr.apr}%</td>
      <td><span class="strat-badge active">Active</span></td>
      <td>
        <button class="btn btn-ghost btn-sm" style="font-size:12px;padding:5px 12px" onclick="window.location='index.html#traders'">Manage</button>
      </td>
    </tr>`;
  }).join('');
}

/* ── Activity Feed ── */
function buildActivity() {
  const el = document.getElementById('activity-list');
  if (!el) return;

  const iconBgs = {
    profit: 'rgba(16,185,129,0.12)',
    trade:  'rgba(124,58,237,0.12)',
    deposit:'rgba(34,211,238,0.12)',
    fee:    'rgba(244,63,94,0.1)',
  };

  el.innerHTML = PORTFOLIO.activity.map(a => `
    <div class="activity-item">
      <div class="activity-icon" style="background:${iconBgs[a.type]}">${a.icon}</div>
      <div class="activity-text">
        <div class="activity-title">${a.title}</div>
        <div class="activity-sub">${a.sub}</div>
      </div>
      <div>
        <div class="activity-val ${a.pos?'pos':'neg'}">${a.val}</div>
        <div class="activity-time">${a.time}</div>
      </div>
    </div>
  `).join('');
}

/* ── Risk Overview ── */
function buildRiskOverview() {
  const el = document.getElementById('risk-overview');
  if (!el) return;

  const items = [
    { label:'Portfolio Drawdown', val: '8.4%', pct: 8.4, color:'#F43F5E' },
    { label:'Avg Sharpe Ratio',   val: '2.43', pct: 69, color:'#10B981' },
    { label:'Avg Win Rate',       val: '69%',  pct: 69, color:'#10B981' },
    { label:'Concentration Risk', val: '36%',  pct: 36, color:'#FBBF24' },
    { label:'Overall Risk Score', val: '28/100', pct: 28, color:'#10B981' },
  ];

  el.innerHTML = items.map(i => `
    <div class="risk-item">
      <div class="risk-label">
        <span>${i.label}</span>
        <span style="color:${i.color}">${i.val}</span>
      </div>
      <div class="risk-bar">
        <div class="risk-fill" style="width:0%;background:${i.color}" data-w="${i.pct}%"></div>
      </div>
    </div>
  `).join('');

  // Animate bars
  setTimeout(() => {
    el.querySelectorAll('.risk-fill[data-w]').forEach(f => { f.style.width = f.dataset.w; });
  }, 600);
}

/* ── Deposit Modal ── */
function showDepositModal() {
  const overlay = document.getElementById('deposit-overlay');
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeDepositModal() {
  document.getElementById('deposit-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

/* ── Toast ── */
function showToast(msg) {
  const toast = document.createElement('div');
  toast.textContent = msg;
  toast.style.cssText = `
    position:fixed;bottom:28px;left:50%;transform:translateX(-50%) translateY(20px);
    background:linear-gradient(135deg,#10B981,#06B6D4);
    color:#fff;padding:12px 24px;border-radius:12px;font-size:14px;font-weight:600;
    z-index:9999;transition:all 0.35s;opacity:0;white-space:nowrap;
    box-shadow:0 8px 32px rgba(0,0,0,0.5);
  `;
  document.body.appendChild(toast);
  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateX(-50%) translateY(0)';
  });
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(20px)';
    setTimeout(() => toast.remove(), 400);
  }, 3200);
}

/* ── Refresh ── */
function refreshDash() {
  showToast('Dashboard refreshed · All data up to date');
  updateTime();
}

/* ── Init ── */
function init() {
  initKPIs();
  buildStrategyTable();
  buildActivity();
  buildRiskOverview();

  // Charts after layout
  requestAnimationFrame(() => {
    drawEquityChart('1M');
    drawAllocChart();
    drawMonthlyChart();
  });

  // Resize charts on window resize
  window.addEventListener('resize', () => {
    drawEquityChart(currentTimeframe);
    drawMonthlyChart();
  });
}

// Run after traders.js is loaded
if (typeof TRADERS !== 'undefined') {
  init();
} else {
  window.addEventListener('load', init);
}

/* ── Real Wallet Integration Callbacks ── */

/**
 * Called by wallet.js when balances are first loaded.
 * balances = { ETH: 1.234, USDT: 4500, ... }
 * address  = '0x...'
 */
window.onWalletBalancesLoaded = function(balances, address) {
  // Show short address in dashboard header
  const shortAddr = address.slice(0,6) + '...' + address.slice(-4);
  const addrEl = document.getElementById('dash-wallet-addr');
  if (addrEl) {
    addrEl.textContent = shortAddr;
    addrEl.style.display = 'inline-flex';
  }
  const placeholder = document.getElementById('dash-wallet-placeholder');
  if (placeholder) placeholder.style.display = 'none';
  showToast('✓ Wallet connected · ' + shortAddr);
};

/**
 * Called by wallet.js when CoinGecko prices arrive.
 * totalUSD = 12345.67
 * prices   = { ETH: 3400, USDT: 1, ... }
 * usd      = { ETH: 4191.6, USDT: 4500, ... }
 */
window.onWalletUSDLoaded = function(totalUSD, prices, usd) {
  PORTFOLIO.total = Math.round(totalUSD);

  // Update KPI total with real value
  const totalEl = document.getElementById('kpi-total');
  if (totalEl) {
    totalEl.textContent = '$' + totalUSD.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }

  // Update equity chart last data point
  const tf = currentTimeframe;
  if (PORTFOLIO.equityMonthly[tf]) {
    PORTFOLIO.equityMonthly[tf][PORTFOLIO.equityMonthly[tf].length - 1] = totalUSD;
    drawEquityChart(tf);
  }

  // Update mini sparkline
  renderMiniSparkline('kpi-spark-total',
    PORTFOLIO.equityMonthly['1M'].slice(-8), '#10B981');

  showToast('Balances loaded · $' + totalUSD.toLocaleString('en-US', { maximumFractionDigits: 0 }));
};
