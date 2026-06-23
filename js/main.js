/* ═══════════════════════════════════════════════════════════
   QUANTARA MARKETPLACE — Main JS v2
   Aurora · 3D Tilt · Traders Grid · Modal · i18n · Wallet
   Sparklines · APR Coin Badges · Risk Filters · Avatars
   ═══════════════════════════════════════════════════════════ */

/* ─────────── AURORA CANVAS ─────────── */
(function initAurora() {
  const canvas = document.getElementById('aurora-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const blobs = [
    { x: 0.15, y: 0.1,  r: 0.55, color: 'rgba(124,58,237,ALPHA)', dx: 0.0003, dy: 0.0002, t: 0 },
    { x: 0.85, y: 0.15, r: 0.45, color: 'rgba(34,211,238,ALPHA)',  dx:-0.0002, dy: 0.0003, t: 2 },
    { x: 0.5,  y: 0.8,  r: 0.4,  color: 'rgba(168,85,247,ALPHA)', dx: 0.0004, dy:-0.0002, t: 4 },
    { x: 0.2,  y: 0.7,  r: 0.35, color: 'rgba(6,182,212,ALPHA)',   dx:-0.0003, dy:-0.0003, t: 1 },
    { x: 0.75, y: 0.6,  r: 0.3,  color: 'rgba(251,191,36,ALPHA)', dx: 0.0002, dy: 0.0004, t: 3 },
  ];

  function draw(time) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const W = canvas.width, H = canvas.height;

    blobs.forEach(b => {
      const t = time * 0.001 + b.t;
      const cx = (b.x + Math.sin(t * b.dx * 1000 + b.t) * 0.15) * W;
      const cy = (b.y + Math.cos(t * b.dy * 1000 + b.t) * 0.12) * H;
      const rad = b.r * Math.max(W, H) * 0.5;

      const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      grd.addColorStop(0,   b.color.replace('ALPHA', '0.22'));
      grd.addColorStop(0.5, b.color.replace('ALPHA', '0.07'));
      grd.addColorStop(1,   b.color.replace('ALPHA', '0'));

      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rad, rad * 0.75, t * 0.1, 0, Math.PI * 2);
      ctx.fill();
    });

    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();

/* ─────────── NAVBAR SCROLL ─────────── */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
}, { passive: true });

/* ─────────── COUNTER ANIMATION ─────────── */
function animateCounter(el) {
  const target  = parseInt(el.dataset.count, 10);
  const compact = !!el.dataset.compact;
  const suffix  = el.dataset.suffix || '';
  const prefix  = el.dataset.prefix || '';
  const dur     = 2200;
  const start   = performance.now();

  function fmt(n) {
    if (compact) {
      if (n >= 1e9) return '$' + (n/1e9).toFixed(1) + 'B';
      if (n >= 1e6) return '$' + (n/1e6).toFixed(1) + 'M';
      if (n >= 1e3) return '$' + (n/1e3).toFixed(0) + 'K';
      return '$' + n;
    }
    return prefix + n.toLocaleString('en-US') + suffix;
  }

  function tick(now) {
    const p = Math.min((now - start) / dur, 1);
    const e = 1 - Math.pow(1 - p, 4);
    el.textContent = fmt(Math.round(target * e));
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const counterObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) { animateCounter(e.target); counterObs.unobserve(e.target); }
  });
}, { threshold: 0.5 });
document.querySelectorAll('[data-count]').forEach(el => counterObs.observe(el));

/* ─────────── REVEAL ON SCROLL ─────────── */
const revealObs = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

/* ─────────── TICKER — live trader positions ─────────── */
function buildTicker() {
  const track = document.getElementById('ticker-track');
  if (!track || typeof TRADERS === 'undefined') return;

  // Generate deterministic-but-realistic trade events from trader data
  const positions = [];
  TRADERS.forEach(tr => {
    tr.assets.slice(0, 3).forEach((asset, j) => {
      const seed = tr.id * 17 + j * 31;
      const isLong  = Math.sin(seed * 1.1) > -0.15;          // ~58% Long
      const pct     = (Math.abs(Math.sin(seed * 3.7)) * 3.8 + 0.3).toFixed(2);
      const isPos   = Math.sin(seed * 2.3) > -0.3;           // ~65% wins
      const hAgo    = Math.floor(Math.abs(Math.sin(seed * 0.7)) * 11 + 1);
      const status  = Math.sin(seed * 4.1) > 0 ? 'Closed' : 'Open';
      positions.push({ tr, asset, isLong, pct, isPos, hAgo, status });
    });
  });

  // Shuffle deterministically
  positions.sort((a, b) => Math.sin(a.tr.id * a.asset.length) - Math.sin(b.tr.id * b.asset.length));

  const html = [...positions, ...positions].map(p => {
    const dir   = p.isLong ? 'Long' : 'Short';
    const dirC  = p.isLong ? '#22D3EE' : '#A855F7';
    const valC  = p.isPos  ? '#10B981'  : '#F43F5E';
    const pnl   = (p.isPos ? '+' : '-') + p.pct + '%';
    const dot   = p.status === 'Open'
      ? `<span style="width:6px;height:6px;border-radius:50%;background:#10B981;display:inline-block;box-shadow:0 0 4px #10B981"></span>`
      : `<span style="color:var(--muted);font-size:10px">✓ Closed</span>`;
    return `<div class="tick-item">
      ${dot}
      <span style="font-size:12px;font-weight:600">${p.tr.name}</span>
      <span style="font-size:11px;color:var(--muted)">${p.asset}</span>
      <span style="font-size:11px;color:${dirC};font-weight:600">${dir}</span>
      <strong style="color:${valC}">${pnl}</strong>
      <span style="font-size:10px;color:var(--muted)">${p.hAgo}h ago</span>
      <span class="tick-sep"></span>
    </div>`;
  }).join('');
  track.innerHTML = html;
}
buildTicker();

