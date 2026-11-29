import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { generateKeyPairSync, sign } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'integration', alg: 'RS256', use: 'sig' };
const jwks = createServer((request, response) => {
  if (request.url !== '/realms/integration/protocol/openid-connect/certs') {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ keys: [jwk] }));
});
jwks.listen(0, '127.0.0.1');
await once(jwks, 'listening');
const issuer = `http://127.0.0.1:${jwks.address().port}/realms/integration`;

function token(subject, roles, overrides = {}) {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: issuer, sub: subject, aud: ['ecom-api'], iat: now - 600, exp: now + 300,
    realm_access: { roles }, ...overrides
  };
  const data = `${encode({ alg: 'RS256', kid: jwk.kid })}.${encode(claims)}`;
  return `${data}.${sign('RSA-SHA256', Buffer.from(data), privateKey).toString('base64url')}`;
}

const processes = [];
async function start(service, extraEnv = {}) {
  const jar = fileURLToPath(new URL(`../backend/${service}/target/${service}-0.1.0-SNAPSHOT.jar`, import.meta.url));
  const child = spawn('java', ['-jar', jar, '--server.port=0', '--server.address=127.0.0.1'], {
    env: { ...process.env, ...extraEnv, KEYCLOAK_ISSUER: issuer, FRONTEND_ORIGIN: 'http://localhost:4200' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  child.stderr.pipe(process.stderr);
  processes.push(child);
  let output = '';
  let startupError;
  child.once('error', error => { startupError = error; });
  child.stdout.on('data', chunk => { output += chunk; });

  for (let attempt = 0; attempt < 150 && child.exitCode === null; attempt++) {
    if (startupError) throw startupError;
    const port = output.match(/Tomcat started on port (\d+)/)?.[1];
    if (port) return `http://127.0.0.1:${port}`;
    await delay(200);
  }
  throw new Error(`${service} n’a pas démarré.\n${output}`);
}

async function check(label, url, expected, jwt) {
  const response = await fetch(url, {
    headers: jwt ? { Authorization: `Bearer ${jwt}` } : {},
    signal: AbortSignal.timeout(5000)
  });
  assert.equal(response.status, expected, label);
  console.log(`${label} — ${response.status}`);
  return response;
}

try {
  const inventory = await start('inventory-service');
  const order = await start('order-service', { INVENTORY_URL: inventory });
  const paths = [
    `${inventory}/api/products`, `${inventory}/api/products/P01`,
    `${order}/api/orders`, `${order}/api/orders/O01`
  ];

  for (const url of paths) {
    await check(`Sans jeton ${new URL(url).pathname}`, url, 401);
  }

  const identities = [
    ['profil ADMIN et USER', token('integration-admin', ['USER', 'ADMIN']), [200, 200, 200, 200]],
    ['profil USER', token('integration-user', ['USER']), [403, 200, 200, 200]],
    ['profil ADMIN seul', token('integration-admin-only', ['ADMIN']), [200, 200, 403, 403]],
    ['autorités étrangères à la realm', token('integration-no-role', [], {
      scope: 'USER ADMIN',
      resource_access: { 'ecom-api': { roles: ['USER', 'ADMIN'] } }
    }), [403, 403, 403, 403]],
    ['audiences multiples dont ecom-api', token('integration-multi-aud', ['USER'], {
      aud: ['account', 'ecom-api']
    }), [403, 200, 200, 200]]
  ];
  for (const [label, jwt, statuses] of identities) {
    for (const [index, url] of paths.entries()) {
      const response = await check(`${label} ${new URL(url).pathname}`, url, statuses[index], jwt);
      if (index === 3 && statuses[index] === 200) {
        const detail = await response.json();
        assert.equal(detail.items[0].name, 'Écran', 'Nom obtenu via OpenFeign');
        assert.equal(detail.total, 2900);
        console.log('Détail O01 — Écran, total 2900 MAD');
      }
    }
  }

  const jwt = identities[0][1];
  const [header, payload, signature] = jwt.split('.');
  const invalidSignature = `${header}.${payload}.${signature[0] === 'A' ? 'B' : 'A'}${signature.slice(1)}`;
  const invalidTokens = [
    ['Jeton expiré', token('integration-admin', ['ADMIN'], { exp: Math.floor(Date.now() / 1000) - 180 })],
    ['Jeton pas encore valide', token('integration-admin', ['ADMIN'], { nbf: Math.floor(Date.now() / 1000) + 180 })],
    ['Audience absente', token('integration-admin', ['ADMIN'], { aud: undefined })],
    ['Audience incorrecte', token('integration-admin', ['ADMIN'], { aud: ['autre-api'] })],
    ['Issuer incorrect', token('integration-admin', ['ADMIN'], { iss: `${issuer}/incorrect` })],
    ['Signature invalide', invalidSignature],
    ['Jeton malformé', 'invalide']
  ];
  for (const [label, invalid] of invalidTokens) {
    for (const url of [paths[0], paths[2]]) {
      await check(`${label} ${new URL(url).pathname}`, url, 401, invalid);
    }
  }

  const reader = token('integration-reader', ['USER']);
  await check('Produit inexistant', `${inventory}/api/products/inconnu`, 404, reader);
  await check('Commande inexistante', `${order}/api/orders/inconnue`, 404, reader);

  for (const url of [paths[0], paths[2]]) {
    for (const [origin, status] of [['http://localhost:4200', 200], ['http://localhost:4300', 403]]) {
      const response = await fetch(url, {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'GET',
          'Access-Control-Request-Headers': 'Authorization'
        },
        signal: AbortSignal.timeout(5000)
      });
      assert.equal(response.status, status);
      assert.equal(response.headers.get('access-control-allow-origin'), status === 200 ? origin : null);
      console.log(`CORS ${new URL(url).pathname} depuis ${origin} — ${status}`);
    }
  }
} finally {
  for (const child of processes) child.kill();
  jwks.close();
}
