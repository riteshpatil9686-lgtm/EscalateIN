import type { ActiveTabInfo, BgRequest, BgResponse, CaptureTabPayload } from '../types';

function configureSidePanel(): void {
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel
      .setPanelBehavior({ openPanelOnActionClick: true })
      .catch((err) => {
        console.error('[EscalateIN] Failed to set sidePanel behavior:', err);
      });
  }
}

configureSidePanel();

chrome.runtime.onInstalled.addListener(() => {
  configureSidePanel();
});

chrome.runtime.onStartup.addListener(() => {
  configureSidePanel();
});

async function getActiveTab(): Promise<chrome.tabs.Tab | null> {
  const [focusedTab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true,
  });
  if (focusedTab) {
    return focusedTab;
  }
  const [currentTab] = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });
  return currentTab ?? null;
}

function isRestrictedUrl(url: string): boolean {
  return (
    url.startsWith('chrome://') ||
    url.startsWith('chrome-extension://') ||
    url.startsWith('edge://') ||
    url.startsWith('about:') ||
    url.startsWith('chrome-search://') ||
    url.startsWith('https://chrome.google.com/webstore') ||
    url.startsWith('https://chromewebstore.google.com')
  );
}

async function handleCaptureTab(): Promise<BgResponse<CaptureTabPayload>> {
  try {
    const tab = await getActiveTab();
    if (!tab || tab.windowId === undefined) {
      return { ok: false, error: 'No active browser tab found. Click on a webpage tab and try again.' };
    }

    const url = tab.url ?? '';
    const title = tab.title ?? 'Untitled Page';

    if (!url || isRestrictedUrl(url)) {
      return {
        ok: false,
        error: 'Chrome blocks screenshots on browser internal pages (like chrome:// or Web Store). Switch to a normal website tab and try again.',
      };
    }

    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
      format: 'png',
    });

    if (!dataUrl) {
      return { ok: false, error: 'Could not capture the visible tab. Please try again.' };
    }

    return {
      ok: true,
      data: {
        dataUrl,
        url,
        title,
        capturedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: `Tab capture failed: ${message}`,
    };
  }
}

async function handleGetActiveTabUrl(): Promise<BgResponse<ActiveTabInfo>> {
  try {
    const tab = await getActiveTab();
    if (!tab) {
      return { ok: false, error: 'No active tab detected.' };
    }
    return {
      ok: true,
      data: {
        url: tab.url ?? '',
        title: tab.title ?? '',
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: message };
  }
}

chrome.runtime.onMessage.addListener(
  (
    message: BgRequest,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: BgResponse) => void
  ): boolean => {
    if (!message || typeof message !== 'object' || !('type' in message)) {
      return false;
    }

    if (message.type === 'CAPTURE_TAB') {
      handleCaptureTab().then(sendResponse);
      return true;
    }

    if (message.type === 'GET_ACTIVE_TAB_URL') {
      handleGetActiveTabUrl().then(sendResponse);
      return true;
    }

    return false;
  }
);
