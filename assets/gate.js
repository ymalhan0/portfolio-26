/* Password gate for the Compliance case study.
   compliance.html only holds an encrypted copy of the page. It is decrypted in the browser with the
   password, so the content can't be read from the source. The password is asked for on every visit. */
(function () {
  var ONE_SHOT = 'ym-cpw';           // hands the password from the dialog to compliance.html, then is deleted
  var PAGE = 'compliance.html';
  var onGatedPage = document.documentElement.hasAttribute('data-gated');

  function b64(s) { var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  function getPayload() {
    if (onGatedPage) return Promise.resolve(JSON.parse(document.getElementById('ym-payload').textContent));
    return fetch(PAGE, { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
      var m = t.match(/<script type="application\/json" id="ym-payload">([\s\S]*?)<\/script>/);
      return JSON.parse(m[1]);
    });
  }
  function deriveKey(pw, p) {
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(p.salt), iterations: p.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    });
  }
  function decryptHtml(pw, p) {
    return deriveKey(pw, p).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(p.iv) }, key, b64(p.ct)).then(function (buf) {
        return { key: key, html: new TextDecoder().decode(buf) };
      });
    });
  }
  function render(res, p) {
    var html = res.html;
    return Promise.all(p.assets.map(function (a) {
      return fetch(a.f).then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(a.iv) }, res.key, buf);
      }).then(function (plain) { return [a.p, URL.createObjectURL(new Blob([plain], { type: a.t }))]; });
    })).then(function (pairs) {
      pairs.forEach(function (pr) { html = html.split(pr[0]).join(pr[1]); });
      document.open(); document.write(html); document.close();
    });
  }
  function takeOneShot() { try { var v = sessionStorage.getItem(ONE_SHOT); sessionStorage.removeItem(ONE_SHOT); return v; } catch (e) { return null; } }
  function giveOneShot(v) { try { sessionStorage.setItem(ONE_SHOT, v); } catch (e) {} }

  var css = '' +
    '.ym-gate{position:fixed;inset:0;z-index:2000;display:flex;align-items:center;justify-content:center;padding:16px;' +
    'background:rgba(43,33,38,0.45);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-family:Inter,system-ui,sans-serif;animation:ymGateIn .18s ease}' +
    'html[data-gated] .ym-gate{background:#F5F5F5;-webkit-backdrop-filter:none;backdrop-filter:none}' +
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
    '.ym-gate button[disabled]{opacity:.7;cursor:progress;transform:none}' +
    '.ym-gate .ym-cancel{background:#F6D6E1;color:#7D2550}.ym-gate .ym-cancel:hover{background:#F1C3D3}' +
    '.ym-gate .ym-go{background:#A23A67;color:#FFFFFF;box-shadow:0 6px 14px -6px rgba(162,58,103,0.55)}.ym-gate .ym-go:hover{background:#8C2F58}' +
    '.ym-gate button:focus-visible{outline:2px solid #A23A67;outline-offset:2px}' +
    '@keyframes ymGateIn{from{opacity:0}to{opacity:1}}' +
    '@keyframes ymCardIn{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}' +
    '@keyframes ymShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}' +
    '@media (prefers-reduced-motion: reduce){.ym-gate,.ym-gate-card,.ym-gate input{animation:none!important}}';

  var gate, input, err, go, target = PAGE, lastFocus = null;

  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    gate = document.createElement('div');
    gate.className = 'ym-gate'; gate.hidden = true;
    gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-labelledby', 'ym-gate-title');
    gate.innerHTML = '<div class="ym-gate-card">' +
      '<span class="ym-gate-icon" aria-hidden="true">🔒</span>' +
      '<h2 id="ym-gate-title">Enter password to view</h2>' +
      '<p>Password can be found on my resumé header</p>' +
      '<form novalidate><label for="ym-gate-pw">Password</label>' +
      '<input id="ym-gate-pw" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="ym-gate-err">' +
      '<span class="ym-err" id="ym-gate-err" role="alert"></span>' +
      '<div class="ym-gate-actions"><button type="button" class="ym-cancel">Cancel</button><button type="submit" class="ym-go">Unlock</button></div></form></div>';
    document.body.appendChild(gate);
    input = gate.querySelector('input'); err = gate.querySelector('.ym-err'); go = gate.querySelector('.ym-go');
    gate.querySelector('.ym-cancel').addEventListener('click', cancel);
    gate.addEventListener('click', function (e) { if (e.target === gate && !onGatedPage) close(); });
    document.addEventListener('keydown', function (e) { if (gate && !gate.hidden && e.key === 'Escape') cancel(); });
    gate.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var pw = input.value; if (!pw) return wrong();
      busy(true);
      getPayload().then(function (p) {
        return decryptHtml(pw, p).then(function (res) {
          if (onGatedPage) return render(res, p);
          giveOneShot(pw); window.location.href = target;
        });
      }).catch(function () { busy(false); wrong(); });
    });
  }
  function busy(on) { go.disabled = on; go.textContent = on ? 'Unlocking…' : 'Unlock'; }
  function wrong() {
    input.setAttribute('aria-invalid', 'false'); void input.offsetWidth; input.setAttribute('aria-invalid', 'true');
    err.textContent = 'That’s not quite right. Try again.'; input.select();
  }
  function open(href) {
    if (!gate) build();
    target = href || PAGE; lastFocus = document.activeElement;
    input.value = ''; input.removeAttribute('aria-invalid'); err.textContent = ''; busy(false);
    gate.hidden = false;
    setTimeout(function () { input.focus(); }, 30);
  }
  function close() { if (gate) gate.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function cancel() { if (onGatedPage) { window.location.href = 'index.html'; } else { close(); } }

  if (!onGatedPage) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="compliance.html"]');
      if (!a) return;
      e.preventDefault(); open(a.getAttribute('href'));
    });
    return;
  }

  var start = function () {
    var pw = takeOneShot();
    if (!pw) return open();
    getPayload().then(function (p) { return decryptHtml(pw, p).then(function (res) { return render(res, p); }); }).catch(function () { open(); });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
