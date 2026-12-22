/* Kelley Properties Platform analytics consent.
   Set window.SK_GA_MEASUREMENT_ID = 'G-XXXXXXXXXX' before loading this file.
   Google Analytics loads only after the visitor taps Accept. */
(function () {
  var ID = window.SK_GA_MEASUREMENT_ID;
  if (!ID || !/^G-[A-Z0-9]+$/.test(ID)) return;
  var KEY = 'sk_analytics_consent';
  var choice = null;
  try { choice = localStorage.getItem(KEY); } catch (e) {}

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
    try { localStorage.setItem(KEY, v); } catch (e) {}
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
