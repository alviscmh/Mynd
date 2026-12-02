'use strict';

(() => {
  const android = window.myndAndroid;
  const host = android || window.chrome?.webview;
  if (!host) return;

  let sequence = 0;
  const pending = new Map();
  const listeners = new Set();
  function receive(event) {
    const data = android ? JSON.parse(event.data) : event.data;
    if (data.id !== undefined) {
      const request = pending.get(data.id);
      if (!request) return;
      pending.delete(data.id);
      clearTimeout(request.timer);
      if (data.error) request.reject(new Error(data.error));
      else request.resolve(data.result);
      return;
    }
    for (const listener of listeners) listener(data);
  }
  if (android) android.onmessage = receive;
  else host.addEventListener('message', receive);

  window.desktop = Object.freeze({
    platform: android ? 'android' : 'windows',
    request(method, data = {}) {
      return new Promise((resolve, reject) => {
        const id = ++sequence;
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error('Mynd did not respond to this action.'));
        }, method === 'addRoot' ? 600000 : 90000);
        pending.set(id, { resolve, reject, timer });
        const message = { id, method, data };
        host.postMessage(android ? JSON.stringify(message) : message);
      });
    },
    onMessage(listener) { listeners.add(listener); },
  });
})();
