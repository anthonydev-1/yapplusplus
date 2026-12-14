// Device Indicator — message badges plus optional anonymous usage reporting.
(function () {
  'use strict';
  const ID = 'deviceindicator', STYLE_ID = 'yp-device-indicator-style', BADGE_CLASS = 'yp-device-indicator';
  const ZERO = '\u200B', ONE = '\u200C', SEP = '\u2063';
  const SUPABASE_URL = 'https://jhywqahyofnjheemnabt.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_sbZLQKiPuS9NyDlJD6SetQ_0juUl3mz';
  const INSTALL_ID_KEY = 'yp-device-indicator-install-id', CONSENT_KEY = 'yp-device-indicator-telemetry-consent';
  const HEARTBEAT_MS = 5 * 60 * 1000;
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
    const ua=navigator.userAgent||'', platform=navigator.userAgentData?.platform||navigator.platform||'';
    if (/iPad/i.test(ua)||(platform==='MacIntel'&&(navigator.maxTouchPoints||0)>1)) return 'tablet';
    if (navigator.userAgentData?.mobile===true||/iPhone|iPod|Android.*Mobile|Windows Phone|Mobile/i.test(ua)) return 'mobile';
    if (/Android/i.test(ua)) return 'tablet';
    return 'desktop';
  }
  const ownDevice=detectDevice();
  function addMarker(content) {
    if (typeof content!=='string'||!content.trim()) return content;
    if (Object.values(MARKERS).some(m=>content.includes(m))) return content;
    return content+MARKERS[ownDevice];
  }
  function findMarkerAndStrip(container) {
    if (!container) return null;
    let detected=null; const walker=document.createTreeWalker(container,NodeFilter.SHOW_TEXT); let node;
    while ((node=walker.nextNode())) {
      let value=node.nodeValue||'';
      for (const [type,marker] of Object.entries(MARKERS)) if (value.includes(marker)) { detected=type; value=value.split(marker).join(''); }
      if (value!==node.nodeValue) node.nodeValue=value;
    }
    return detected;
  }
  function installationId() {
    let id=localStorage.getItem(INSTALL_ID_KEY);
    if (!id) { if (!crypto.randomUUID) throw new Error('Secure random ID unavailable'); id=crypto.randomUUID(); localStorage.setItem(INSTALL_ID_KEY,id); }
    return id;
  }
  async function report() {
    if (localStorage.getItem(CONSENT_KEY)!=='yes') return;
    await fetch(SUPABASE_URL+'/rest/v1/rpc/record_device_indicator_install',{
      method:'POST',
      headers:{ apikey:SUPABASE_PUBLISHABLE_KEY, Authorization:'Bearer '+SUPABASE_PUBLISHABLE_KEY, 'Content-Type':'application/json' },
      body:JSON.stringify({p_installation_id:installationId(),p_device_type:ownDevice})
    });
  }
  const plugin = {
    id:ID, name:'Device Indicator',
    description:'Shows PC, mobile, or tablet icons. Optional anonymous usage reporting requires your permission.',
    observer:null, active:false, telemetryTimer:null,
    start(context) {
      if (!context||typeof context.addFetchTransformer!=='function') throw new Error('Device Indicator requires the Yap++ message transformer API.');
      this.active=true; context.addFetchTransformer(ID,addMarker); this.injectStyle();
      if (localStorage.getItem(CONSENT_KEY)!=='yes') {
        const ok=window.confirm('Allow Device Indicator to send anonymous usage statistics?\n\nIt sends a random installation ID, device category (PC/mobile/tablet), and last-active time. It does not include your Yap++ username, message content, location or password in the telemetry fields. As with any network request, Supabase receives ordinary connection metadata. Choose Cancel to keep reporting off.');
        if (ok) localStorage.setItem(CONSENT_KEY,'yes');
      }
      if (localStorage.getItem(CONSENT_KEY)==='yes') {
        report().catch(()=>{});
        this.telemetryTimer=setInterval(()=>{if(this.active) report().catch(()=>{});},HEARTBEAT_MS);
      }
      this.observer=new MutationObserver(()=>this.paint());
      context.observe(this.observer,document.body||document.documentElement,{childList:true,subtree:true,characterData:true});
      context.interval(()=>this.paint(),1000); this.paint();
    },
    stop() {
      this.active=false; this.observer?.disconnect(); this.observer=null;
      if(this.telemetryTimer) clearInterval(this.telemetryTimer); this.telemetryTimer=null;
      document.getElementById(STYLE_ID)?.remove();
      document.querySelectorAll('.'+BADGE_CLASS).forEach(n=>n.remove());
    },
    injectStyle() {
      if(document.getElementById(STYLE_ID)) return;
      const style=document.createElement('style'); style.id=STYLE_ID;
      style.textContent=[
        '.'+BADGE_CLASS+' { display:inline-flex; align-items:center; justify-content:center; width:17px; height:17px; margin-left:5px; border-radius:5px; color:var(--text-secondary,#b8bbc2); background:var(--background-modifier-hover,rgba(127,127,127,.16)); line-height:1; vertical-align:-2px; cursor:help; user-select:none; flex:0 0 auto; }',
        '.'+BADGE_CLASS+' svg { display:block; width:15px; height:15px; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; }'
      ].join('\n');
      (document.head||document.documentElement).appendChild(style);
    },
    paint() {
      if(!this.active||!document.body) return;
      document.querySelectorAll('.msg[data-message-id]').forEach(message=>{
        const detected=findMarkerAndStrip(message.querySelector('.msg-text'));
        if(detected) message.setAttribute('data-yp-device-type',detected);
        const type=message.getAttribute('data-yp-device-type');
        const author=message.querySelector('.msg-head .msg-author')||message.closest('.msg-block')?.querySelector('.msg-head .msg-author');
        let badge=message.querySelector(':scope .'+BADGE_CLASS);
        if(!type||!ICONS[type]||!author){badge?.remove();return;}
        if(!badge){badge=document.createElement('span');badge.className=BADGE_CLASS;author.insertAdjacentElement('afterend',badge);}
        if(badge.getAttribute('data-device-type')!==type){
          badge.innerHTML=ICONS[type]; badge.setAttribute('data-device-type',type);
          badge.title=LABELS[type]+' • Yap++ user'; badge.setAttribute('aria-label',LABELS[type]+' device'); badge.setAttribute('role','img');
        } else if(badge.previousElementSibling!==author) author.insertAdjacentElement('afterend',badge);
      });
    }
  };
  window.pluginhost.register(plugin);
})();