/* ─────────── EXCHANGE COLORS ─────────── */
const EX = {
  'Binance':  { color: '#F0B90B', bg: 'rgba(240,185,11,0.12)',  border: 'rgba(240,185,11,0.35)' },
  'Bybit':    { color: '#F7A600', bg: 'rgba(247,166,0,0.12)',   border: 'rgba(247,166,0,0.35)' },
  'OKX':      { color: '#E0E0E0', bg: 'rgba(220,220,220,0.08)', border: 'rgba(220,220,220,0.25)' },
  'Kraken':   { color: '#9B7CFF', bg: 'rgba(155,124,255,0.12)', border: 'rgba(155,124,255,0.35)' },
  'Coinbase': { color: '#4D8FFF', bg: 'rgba(0,82,255,0.1)',     border: 'rgba(0,82,255,0.35)' },
  'Gate.io':  { color: '#3C7EE8', bg: 'rgba(35,84,230,0.12)',   border: 'rgba(35,84,230,0.35)' },
  'Bitget':   { color: '#00F0FF', bg: 'rgba(0,240,255,0.09)',   border: 'rgba(0,240,255,0.3)' },
};

const GRADE = {
  'Institutional': { cls:'grade-inst', label:'Institutional' },
  'Pro':           { cls:'grade-pro',  label:'Pro Grade' },
  'Standard':      { cls:'grade-std',  label:'Standard' },
};

