/* ChatGPT assistant UI for the Hand Control Magic GitHub Pages site.
 * Set API_URL to your deployed backend URL. Never put an OpenAI API key here.
 */
(() => {
  'use strict';

  const API_URL = 'https://YOUR-WORKER-NAME.YOUR-SUBDOMAIN.workers.dev';
  const history = [];
  let busy = false;

  const style = document.createElement('style');
  style.textContent = `
    #hc-chat-toggle{position:fixed;z-index:5;left:max(12px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,#ffae2b,#ff4d6d);color:white;font-size:23px;box-shadow:0 6px 24px #0008}
    #hc-chat{position:fixed;z-index:6;left:max(12px,env(safe-area-inset-left));bottom:calc(78px + env(safe-area-inset-bottom));width:min(360px,calc(100vw - 24px));height:min(480px,calc(100dvh - 110px));display:none;flex-direction:column;overflow:hidden;border:1px solid #ffffff2b;border-radius:18px;background:rgba(15,13,25,.97);box-shadow:0 12px 48px #0009;color:#f4f1ff;backdrop-filter:blur(16px)}
    #hc-chat.open{display:flex}
    #hc-chat header{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #ffffff20;font-weight:700}
    #hc-chat header button{padding:4px 10px;font-size:20px}
    #hc-chat-log{flex:1;overflow:auto;padding:12px;overscroll-behavior:contain}
    #hc-chat-log p{max-width:90%;margin:0 0 10px;padding:9px 11px;border-radius:12px;background:#ffffff12;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}
    #hc-chat-log p.user{margin-left:auto;background:#a6336d}
    #hc-chat-status{min-height:18px;padding:0 12px;color:#ffc9a0;font-size:12px}
    #hc-chat-form{display:flex;gap:7px;padding:10px;border-top:1px solid #ffffff20}
    #hc-chat-input{min-width:0;flex:1;padding:10px;border:1px solid #ffffff30;border-radius:12px;background:#ffffff10;color:inherit;font:inherit;outline:none}
    #hc-chat-send{padding:9px 13px;border-radius:12px;background:#e94770;color:#fff;font-weight:700}
    #hc-chat-send:disabled{opacity:.55}
  `;
  document.head.append(style);

  const toggle = document.createElement('button');
  toggle.id = 'hc-chat-toggle';
  toggle.type = 'button';
  toggle.textContent = '💬';
  toggle.setAttribute('aria-label', 'Open ChatGPT assistant');
  toggle.setAttribute('aria-expanded', 'false');

  const panel = document.createElement('section');
  panel.id = 'hc-chat';
  panel.setAttribute('aria-label', 'ChatGPT assistant');
  panel.innerHTML = '<header><span>Hand Magic assistant</span><button type="button" aria-label="Close chat">×</button></header><div id="hc-chat-log" aria-live="polite"><p>Hi! Ask me about using Hand Control Magic.</p></div><div id="hc-chat-status" role="status"></div><form id="hc-chat-form"><input id="hc-chat-input" maxlength="1200" autocomplete="off" placeholder="Type a message…" aria-label="Message"><button id="hc-chat-send" type="submit">Send</button></form>';
  document.body.append(toggle, panel);

  const log = panel.querySelector('#hc-chat-log');
  const input = panel.querySelector('#hc-chat-input');
  const status = panel.querySelector('#hc-chat-status');
  const send = panel.querySelector('#hc-chat-send');
  const addMessage = (text, role) => {
    const item = document.createElement('p');
    item.className = role;
    item.textContent = text;
    log.append(item);
    log.scrollTop = log.scrollHeight;
  };

  toggle.addEventListener('click', () => {
    const open = panel.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    if (open) input.focus();
  });
  panel.querySelector('header button').addEventListener('click', () => {
    panel.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  });

  panel.querySelector('#hc-chat-form').addEventListener('submit', async event => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message || busy) return;
    if (API_URL.includes('YOUR-WORKER-NAME')) {
      status.textContent = 'Connect the backend: edit API_URL in chat.js and deploy chat-worker.js. See CHATGPT_SETUP.md.';
      return;
    }

    addMessage(message, 'user');
    history.push({ role: 'user', content: message });
    input.value = '';
    status.textContent = 'Thinking…';
    busy = true;
    send.disabled = true;
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.slice(-12) })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `Request failed (${response.status})`);
      if (typeof result.reply !== 'string' || !result.reply.trim()) throw new Error('The assistant returned an empty reply.');
      addMessage(result.reply, 'assistant');
      history.push({ role: 'assistant', content: result.reply });
      if (history.length > 12) history.splice(0, history.length - 12);
      status.textContent = '';
    } catch (error) {
      history.pop();
      status.textContent = error.message || 'Could not reach the assistant. Check your connection.';
    } finally {
      busy = false;
      send.disabled = false;
      input.focus();
    }
  });
})();
