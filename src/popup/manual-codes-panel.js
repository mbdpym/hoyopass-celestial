// Fork: list of in-game-only codes (Petit Planet, Arknights: Endfield) with click-to-copy.
import { GAMES } from '../config/games.js';
import { defaultApiGateway } from '../services/api-gateway.js';

const card = document.getElementById('manual-codes-card');
const listEl = document.getElementById('manual-codes-list');
const usedWrap = document.getElementById('manual-codes-used-wrap');
const usedList = document.getElementById('manual-codes-used-list');
const usedCount = document.getElementById('manual-codes-used-count');
const updatedEl = document.getElementById('manual-codes-updated');
const tabsEl = document.getElementById('game-tabs');

const refreshedThisSession = new Set();
let currentKey = null;

function activeGameKey() {
  return tabsEl?.querySelector('.tab-btn.active')?.dataset.game || null;
}

function timeAgo(ms) {
  if (!ms) return '';
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}

async function markUsed(gameBiz, code, used) {
  const key = `redeemed_${gameBiz}`;
  const data = await chrome.storage.local.get(key);
  const current = data?.[key] || {};
  if (used) {
    current[code] = { r: 0, s: 0, t: Math.floor(Date.now() / 1000), manual: true };
  } else {
    delete current[code];
  }
  await chrome.storage.local.set({ [key]: current });
}

function renderItem(gameBiz, code, reward, firstSeen, used) {
  const li = document.createElement('li');
  li.className = 'manual-code-item';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'manual-code-btn';
  btn.title = used ? 'Copy again' : 'Copy and mark as used';
  const codeSpan = document.createElement('span');
  codeSpan.className = 'manual-code-text';
  codeSpan.textContent = code;
  const meta = document.createElement('span');
  meta.className = 'manual-code-meta';
  const isNew = firstSeen && Date.now() - firstSeen < 24 * 3600 * 1000;
  meta.textContent = [reward, isNew && !used ? `new · ${timeAgo(firstSeen)}` : ''].filter(Boolean).join(' — ');
  btn.append(codeSpan, meta);
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code);
      btn.classList.add('copied');
      codeSpan.textContent = `${code}  ✓ copied`;
    } catch {
      codeSpan.textContent = `${code}  (copy failed)`;
    }
    if (!used) {
      await markUsed(gameBiz, code, true);
    }
  });
  li.append(btn);
  if (used) {
    const undo = document.createElement('button');
    undo.type = 'button';
    undo.className = 'manual-code-undo';
    undo.textContent = '↺';
    undo.title = 'Mark as not used';
    undo.addEventListener('click', () => markUsed(gameBiz, code, false));
    li.append(undo);
  }
  return li;
}

async function render() {
  const gameKey = activeGameKey();
  currentKey = gameKey;
  const game = GAMES[gameKey];
  if (!game || game.redeemMode !== 'manual') {
    card.hidden = true;
    return;
  }
  card.hidden = false;
  const stateKey = `manual_codes_${game.gameBiz}`;
  const redeemedKey = `redeemed_${game.gameBiz}`;
  const activeKey = `active_codes_${game.gameBiz}`;
  const data = await chrome.storage.local.get([stateKey, redeemedKey, activeKey]);
  if (currentKey !== gameKey) return;
  const state = data?.[stateKey] || { firstSeen: {}, rewards: {} };
  const redeemed = data?.[redeemedKey] || {};
  const active = state.active || data?.[activeKey] || [];

  const fresh = active.filter(c => !redeemed[c]).sort((a, b) => (state.firstSeen[b] || 0) - (state.firstSeen[a] || 0));
  const used = active.filter(c => redeemed[c]);

  listEl.replaceChildren(...fresh.map(c => renderItem(game.gameBiz, c, state.rewards?.[c], state.firstSeen?.[c], false)));
  if (fresh.length === 0) {
    const li = document.createElement('li');
    li.className = 'manual-codes-empty';
    li.textContent = active.length ? 'All current codes are marked as used.' : 'Checking for codes…';
    listEl.append(li);
  }
  usedList.replaceChildren(...used.map(c => renderItem(game.gameBiz, c, state.rewards?.[c], state.firstSeen?.[c], true)));
  usedCount.textContent = String(used.length);
  usedWrap.hidden = used.length === 0;
  updatedEl.textContent = state.checkedAt ? `updated ${timeAgo(state.checkedAt)}` : '';

  // Refresh from the source when the list is older than 5 minutes.
  if (!refreshedThisSession.has(gameKey) && (!state.checkedAt || Date.now() - state.checkedAt > 5 * 60 * 1000)) {
    refreshedThisSession.add(gameKey);
    refreshFromSource(gameKey).catch(() => {
      updatedEl.textContent = 'could not reach code source';
    });
  }
}

async function refreshFromSource(gameKey) {
  const game = GAMES[gameKey];
  const details = await defaultApiGateway.fetchManualCodeDetails(game);
  const stateKey = `manual_codes_${game.gameBiz}`;
  const data = await chrome.storage.local.get(stateKey);
  const state = data?.[stateKey] || { firstSeen: {}, rewards: {} };
  const now = Date.now();
  for (const d of details) {
    if (!state.firstSeen[d.code]) state.firstSeen[d.code] = now;
    if (d.reward) state.rewards[d.code] = d.reward;
  }
  state.active = details.map(d => d.code);
  state.checkedAt = now;
  await chrome.storage.local.set({ [stateKey]: state, [`active_codes_${game.gameBiz}`]: state.active });
}

// Wake the background worker so its alarms and catch-up run.
// If the browser kept an outdated background worker (seen with --load-extension after
// a version bump), reload the extension once so the current code takes over.
(async () => {
  // getManifest() returns the manifest cached at load time; read the file on disk instead.
  let want = chrome.runtime.getManifest().version;
  try {
    want = (await (await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })).json()).version || want;
  } catch {
    // keep cached version
  }
  let got = null;
  try {
    got = (await chrome.runtime.sendMessage({ type: 'FORK_WAKE' }))?.forkVersion || null;
  } catch {
    got = null;
  }
  if (got === want) return;
  const { fork_reload_at: last = 0 } = await chrome.storage.local.get('fork_reload_at');
  if (Date.now() - last < 10 * 60 * 1000) return;
  await chrome.storage.local.set({ fork_reload_at: Date.now() });
  chrome.runtime.reload();
})();

if (card && tabsEl) {
  new MutationObserver(() => {
    if (activeGameKey() !== currentKey) render();
  }).observe(tabsEl, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (Object.keys(changes).some(k => /^(manual_codes_|redeemed_|active_codes_)/.test(k))) render();
  });
  render();
}