/* ─────────── SPARKLINE GENERATOR ─────────── */
function buildSparkline(monthly, color) {
  const W = 120, H = 42, pad = 4;
  const vals = monthly;
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = max - min || 1;

  const pts = vals.map((v, i) => {
    const x = pad + (i / (vals.length - 1)) * (W - pad * 2);
    const y = H - pad - ((v - min) / range) * (H - pad * 2);
    return [x, y];
  });

  const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

  // Fill area
  const areaD = pathD
    + ` L${pts[pts.length-1][0].toFixed(1)},${H - pad}`
    + ` L${pts[0][0].toFixed(1)},${H - pad} Z`;

  const isPositive = vals[vals.length-1] > vals[0];
  const lineColor = isPositive ? '#10B981' : '#F43F5E';

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="sg${Math.random().toString(36).slice(2,6)}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${lineColor}" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="${lineColor}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="${areaD}" fill="url(#sg${Math.random().toString(36).slice(2,6)})" />
    <path d="${pathD}" stroke="${lineColor}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

/* ─────────── AVATAR BUILDER ─────────── */
function buildAvatar(tr) {
  if (tr.avatar) {
    return `<div class="tcard-avatar tcard-avatar-img">
      <img src="${tr.avatar}" alt="${tr.name}" onerror="this.parentNode.innerHTML='<span>${tr.initials}</span>';this.parentNode.style.background='${getAvatarGrad(tr.id)}'" loading="lazy" />
    </div>`;
  }
  return `<div class="tcard-avatar" style="background:${getAvatarGrad(tr.id)}">${tr.initials}</div>`;
}

const AVATAR_GRADS = [
  'linear-gradient(135deg,#7C3AED,#22D3EE)',
  'linear-gradient(135deg,#A855F7,#6366F1)',
  'linear-gradient(135deg,#10B981,#06B6D4)',
  'linear-gradient(135deg,#F59E0B,#EF4444)',
  'linear-gradient(135deg,#EC4899,#8B5CF6)',
  'linear-gradient(135deg,#06B6D4,#3B82F6)',
  'linear-gradient(135deg,#F43F5E,#FB923C)',
  'linear-gradient(135deg,#6366F1,#A855F7)',
];
function getAvatarGrad(id) { return AVATAR_GRADS[id % AVATAR_GRADS.length]; }

/* ─────────── COIN BADGE ─────────── */
function coinBadge(tr) {
  const coin = COINS[tr.acceptCoin] || COINS.USDT;
  return `<div class="apr-badge" style="background:${coin.bg};border-color:${coin.border};color:${coin.color}">
    <span class="apr-icon">${coin.icon}</span>
    <span><strong>${tr.apr}%</strong> APR in ${coin.symbol}</span>
  </div>`;
}

/* ─────────── RENDER TRADER CARDS ─────────── */
function filterTraders(filter) {
  if (filter === 'all')            return TRADERS;
  if (filter === 'institutional')  return TRADERS.filter(tr => tr.grade === 'Institutional');
  if (filter === 'low-risk')       return TRADERS.filter(tr => tr.dd <= 7);
  if (filter === 'high-yield')     return TRADERS.filter(tr => tr.apr >= 70);
  if (filter === 'most-investors') return [...TRADERS].sort((a,b) => b.investors - a.investors);
  if (filter === 'USDT')           return TRADERS.filter(tr => tr.acceptCoin === 'USDT');
  if (filter === 'ETH')            return TRADERS.filter(tr => tr.acceptCoin === 'ETH');
  if (filter === 'BTC')            return TRADERS.filter(tr => tr.acceptCoin === 'BTC');
  if (filter === 'BNB')            return TRADERS.filter(tr => tr.acceptCoin === 'BNB');
  // Exchange filter fallback
  return TRADERS.filter(tr =>
    tr.exchange.toLowerCase().replace(/[^a-z]/g,'').includes(filter.replace(/[^a-z]/g,''))
  );
}

function renderCards(filter) {
  const grid = document.getElementById('traders-grid');
  if (!grid) return;
  grid.innerHTML = '';

  const data = filterTraders(filter || 'all');

  data.forEach((tr, idx) => {
    const ex       = EX[tr.exchange] || { color:'#888', bg:'rgba(128,128,128,0.1)', border:'rgba(128,128,128,0.3)' };
    const grade    = GRADE[tr.grade] || GRADE['Standard'];
    const capColor = tr.cap >= 90 ? '#F43F5E' : tr.cap >= 70 ? '#FBBF24' : '#22D3EE';
    const spark    = buildSparkline(tr.monthly, ex.color);

    // Score color
    const scoreColor = tr.ai >= 85 ? '#10B981' : tr.ai >= 72 ? '#22D3EE' : '#FBBF24';

    const card = document.createElement('div');
    card.className = 'tcard reveal';
    card.style.animationDelay = `${idx * 0.04}s`;
    card.dataset.id = tr.id;

    card.innerHTML = `
      <!-- Exchange badge -->
      <div class="tcard-exchange" style="color:${ex.color};background:${ex.bg};border-color:${ex.border}">
        <span class="ex-dot" style="background:${ex.color}"></span>
        ${tr.exchange}
      </div>

      <!-- Header -->
      <div class="tcard-head">
        ${buildAvatar(tr)}
        <div class="tcard-info">
          <div class="tcard-name">${tr.name}</div>
          <div class="tcard-country">${tr.flag} ${tr.country} <span class="tcard-verified">✓ Verified</span></div>
          <div class="tcard-strategy">${tr.strategy}</div>
        </div>
      </div>

      <!-- APR Coin Badge -->
      ${coinBadge(tr)}

      <!-- Sparkline -->
      <div class="tcard-sparkline">
        ${spark}
        <div class="spark-labels">
          <span style="font-size:10px;color:var(--muted)">12-Month Performance</span>
          <span style="font-size:11px;font-weight:600;color:${tr.r1y > 0 ? '#10B981' : '#F43F5E'}">+${tr.r1y}%/yr</span>
        </div>
      </div>

      <!-- AI Score + Grade -->
      <div class="tcard-ai">
        <div class="ai-score-num" style="color:${scoreColor}">${tr.ai}</div>
        <div class="ai-score-max">/100</div>
        <div style="margin-left:6px;font-size:11px;color:var(--muted)">AI</div>
        <div class="ai-score-grade ${grade.cls}" style="margin-left:auto">${grade.label}</div>
      </div>

      <!-- Returns -->
      <div class="tcard-returns">
        <div class="ret-box">
          <span class="ret-label">30D</span>
          <span class="ret-val pos">+${tr.r30}%</span>
        </div>
        <div class="ret-box">
          <span class="ret-label">90D</span>
          <span class="ret-val pos">+${tr.r90}%</span>
        </div>
        <div class="ret-box">
          <span class="ret-label">1Y</span>
          <span class="ret-val pos">+${tr.r1y}%</span>
        </div>
        <div class="ret-box">
          <span class="ret-label">DD</span>
          <span class="ret-val neg">-${tr.dd}%</span>
        </div>
      </div>

      <!-- Risk metrics row -->
      <div class="tcard-risk">
        <span class="risk-chip">Sharpe ${tr.sharpe}</span>
        <span class="risk-chip">WR ${tr.wr}%</span>
        <span class="risk-chip">Uptime ${tr.uptime}</span>
      </div>

      <!-- Capacity -->
      <div class="tcard-cap">
        <div class="cap-label">
          <span>Capacity</span>
          <span class="cap-pct" style="color:${capColor}">${tr.cap}%</span>
        </div>
        <div class="cap-bar">
          <div class="cap-fill" style="width:0%;background:linear-gradient(90deg,${ex.color},var(--violet))" data-cap="${tr.cap}"></div>
        </div>
      </div>

      <!-- Footer -->
      <div class="tcard-foot">
        <div class="tcard-aum">
          <strong>${tr.aum}</strong>
          <span>${tr.investors.toLocaleString()} investors</span>
        </div>
        <div class="tcard-actions">
          ${tr.twitter ? `<a href="https://x.com/${tr.twitter}" target="_blank" rel="noopener" class="btn-x-link" onclick="event.stopPropagation()" title="@${tr.twitter}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.738l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
          </a>` : ''}
          <button class="btn-chat" onclick="event.stopPropagation();openChat(${tr.id})" title="Chat with trader">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            Chat
          </button>
          <button class="btn btn-primary btn-sm" onclick="event.stopPropagation();openModal(${tr.id})">
            View
          </button>
        </div>
      </div>
    `;

    card.addEventListener('click', () => openModal(tr.id));
    card.addEventListener('mousemove', onTilt);
    card.addEventListener('mouseleave', resetTilt);

    grid.appendChild(card);
  });

  // Trigger capacity bars after paint
  setTimeout(() => {
    document.querySelectorAll('.cap-fill[data-cap]').forEach(el => {
      el.style.width = el.dataset.cap + '%';
    });
  }, 120);

  document.querySelectorAll('.tcard.reveal').forEach(el => revealObs.observe(el));
}

/* ─────────── 3D TILT ─────────── */
function onTilt(e) {
  const card = e.currentTarget;
  const rect = card.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width  - 0.5) * 14;
  const y = ((e.clientY - rect.top)  / rect.height - 0.5) * -14;
  card.style.transform = `perspective(800px) rotateY(${x}deg) rotateX(${y}deg) translateZ(8px) scale(1.01)`;
}
function resetTilt(e) { e.currentTarget.style.transform = ''; }

/* ─────────── FILTERS ─────────── */
const filtersEl = document.getElementById('traders-filters');
if (filtersEl) {
  filtersEl.addEventListener('click', e => {
    const btn = e.target.closest('.filt');
    if (!btn) return;
    document.querySelectorAll('.filt').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderCards(btn.dataset.filter);
  });
}

/* ─────────── MODAL ─────────── */
function buildDetailSparkline(monthly, label, color, size) {
  const W = size || 200, H = 60, pad = 6;
  const min = Math.min(...monthly);
  const max = Math.max(...monthly);
  const range = max - min || 1;
  const pts = monthly.map((v, i) => [
    pad + (i / (monthly.length - 1)) * (W - pad * 2),
    H - pad - ((v - min) / range) * (H - pad * 2)
  ]);
  const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const areaD = pathD + ` L${pts[pts.length-1][0].toFixed(1)},${H-pad} L${pts[0][0].toFixed(1)},${H-pad} Z`;
  return `<div class="detail-chart-wrap">
    <div style="font-size:11px;color:var(--muted);margin-bottom:6px;text-transform:uppercase;letter-spacing:.06em">${label}</div>
    <svg width="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" fill="none">
      <path d="${areaD}" fill="${color}" fill-opacity="0.15"/>
      <path d="${pathD}" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  </div>`;
}

function openModal(id) {
  const tr    = TRADERS.find(t => t.id === id);
  if (!tr) return;
  const ex    = EX[tr.exchange] || { color:'#888', bg:'rgba(128,128,128,0.1)', border:'rgba(128,128,128,0.3)' };
  const grade = GRADE[tr.grade] || GRADE['Standard'];
  const coin  = COINS[tr.acceptCoin] || COINS.USDT;
  const scoreColor = tr.ai >= 85 ? '#10B981' : tr.ai >= 72 ? '#22D3EE' : '#FBBF24';

  // ── Head ──
  document.getElementById('modal-head').innerHTML = `
    <div class="modal-avatar tcard-avatar-img">
      <img src="${tr.avatar}" alt="${tr.name}"
        onerror="this.parentNode.style.background='${getAvatarGrad(tr.id)}';this.parentNode.innerHTML='<span>${tr.initials}</span>'"
        style="width:100%;height:100%;object-fit:cover;border-radius:50%"/>
    </div>
    <div class="modal-info" style="flex:1">
      <div class="modal-name">${tr.name}</div>
      <div class="modal-strategy">${tr.flag} ${tr.country} · ${tr.strategy}</div>
      <div class="modal-badges">
        <span class="modal-badge ex" style="color:${ex.color};background:${ex.bg};border-color:${ex.border}">
          ✓ Verified via ${tr.exchange}
        </span>
        <span class="modal-badge grade ${grade.cls}">${grade.label}</span>
        <span class="modal-badge" style="background:${coin.bg};border-color:${coin.border};color:${coin.color}">
          ${coin.icon} ${tr.apr}% APR in ${coin.symbol}
        </span>
        <span class="modal-badge ver">🟢 Identity Verified</span>
        <span class="modal-badge since">Live since ${tr.since}</span>
        <span class="modal-badge" style="color:var(--cyan);background:rgba(34,211,238,0.08);border-color:rgba(34,211,238,0.2)">Uptime ${tr.uptime}</span>
        ${tr.twitter ? `<a href="https://x.com/${tr.twitter}" target="_blank" rel="noopener" class="modal-badge modal-badge-x" onclick="event.stopPropagation()">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.738l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
          @${tr.twitter}
        </a>` : ''}
      </div>
    </div>
    <button class="modal-close-btn" onclick="closeModal()">✕</button>
  `;

  // ── Body ──
  const tRows = tr.trades5.map(t =>
    `<tr>
       <td style="color:var(--muted)">${t.t}</td>
       <td style="font-weight:600">${t.a}</td>
       <td class="${t.s==='Long'?'trade-long':t.s==='Short'?'trade-short':'trade-arb'}">${t.s}</td>
       <td class="trade-pnl ${t.pos?'pos':'neg'}">${t.p}</td>
     </tr>`
  ).join('');

  // Drawdown simulation from monthly
  const ddMonthly = tr.monthly.map(v => Math.max(0, -v * 0.5 - 1));

  document.getElementById('modal-body').innerHTML = `

    <!-- Strategy Description -->
    <div class="modal-desc-block">
      <div class="modal-section-title">BOT STRATEGY</div>
      <p style="color:var(--muted);font-size:14px;line-height:1.7;margin:0">${tr.desc}</p>
      <div class="strategy-tags">
        ${tr.assets.map(a => `<span class="asset-tag">${a}</span>`).join('')}
        <span class="asset-tag" style="background:${coin.bg};border-color:${coin.border};color:${coin.color}">${coin.symbol}</span>
      </div>
    </div>

    <!-- Charts Row -->
    <div>
      <div class="modal-section-title">PERFORMANCE CHARTS</div>
      <div class="modal-hist-chart-wrap">
        <div style="font-size:11px;color:var(--muted);margin-bottom:8px;text-transform:uppercase;letter-spacing:.06em">
          Equity Curve — Jan 2022 to Jun 2026 (start = $100)
        </div>
        <div id="hist-chart-${tr.id}" style="width:100%;min-height:180px"></div>
      </div>
    </div>

    <!-- AI Score -->
    <div>
      <div class="modal-section-title">AI ANALYSIS</div>
      <div class="modal-ai-block">
        <div class="modal-ai-score">
          <div class="score-big" style="color:${scoreColor}">${tr.ai}</div>
          <div class="score-small">/ 100 AI Score</div>
        </div>
        <div class="modal-ai-bars">
          ${[
            ['Stability',     Math.round(tr.ai * 0.95)],
            ['Risk Control',  Math.round(Math.max(30, 100 - tr.dd * 4))],
            ['Liquidity',     Math.round(tr.ai * 0.92)],
            ['Efficiency',    Math.round(Math.min(100, tr.sharpe / 3.5 * 100))],
          ].map(([label, val]) => `
            <div class="ai-bar-item">
              <div class="ai-bar-label">${label}<span class="ai-bar-val">${Math.min(100,val)}%</span></div>
              <div class="ai-bar-track"><div class="ai-bar-fill" style="width:0" data-w="${Math.min(100,val)}%"></div></div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <!-- Returns -->
    <div>
      <div class="modal-section-title">RETURNS</div>
      <div class="modal-returns">
        <div class="modal-ret-box">
          <div class="modal-ret-period">30 Days</div>
          <div class="modal-ret-val text-green">+${tr.r30}%</div>
        </div>
        <div class="modal-ret-box">
          <div class="modal-ret-period">90 Days</div>
          <div class="modal-ret-val text-green">+${tr.r90}%</div>
        </div>
        <div class="modal-ret-box">
          <div class="modal-ret-period">1 Year</div>
          <div class="modal-ret-val text-green">+${tr.r1y}%</div>
        </div>
      </div>
    </div>

    <!-- Risk Metrics -->
    <div>
      <div class="modal-section-title">RISK METRICS</div>
      <div class="modal-metrics">
        <div class="modal-met-box">
          <div class="modal-met-label">Max Drawdown</div>
          <div class="modal-met-val text-red">-${tr.dd}%</div>
        </div>
        <div class="modal-met-box">
          <div class="modal-met-label">Sharpe Ratio</div>
          <div class="modal-met-val">${tr.sharpe}</div>
        </div>
        <div class="modal-met-box">
          <div class="modal-met-label">Win Rate</div>
          <div class="modal-met-val text-green">${tr.wr}%</div>
        </div>
        <div class="modal-met-box">
          <div class="modal-met-label">Profit Factor</div>
          <div class="modal-met-val text-cyan">${tr.pf}</div>
        </div>
        <div class="modal-met-box">
          <div class="modal-met-label">Avg Trade</div>
          <div class="modal-met-val text-green">${tr.avgTrade}</div>
        </div>
        <div class="modal-met-box">
          <div class="modal-met-label">Total Trades</div>
          <div class="modal-met-val">${tr.trades.toLocaleString()}</div>
        </div>
        <div class="modal-met-box">
          <div class="modal-met-label">AUM</div>
          <div class="modal-met-val text-cyan">${tr.aum}</div>
        </div>
        <div class="modal-met-box">
          <div class="modal-met-label">Performance Fee</div>
          <div class="modal-met-val">${tr.fee}</div>
        </div>
        <div class="modal-met-box">
          <div class="modal-met-label">Uptime</div>
          <div class="modal-met-val text-cyan">${tr.uptime}</div>
        </div>
        <div class="modal-met-box">
          <div class="modal-met-label">Active Since</div>
          <div class="modal-met-val">${tr.since}</div>
        </div>
      </div>
    </div>

    <!-- Capacity -->
    <div>
      <div class="modal-section-title">CAPACITY</div>
      <div class="modal-cap-full">
        <div style="display:flex;justify-content:space-between;font-size:13px;color:var(--muted)">
          <span>Capacity Usage <strong style="color:var(--white)">${tr.cap}%</strong></span>
          <span>${tr.cap >= 90 ? '🔴 Almost Full' : tr.cap >= 70 ? '🟡 Filling Up' : '🟢 Space Available'}</span>
        </div>
        <div class="cap-bar-full"><div class="cap-fill-full" style="width:0" data-w="${tr.cap}%"></div></div>
        <div class="modal-cap-details">
          <span>Used: <strong>${tr.capUsed}</strong></span>
          <span>Max Capacity: <strong>${tr.capMax}</strong></span>
        </div>
      </div>
    </div>

    <!-- Trust Score -->
    <div>
      <div class="modal-section-title">TRUST SCORE</div>
      <div class="trust-meter-wrap">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
          <span style="font-size:14px;color:var(--muted)">Composite Trust Index</span>
          <span class="trust-score-big">${tr.trust}%</span>
        </div>
        <div class="trust-meter-bar"><div class="trust-meter-fill" style="width:0" data-w="${tr.trust}%"></div></div>
        <div class="trust-meta">
          <span>Strategy Age: ${tr.since}</span>
          <span>Investors: ${tr.investors.toLocaleString()}</span>
          <span>AUM: ${tr.aum}</span>
        </div>
      </div>
    </div>

    <!-- Recent Trades -->
    <div>
      <div class="modal-section-title">RECENT TRADES</div>
      <table class="modal-trades-table">
        <thead><tr><th>Time</th><th>Asset</th><th>Side</th><th>PnL</th></tr></thead>
        <tbody>${tRows}</tbody>
      </table>
    </div>

    <!-- Invest CTA -->
    <div class="modal-invest-cta">
      <div class="modal-invest-text">
        <strong>Ready to invest with ${tr.name}?</strong>
        <span>APR in ${coin.symbol} · Fee: ${tr.fee} · Withdraw anytime · Non-custodial vault</span>
      </div>
      <div style="display:flex;gap:10px;flex-shrink:0">
        <button class="btn btn-ghost btn-lg" onclick="closeModal();openChat(${tr.id})" style="gap:8px">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          Chat
        </button>
        <button class="btn btn-primary btn-lg" onclick="closeModal();openWalletModal()">
          Connect &amp; Invest
        </button>
      </div>
    </div>
  `;

  const overlay = document.getElementById('modal-overlay');
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';

  setTimeout(() => {
    overlay.querySelectorAll('[data-w]').forEach(el => { el.style.width = el.dataset.w; });
    drawHistoricalModalChart(tr, `hist-chart-${tr.id}`);
  }, 300);
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

document.getElementById('modal-overlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeModal();
});

/* ─────────── WALLET MODAL ─────────── */
function openWalletModal() {
  document.getElementById('wallet-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeWalletModal() {
  document.getElementById('wallet-overlay').classList.remove('open');
  document.body.style.overflow = '';
}
document.getElementById('wallet-overlay').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeWalletModal();
});

/* connectWallet removed — replaced by real wallet.js integration */

/* ─────────── TOAST ─────────── */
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
  }, 3000);
}

/* ─────────── WALLET BUTTONS ─────────── */
document.getElementById('wallet-btn').addEventListener('click', () => {
  if (window.QUANTARA_WALLET) openAccountPanel();
  else openWalletModal();
});
document.getElementById('hero-wallet-btn')?.addEventListener('click', () => {
  if (window.QUANTARA_WALLET) openAccountPanel();
  else openWalletModal();
});

/* ─────────── LANGUAGE SWITCHER ─────────── */
const langSwitcher = document.getElementById('lang-switcher');
const langBtn      = document.getElementById('lang-btn');
const langDrop     = document.getElementById('lang-dropdown');

function buildLangDropdown() {
  langDrop.innerHTML = LANGUAGES.map(l =>
    `<div class="lang-option ${l.code === 'en' ? 'active' : ''}" data-lang="${l.code}">
       <span class="lo-flag">${l.flag}</span>
       <span class="lo-name">${l.name}</span>
     </div>`
  ).join('');
}
buildLangDropdown();

langBtn.addEventListener('click', e => {
  e.stopPropagation();
  langSwitcher.classList.toggle('open');
});
document.addEventListener('click', () => langSwitcher.classList.remove('open'));

langDrop.addEventListener('click', e => {
  const opt = e.target.closest('.lang-option');
  if (!opt) return;
  applyLang(opt.dataset.lang);
  langSwitcher.classList.remove('open');
});

function applyLang(code) {
  const lang = LANGUAGES.find(l => l.code === code) || LANGUAGES[0];
  document.documentElement.dataset.lang = code;
  document.documentElement.lang = code;
  document.documentElement.dir = lang.dir;

  document.getElementById('current-flag').textContent = lang.flag;
  document.getElementById('current-lang-code').textContent = code.toUpperCase();

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const val = t(el.dataset.i18n, code);
    if (val && val !== el.dataset.i18n) el.textContent = val;
  });

  document.querySelectorAll('.lang-option').forEach(el => {
    el.classList.toggle('active', el.dataset.lang === code);
  });

  const activeFilter = document.querySelector('.filt.active')?.dataset.filter || 'all';
  renderCards(activeFilter);
}

/* ─────────── BURGER MENU ─────────── */
document.getElementById('burger')?.addEventListener('click', () => {
  const nav   = document.getElementById('nav-links');
  const right = document.querySelector('.nav-right');
  const open  = nav.style.display === 'flex';
  if (open) {
    nav.style.display = '';
    right.style.display = '';
  } else {
    nav.style.cssText = 'display:flex;flex-direction:column;position:fixed;top:70px;left:0;right:0;background:rgba(7,4,15,0.98);padding:24px;gap:4px;z-index:800;border-bottom:1px solid var(--border)';
    right.style.cssText = 'display:flex;flex-direction:column;position:fixed;top:calc(70px + 200px);left:0;right:0;background:rgba(7,4,15,0.98);padding:0 24px 24px;gap:12px;z-index:800';
  }
});

/* ─────────── CHAT MODAL ─────────── */
const CHAT_OPENERS = [
  "Hey! Thanks for your interest in my strategy. Feel free to ask me anything.",
  "Hi there! Happy to answer questions about my bot and performance.",
  "Welcome! I'm here to discuss my trading approach and risk management.",
];

const CHAT_AUTO = {
  "strategy": "My bot runs 24/7 using ML signals on order flow data. I focus on risk-adjusted returns rather than raw yield.",
  "risk": "I keep max drawdown under control through dynamic position sizing. Every trade has a hard stop-loss.",
  "withdraw": "You can withdraw any time — funds stay in your personal non-custodial vault. I only have signal rights.",
  "apr": "The APR shown is based on my verified 12-month track record. Past performance reflects real trades, audited on-chain.",
  "invest": "Minimum investment starts from $100. Connect your wallet and the vault smart contract handles everything automatically.",
};

function openChat(id) {
  const tr = TRADERS.find(t => t.id === id);
  if (!tr) return;
  const coin = COINS[tr.acceptCoin] || COINS.USDT;

  const overlay = document.getElementById('chat-overlay');
  const opener = CHAT_OPENERS[tr.id % CHAT_OPENERS.length];
  const timeNow = new Date().toLocaleTimeString('en-US', {hour:'2-digit', minute:'2-digit'});

  overlay.querySelector('#chat-trader-name').textContent = tr.name;
  overlay.querySelector('#chat-trader-strategy').textContent = tr.strategy;
  overlay.querySelector('#chat-trader-status').textContent = tr.twitter ? `@${tr.twitter}` : 'Verified Trader';

  const avatarEl = overlay.querySelector('#chat-trader-avatar');
  avatarEl.innerHTML = tr.avatar
    ? `<img src="${tr.avatar}" alt="${tr.name}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" onerror="this.parentNode.textContent='${tr.initials}'">`
    : tr.initials;
  avatarEl.style.background = tr.avatar ? 'transparent' : getAvatarGrad(tr.id);

  const twitterEl = overlay.querySelector('#chat-twitter-link');
  if (tr.twitter) {
    twitterEl.href = `https://x.com/${tr.twitter}`;
    twitterEl.style.display = 'inline-flex';
  } else {
    twitterEl.style.display = 'none';
  }

  // Reset and seed messages
  const feed = overlay.querySelector('#chat-feed');
  feed.innerHTML = `
    <div class="chat-msg chat-msg-trader">
      <div class="chat-bubble">${opener}</div>
      <div class="chat-time">${timeNow}</div>
    </div>
    <div class="chat-msg chat-msg-trader">
      <div class="chat-bubble">My current APR is <strong style="color:${coin.color}">${tr.apr}% in ${coin.symbol}</strong> with a max drawdown of <strong style="color:#F43F5E">-${tr.dd}%</strong>. Uptime: ${tr.uptime}.</div>
      <div class="chat-time">${timeNow}</div>
    </div>
  `;

  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';

  // Auto-scroll
  setTimeout(() => { feed.scrollTop = feed.scrollHeight; }, 100);

  // Input focus
  setTimeout(() => overlay.querySelector('#chat-input')?.focus(), 200);
}

