import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './contact.js';

const payload = {
  name: 'Test Pilot',
  email: 'pilot@example.com',
  phone: '',
  interest: 'Custom drone build',
  message: 'I would like to discuss a freestyle drone build.',
  consent: true,
  website: '',
};

async function fixture(options, run) {
  const server = createApp(options).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((r) => server.close(r));
  }
}

test('valid enquiry is passed to SMTP with fixed sender and recipient', async () => {
  let received;
  await fixture(
    {
      env: {
        SMTP_FROM: 'site@example.com',
        CONTACT_TO: 'owner@example.com',
        SITE_ORIGIN: 'http://localhost:5173',
      },
      transport: {
        sendMail: async (mail) => {
          received = mail;
        },
      },
    },
    async (url) => {
      const res = await fetch(`${url}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 200);
      assert.equal(received.to, 'owner@example.com');
      assert.equal(received.replyTo, payload.email);
      assert.ok(received.text.includes(payload.message));
    },
  );
});

test('structured quote specs and valid 3D/photo attachments are forwarded to SMTP', async () => {
  let received;
  await fixture(
    {
      env: {
        SMTP_FROM: 'site@example.com',
        CONTACT_TO: 'owner@example.com',
        SITE_ORIGIN: 'http://localhost:5173',
      },
      transport: {
        sendMail: async (mail) => {
          received = mail;
        },
      },
    },
    async (url) => {
      const sampleStl = Buffer.from('solid part\nendsolid part\n').toString('base64');
      const res = await fetch(`${url}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173' },
        body: JSON.stringify({
          ...payload,
          interest: '3D design & print',
          specs: {
            'Upload Path': '3D File (.stl/.obj/.3mf)',
            Material: 'PETG',
            Quantity: '2',
          },
          attachments: [
            {
              name: '../bracket.stl',
              contentBase64: sampleStl,
            },
          ],
        }),
      });
      assert.equal(res.status, 200);
      assert.ok(received.text.includes('SUBMITTED REQUIREMENTS'));
      assert.ok(received.text.includes('Material: PETG'));
      assert.equal(received.attachments.length, 1);
      assert.equal(received.attachments[0].filename, 'bracket.stl');
      assert.ok(received.attachments[0].content.toString().includes('solid part'));
    },
  );
});

test('missing consent, invalid input, and disallowed attachments are rejected before mail delivery', async () => {
  await fixture(
    { env: {}, transport: { sendMail: () => assert.fail('must not send') } },
    async (url) => {
      const badPayloads = [
        { ...payload, consent: false },
        { ...payload, email: 'bad\r\nBcc:test@example.com' },
        { ...payload, message: 'short' },
        { ...payload, website: 'bot' },
        {
          ...payload,
          attachments: [{ name: 'script.exe', contentBase64: Buffer.from('abc').toString('base64') }],
        },
      ];
      for (const data of badPayloads) {
        const res = await fetch(`${url}/api/contact`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        assert.equal(res.status, 400);
      }
    },
  );
});

test('missing SMTP configuration does not report false success', async () => {
  await fixture({ env: {} }, async (url) => {
    const res = await fetch(`${url}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.equal(res.status, 503);
  });
});

test('SMTP failures and cross-origin requests are handled', async () => {
  await fixture(
    {
      env: { SITE_ORIGIN: 'https://example.com' },
      transport: {
        sendMail: async () => {
          throw { code: 'ETIMEDOUT' };
        },
      },
    },
    async (url) => {
      let res = await fetch(`${url}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://untrusted.example' },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 403);
      res = await fetch(`${url}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://example.com' },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 502);
    },
  );
});

test('LAN dev origins and matching X-Forwarded-Host are allowed while untrusted cross-origins are blocked', async () => {
  await fixture(
    {
      env: {},
      transport: { sendMail: async () => {} },
    },
    async (url) => {
      const lanRes = await fetch(`${url}/api/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://192.168.1.40:5173',
          'X-Forwarded-Host': '192.168.1.40:5173',
        },
        body: JSON.stringify(payload),
      });
      assert.equal(lanRes.status, 200);

      const evilRes = await fetch(`${url}/api/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://evil.example',
        },
        body: JSON.stringify(payload),
      });
      assert.equal(evilRes.status, 403);
    },
  );
});

test('contact endpoint limits repeated submissions', async () => {
  await fixture({ env: {}, transport: { sendMail: async () => {} } }, async (url) => {
    for (let i = 0; i < 6; i++) {
      const res = await fetch(`${url}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, i === 5 ? 429 : 200);
    }
  });
});
