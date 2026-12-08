/* Soft password gate for the Compliance case study.
   Links to compliance.html open a dialog; compliance.html itself stays hidden until unlocked. */
(function () {
  var KEY = 'ym-unlock-compliance';
  var HASH = '4d90d520e5da26672bdb28eab41f232d88647fd16005ceb9ad69d37d1b81d0c4';
  var onGatedPage = document.documentElement.hasAttribute('data-gated');

  function unlocked() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function remember() { try { localStorage.setItem(KEY, '1'); } catch (e) {} }

  function sha256(text) {
    if (!(window.crypto && crypto.subtle)) return Promise.resolve(null);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }

  var css = '' +
    '.ym-gate{position:fixed;inset:0;z-index:2000;display:flex;align-items:center;justify-content:center;padding:16px;' +
    'background:rgba(43,33,38,0.45);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-family:Inter,system-ui,sans-serif;' +
    'animation:ymGateIn .18s ease}' +
    '.ym-gate[hidden]{display:none}' +
    '.ym-gate-card{width:100%;max-width:420px;box-sizing:border-box;padding:28px 28px 24px;border-radius:20px;background:#FFFFFF;' +
    'box-shadow:0 24px 60px -20px rgba(43,33,38,0.45);text-align:left;animation:ymCardIn .22s cubic-bezier(.3,1.3,.5,1)}' +
    '.ym-gate-icon{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;background:#FBEAF0;font-size:20px;margin-bottom:16px}' +
    '.ym-gate h2{margin:0;font-size:22px;font-weight:600;line-height:1.25;letter-spacing:-0.01em;color:#2B2126}' +
    '.ym-gate p{margin:6px 0 0;font-size:15px;line-height:1.5;color:#6B5862}' +
    '.ym-gate form{margin-top:20px;display:flex;flex-direction:column;gap:8px}' +
    '.ym-gate label{font-size:13px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:#A23A67}' +
    '.ym-gate input{height:48px;padding:0 14px;border-radius:12px;border:1.5px solid #E9C3D1;background:#FFFFFF;font:500 16px/1 Inter,system-ui,sans-serif;color:#2B2126;outline:none;transition:border-color .15s ease,box-shadow .15s ease}' +
    '.ym-gate input:focus{border-color:#A23A67;box-shadow:0 0 0 3px rgba(162,58,103,0.15)}' +
    '.ym-gate input[aria-invalid="true"]{border-color:#A23A67;animation:ymShake .3s ease}' +
    '.ym-gate .ym-err{min-height:20px;font-size:13px;font-weight:500;color:#A23A67}' +
    '.ym-gate-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:6px}' +
    '.ym-gate button{display:inline-flex;align-items:center;gap:8px;height:46px;padding:0 22px;border:0;border-radius:999px;font:600 15px/1 Inter,system-ui,sans-serif;cursor:pointer;transition:transform .15s ease,background-color .15s ease}' +
    '.ym-gate button:hover{transform:translateY(-1px)}' +
    '.ym-gate .ym-cancel{background:#F6D6E1;color:#7D2550}.ym-gate .ym-cancel:hover{background:#F1C3D3}' +
    '.ym-gate .ym-go{background:#A23A67;color:#FFFFFF;box-shadow:0 6px 14px -6px rgba(162,58,103,0.55)}.ym-gate .ym-go:hover{background:#8C2F58}' +
    '.ym-gate button:focus-visible{outline:2px solid #A23A67;outline-offset:2px}' +
    'html.ym-locked body>*:not(.ym-gate){visibility:hidden}' +
    '@keyframes ymGateIn{from{opacity:0}to{opacity:1}}' +
    '@keyframes ymCardIn{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}' +
    '@keyframes ymShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}' +
    '@media (prefers-reduced-motion: reduce){.ym-gate,.ym-gate-card,.ym-gate input{animation:none!important}}';

  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var gate, input, err, target = 'compliance.html', lastFocus = null;

  function build() {
    gate = document.createElement('div');
    gate.className = 'ym-gate'; gate.hidden = true;
    gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-labelledby', 'ym-gate-title');
    gate.innerHTML = '<div class="ym-gate-card">' +
      '<span class="ym-gate-icon" aria-hidden="true">🔒</span>' +
      '<h2 id="ym-gate-title">Enter password to view</h2>' +
      '<p>Password can be found on my resume header</p>' +
      '<form novalidate><label for="ym-gate-pw">Password</label>' +
      '<input id="ym-gate-pw" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="ym-gate-err">' +
      '<span class="ym-err" id="ym-gate-err" role="alert"></span>' +
      '<div class="ym-gate-actions"><button type="button" class="ym-cancel">Cancel</button><button type="submit" class="ym-go">Unlock</button></div></form></div>';
    document.body.appendChild(gate);
    input = gate.querySelector('input'); err = gate.querySelector('.ym-err');
    gate.querySelector('.ym-cancel').addEventListener('click', cancel);
    gate.addEventListener('click', function (e) { if (e.target === gate && !onGatedPage) close(); });
    document.addEventListener('keydown', function (e) { if (!gate.hidden && e.key === 'Escape') cancel(); });
    gate.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      sha256(input.value).then(function (h) {
        var ok = !!h && h === HASH;
        if (ok) {
          remember();
          if (onGatedPage) { document.documentElement.classList.remove('ym-locked'); close(); }
          else { window.location.href = target; }
        } else {
          input.setAttribute('aria-invalid', 'false'); void input.offsetWidth; input.setAttribute('aria-invalid', 'true');
          err.textContent = 'That’s not quite right. Try again.';
          input.select();
        }
      });
    });
  }

  function open(href) {
    if (!gate) build();
    target = href || 'compliance.html'; lastFocus = document.activeElement;
    input.value = ''; input.removeAttribute('aria-invalid'); err.textContent = '';
    gate.hidden = false;
    setTimeout(function () { input.focus(); }, 30);
  }
  function close() { if (gate) gate.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function cancel() { if (onGatedPage) { window.location.href = 'index.html'; } else { close(); } }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="compliance.html"]');
    if (!a || onGatedPage || unlocked()) return;
    e.preventDefault(); open(a.getAttribute('href'));
  });

  if (onGatedPage && !unlocked()) {
    var start = function () { open(); };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  } else if (onGatedPage) {
    document.documentElement.classList.remove('ym-locked');
  }
})();
