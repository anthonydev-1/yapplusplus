// Device Indicator — local preview for Yap++
// Detects this device category and marks only the current user's own messages.
// Cross-user device visibility requires a supported shared presence/device field.
// This plugin does not transmit device data or fingerprint users.

(function () {
  const ID = 'deviceindicator';
  const STORAGE_KEY = 'yapplus.deviceindicator.enabled';
  const STYLE_ID = 'yp-device-indicator-style';
  const BADGE_CLASS = 'yp-device-indicator';
  const ICONS = {
    tablet: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="2" width="18" height="20" rx="2.5"/><circle cx="12" cy="18" r="0.8" fill="currentColor" stroke="none"/></svg>',
    mobile: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="1.5" width="12" height="21" rx="3"/><circle cx="12" cy="18.5" r="0.8" fill="currentColor" stroke="none"/></svg>',
    desktop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="1.8"/><path d="M8 21h8M12 17v4"/></svg>'
  };

  function detectDevice() {
    const ua = navigator.userAgent || '';
    const platform = navigator.userAgentData?.platform || navigator.platform || '';
    const touchPoints = navigator.maxTouchPoints || 0;
    if (/iPad/i.test(ua) || (platform === 'MacIntel' && touchPoints > 1)) {
      return { type: 'tablet', label: 'Tablet', svg: ICONS.tablet };
    }
    if (navigator.userAgentData?.mobile === true ||
        /iPhone|iPod|Android.*Mobile|Windows Phone|Mobile/i.test(ua)) {
      return { type: 'mobile', label: 'Mobile', svg: ICONS.mobile };
    }
    if (/Android/i.test(ua)) return { type: 'tablet', label: 'Tablet', svg: ICONS.tablet };
    return { type: 'desktop', label: 'PC', svg: ICONS.desktop };
  }

  const device = detectDevice();
  const plugin = {
    id: ID,
    name: 'Device Indicator',
    description: 'Shows a PC, mobile, or tablet icon on your own messages. Configure it in plugin settings.',
    observer: null,
    enabled: localStorage.getItem(STORAGE_KEY) !== '0',
    active: false,

    start(context) {
      this.active = true;
      this.enabled = localStorage.getItem(STORAGE_KEY) !== '0';
      this.injectStyle();
      this.observer = new MutationObserver(() => this.paint());
      context.observe(this.observer, document.body, {
        childList: true, subtree: true, attributes: true, attributeFilter: ['src']
      });
      // Fallback for virtualized chat updates and avatars populated after render.
      context.interval(() => this.paint(), 1200);
      this.paint();
    },

    stop() {
      this.active = false;
      this.observer?.disconnect();
      this.observer = null;
      document.getElementById(STYLE_ID)?.remove();
      document.querySelectorAll('.' + BADGE_CLASS).forEach((node) => node.remove());
    },

    setDisplayEnabled(enabled) {
      this.enabled = Boolean(enabled);
      try {
        localStorage.setItem(STORAGE_KEY, this.enabled ? '1' : '0');
      } catch (error) {
        console.warn('[Device Indicator] Could not save display preference.', error);
      }
      this.paint();
    },

    injectStyle() {
      if (document.getElementById(STYLE_ID)) return;
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = [
        '.' + BADGE_CLASS + ' { display:inline-flex; align-items:center; justify-content:center; width:17px; height:17px; margin-left:5px; border-radius:5px; color:var(--text-secondary,#b8bbc2); background:var(--background-modifier-hover,rgba(127,127,127,.16)); line-height:1; vertical-align:-2px; cursor:help; user-select:none; }',
        '.' + BADGE_CLASS + ' svg { display:block; width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }'
      ].join('\n');
      (document.head || document.documentElement).appendChild(style);
    },

    isOwnMessage(message) {
      const ownId = String(window.userid || '').toLowerCase();
      if (!ownId) return false;
      const avatar = message.querySelector('.msg-gutter img, img[src*="/avatars/"]');
      const match = avatar?.getAttribute('src')?.match(/\/avatars\/([0-9a-f-]{8,})\//i);
      return Boolean(match && match[1].toLowerCase() === ownId);
    },

    paint() {
      if (!this.active || !document.body) return;
      document.querySelectorAll('.msg[data-message-id]').forEach((message) => {
        const author = message.querySelector('.msg-head .msg-author');
        const existing = message.querySelector(':scope .' + BADGE_CLASS);
        if (!this.enabled || !author || !this.isOwnMessage(message)) {
          existing?.remove();
          return;
        }
        if (existing && existing.previousElementSibling === author) return;
        existing?.remove();
        const badge = document.createElement('span');
        badge.className = BADGE_CLASS;
        badge.innerHTML = device.svg;
        badge.title = device.label + ' (detected on this device)';
        badge.setAttribute('aria-label', device.label);
        author.insertAdjacentElement('afterend', badge);
      });
    }
  };

  if (window.PluginHost?.register) window.PluginHost.register(plugin);
  else console.error('[Device Indicator] Yap++ PluginHost is unavailable.');
})();