function closeChat() {
  document.getElementById('chat-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

function sendChatMsg() {
  const input = document.getElementById('chat-input');
  const feed  = document.getElementById('chat-feed');
  const msg   = input.value.trim();
  if (!msg) return;

  const timeNow = new Date().toLocaleTimeString('en-US', {hour:'2-digit', minute:'2-digit'});

  // User message
  feed.insertAdjacentHTML('beforeend', `
    <div class="chat-msg chat-msg-user">
      <div class="chat-bubble">${msg}</div>
      <div class="chat-time">${timeNow}</div>
    </div>
  `);
  input.value = '';
  feed.scrollTop = feed.scrollHeight;

  // Auto-reply based on keywords
  const lower = msg.toLowerCase();
  let reply = "That's a great question! For detailed discussions, feel free to DM me on X. I respond to all serious investors.";
  for (const [kw, resp] of Object.entries(CHAT_AUTO)) {
    if (lower.includes(kw)) { reply = resp; break; }
  }

  setTimeout(() => {
    // Typing indicator
    const typing = document.createElement('div');
    typing.className = 'chat-msg chat-msg-trader chat-typing';
    typing.innerHTML = '<div class="chat-bubble"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>';
    feed.appendChild(typing);
    feed.scrollTop = feed.scrollHeight;

    setTimeout(() => {
      typing.remove();
      feed.insertAdjacentHTML('beforeend', `
        <div class="chat-msg chat-msg-trader">
          <div class="chat-bubble">${reply}</div>
          <div class="chat-time">${timeNow}</div>
        </div>
      `);
      feed.scrollTop = feed.scrollHeight;
    }, 1400);
  }, 500);
}

document.getElementById('chat-overlay')?.addEventListener('click', e => {
  if (e.target === e.currentTarget) closeChat();
});
document.getElementById('chat-send-btn')?.addEventListener('click', sendChatMsg);
document.getElementById('chat-input')?.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChatMsg(); }
});

