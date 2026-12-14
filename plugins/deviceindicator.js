// Device Indicator — shared device badges for Yap++ users.
// Device category is shared as an invisible message marker. No device IDs,
// fingerprints, location, external services, or database access are used.

(function () {
  'use strict';

  const ID = 'deviceindicator';
  const STYLE_ID = 'yp-device-indicator-style';
  const BADGE_CLASS = 'yp-device-indicator';
  const ZERO = '\u200B';
  const ONE = '\u200C';
  const SEP = '\u2063';

  // Distinct zero-width markers embedded in messages sent while this plugin is enabled.
  const MARKERS = {
    desktop: SEP + ZERO + ZERO + ZERO + ZERO + ZERO + ZERO + ZERO + ZERO + ZERO + ONE + SEP,
    mobile: SEP + ZERO + ZERO + ZERO + ZERO + ZERO + ZERO + ZERO + ZERO + ONE + ZERO + SEP,
    tablet: SEP + ZERO + ZERO + ZERO + ZERO + ZERO + ZERO + ZERO + ZERO + ONE + ONE + SEP
  };

  const ICONS = {
    tablet: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="2" width="18" height="20" rx="2.5"/><circle cx="12" cy="18" r="0.8" fill="currentColor" stroke="none"/></svg>',
    mobile: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="1.5" width="12" height="21" rx="3"/><circle cx="12" cy="18.5" r="0.8" fill="currentColor" stroke="none"/></svg>',
    desktop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="1.8"/><path d="M8 21h8M12 17v4"/></svg>'
  };

  const LABELS = { desktop: 'PC', mobile: 'Mobile', tablet: 'Tablet' };

  function detectDevice() {
    const ua = navigator.userAgent || '';
    const platform = navigator.userAgentData?.platform || navigator.platform || '';
    const touchPoints = navigator.maxTouchPoints || 0;

    if (/iPad/i.test(ua) || (platform === 'MacIntel' && touchPoints > 1)) {
      return 'tablet';
    }
    if (navigator.userAgentData?.mobile === true ||
        /iPhone|iPod|Android.*Mobile|Windows Phone|Mobile/i.test(ua)) {
      return 'mobile';
    }
    if (/Android/i.test(ua)) return 'tablet';
    return 'desktop';
  }

  const ownDevice = detectDevice();

  function addMarker(content) {
    if (typeof content !== 'string' || !content.trim()) return content;
    if (Object.values(MARKERS).some(marker => content.includes(marker))) return content;
    return content + MARKERS[ownDevice];
  }

  function findMarkerAndStrip(container) {
    if (!container) return null;
    let detected = null;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let node;

    while ((node = walker.nextNode())) {
      let value = node.nodeValue || '';
      for (const [type, marker] of Object.entries(MARKERS)) {
        if (value.includes(marker)) {
          detected = type;
          value = value.split(marker).join('');
        }
      }
      if (value !== node.nodeValue) node.nodeValue = value;
    }

    return detected;
  }

  const plugin = {
    id: ID,
    name: 'Device Indicator',
    description: 'Shows PC, mobile, or tablet icons for Yap++ users. Shares only your device category in messages while enabled.',

    observer: null,
    active: false,

    start(context) {
      if (!context || typeof context.addFetchTransformer !== 'function') {
        throw new Error('Device Indicator requires the Yap++ message transformer API.');
      }

      this.active = true;
      context.addFetchTransformer(ID, addMarker);
      this.injectStyle();

      this.observer = new MutationObserver(() => this.paint());
      context.observe(this.observer, document.body || document.documentElement, {
        childList: true,
        subtree: true,
        characterData: true
      });

      context.interval(() => this.paint(), 1000);
      this.paint();
    },

    stop() {
      this.active = false;
      this.observer?.disconnect();
      this.observer = null;
      document.getElementById(STYLE_ID)?.remove();
      document.querySelectorAll('.' + BADGE_CLASS).forEach(node => node.remove());
    },

    injectStyle() {
      if (document.getElementById(STYLE_ID)) return;
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = [
        '.' + BADGE_CLASS + ' { display:inline-flex; align-items:center; justify-content:center; width:17px; height:17px; margin-left:5px; border-radius:5px; color:var(--text-secondary,#b8bbc2); background:var(--background-modifier-hover,rgba(127,127,127,.16)); line-height:1; vertical-align:-2px; cursor:help; user-select:none; flex:0 0 auto; }',
        '.' + BADGE_CLASS + ' svg { display:block; width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }'
      ].join('\n');
      (document.head || document.documentElement).appendChild(style);
    },

    paint() {
      if (!this.active || !document.body) return;

      document.querySelectorAll('.msg[data-message-id]').forEach(message => {
        const text = message.querySelector('.msg-text');
        const detected = findMarkerAndStrip(text);
        if (detected) message.setAttribute('data-yp-device-type', detected);

        const type = message.getAttribute('data-yp-device-type');
        const author = message.querySelector('.msg-head .msg-author') ||
          message.closest('.msg-block')?.querySelector('.msg-head .msg-author');
        let badge = message.querySelector(':scope .' + BADGE_CLASS);

        if (!type || !ICONS[type] || !author) {
          badge?.remove();
          return;
        }

        if (!badge) {
          badge = document.createElement('span');
          badge.className = BADGE_CLASS;
          author.insertAdjacentElement('afterend', badge);
        }

        if (badge.getAttribute('data-device-type') !== type) {
          badge.innerHTML = ICONS[type];
          badge.setAttribute('data-device-type', type);
          badge.title = LABELS[type] + ' • Yap++ user';
          badge.setAttribute('aria-label', LABELS[type] + ' device');
          badge.setAttribute('role', 'img');
        } else if (badge.previousElementSibling !== author) {
          author.insertAdjacentElement('afterend', badge);
        }
      });
    }
  };

  if (window.PluginHost?.register) window.PluginHost.register(plugin);
  else console.error('[Device Indicator] Yap++ PluginHost is unavailable.');
})();
