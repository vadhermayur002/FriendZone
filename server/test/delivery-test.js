const { io } = require('socket.io-client');

const BASE = 'http://localhost:3000';

function rand() { return Math.random().toString(36).slice(2,8); }

async function http(path, opts = {}) {
  const res = await fetch(BASE + path, opts);
  const text = await res.text();
  try {
    return { ok: res.ok, status: res.status, body: JSON.parse(text) };
  } catch (e) {
    return { ok: res.ok, status: res.status, body: text };
  }
}

(async () => {
  try {
    const password = 'pass1234';
    const userA = 'autoA_' + rand();
    const userB = 'autoB_' + rand();

    console.log('Registering', userA, userB);
    await http('/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: userA, password }) });
    await http('/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: userB, password }) });

    const loginA = await http('/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: userA, password }) });
    const loginB = await http('/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: userB, password }) });

    if (!loginA.ok || !loginB.ok) {
      console.error('Login failed', loginA, loginB);
      process.exit(1);
    }

    const tokenA = loginA.body.token;
    const tokenB = loginB.body.token;
    const idA = loginA.body.userId;
    const idB = loginB.body.userId;

    console.log('Logged in: A', idA, 'B', idB);

    console.log('Connecting sender (A)');
    const sender = io(BASE, { auth: { token: tokenA }, transports: ['websocket'] });

    sender.on('connect', () => {
      console.log('[A] connected', sender.id);

      sender.on('msg', (msg) => {
        console.log('[A] msg event:', msg._id ? msg._id : msg);
      });

      sender.on('delivered', ({ messageId }) => {
        console.log('[A] delivered:', messageId);
      });

      // Send a message to B while B is offline
      setTimeout(() => {
        console.log('[A] sending message to B (offline)');
        sender.emit('msg', { to: idB, text: 'Hello B — while you are offline (test)', cid: 'cid-' + Date.now() });
      }, 500);

      // After sending, wait 1s then connect B
      setTimeout(() => {
        console.log('Now connecting recipient (B) — should receive pending message');
        const recipient = io(BASE, { auth: { token: tokenB }, transports: ['websocket'] });

        recipient.on('connect', () => {
          console.log('[B] connected', recipient.id);
        });

        recipient.on('msg', (msg) => {
          console.log('[B] received msg:', msg._id ? msg._id : msg, 'text:', msg.text);
        });

        recipient.on('delivered', ({ messageId }) => {
          console.log('[B] delivered event (should be for messages B sent):', messageId);
        });

        // Clean up after a short delay
        setTimeout(() => {
          console.log('Test complete — disconnecting sockets');
          recipient.disconnect();
          sender.disconnect();
          process.exit(0);
        }, 2500);
      }, 1500);
    });

    sender.on('connect_error', (err) => {
      console.error('[A] connect_error', err);
    });

  } catch (err) {
    console.error('Test failed', err);
    process.exit(1);
  }
})();