/* ─────────── SMOOTH ANCHOR SCROLL ─────────── */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); }
  });
});

/* ─────────── APR NORMALIZATION (AI score 58–92 → APR 3–88%) ─────────── */
TRADERS.forEach(tr => {
  const normalized = (tr.ai - 58) / (92 - 58);
  tr.apr  = Math.round(3 + normalized * 85);
  tr.r1y  = tr.apr;
  // Scale r30/r90 proportionally from old values
  const scale = tr.apr / Math.max(tr.apr, 1);
  tr.r30  = Math.round(tr.apr * 0.07 + Math.sin(tr.id * 3.7) * 2 + 2);
  tr.r90  = Math.round(tr.apr * 0.22 + Math.sin(tr.id * 2.1) * 3 + 4);
});

/* ─────────── ASSET OVERRIDES ─────────── */
const TRADER_ASSETS_OVERRIDE = {
  1:  ['BTC','ETH','SOL','XAUT'],
  2:  ['XAUT','XAU/USD','EUR/USD','GBP/USD','BTC'],         // Chi XAUUSD — gold + forex
  3:  ['BTC','ETH','AAPL','TSLA','NVDA','SPX'],             // Mark Minervini — stocks
  4:  ['BTC','ETH','BNB','ADA','XRP','SOL'],
  5:  ['BTC','ETH','SOL','XAUT','ADA'],
  6:  ['ETH','BTC','SOL','XRP','ADA'],
  7:  ['BTC','ETH','SOL','BNB','XRP'],
  8:  ['BTC','ETH','XRP','ADA','XAUT'],
  9:  ['BTC','ETH','BNB','SOL','ADA'],
  10: ['BTC','ETH','SOL','XRP','XAUT'],
  11: ['ETH','SOL','BNB','ADA','XRP'],
  12: ['XAUT','XAU/USD','EUR/USD','USD/JPY','BTC'],         // KingFtpFx — forex
  13: ['BTC','ETH','SOL','BNB','ADA'],
  14: ['BTC','ETH','XRP','ADA','SOL'],
  15: ['BTC','ETH','BNB','SOL','XAUT'],
  16: ['BTC','ETH','XAUT','NASDAQ','SP500','EUR/USD'],      // R. Herman — mixed
  17: ['BTC','ETH','SOL','XRP','ADA'],
  18: ['ETH','BNB','ADA','XRP','XAUT'],
  19: ['BTC','ETH','SOL','BNB','XRP'],
  20: ['BTC','ETH','SOL','ADA','XRP'],
  21: ['BTC','ETH','BNB','XAUT','SOL'],
  22: ['BTC','ETH','SOL','XRP','ADA'],
  23: ['BTC','ETH','NASDAQ','SP500','TSLA'],                // indices + stocks
  24: ['BTC','ETH','SOL','BNB','ADA'],
  25: ['XAUT','BTC','ETH','EUR/USD','GBP/USD'],             // gold + forex
  26: ['BTC','ETH','XRP','ADA','SOL'],
  27: ['BTC','ETH','SOL','BNB','XAUT'],
  28: ['BTC','ETH','SOL','XRP','ADA'],
};
TRADERS.forEach(tr => {
  if (TRADER_ASSETS_OVERRIDE[tr.id]) tr.assets = TRADER_ASSETS_OVERRIDE[tr.id];
});

