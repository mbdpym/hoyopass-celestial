import { defaultStateStore, needsPolicyReview } from './state-store.js';

/**
 * ツールバーアイコンの注意バッジ（同意・ポリシー確認オレンジ "!" > 未ログイン赤 "!"）を同期する。
 */
export async function syncActionBadge(store = defaultStateStore) {
  try {
    if (typeof chrome === 'undefined' || !chrome.action?.setBadgeText) return;
    const settings = await store.getSettings();
    if (!settings.optInAccepted) {
      await chrome.action.setBadgeText({ text: '' });
      return;
    }

    const needsReview = !settings.analyticsConsentReviewed || needsPolicyReview(settings);
    if (needsReview) {
      await chrome.action.setBadgeText({ text: '!' });
      if (chrome.action.setBadgeBackgroundColor) {
        await chrome.action.setBadgeBackgroundColor({ color: '#f59e0b' });
      }
      return;
    }

    const authAlert = await store.getAuthAlertState();
    const hasActiveAuthAlert = Boolean(
      (settings.autoRedeemEnabled && authAlert?.REDEEM?.active) ||
      (settings.autoSignEnabled && authAlert?.SIGN?.active)
    );
    if (hasActiveAuthAlert) {
      await chrome.action.setBadgeText({ text: '!' });
      if (chrome.action.setBadgeBackgroundColor) {
        await chrome.action.setBadgeBackgroundColor({ color: '#ef4444' });
      }
      return;
    }

    await chrome.action.setBadgeText({ text: '' });
  } catch {
    // ignore
  }
}
