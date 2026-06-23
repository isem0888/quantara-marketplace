/* ═══════════════════════════════════════════════════════
   QUANTARA — Real Web3 Wallet Integration
   ethers.js v6 · MetaMask · Coinbase · Trust Wallet
   Real balances: ETH, USDT, USDC, WBTC, XAUT
   Live USD prices via CoinGecko public API
   ═══════════════════════════════════════════════════════ */

'use strict';

/* ── Token registry (Ethereum Mainnet) ── */
const WALLET_TOKENS = [
  { sym:'ETH',  name:'Ethereum',     icon:'Ξ', color:'#627EEA', bg:'rgba(98,126,234,0.15)',  decimals:18, native:true },
  { sym:'USDT', name:'Tether USD',   icon:'₮', color:'#26A17B', bg:'rgba(38,161,123,0.15)',  decimals:6,  address:'0xdAC17F958D2ee523a2206206994597C13D831ec7' },
  { sym:'USDC', name:'USD Coin',     icon:'◎', color:'#2775CA', bg:'rgba(39,117,202,0.15)',  decimals:6,  address:'0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' },
  { sym:'WBTC', name:'Wrapped BTC',  icon:'₿', color:'#F7931A', bg:'rgba(247,147,26,0.15)',  decimals:8,  address:'0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599' },
  { sym:'XAUT', name:'Tether Gold',  icon:'⬡', color:'#FFD700', bg:'rgba(255,215,0,0.12)',   decimals:6,  address:'0x68749665FF8D2d112Fa859AA293F07A622782F38' },
];

const COINGECKO_IDS = {
  ETH: 'ethereum', USDT: 'tether', USDC: 'usd-coin', WBTC: 'wrapped-bitcoin', XAUT: 'tether-gold'
};

const ERC20_ABI = ['function balanceOf(address owner) view returns (uint256)'];

/* ── State ── */
let _provider = null;
let _signer   = null;
let _address  = null;

/* ═══════════════ HELPERS ═══════════════ */

/** Wait up to `ms` milliseconds for window.ethereum to appear */
function _waitForEthereum(ms) {
  return new Promise(resolve => {
    if (window.ethereum) { resolve(window.ethereum); return; }
    const t = setTimeout(() => { window.removeEventListener('ethereum#initialized', handler); resolve(null); }, ms);
    function handler() { clearTimeout(t); resolve(window.ethereum); }
    window.addEventListener('ethereum#initialized', handler, { once: true });
  });
}

/** Show a clear error inside the wallet modal when running via file:// */
function _showFileProtocolError() {
  const modal = document.querySelector('.wallet-modal');
  if (!modal) { showToast('⚠ Open site via server — run: python server.py'); return; }

  // Remove any previous error banner
  const prev = modal.querySelector('.wallet-file-err');
  if (prev) prev.remove();

  const banner = document.createElement('div');
  banner.className = 'wallet-file-err';
  banner.innerHTML = `
    <div style="
      margin: 16px 0 0;
      padding: 14px 16px;
      background: rgba(244,63,94,0.08);
      border: 1px solid rgba(244,63,94,0.35);
      border-radius: 12px;
      font-size: 13px;
      line-height: 1.6;
      color: #fca5a5;
    ">
      <strong style="color:#F43F5E;display:block;margin-bottom:6px">
        ⚠ MetaMask не работает через file://
      </strong>
      MetaMask работает только когда сайт запущен через сервер.<br>
      <strong style="color:#fff">Запустите в терминале:</strong><br>
      <code style="
        display:block;margin-top:8px;padding:8px 12px;
        background:rgba(0,0,0,0.4);border-radius:8px;
        font-family:'JetBrains Mono',monospace;font-size:12px;color:#22D3EE;
        user-select:all;cursor:pointer;
      " onclick="navigator.clipboard?.writeText('python server.py').then(()=>this.textContent='✓ Copied!').catch(()=>{})">
        python server.py
      </code>
      <span style="color:var(--muted);font-size:12px;display:block;margin-top:6px">
        Затем открой → <strong style="color:#fff">http://localhost:8080</strong>
      </span>
    </div>
  `;
  modal.appendChild(banner);
}

/* ═══════════════ CONNECT FUNCTIONS ═══════════════ */

