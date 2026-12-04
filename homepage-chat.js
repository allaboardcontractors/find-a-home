// Homepage chat bubble for shantekelleyrealty.com (Dec 4, 2026).
// Existing clients sign in with email and client code and see their
// private thread. New people give name, email, phone, and a first
// message, which creates their lead and chat. No account or homes
// until the Find a Home details are complete.
(function () {
  var API = 'https://portal.shantekelleyrealty.com/api/homepage-chat';
  var token = '';
  try { token = sessionStorage.getItem('skHomepageChatToken') || ''; } catch (e) { token = ''; }

  var style = document.createElement('style');
  style.textContent = [
    '#skChatBubble{position:fixed;right:18px;bottom:18px;z-index:9998;width:60px;height:60px;border-radius:50%;border:2px solid #c9a227;background:#0a0a0a;color:#e8d48a;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center}',
    '#skChatBubble svg{width:28px;height:28px;fill:currentColor}',
    '#skChatPanel{position:fixed;right:18px;bottom:90px;z-index:9999;width:min(370px,calc(100vw - 24px));max-height:min(620px,calc(100vh - 120px));background:#fff;border:1px solid #d9c98a;border-radius:16px;box-shadow:0 14px 44px rgba(0,0,0,.32);display:none;flex-direction:column;overflow:hidden;font-family:Georgia,serif;color:#141414}',
    '#skChatPanel.open{display:flex}',
    '.skChatHead{background:#0a0a0a;color:#e8d48a;padding:14px 16px;display:flex;justify-content:space-between;align-items:center}',
    '.skChatHead strong{font-size:1.05rem;letter-spacing:.02em}',
    '#skChatClose{background:none;border:none;color:#e8d48a;font-size:1.4rem;cursor:pointer;line-height:1}',
    '.skChatBody{padding:14px 16px;overflow-y:auto;font-size:1rem}',
    '.skChatBody p{margin:0 0 12px}',
    '.skChatTabs{display:flex;gap:8px;margin-bottom:14px}',
    '.skChatTabs button{flex:1;padding:9px 6px;border:1px solid #c9a227;border-radius:999px;background:#fff;color:#141414;cursor:pointer;font-family:inherit;font-size:.95rem}',
    '.skChatTabs button.active{background:#0a0a0a;color:#e8d48a}',
    '.skChatBody label{display:block;margin:0 0 10px;font-size:.95rem}',
    '.skChatBody input,.skChatBody textarea{width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #c0c0c0;border-radius:10px;font-family:inherit;font-size:1rem}',
    '.skChatPrimary{width:100%;padding:12px;border:none;border-radius:999px;background:#0a0a0a;color:#e8d48a;cursor:pointer;font-family:inherit;font-size:1.02rem}',
    '.skChatError{color:#b42318;min-height:1.2em;margin:10px 0 0}',
    '#skChatThread{display:none;flex-direction:column;min-height:0;flex:1}',
    '#skChatMessages{padding:14px 16px;overflow-y:auto;flex:1;background:#f7f3e8}',
    '.skMsg{max-width:82%;padding:9px 12px;border-radius:14px;margin:0 0 10px;white-space:pre-wrap;word-break:break-word;font-size:1rem;line-height:1.45}',
    '.skMsg.client{background:#0a0a0a;color:#fff;margin-left:auto;border-bottom-right-radius:4px}',
    '.skMsg.agent{background:#fff;border:1px solid #d9c98a;margin-right:auto;border-bottom-left-radius:4px}',
    '.skChatSend{display:flex;gap:8px;padding:12px;border-top:1px solid #e5e5e5;background:#fff}',
    '.skChatSend textarea{flex:1;box-sizing:border-box;padding:10px;border:1px solid #c0c0c0;border-radius:12px;font-family:inherit;font-size:1rem;resize:none}',
    '.skChatSend button{padding:10px 16px;border:none;border-radius:999px;background:#0a0a0a;color:#e8d48a;cursor:pointer;font-family:inherit}',
    '.skChatNote{padding:0 16px 12px;font-size:.9rem;color:#5a5a5a;background:#fff}'
  ].join('');
  document.head.appendChild(style);

  var bubble = document.createElement('button');
  bubble.id = 'skChatBubble';
  bubble.type = 'button';
  bubble.setAttribute('aria-label', 'Chat with Shante');
  bubble.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.5 3 2 6.9 2 11.7c0 2.7 1.4 5.1 3.7 6.7L5 22l3.9-2c1 .3 2 .4 3.1.4 5.5 0 10-3.9 10-8.7S17.5 3 12 3z"/></svg>';

  var panel = document.createElement('div');
  panel.id = 'skChatPanel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Chat with Shante');
  panel.innerHTML =
    '<div class="skChatHead"><strong>Chat with Shante</strong>' +
    '<button id="skChatClose" type="button" aria-label="Close chat">&times;</button></div>' +
    '<div class="skChatBody" id="skChatGate">' +
    '<p>Hi, I am Shante Kelley. Send me a message and I will reply here.</p>' +
    '<div class="skChatTabs">' +
    '<button type="button" id="skTabNew" class="active">I am new</button>' +
    '<button type="button" id="skTabLogin">I have an account</button></div>' +
    '<div id="skNewForm">' +
    '<label>Your name<input id="skName" autocomplete="name"></label>' +
    '<label>Email<input id="skEmail" type="email" autocomplete="email"></label>' +
    '<label>Phone number<input id="skPhone" type="tel" autocomplete="tel"></label>' +
    '<label>Your message<textarea id="skFirstMessage" rows="3"></textarea></label>' +
    '<button class="skChatPrimary" id="skStart" type="button">Start chat</button></div>' +
    '<div id="skLoginForm" style="display:none">' +
    '<label>Email<input id="skLoginEmail" type="email" autocomplete="email"></label>' +
    '<label>Client code<input id="skLoginCode" inputmode="numeric" autocomplete="one-time-code"></label>' +
    '<button class="skChatPrimary" id="skLogin" type="button">Sign in and open chat</button></div>' +
    '<p class="skChatError" id="skChatError"></p></div>' +
    '<div id="skChatThread"><div id="skChatMessages"></div>' +
    '<div class="skChatSend"><textarea id="skMessage" rows="2" placeholder="Write your message"></textarea>' +
    '<button id="skSend" type="button">Send</button></div>' +
    '<div class="skChatNote">Shante replies here. You can also call or text 832 272 0861.</div></div>';

  document.body.appendChild(bubble);
  document.body.appendChild(panel);

  function el(id) { return document.getElementById(id); }
  function showError(msg) { el('skChatError').textContent = msg || ''; }

  function renderMessages(messages) {
    var box = el('skChatMessages');
    box.innerHTML = '';
    (messages || []).forEach(function (m) {
      var div = document.createElement('div');
      div.className = 'skMsg ' + (m.senderRole === 'agent' ? 'agent' : 'client');
      div.textContent = m.body;
      box.appendChild(div);
    });
    box.scrollTop = box.scrollHeight;
  }

  function openThread(data) {
    token = data.token || token;
    try { sessionStorage.setItem('skHomepageChatToken', token); } catch (e) {}
    el('skChatGate').style.display = 'none';
    el('skChatThread').style.display = 'flex';
    renderMessages(data.messages);
  }

  function callApi(payload) {
    return fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error(data.error || 'Chat could not be opened. Please call or text 832 272 0861.');
        return data;
      });
    });
  }

  bubble.addEventListener('click', function () {
    panel.classList.toggle('open');
    if (panel.classList.contains('open') && token && el('skChatThread').style.display !== 'flex') {
      callApi({ action: 'history', token: token }).then(openThread).catch(function () {
        token = '';
        try { sessionStorage.removeItem('skHomepageChatToken'); } catch (e) {}
      });
    }
  });
  el('skChatClose').addEventListener('click', function () { panel.classList.remove('open'); });

  el('skTabNew').addEventListener('click', function () {
    el('skTabNew').classList.add('active');
    el('skTabLogin').classList.remove('active');
    el('skNewForm').style.display = '';
    el('skLoginForm').style.display = 'none';
    showError('');
  });
  el('skTabLogin').addEventListener('click', function () {
    el('skTabLogin').classList.add('active');
    el('skTabNew').classList.remove('active');
    el('skLoginForm').style.display = '';
    el('skNewForm').style.display = 'none';
    showError('');
  });

  el('skStart').addEventListener('click', function () {
    showError('');
    callApi({
      action: 'start',
      name: el('skName').value,
      email: el('skEmail').value,
      phone: el('skPhone').value,
      message: el('skFirstMessage').value
    }).then(openThread).catch(function (err) { showError(err.message); });
  });

  el('skLogin').addEventListener('click', function () {
    showError('');
    callApi({
      action: 'login',
      email: el('skLoginEmail').value,
      code: el('skLoginCode').value
    }).then(openThread).catch(function (err) { showError(err.message); });
  });

  function send() {
    var message = el('skMessage').value.trim();
    if (!message) return;
    el('skMessage').value = '';
    callApi({ action: 'send', token: token, message: message })
      .then(openThread)
      .catch(function (err) {
        el('skMessage').value = message;
        showError(err.message);
      });
  }
  el('skSend').addEventListener('click', send);
  el('skMessage').addEventListener('keydown', function (event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  });

  // Refresh the open thread so Shante replies show without a reload.
  setInterval(function () {
    if (panel.classList.contains('open') && token
      && el('skChatThread').style.display === 'flex') {
      callApi({ action: 'history', token: token }).then(function (data) {
        renderMessages(data.messages);
      }).catch(function () {});
    }
  }, 30000);
})();
