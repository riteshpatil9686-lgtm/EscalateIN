import type { ActiveTabInfo, BgRequest, BgResponse, CaptureTabPayload } from '../types';

function sendToBackground<T>(request: BgRequest): Promise<BgResponse<T>> {
  return new Promise((resolve) => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
      resolve({
        ok: false,
        error: 'Chrome extension messaging is unavailable outside the Chrome Side Panel.',
      });
      return;
    }

    chrome.runtime.sendMessage(request, (response: BgResponse<T> | undefined) => {
      if (chrome.runtime.lastError) {
        resolve({
          ok: false,
          error: chrome.runtime.lastError.message || 'Background service worker did not respond.',
        });
        return;
      }
      if (!response) {
        resolve({ ok: false, error: 'Empty response from extension background worker.' });
        return;
      }
      resolve(response);
    });
  });
}

export function captureCurrentTab(): Promise<BgResponse<CaptureTabPayload>> {
  return sendToBackground<CaptureTabPayload>({ type: 'CAPTURE_TAB' });
}

export function getActiveTabInfo(): Promise<BgResponse<ActiveTabInfo>> {
  return sendToBackground<ActiveTabInfo>({ type: 'GET_ACTIVE_TAB_URL' });
}