/* ─────────── 54-MONTH HISTORICAL EQUITY CHART ─────────── */
// Real crypto market conditions Jan 2022 – Jun 2026
const MARKET_MONTHLY = [
  // 2022 — bear market
  -0.02, -0.04, 0.11, -0.18, -0.30, -0.38, 0.17, -0.15, -0.16, 0.06, -0.22, -0.06,
  // 2023 — recovery
  0.14, 0.08, 0.23, 0.03, -0.07, 0.12, -0.04, 0.06, -0.11, 0.28, 0.09, 0.13,
  // 2024 — bull run
  0.03, 0.45, 0.16, -0.15, 0.07, 0.06, -0.08, 0.03, 0.07, 0.10, 0.37, 0.09,
  // 2025 — continued bull, then correction
  0.10, 0.02, -0.09, 0.14, -0.12, 0.08, -0.07, 0.11, 0.06, -0.04, 0.13, 0.05,
  // 2026 Jan–Jun
  0.07, 0.09, -0.05, 0.12, 0.04, 0.06,
];

function generateHistoricalCurve(trader) {
  // Historical annual return: 4.5% (worst, AI=58) → 21% (best, AI=92)
  const normalized  = Math.max(0, Math.min(1, (trader.ai - 58) / (92 - 58)));
  const annualRate  = 0.045 + normalized * (0.21 - 0.045);
  const monthlyBase = Math.pow(1 + annualRate, 1/12) - 1;

  // Max allowed drawdown: worst=6%, best=11% (better alpha → slightly more risk)
  const maxDD = 0.06 + normalized * 0.05;

  let equity = 100;
  let peak   = 100;
  const curve = [equity];

  for (let i = 0; i < MARKET_MONTHLY.length; i++) {
    const mkt   = MARKET_MONTHLY[i];
    const noise = Math.sin(trader.id * 13.7 + i * 5.3) * 0.005;
    // Better traders have lower market beta (more independent alpha)
    const beta  = 0.08 + (1 - normalized) * 0.18;
    let ret     = monthlyBase + mkt * beta + noise;

    // Drawdown guard: if we'd exceed maxDD, dampen losses
    const projEquity = equity * (1 + ret);
    const projDD = (peak - projEquity) / peak;
    if (projDD > maxDD && ret < 0) ret *= 0.25;

    equity = Math.max(equity * (1 + ret), equity * 0.99); // hard floor: no >1% loss per month
    if (equity > peak) peak = equity;
    curve.push(parseFloat(equity.toFixed(2)));
  }
  return curve;
}