async function connectMetaMask() {
  if (typeof ethers === 'undefined') {
    showToast('⚠ ethers.js not loaded — check internet connection'); return;
  }

  // file:// check — MetaMask never injects into file:// pages
  if (location.protocol === 'file:') {
    _showFileProtocolError();
    return;
  }

  // Wait up to 1.5s for MetaMask to inject (slow browser startup)
  const eth = await _waitForEthereum(1500);

  if (!eth) {
    // MetaMask IS installed but may need a reload, OR not installed
    const hasExt = navigator.userAgent.includes('Chrome') || navigator.userAgent.includes('Firefox');
    showToast('⚠ MetaMask not detected — make sure it\'s unlocked and reload the page');
    return;
  }

  try {
    _provider = new ethers.BrowserProvider(eth);
    await _provider.send('eth_requestAccounts', []);
    _signer  = await _provider.getSigner();
    _address = await _signer.getAddress();
    await _onConnected('MetaMask');
  } catch (e) {
    if (e.code === 4001 || e.code === 'ACTION_REJECTED')
      showToast('⚠ Connection rejected — approve in MetaMask popup');
    else if (e.code === -32002)
      showToast('⚠ MetaMask already waiting — open its popup to approve');
    else
      showToast('⚠ ' + (e.shortMessage || e.message || 'MetaMask error'));
  }
}

async function connectCoinbase() {
  if (typeof ethers === 'undefined') {
    showToast('⚠ ethers.js not loaded'); return;
  }
  const prov = window.coinbaseWalletExtension
    || (window.ethereum?.isCoinbaseWallet ? window.ethereum : null);
  if (!prov) {
    showToast('⚠ Coinbase Wallet not found — install the browser extension'); return;
  }
  try {
    _provider = new ethers.BrowserProvider(prov);
    await _provider.send('eth_requestAccounts', []);
    _signer  = await _provider.getSigner();
    _address = await _signer.getAddress();
    await _onConnected('Coinbase Wallet');
  } catch (e) {
    showToast('⚠ Coinbase Wallet: ' + (e.message || 'connection failed'));
  }
}

async function connectTrust() {
  // Trust Wallet also exposes window.ethereum when used in its dApp browser
  if (!window.ethereum) {
    showToast('⚠ Open this site in the Trust Wallet browser app'); return;
  }
  return connectMetaMask();
}

async function connectWalletConnect() {
  showToast('WalletConnect requires a Project ID — use MetaMask or Coinbase Wallet for now');
}

/* ═══════════════ ON CONNECTED ═══════════════ */

async function _onConnected(walletName) {
  if (typeof closeWalletModal === 'function') closeWalletModal();

  const short = _formatAddr(_address);

  // Update navbar button
  const btn = document.getElementById('wallet-btn');
  if (btn) {
    btn.innerHTML = `
      <span class="wc-dot"></span>
      <span class="wc-addr">${short}</span>
      <span class="wc-bal" id="wc-bal-chip">···</span>
      <span class="wc-disconnect-btn" title="Disconnect wallet" onclick="event.stopPropagation();disconnectWallet()">✕</span>
    `;
    btn.classList.add('connected');
    btn.onclick = () => openAccountPanel();
  }

  // Global wallet state used by dashboard.js
  window.QUANTARA_WALLET = {
    address: _address,
    short,
    provider: _provider,
    balances: {},
    usd: {},
    totalUSD: 0,
  };

  showToast(`✓ ${walletName} connected · ${short}`);

  // Load balances
  await _fetchAllBalances();

  // React to wallet events
  if (window.ethereum) {
    window.ethereum.removeAllListeners?.('accountsChanged');
    window.ethereum.removeAllListeners?.('chainChanged');

    window.ethereum.on('accountsChanged', async ([acc]) => {
      if (!acc) { disconnectWallet(); return; }
      _address = acc;
      window.QUANTARA_WALLET.address = acc;
      window.QUANTARA_WALLET.short = _formatAddr(acc);
      const addrEl = document.querySelector('.wc-addr');
      if (addrEl) addrEl.textContent = window.QUANTARA_WALLET.short;
      await _fetchAllBalances();
    });

    window.ethereum.on('chainChanged', () => {
      showToast('Network changed — reloading…');
      setTimeout(() => window.location.reload(), 1000);
    });
  }
}

/* ═══════════════ BALANCE FETCHING ═══════════════ */

async function _fetchAllBalances() {
  if (!_provider || !_address) return;

  const balances = {};

  await Promise.all(WALLET_TOKENS.map(async (token) => {
    try {
      let formatted;
      if (token.native) {
        const raw = await _provider.getBalance(_address);
        formatted = parseFloat(ethers.formatEther(raw));
      } else {
        const contract = new ethers.Contract(token.address, ERC20_ABI, _provider);
        const raw = await contract.balanceOf(_address);
        formatted = parseFloat(ethers.formatUnits(raw, token.decimals));
      }
      balances[token.sym] = formatted;
    } catch {
      balances[token.sym] = 0;
    }
  }));

  window.QUANTARA_WALLET.balances = balances;

  // Update ETH chip in navbar
  const chip = document.getElementById('wc-bal-chip');
  if (chip) chip.textContent = (balances.ETH || 0).toFixed(4) + ' ETH';

  // Re-render account panel if open
  _renderBalanceList(balances);

  // Notify dashboard
  if (typeof window.onWalletBalancesLoaded === 'function') {
    window.onWalletBalancesLoaded(balances, _address);
  }

  // Fetch live USD prices
  _fetchUSDPrices(balances);
}

