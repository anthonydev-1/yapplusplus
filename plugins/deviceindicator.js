// Device Indicator — local preview for Yap++
// Detects this device category and marks only the current user's own messages.
// Cross-user device visibility requires a supported shared presence field/service;
// this plugin deliberately does not transmit device data or fingerprint users.

(function () {
  const ID = 'deviceindicator';
  const STORAGE_KEY = 'yapplus.deviceindicator.enabled';
  const STYLE_ID = 'yp-device-indicator-style';
  const BADGE_CLASS = 'yp-device-indicator';

  function detectDevice() {
    const ua = navigator.userAgent || '';
    const platform = navigator.userAgentData?.platform || navigator.platform || '';
    const touchPoints = navigator.maxTouchPoints || 0;

    // iPadOS may identify itself as a Mac while exposing touch input.
    const isIPad = /iPad/i.test(ua) || (platform === 'MacIntel' && touchPoints > 1);
    if (isIPad) return { type: 'tablet', label: 'Tablet', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="2" width="18" height="20" rx="2.5"/><circle cx="12" cy="18" r="0.8" fill="currentColor" stroke="none"/></svg>' };

    if (navigator.userAgentData?.mobile === true) {
      return { type: 'mobile', label: 'Mobile', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="1.5" width="12" height="21" rx="3"/><circle cx="12" cy="18.5" r="0.8" fill="currentColor" stroke="none"/></svg>' };
    }

    if (/Android/i.test(ua) && !/Mobile/i.test(ua)) {
      return { type: 'tablet', label: 'Tablet', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="2" width="18" height="20" rx="2.5"/><circle cx="12" cy="18" r="0.8" fill="currentColor" stroke="none"/></svg>' };
    }

    if (/iPhone|iPod|Android.*Mobile|Windows Phone|Mobile/i.test(ua)) {
      return { type: 'mobile', icon: '▯', label: 'Mobile' };
    }

    return { type: 'desktop', label: 'PC', svg: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="1.8"/><path d="M8 21h8M12 17v4"/></svg>' };
  }

  const device = detectDevice();

  const plugin = {
    id: ID,
    name: 'Device Indicator',
    description: 'Shows a PC, mobile, or tablet icon on your own messages. Local preview only.',
    observer: null,
    style: null,
    toolbar: null,
    enabled: true,

    start(context) {
      this.enabled = localStorage.getItem(STORAGE_KEY) !== '0';
      this.injectStyle();
      this.addControl();
      this.observer = new MutationObserver(() => this.paint());
      context.observe(this.observer, document.body, { childList: true, subtree: true });
      this.paint();
    },

    stop() {
      this.observer?.disconnect();
      this.observer = null;
      document.getElementById(STYLE_ID)?.remove();
      document.querySelectorAll('.' + BADGE_CLASS).forEach((node) => node.remove());
      this.toolbar?.remove();
      this.toolbar = null;
    },

    injectStyle() {
      if (document.getElementById(STYLE_ID)) return;
      this.style = document.createElement('style');
      this.style.id = STYLE_ID;
      this.style.textContent = `
        .${BADGE_CLASS} {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 17px;
          height: 17px;
          margin-left: 5px;
          border-radius: 5px;
          color: var(--text-secondary, #b8bbc2);
          background: var(--background-modifier-hover, rgba(127,127,127,.16));
          font-size: 13px;
          line-height: 1;
          vertical-align: -2px;
          cursor: help;
          user-select: none;\n        }\n        .yp-device-indicator svg {\n          width: 17px;\n          height: 17px;\n          fill: none;\n          stroke: currentColor;\n          stroke-width: 2;\n          stroke-linecap: round;\n          stroke-linejoin: round;
        }
        .yp-device-indicator-control {
          position: fixed;
          right: 14px;
          bottom: 14px;
          z-index: 999999;
          border: 1px solid rgba(127,127,127,.35);
          border-radius: 8px;
          padding: 7px 10px;
          background: var(--background-primary, #24252b);
          color: var(--text-primary, #fff);
          font: 12px sans-serif;
          cursor: pointer;
        }
      `;
      (document.head || document.documentElement).appendChild(this.style);
    },

    addControl() {
      if (this.toolbar || !document.body) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'yp-device-indicator-control';
      button.addEventListener('click', () => {
        this.enabled = !this.enabled;
        localStorage.setItem(STORAGE_KEY, this.enabled ? '1' : '0');
        button.textContent = this.enabled
          ? 'Device icon: on (' + device.label + ')'
          : 'Device icon: off';
        this.paint();
      });
      button.textContent = this.enabled
        ? 'Device icon: on (' + device.label + ')'
        : 'Device icon: off';
      document.body.appendChild(button);
      this.toolbar = button;
    },

    isOwnMessage(message) {
      const ownId = String(window.userid || '').toLowerCase();
      if (!ownId) return false;

      const avatar = message.querySelector('.msg-gutter img, img[src*="/avatars/"]');
      const match = avatar?.src.match(/\/avatars\/([0-9a-f-]{8,})\//i);
      return !!match && match[1].toLowerCase() === ownId;
    },

    paint() {
      if (!document.body) return;
      if (this.toolbar && this.toolbar.isConnected) {
        this.toolbar.textContent = this.enabled
          ? 'Device icon: on (' + device.label + ')'
          : 'Device icon: off';
      }

      document.querySelectorAll('.msg[data-message-id]').forEach((message) => {
        const author = message.querySelector('.msg-head .msg-author');
        const existing = message.querySelector(':scope .' + BADGE_CLASS);

        if (!this.enabled || !author || !this.isOwnMessage(message)) {
          existing?.remove();
          return;
        }

        if (existing) return;
        const badge = document.createElement('span');
        badge.className = BADGE_CLASS;
        badge.innerHTML = device.svg;
        badge.title = device.label + ' (detected on this device)';
        badge.setAttribute('aria-label', device.label);
        author.insertAdjacentElement('afterend', badge);
      });
    }
  };

  if (window.PluginHost?.register) {
    window.PluginHost.register(plugin);
  } else {
    console.error('[Device Indicator] Yap++ PluginHost is unavailable.');
  }
})();