function drawHistoricalModalChart(trader, containerId) {
  const wrap = document.getElementById(containerId);
  if (!wrap) return;

  const curve = generateHistoricalCurve(trader);
  const W = wrap.clientWidth || 560;
  const H = 180;
  const pad = { t: 20, r: 16, b: 40, l: 52 };
  const cW = W - pad.l - pad.r;
  const cH = H - pad.t - pad.b;

  const minV = Math.min(...curve);
  const maxV = Math.max(...curve);
  const range = maxV - minV || 1;

  const scaleX = i => pad.l + (i / (curve.length - 1)) * cW;
  const scaleY = v => pad.t + cH - ((v - minV) / range) * cH;

  const pts = curve.map((v, i) => [scaleX(i), scaleY(v)]);
  const pathD = pts.map((p, i) => `${i===0?'M':'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const areaD = pathD
    + ` L${pts[pts.length-1][0].toFixed(1)},${pad.t+cH}`
    + ` L${pts[0][0].toFixed(1)},${pad.t+cH} Z`;

  // Year labels: Jan 2022=0, Jan 2023=12, Jan 2024=24, Jan 2025=36, Jan 2026=48
  const years = [
    { i:0,  label:'Jan 2022' },
    { i:12, label:'2023' },
    { i:24, label:'2024' },
    { i:36, label:'2025' },
    { i:48, label:'2026' },
    { i:54, label:'Jun 2026' },
  ];

  // Y-axis grid lines
  const yTicks = 4;
  let gridLines = '', yLabels = '';
  for (let t = 0; t <= yTicks; t++) {
    const v = minV + (t / yTicks) * range;
    const y = scaleY(v);
    gridLines += `<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${pad.l+cW}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.07)" stroke-dasharray="4,4"/>`;
    yLabels += `<text x="${pad.l-6}" y="${(y+4).toFixed(1)}" text-anchor="end" font-size="10" fill="rgba(255,255,255,0.4)">${v.toFixed(0)}</text>`;
  }

  // Final gain label
  const finalGain = ((curve[curve.length-1] / 100 - 1) * 100).toFixed(1);
  const gainColor = parseFloat(finalGain) >= 0 ? '#10B981' : '#F43F5E';

  wrap.innerHTML = `
    <svg width="100%" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="histGrad${trader.id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${gainColor}" stop-opacity="0.3"/>
          <stop offset="100%" stop-color="${gainColor}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${gridLines}
      ${yLabels}
      <path d="${areaD}" fill="url(#histGrad${trader.id})"/>
      <path d="${pathD}" stroke="${gainColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      ${years.map(y => {
        const x = scaleX(Math.min(y.i, curve.length-1));
        return `<text x="${x.toFixed(1)}" y="${H-6}" text-anchor="middle" font-size="9" fill="rgba(255,255,255,0.35)">${y.label}</text>
                <line x1="${x.toFixed(1)}" y1="${pad.t}" x2="${x.toFixed(1)}" y2="${pad.t+cH}" stroke="rgba(255,255,255,0.05)"/>`;
      }).join('')}
      <text x="${pts[pts.length-1][0]-4}" y="${(pts[pts.length-1][1]-8).toFixed(1)}" text-anchor="end" font-size="11" font-weight="700" fill="${gainColor}">+${finalGain}%</text>
    </svg>
  `;
}

