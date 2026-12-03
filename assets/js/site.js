/* The Wilson Centre: site script
   Edit the SETTINGS block only. Everything else reads from it. */
(function () {
  'use strict';

  var SETTINGS = {
    // Google Analytics 4 measurement ID, e.g. 'G-ABC123XYZ9'. Leave empty to disable analytics.
    GA_ID: '',

    // Google Tag Manager containers (site tag, Google Ads). Load only after the visitor allows Marketing.
    GTM_IDS: ['GTM-P9QMC7WJ', 'GTM-5XNGHMRT'],
    // GA4 (G-PZW8MD6WKR) already runs inside GTM-P9QMC7WJ, so GA_ID stays empty here to avoid double-counting.
    // Site events reach GA4 through the dataLayer (see track() below).

    // Microsoft Clarity project ID (clarity.microsoft.com > Settings > Overview). Loads only after Marketing is allowed.
    CLARITY_ID: 'zjvsen3jbd',

    // Meta Pixel ID. Loads only after the visitor allows Marketing.
    META_PIXEL_ID: '1601744497840545',

    // LinkedIn Insight Tag partner ID. Loads only after the visitor allows Marketing.
    // Google Ads config runs inside GTM-5XNGHMRT. The "Wilson Centre - Registration" conversion is sent from the
    // thank-you block below (the container has no tag for it).
    GOOGLE_ADS_ID: 'AW-18565483346',
    GOOGLE_ADS_CONVERSION: 'AW-18565483346/kXvuCM2jlbUdENKW25RF',

    LINKEDIN_PARTNER_ID: '9396482',
    LINKEDIN_CONVERSION_ID: 32036778,   // fires once, on a real form submit
    // Optional extra LinkedIn conversions: create each in Campaign Manager > Conversions, then paste its ID here.
    LINKEDIN_EVENT_IDS: { form_start: 0, click_to_call: 0, file_download: 0 },
    // Meta: site event name -> [method, Meta event name]. Lead is sent separately on the thank-you page.
    META_EVENTS: {
      click_to_call: ['track', 'Contact'], click_email: ['track', 'Contact'],
      form_start: ['trackCustom', 'FormStart'], cta_click: ['trackCustom', 'RegisterCTAClick'],
      file_download: ['trackCustom', 'BrochureDownload']
    },

    // Registrations are emailed to the sales inbox through FormSubmit (formsubmit.co).
    // The FIRST submission sends an "Activate Form" email to this inbox. Click it once and every
    // registration after that is delivered. After activating, you can swap the address in this URL
    // for the random alias FormSubmit gives you.
    FORM_ENDPOINT: 'https://formsubmit.co/ajax/sales@elitedevelopments.com',

    SALES_EMAIL: 'sales@elitedevelopments.com',
    SALES_PHONE: '1.844.484.4184',
    THANK_YOU: '/thank-you/',
    CONSENT_VERSION: 'wc-2026-11',
    COOKIE_DAYS: 90
  };

  var doc = document;

  /* ---------- privacy choices ----------
     Light opt-out (owner decision, Nov 2026): Analytics and Marketing are ON by default for a visitor with no
     choice, shown as a small first-visit bar (Decline / OK). Exceptions that stay OFF: Global Privacy Control,
     Do Not Track, a saved Decline, and French-language browsers (those stay off until the visitor clicks OK).
     The choice is stored in this browser and can be changed any time from "Cookie settings" in the footer. */
  var CONSENT_KEY = 'wc_consent_v2';
  var AC_ACCOUNT = '802575841';
  var AC_SCRIPT = 'https://diffuser-cdn.app-us1.com/diffuser/diffuser.js';

  function readConsent() {
    try {
      var v = JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null');
      return v && typeof v === 'object' ? v : null;
    } catch (e) { return null; }
  }
  function writeConsent(analytics, marketing, implied) {
    try {
      var rec = { analytics: !!analytics, marketing: !!marketing, v: SETTINGS.CONSENT_VERSION, t: Date.now() };
      if (implied) rec.implied = true;
      localStorage.setItem(CONSENT_KEY, JSON.stringify(rec));
    } catch (e) {}
  }
  function frenchBrowser() { return /^fr/i.test(navigator.language || ''); }
  function optedOut() { return navigator.globalPrivacyControl === true || navigator.doNotTrack === '1'; }
  // What is allowed right now. A saved Decline (both off) is honoured from any version. A current-version choice
  // is honoured as saved. With no record, or an older acceptance, tracking is on unless this is a French browser.
  function effectiveConsent(stored) {
    if (optedOut()) return null;
    if (stored && !stored.analytics && !stored.marketing) return null;
    if (stored && stored.v === SETTINGS.CONSENT_VERSION) return stored;
    if (frenchBrowser()) return null;
    return { analytics: !!SETTINGS.GA_ID, marketing: true };
  }

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  var analyticsOn = false, marketingOn = false, gtmOn = false, metaOn = false, liOn = false, adsOn = false, clarityOn = false;

  // events are only sent once analytics is allowed, so nothing queued before consent is replayed later
  // Events go to GTM (which forwards them to GA4 and Google Ads) once Marketing is allowed, to gtag when a
  // direct GA_ID is set, and to Microsoft Clarity as custom events.
  function track(name, params) {
    params = params || {};
    if (SETTINGS.GA_ID && analyticsOn) window.gtag('event', name, params);
    if (gtmOn) {
      var o = { event: name };
      Object.keys(params).forEach(function (k) { o[k] = params[k]; });
      window.dataLayer.push(o);
    }
    if (clarityOn && window.clarity) window.clarity('event', name);
    var me = SETTINGS.META_EVENTS[name];
    if (metaOn && window.fbq && me) window.fbq(me[0], me[1]);
    var li = SETTINGS.LINKEDIN_EVENT_IDS[name];
    if (liOn && window.lintrk && li) window.lintrk('track', { conversion_id: li });
  }

  function loadAnalytics() {
    if (analyticsOn || !SETTINGS.GA_ID) return;
    analyticsOn = true;
    window.gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted'
    });
    window.gtag('js', new Date());
    window.gtag('config', SETTINGS.GA_ID, { anonymize_ip: true });
    var s = doc.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(SETTINGS.GA_ID);
    doc.head.appendChild(s);
  }

  function loadMeta() {
    if (metaOn || !SETTINGS.META_PIXEL_ID) return;
    metaOn = true;
    (function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = true; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    })(window, doc, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', SETTINGS.META_PIXEL_ID);
    window.fbq('track', 'PageView');
  }

  function loadLinkedIn() {
    if (liOn || !SETTINGS.LINKEDIN_PARTNER_ID) return;
    liOn = true;
    window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
    window._linkedin_data_partner_ids.push(SETTINGS.LINKEDIN_PARTNER_ID);
    (function (l) {
      if (!l) { window.lintrk = function (a, b) { window.lintrk.q.push([a, b]); }; window.lintrk.q = []; }
      var s = doc.getElementsByTagName('script')[0];
      var b = doc.createElement('script');
      b.type = 'text/javascript'; b.async = true;
      b.src = 'https://snap.licdn.com/li.lms-analytics/insight.min.js';
      s.parentNode.insertBefore(b, s);
    })(window.lintrk);
  }

  var googleConsentSet = false;
  function grantGoogleConsent() {
    if (googleConsentSet) return;
    googleConsentSet = true;
    window.gtag('consent', 'default', {
      ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted'
    });
  }

  function loadGoogleAds() {
    if (adsOn || !SETTINGS.GOOGLE_ADS_ID) return;
    adsOn = true;
    grantGoogleConsent();
    window.gtag('js', new Date());
    window.gtag('config', SETTINGS.GOOGLE_ADS_ID);
    var s = doc.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(SETTINGS.GOOGLE_ADS_ID);
    doc.head.appendChild(s);
  }

  function loadGTM() {
    if (gtmOn || !SETTINGS.GTM_IDS.length) return;
    gtmOn = true;
    grantGoogleConsent();
    SETTINGS.GTM_IDS.forEach(function (id) {
      window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      var s = doc.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(id);
      doc.head.appendChild(s);
    });
  }

  function loadClarity() {
    if (clarityOn || !SETTINGS.CLARITY_ID) return;
    clarityOn = true;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, doc, 'clarity', 'script', SETTINGS.CLARITY_ID);
  }

  function loadMarketing() {
    if (marketingOn) return;
    marketingOn = true;
    (function (e, t, o, n, p, r, i) {
      e.visitorGlobalObjectAlias = n;
      e[e.visitorGlobalObjectAlias] = e[e.visitorGlobalObjectAlias] || function () {
        (e[e.visitorGlobalObjectAlias].q = e[e.visitorGlobalObjectAlias].q || []).push(arguments);
      };
      e[e.visitorGlobalObjectAlias].l = (new Date()).getTime();
      r = t.createElement('script'); r.src = o; r.async = true;
      i = t.getElementsByTagName('script')[0]; i.parentNode.insertBefore(r, i);
    })(window, doc, AC_SCRIPT, 'vgo');
    window.vgo('setAccount', AC_ACCOUNT);
    window.vgo('setTrackByDefault', true);
    window.vgo('process');
  }

  function applyConsent(c) {
    if (!c || optedOut()) return;
    if (c.analytics) loadAnalytics();
    if (c.marketing) { loadMarketing(); loadGTM(); loadMeta(); loadLinkedIn(); loadClarity(); }
  }

  (function initConsentPanel() {
    var panel = doc.getElementById('consent');
    var stored = readConsent();
    applyConsent(effectiveConsent(stored));
    if (!panel) return;

    var cbA = doc.getElementById('consent-analytics');
    var cbM = doc.getElementById('consent-marketing');
    var gaRow = panel.querySelector('[data-consent-ga]');
    if (SETTINGS.GA_ID && gaRow) gaRow.hidden = false;
    var hasGA = !!SETTINGS.GA_ID;

    function show(focus) {
      var c = effectiveConsent(readConsent()) || {};
      cbA.checked = !!c.analytics;
      cbM.checked = !!c.marketing;
      removeBar();
      panel.hidden = false;
      if (focus) (hasGA ? cbA : cbM).focus();
    }
    function save(analytics, marketing) {
      var before = readConsent() || {};
      var withdrew = (before.analytics && !analytics) || (before.marketing && !marketing) ||
        (analyticsOn && !analytics) || (marketingOn && !marketing);
      writeConsent(analytics, marketing);
      panel.hidden = true;
      removeBar();
      if (withdrew) { location.reload(); return; }   // stops anything already running on this page
      applyConsent({ analytics: analytics, marketing: marketing });
    }

    var bar = null, barTimer = null;
    function removeBar() {
      clearTimeout(barTimer);
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar);
      bar = null;
    }
    function showBar() {
      var css = doc.createElement('style');
      css.textContent = '.consent-bar{position:fixed;left:16px;bottom:16px;z-index:60;max-width:420px;display:flex;flex-wrap:wrap;align-items:center;gap:0 10px;background:var(--white,#fff);color:var(--ink-2,#333);border:1px solid var(--rule,#ddd);border-radius:6px;padding:4px 6px 4px 12px;font-size:.85rem;line-height:1.35;box-shadow:0 4px 14px rgba(0,0,0,.16)}' +
        '.consent-bar a{color:inherit;text-decoration:underline}' +
        '.consent-bar button{background:none;border:0;padding:0 8px;min-height:44px;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}' +
        '.consent-bar button[data-bar="accept"]{font-weight:600}' +
        '@media(max-width:700px){.consent-bar{left:8px;right:8px;bottom:84px;max-width:none}}';
      doc.head.appendChild(css);
      bar = doc.createElement('div');
      bar.className = 'consent-bar';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Cookie notice');
      bar.innerHTML = '<span>We use cookies to measure visits and ads. <a href="/privacy/">Learn more</a></span>' +
        '<span><button type="button" data-bar="reject">Decline</button><button type="button" data-bar="accept">OK</button></span>';
      bar.addEventListener('click', function (e) {
        var b = e.target && e.target.getAttribute && e.target.getAttribute('data-bar');
        if (b === 'reject') save(false, false);
        else if (b === 'accept') save(hasGA, true);
      });
      doc.body.appendChild(bar);
      // No click within 8 seconds: remember implied consent so the bar does not come back on every page.
      if (!frenchBrowser() && !optedOut()) {
        barTimer = setTimeout(function () {
          if (!bar || readConsent()) return;
          writeConsent(hasGA, true, true);
          removeBar();
        }, 8000);
      }
    }

    if (!stored && !optedOut()) showBar();

    panel.addEventListener('click', function (e) {
      var choice = e.target && e.target.getAttribute && e.target.getAttribute('data-consent');
      if (!choice) return;
      if (choice === 'accept') save(hasGA, true);
      else if (choice === 'reject') save(false, false);
      else save(hasGA && cbA.checked, cbM.checked);
    });
    doc.addEventListener('click', function (e) {
      var t = e.target && e.target.closest && e.target.closest('[data-open-consent]');
      if (t) show(true);
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden && readConsent()) panel.hidden = true;
    });
  })();

  /* looping video: muted, with a visible pause control, plays only while on screen, never autoplays for reduced motion */
  doc.querySelectorAll('[data-video]').forEach(function (wrap) {
    var v = wrap.querySelector('video'), b = wrap.querySelector('.vtoggle');
    if (!v || !b) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var userPaused = reduce;
    function label() { b.textContent = v.paused ? 'Play video' : 'Pause video'; b.setAttribute('aria-pressed', v.paused ? 'true' : 'false'); }
    function play() { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    if (reduce) { v.removeAttribute('autoplay'); v.pause(); }
    b.addEventListener('click', function () { if (v.paused) { userPaused = false; play(); } else { userPaused = true; v.pause(); } });
    v.addEventListener('play', label); v.addEventListener('pause', label); label();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { if (!userPaused) play(); } else v.pause(); });
      }, { threshold: 0.25 }).observe(v);
    }
  });

  /* close the mobile menu when tapping elsewhere */
  doc.addEventListener('click', function (e) {
    var m = doc.querySelector('details.menu[open]');
    if (m && !m.contains(e.target)) m.removeAttribute('open');
  });

  /* calls, emails, file downloads */
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (href.indexOf('tel:') === 0) track('click_to_call', { link_url: href, page_path: location.pathname });
    else if (href.indexOf('mailto:') === 0) track('click_email', { link_url: href });
    else if (/\.pdf($|\?)/i.test(href)) track('file_download', { file_name: href.split('/').pop() });
  });

  /* lead event on the thank-you page, only after a real submit */
  if (doc.body.getAttribute('data-page') === 'thank-you') {
    try {
      // fires once per real submit: wc_lead is set only after ActiveCampaign confirms the registration
      if (sessionStorage.getItem('wc_lead') === '1') {
        sessionStorage.removeItem('wc_lead');
        track('generate_lead', { form_id: 'activecampaign-12', currency: 'CAD' });
        // Google Ads "Wilson Centre - Registration". GTM-5XNGHMRT only has a page_view rule for /thankyou (no hyphen),
        // which never matches /thank-you/, so the conversion is sent here. The Google tag inside that container handles it.
        if (gtmOn) window.gtag('event', 'conversion', {
          send_to: SETTINGS.GOOGLE_ADS_CONVERSION, value: 1, currency: 'CAD',
          transaction_id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now())
        });
        if (metaOn) window.fbq('track', 'Lead');
        if (liOn && window.lintrk && SETTINGS.LINKEDIN_CONVERSION_ID) window.lintrk('track', { conversion_id: SETTINGS.LINKEDIN_CONVERSION_ID });
      }
    } catch (e) {}
  }

  /* ---------- attribution ----------
     Matches the Elite traffic sheet (150K V8): utm_medium is cpc, paid-social, display, qr or email.
     "Original" fields keep the FIRST touch for 90 days; gclid keeps the latest click for Google Ads. */
  var ATTR_KEYS = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  function setCookie(n, v) {
    var d = new Date(); d.setTime(d.getTime() + SETTINGS.COOKIE_DAYS * 864e5);
    doc.cookie = n + '=' + encodeURIComponent(v) + ';expires=' + d.toUTCString() + ';path=/;SameSite=Lax;Secure';
  }
  function getCookie(n) {
    var m = doc.cookie.match(new RegExp('(^|; )' + n + '=([^;]*)'));
    return m ? decodeURIComponent(m[2]) : '';
  }
  var qs = new URLSearchParams(location.search);
  function labelFor(source, medium, hasGclid, referrer) {
    source = (source || '').toLowerCase(); medium = (medium || '').toLowerCase();
    if (medium === 'paid-social' || medium === 'paid_social' || medium === 'social-paid') return 'Paid Social';
    if (medium === 'cpc' || medium === 'ppc' || medium === 'paid-search' || hasGclid) return 'Paid Search';
    if (medium === 'display' || medium === 'video') return 'Paid Search';   // YouTube runs through Google Ads; AC has no display option
    if (medium === 'qr' || medium === 'print' || medium === 'offline') return 'Offline Sources';
    if (medium === 'email') return 'Email';
    if (medium === 'organic') return 'Organic Search';
    if (referrer) {
      var host = '';
      try { host = new URL(referrer).hostname; } catch (e) {}
      if (host && host !== location.hostname) {
        if (/(^|\.)(google|bing|yahoo|duckduckgo|ecosia|baidu)\./.test(host)) return 'Organic Search';
        if (/(^|\.)(facebook|instagram|linkedin|t)\.(com|co)$/.test(host) || /lnkd\.in$/.test(host)) return 'Referral';
        return 'Referral';
      }
    }
    return 'Direct';
  }
  // latest touch (used for gclid and the current visit)
  ATTR_KEYS.forEach(function (k) { if (qs.get(k)) setCookie('wc_' + k, qs.get(k)); });
  // first touch: set once, never overwritten
  if (!getCookie('wc_first_source')) {
    setCookie('wc_first_source', labelFor(qs.get('utm_source'), qs.get('utm_medium'), !!qs.get('gclid'), doc.referrer));
    setCookie('wc_first_campaign', qs.get('utm_campaign') || '');
  }
  /* paid channel: the LATEST paid ad click (90 days) decides which ActiveCampaign form the buyer form posts to,
     so ActiveCampaign records the lead as Paid Search, Paid Social or (no paid click) the site form.
     Each AC form has its own origin key ("or").
     Broker form 20 is never changed. */
  var AC_BUYER_FORM = '12';
  var AC_FORMS = {
    '12': { or: '10e1b225-b75d-4e42-a72a-b7848c199fa9', gbraid: true },    // site form
    '30': { or: 'c637b39c-9815-4437-866a-b80f547a36cc', gbraid: true },    // Paid Search
    '32': { or: 'f91206c4-fa90-4b39-ac13-531cda9a4cc0', gbraid: true }     // Paid Social
  };
  var AC_PAID_FORMS = { 'Paid Search': '30', 'Paid Social': '32' };
  (function () {
    var src = (qs.get('utm_source') || '').toLowerCase(), med = (qs.get('utm_medium') || '').toLowerCase();
    var social = /^(facebook|fb|instagram|ig|meta|linkedin|tiktok)$/.test(src);
    var ch = '';
    if (qs.get('gclid') || qs.get('gbraid') || qs.get('wbraid')) ch = 'Paid Search';
    else if (qs.get('fbclid') || qs.get('ttclid') || qs.get('li_fat_id') || social ||
             /^(paid-social|paid_social|paidsocial|social-paid|social_paid)$/.test(med)) ch = 'Paid Social';
    else if (/^(cpc|ppc|paid|paid-search|paid_search|paidsearch|sem)$/.test(med)) ch = 'Paid Search';
    if (ch) setCookie('wc_paid_channel', ch);
  })();
  var acGbraidNode = null;
  function acFormFor(f) {
    var fid = f.querySelector('input[name="f"]'), uid = f.querySelector('input[name="u"]'), org = f.querySelector('input[name="or"]');
    if (!fid || !uid || !org) return;
    if (f.dataset.acBuyer !== '1') {
      if (fid.value !== AC_BUYER_FORM) return;   // not the buyer form
      f.dataset.acBuyer = '1';
    }
    var id = AC_PAID_FORMS[getCookie('wc_paid_channel')] || AC_BUYER_FORM, cfg = AC_FORMS[id];
    uid.value = id; fid.value = id; org.value = cfg.or;
    var gb = f.querySelector('input[name="field[81]"]');
    if (gb && !cfg.gbraid) { acGbraidNode = gb; gb.parentNode.removeChild(gb); }
    else if (!gb && cfg.gbraid && acGbraidNode) { org.parentNode.insertBefore(acGbraidNode, org.nextSibling); acGbraidNode = null; }
  }
  function attr(k) { return qs.get(k) || getCookie('wc_' + k) || ''; }
  function trafficSource() { return getCookie('wc_first_source') || labelFor(attr('utm_source'), attr('utm_medium'), !!attr('gclid'), doc.referrer); }
  function firstCampaign() { return getCookie('wc_first_campaign') || attr('utm_campaign'); }

  /* ---------- ActiveCampaign embedded form (form 6) ----------
     The AC script is loaded straight from the page HTML, so the form appears even if this file is cached or blocked.
     This only adds prefill, the loading state and the fallback message. */
  var AC_TRACKING = { 81: 'gbraid', 82: 'wbraid', 83: 'utm_source', 84: 'utm_medium', 85: 'utm_campaign', 86: 'utm_content', 87: 'utm_term', 88: 'gclid' };
  var acBox = doc.querySelector('.ac-embed');
  if (acBox) {
    var AC_PREFILL = {            // AC hidden-field ID : value. Fields only fill if they exist on the AC form.
      'field[9]': function () { return 'The Wilson Centre'; },
      'field[2]': function () { return 'The Wilson Centre'; },
      'field[5]': trafficSource,
      'field[40]': firstCampaign,
      'field[63]': function () { return attr('gclid'); },
      'field[51]': function () { return location.href; }
    };
    var prefill = function (root) {
      Object.keys(AC_PREFILL).forEach(function (n) {
        var el = root.querySelector('input[name="' + n + '"]');
        if (el && !el.value) el.value = AC_PREFILL[n]() || '';
      });
      ATTR_KEYS.forEach(function (k) {
        var el = root.querySelector('input[name="' + k + '"], input[data-name="' + k + '"]');
        if (el && !el.value) el.value = attr(k);
      });
      // ActiveCampaign tracking fields (same IDs on forms 12, 30 and 28). Filled from this visit or the 90-day cookie.
      Object.keys(AC_TRACKING).forEach(function (id) {
        var el = root.querySelector('input[name="field[' + id + ']"]');
        if (el && !el.value) el.value = attr(AC_TRACKING[id]);
      });
    };
    var ready = function (f) {
      acBox.classList.add('is-ready');
      prefill(f);
      acFormFor(f);
      f.addEventListener('submit', function () {
        prefill(f);
        acFormFor(f);
      }, true);
    };
    var existing = acBox.querySelector('form');
    if (existing) ready(existing);
    else {
      var timer = setTimeout(function () {
        if (acBox.classList.contains('is-ready')) return;
        acBox.classList.add('is-failed');
        acBox.querySelector('.ac-fallback').hidden = false;
      }, 15000);
      var mo = new MutationObserver(function () {
        var f = acBox.querySelector('form');
        if (!f) return;
        clearTimeout(timer); mo.disconnect(); ready(f);
      });
      mo.observe(acBox, { childList: true, subtree: true });
    }
  }

  /* ---------- ActiveCampaign success: redirect to the thank-you page ----------
     AC calls window._show_thank_you after it accepts the submission. Wrap it so the visitor lands on
     /thank-you/ (where the Lead / Google Ads / LinkedIn conversions fire) instead of a dead-end inline message. */
  ['_show_error', '_show_field_error', '_show_unsubscribe', '_show_pc_confirmation'].forEach(function (n) {
    var orig = window[n];
    if (typeof orig !== 'function') return;
    window[n] = function () { var a = [].slice.call(arguments); a[0] = AC_BUYER_FORM; return orig.apply(this, a); };
  });
  if (typeof window._show_thank_you === 'function') {
    var acThanks = window._show_thank_you, redirected = false;
    window._show_thank_you = function () {
      var a = [].slice.call(arguments); a[0] = AC_BUYER_FORM;   // AC passes the form it posted to (30 or 32); the page form is _form_12_
      try { acThanks.apply(this, a); } catch (e) {}
      if (redirected) return;
      redirected = true;
      try { sessionStorage.setItem('wc_lead', '1'); } catch (e) {}
      track('form_submit', { form_id: 'activecampaign-12', page_path: location.pathname });
      // short pause so ActiveCampaign site tracking can link this visitor to the new contact first
      setTimeout(function () { location.assign(SETTINGS.THANK_YOU); }, 900);
    };
  }

  /* form engagement and CTA clicks */
  (function () {
    var started = false;
    doc.addEventListener('focusin', function (e) {
      if (started || !e.target.closest || !e.target.closest('.ac-embed')) return;
      started = true;
      track('form_start', { page_path: location.pathname });
    });
    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="/register"]');
      if (a) track('cta_click', { link_text: (a.textContent || '').trim().slice(0, 40), page_path: location.pathname });
    });
  })();

  /* ---------- registration form: emailed to sales ---------- */
  var form = doc.getElementById('register-form');
  if (!form || form.tagName !== 'FORM') return;

  var btn = form.querySelector('button[type="submit"]');
  var btnLabel = btn.querySelector('.label');
  var statusBox = doc.getElementById('form-status');
  var role = form.elements.role;
  var brokerRow = doc.getElementById('brokerage-row');

  function syncBroker() {
    var isBroker = role.value === 'Broker or agent';
    brokerRow.hidden = !isBroker;
  }
  role.addEventListener('change', syncBroker);
  syncBroker();

  function setErr(el, msg) {
    var box = doc.getElementById(el.id + '-err');
    if (msg) { el.setAttribute('aria-invalid', 'true'); if (box) box.textContent = msg; }
    else { el.removeAttribute('aria-invalid'); if (box) box.textContent = ''; }
  }
  function status(html, kind) {
    statusBox.innerHTML = html;
    statusBox.className = 'form-status ' + (kind === 'error' ? 'is-error' : 'is-info');
    statusBox.hidden = false;
  }
  function busy(on) {
    btn.disabled = on;
    btn.setAttribute('aria-busy', on ? 'true' : 'false');
    btnLabel.textContent = on ? 'Sending' : 'Request pricing';
  }
  ['firstname', 'lastname', 'email', 'phone', 'brokerage'].forEach(function (n) {
    var el = form.elements[n];
    if (el) el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) setErr(el, ''); });
  });

  function validate() {
    var first = null;
    function need(el, msg) { if (!el.value.trim()) { setErr(el, msg); first = first || el; } else setErr(el, ''); }
    need(form.elements.firstname, 'Please enter your first name.');
    need(form.elements.lastname, 'Please enter your last name.');
    var em = form.elements.email;
    if (!em.value.trim()) { setErr(em, 'Please enter your email.'); first = first || em; }
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(em.value.trim())) { setErr(em, 'Please check the email address.'); first = first || em; }
    else setErr(em, '');
    var ph = form.elements.phone;
    if (ph.value.trim() && ph.value.replace(/\D/g, '').length < 10) { setErr(ph, 'Please enter a 10-digit phone number.'); first = first || ph; }
    else setErr(ph, '');
    if (!brokerRow.hidden) need(form.elements.brokerage, 'Please enter your brokerage.');
    return first;
  }

  function payload() {
    var f = form.elements;
    var name = f.firstname.value.trim() + ' ' + f.lastname.value.trim();
    var data = {
      _subject: 'The Wilson Centre: new registration from ' + name,
      _template: 'table',
      _captcha: 'false',
      'Name': name,
      'email': f.email.value.trim(),
      'Phone': f.phone.value.trim() || 'Not given',
      'I am': f.role.value,
      'Space needed': f.size.value,
      'Brokerage': brokerRow.hidden ? '' : f.brokerage.value.trim(),
      'Message': f.message.value.trim(),
      'Email and phone consent': f.consent.checked ? 'Yes (' + SETTINGS.CONSENT_VERSION + ')' : 'No',
      'Traffic source': trafficSource(),
      'Original campaign': firstCampaign(),
      'utm_source': attr('utm_source'),
      'utm_medium': attr('utm_medium'),
      'utm_campaign': attr('utm_campaign'),
      'utm_content': attr('utm_content'),
      'utm_term': attr('utm_term'),
      'Google click ID': attr('gclid'),
      'Page': location.href,
      'Submitted': new Date().toLocaleString('en-CA', { timeZone: 'America/Toronto' })
    };
    Object.keys(data).forEach(function (k) { if (data[k] === '') delete data[k]; });
    return data;
  }

  function mailtoLink(d) {
    var lines = Object.keys(d).filter(function (k) { return k.charAt(0) !== '_'; }).map(function (k) { return k + ': ' + d[k]; });
    return 'mailto:' + SETTINGS.SALES_EMAIL + '?subject=' + encodeURIComponent(d._subject) + '&body=' + encodeURIComponent(lines.join('\n'));
  }

  var lastMsg = '';
  function nativePost(d) {
    var f = doc.createElement('form');
    f.method = 'POST';
    f.action = SETTINGS.FORM_ENDPOINT.replace('/ajax/', '/');
    f.style.display = 'none';
    d._next = location.origin + SETTINGS.THANK_YOU;
    Object.keys(d).forEach(function (k) {
      var i = doc.createElement('input'); i.type = 'hidden'; i.name = k; i.value = d[k]; f.appendChild(i);
    });
    try { sessionStorage.setItem('wc_lead', '1'); } catch (e) {}
    doc.body.appendChild(f);
    f.submit();
  }
  function showSuccess(first) {
    track('generate_lead', { form_id: 'wilson-register', currency: 'CAD' });
    var box = doc.createElement('div');
    box.className = 'form-success';
    box.setAttribute('role', 'status');
    box.setAttribute('tabindex', '-1');
    box.innerHTML = '<span class="tick" aria-hidden="true"></span>' +
      '<h3>Thank you' + (first ? ', ' + first.replace(/[<>&"]/g, '') : '') + '. Your request is in.</h3>' +
      '<p>The Wilson Centre sales team will be in touch shortly with pricing and the suite package. ' +
      'If it’s urgent, call <a href="tel:+18444844184">' + SETTINGS.SALES_PHONE + '</a>.</p>' +
      '<p><a class="btn btn-line" href="/suites/">Explore the floors</a></p>';
    form.replaceChildren(box);
    form.classList.add('is-sent');
    box.focus({ preventScroll: true });
    var r = form.getBoundingClientRect();
    if (r.top < 80 || r.top > window.innerHeight * 0.6) window.scrollTo({ top: window.scrollY + r.top - 100, behavior: 'smooth' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    statusBox.hidden = true;
    if (form.elements.company_website.value) return; // bot trap
    var bad = validate();
    if (bad) { bad.focus(); status('Please fix the highlighted fields.', 'error'); return; }
    var d = payload();
    busy(true);
    status('Sending your request…', 'info');
    var done = false;
    var timer = setTimeout(function () { if (!done) fail(); }, 15000);
    function fail() {
      done = true; clearTimeout(timer); busy(false);
      if (window.console && lastMsg) console.warn('Form service response:', lastMsg);
      if (/activat/i.test(lastMsg)) {
        status('This form is waiting to be activated by the sales inbox, so your request wasn’t delivered. <a href="' + mailtoLink(d) + '">Email it to us instead</a> or call <a href="tel:+18444844184">' + SETTINGS.SALES_PHONE + '</a>.', 'error');
        return;
      }
      status('We couldn’t send your request just now. <a href="' + mailtoLink(d) + '">Email it to us instead</a> or call <a href="tel:+18444844184">' + SETTINGS.SALES_PHONE + '</a>.', 'error');
    }
    fetch(SETTINGS.FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(d)
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (done) return;
      if (res && (res.success === true || res.success === 'true')) {
        done = true; clearTimeout(timer);
        showSuccess(form.elements.firstname.value.trim());
      } else {
        lastMsg = (res && res.message) || '';
        fail();
      }
    }).catch(function () {
      // Network or browser blocked the background request: fall back to a normal form post,
      // which FormSubmit accepts and then sends the visitor to the thank-you page.
      if (done) return;
      done = true; clearTimeout(timer);
      nativePost(d);
    });
  });
})();
