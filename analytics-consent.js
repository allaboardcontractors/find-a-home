/* Kelley Properties Platform analytics consent.
   Set window.SK_GA_MEASUREMENT_ID = 'G-XXXXXXXXXX' before loading this file.
   Google Analytics loads only after the visitor taps Accept.
   The choice is remembered for 12 months in a cookie on
   .shantekelleyrealty.com (so it covers every page and the portal
   subdomain) plus a localStorage mirror, so visitors are not asked
   again on every visit or page. */
(function () {
  var ID = window.SK_GA_MEASUREMENT_ID;
  if (!ID || !/^G-[A-Z0-9]+$/.test(ID)) return;
  var KEY = 'sk_analytics_consent';
  var MAX_AGE = 365 * 24 * 60 * 60; /* 12 months, in seconds */

  function readCookie() {
    var parts = document.cookie ? document.cookie.split(';') : [];
    for (var i = 0; i < parts.length; i++) {
      var kv = parts[i].split('=');
      if (kv[0].replace(/^\s+|\s+$/g, '') === KEY) {
        return decodeURIComponent((kv[1] || '').replace(/^\s+|\s+$/g, ''));
      }
    }
    return null;
  }
  function writeCookie(v) {
    var host = location.hostname || '';
    var domain = /(^|\.)shantekelleyrealty\.com$/.test(host)
      ? '; Domain=.shantekelleyrealty.com' : '';
    var secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = KEY + '=' + encodeURIComponent(v) +
      '; Path=/; Max-Age=' + MAX_AGE + '; SameSite=Lax' + domain + secure;
  }
  function readLocal() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    if (!raw) return null;
    if (raw === 'accepted' || raw === 'declined') return raw; /* legacy */
    try {
      var o = JSON.parse(raw);
      if (o && (o.v === 'accepted' || o.v === 'declined') &&
          o.ts && (Date.now() - o.ts) < MAX_AGE * 1000) return o.v;
    } catch (e) {}
    return null;
  }
  function saveChoice(v) {
    try { writeCookie(v); } catch (e) {}
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: v, ts: Date.now() }));
    } catch (e) {}
  }

  var choice = readCookie();
  if (choice !== 'accepted' && choice !== 'declined') choice = readLocal();
  if (choice === 'accepted' || choice === 'declined') {
    saveChoice(choice); /* migrate/refresh so both stores agree for 12 months */
  } else if (navigator.globalPrivacyControl) {
    choice = 'declined'; /* honor browser opt out signal, do not ask */
    saveChoice(choice);
  }

  function loadGA() {
    if (window.__skGA) return;
    window.__skGA = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('consent', 'default', {
      ad_storage: 'denied', ad_user_data: 'denied',
      ad_personalization: 'denied', analytics_storage: 'granted'
    });
    window.gtag('config', ID, { anonymize_ip: true });
  }
  if (choice === 'accepted') { loadGA(); return; }
  if (choice === 'declined') return;

  var css = document.createElement('style');
  css.textContent = [
    '#sk-consent{position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#111;color:#fff;',
    'border-top:3px solid #c9a227;padding:16px;font-family:inherit;box-shadow:0 -4px 24px rgba(0,0,0,.35);',
    'box-sizing:border-box;max-width:100vw;overflow-x:hidden}',
    '#sk-consent *,#sk-consent *::before,#sk-consent *::after{box-sizing:border-box}',
    '#sk-consent .row{max-width:1100px;margin:0 auto;display:flex;gap:16px;align-items:center;flex-wrap:wrap}',
    '#sk-consent p{flex:1 1 320px;margin:0;line-height:1.45;font-size:15px;min-width:0}',
    '#sk-consent a{color:#e8c766}',
    '#sk-consent .btns{display:flex;gap:10px;flex-wrap:wrap;align-items:stretch;max-width:100%}',
    '#sk-consent button{min-height:48px;min-width:150px;padding:10px 18px;border-radius:8px;font-size:15px;',
    'font-weight:700;cursor:pointer;white-space:normal;overflow-wrap:break-word;text-align:center;',
    'line-height:1.25;display:inline-flex;align-items:center;justify-content:center;',
    'border:2px solid #c9a227;background:#111;color:#fff}',
    '#sk-consent button.accept{background:#c9a227;color:#111}',
    '#sk-consent .manage{display:none;max-width:1100px;margin:14px auto 0;line-height:1.5;font-size:15px}',
    '#sk-consent .manage button{margin-top:10px}',
    '#sk-consent.open .manage{display:block}',
    '@media(max-width:640px){#sk-consent{padding:14px 12px}#sk-consent .btns{width:100%}',
    '#sk-consent button{flex:1 1 44%;min-width:0;padding:10px 8px;font-size:14px}',
    '#sk-consent button.accept{flex:1 1 100%}}'
  ].join('');
  document.head.appendChild(css);

  var bar = document.createElement('div');
  bar.id = 'sk-consent';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Cookie choices');
  bar.innerHTML =
    '<div class="row"><p>We use cookies and similar tools for analytics. ' +
    'You can accept, or opt out of the sharing of your info for targeted ads. ' +
    '<a href="/privacy-policy.html">Privacy Policy</a></p>' +
    '<div class="btns">' +
    '<button type="button" data-act="manage">Manage</button>' +
    '<button type="button" data-act="decline">Do not sell or share my info</button>' +
    '<button type="button" class="accept" data-act="accept">Accept</button>' +
    '</div></div>' +
    '<div class="manage">Analytics cookies help us see which pages visitors use. ' +
    'They stay off unless you accept. ' +
    '<button type="button" data-act="decline">Decline analytics</button> ' +
    '<button type="button" class="accept" data-act="accept">Accept analytics</button></div>';

  function save(v) {
    saveChoice(v);
    bar.remove();
    if (v === 'accepted') loadGA();
  }
  bar.addEventListener('click', function (ev) {
    var act = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-act');
    if (act === 'manage') bar.classList.toggle('open');
    else if (act === 'accept') save('accepted');
    else if (act === 'decline') save('declined');
  });
  function mount() { document.body.appendChild(bar); }
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