async function _fetchUSDPrices(balances) {
  try {
    const ids = Object.values(COINGECKO_IDS).join(',');
    const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`;
    const res  = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return;
    const data = await res.json();

    const prices = {};
    for (const [sym, id] of Object.entries(COINGECKO_IDS)) {
      prices[sym] = data[id]?.usd || 0;
    }

    let totalUSD = 0;
    const usd = {};
    for (const token of WALLET_TOKENS) {
      usd[token.sym] = (balances[token.sym] || 0) * (prices[token.sym] || 0);
      totalUSD += usd[token.sym];
    }

    window.QUANTARA_WALLET.prices  = prices;
    window.QUANTARA_WALLET.usd     = usd;
    window.QUANTARA_WALLET.totalUSD = totalUSD;

    // Update account panel USD values
    for (const token of WALLET_TOKENS) {
      const el = document.getElementById(`ap-usd-${token.sym}`);
      if (el) el.textContent = '$' + usd[token.sym].toLocaleString('en-US', { maximumFractionDigits: 2 });
    }
    const totalEl = document.getElementById('ap-total-usd');
    if (totalEl) totalEl.textContent = '$' + totalUSD.toLocaleString('en-US', { maximumFractionDigits: 2 });

    // Notify dashboard
    if (typeof window.onWalletUSDLoaded === 'function') {
      window.onWalletUSDLoaded(totalUSD, prices, usd);
    }
  } catch {
    // CoinGecko might be rate-limited or unreachable
  }
}

/* ═══════════════ ACCOUNT PANEL ═══════════════ */

function openAccountPanel() {
  const panel = document.getElementById('account-panel');
  if (!panel) return;
  _renderAccountPanel();
  panel.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeAccountPanel() {
  const panel = document.getElementById('account-panel');
  if (panel) { panel.classList.remove('open'); document.body.style.overflow = ''; }
}

function _renderAccountPanel() {
  if (!window.QUANTARA_WALLET) return;
  const { address, balances, usd, totalUSD } = window.QUANTARA_WALLET;

  const addrEl = document.getElementById('ap-address');
  if (addrEl) addrEl.textContent = address;

  const totalEl = document.getElementById('ap-total-usd');
  if (totalEl && totalUSD) totalEl.textContent = '$' + totalUSD.toLocaleString('en-US', { maximumFractionDigits: 2 });

  _renderBalanceList(balances);
}

function _renderBalanceList(balances) {
  const list = document.getElementById('ap-balances');
  if (!list) return;

  const usd = window.QUANTARA_WALLET?.usd || {};

  list.innerHTML = WALLET_TOKENS.map(t => {
    const val = balances[t.sym] || 0;
    const dp  = t.sym === 'WBTC' ? 6 : 4;
    const display = val.toFixed(dp);
    const usdVal  = usd[t.sym] != null ? '$' + usd[t.sym].toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—';
    return `
      <div class="ap-row">
        <div class="ap-icon" style="background:${t.bg};border-color:${t.color};color:${t.color}">${t.icon}</div>
        <div class="ap-info">
          <span class="ap-sym">${t.sym}</span>
          <span class="ap-name">${t.name}</span>
        </div>
        <div class="ap-vals">
          <strong class="ap-amount">${display}</strong>
          <span class="ap-usd" id="ap-usd-${t.sym}">${usdVal}</span>
        </div>
      </div>
    `;
  }).join('');
}

/* ═══════════════ DISCONNECT ═══════════════ */

function disconnectWallet() {
  _provider = null; _signer = null; _address = null;
  window.QUANTARA_WALLET = null;
  closeAccountPanel();

  const btn = document.getElementById('wallet-btn');
  if (btn) {
    btn.innerHTML = `<span class="wallet-icon">⬡</span><span>Connect Wallet</span>`;
    btn.classList.remove('connected');
    btn.onclick = () => openWalletModal();
  }
  showToast('Wallet disconnected');
}

/* ═══════════════ UTILS ═══════════════ */

function _formatAddr(addr) {
  return addr.slice(0, 6) + '...' + addr.slice(-4);
}

function copyAddress() {
  if (!_address) return;
  navigator.clipboard.writeText(_address)
    .then(() => showToast('Address copied!'))
    .catch(() => showToast('Could not copy address'));
}

function refreshBalance() {
  showToast('Refreshing balances…');
  _fetchAllBalances();
}

/* ═══════════════ EXPOSE GLOBALS ═══════════════ */
window.connectMetaMask      = connectMetaMask;
window.connectCoinbase      = connectCoinbase;
window.connectTrust         = connectTrust;
window.connectWalletConnect = connectWalletConnect;
window.openAccountPanel     = openAccountPanel;
window.closeAccountPanel    = closeAccountPanel;
window.disconnectWallet     = disconnectWallet;
window.copyAddress          = copyAddress;
window.refreshBalance       = refreshBalance;
