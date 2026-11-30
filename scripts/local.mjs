import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, statSync } from 'node:fs';
import { createConnection, createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const fingerprint = createHash('sha256').update(root).digest('hex').slice(0, 12);
const stateDir = join(tmpdir(), `enset-${process.getuid()}-${fingerprint}`);
const socketPath = join(stateDir, 'stop.sock');
const action = process.argv[2];

if (action === 'start') {
  if (process.versions.node.split('.')[0] !== '22') {
    console.error('Node.js 22 est requis pour Angular.');
    process.exitCode = 1;
  } else {
    start();
  }
} else if (action === 'stop') {
  const connection = createConnection(socketPath);
  connection.on('error', error => {
    console.error(`Arrêt impossible : ${error.code}.`);
    process.exitCode = 1;
  });
  connection.on('end', () => console.log('Applications locales arrêtées.'));
} else {
  console.error('Usage : node scripts/local.mjs start|stop');
  process.exitCode = 1;
}

function start() {
  mkdirSync(stateDir, { recursive: true, mode: 0o700 });
  const directory = statSync(stateDir);
  if (directory.uid !== process.getuid() || (directory.mode & 0o077) !== 0) {
    throw new Error('Le répertoire du socket doit être privé.');
  }

  const children = new Set();
  let stopping = false;
  const server = createServer(connection => {
    stop();
    if (children.size === 0) connection.end();
    else server.once('children-stopped', () => connection.end());
  });
  server.on('error', error => {
    console.error(`Démarrage impossible : ${error.code} (${socketPath}).`);
    process.exitCode = 1;
  });
  server.listen(socketPath, () => {
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
    if (process.env.KEYCLOAK_HOME) {
      launch('Keycloak', join(process.env.KEYCLOAK_HOME, 'bin', 'kc.sh'),
        ['start-dev', '--http-host=127.0.0.1', '--hostname=http://127.0.0.1:8080'], root);
    }
    for (const service of ['inventory-service', 'order-service']) {
      launch(service, 'mvn', ['spring-boot:run'], join(root, 'part2-microservices', 'backend', service));
    }
    launch('Angular', 'npm', ['start'], join(root, 'part2-microservices/frontend/ecom-app'));
  });

  function launch(name, file, args, cwd) {
    const child = spawn(file, args, { cwd, detached: true, stdio: ['ignore', 'inherit', 'inherit'] });
    children.add(child);
    child.once('error', error => {
      console.error(`${name} : ${error.message}`);
    });
    child.once('close', (code, signal) => {
      if (!stopping) {
        process.exitCode = 1;
        console.error(`${name} s’est arrêté (${code ?? signal ?? 'erreur'}).`);
        stop();
      }
      children.delete(child);
      if (children.size === 0) server.emit('children-stopped');
    });
  }

  function stop() {
    if (stopping) return;
    stopping = true;
    server.close();
    for (const child of children) {
      if (!child.pid) continue;
      try {
        process.kill(-child.pid, 'SIGTERM');
      } catch (error) {
        if (error.code !== 'ESRCH') {
          console.error(error.message);
          process.exitCode = 1;
        }
      }
    }
  }
}