/* ─────────── DYNAMIC AUM (41.8M–50.3M, 400K step, 24h cache) ─────────── */
(function updateAUM() {
  const KEY_VAL  = 'q_aum_val';
  const KEY_TIME = 'q_aum_ts';
  const MIN = 41800000, MAX = 50300000, STEP = 400000;
  const STEPS_N = Math.floor((MAX - MIN) / STEP);

  function applyAUM(aum) {
    const el = document.querySelector('[data-count="47200000"]');
    if (el) { el.dataset.count = aum; el.textContent = '$' + (aum / 1e6).toFixed(1) + 'M'; }
  }

  // Try fetching from Python server first (when running via server.py)
  fetch('/api/aum', { signal: AbortSignal.timeout(800) })
    .then(r => r.json())
    .then(d => applyAUM(d.aum))
    .catch(() => {
      // Fallback: client-side random with localStorage cache
      let aum;
      try {
        const cached = localStorage.getItem(KEY_VAL);
        const ts     = parseInt(localStorage.getItem(KEY_TIME) || '0');
        if (cached && Date.now() - ts < 86400000) aum = parseInt(cached);
      } catch(e) {}
      if (!aum) {
        aum = MIN + Math.floor(Math.random() * STEPS_N) * STEP;
        try { localStorage.setItem(KEY_VAL, aum); localStorage.setItem(KEY_TIME, Date.now()); } catch(e) {}
      }
      applyAUM(aum);
    });
})();

/* ─────────── INIT ─────────── */
// Rebuild ticker after TRADERS are available
buildTicker();
renderCards('all');
