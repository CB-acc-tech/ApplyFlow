import { beforeAll, afterAll, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-must-be-at-least-32-chars-long!';

let mongoServer = null;
let localMongodProc = null;
let localDbDir = null;

function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}

function findLocalMongodBinary() {
  const candidates = [
    process.env.MONGOMS_SYSTEM_BINARY,
    'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe',
    'C:\\Program Files\\MongoDB\\Server\\7.0\\bin\\mongod.exe',
    'C:\\Program Files\\MongoDB\\Server\\6.0\\bin\\mongod.exe',
  ].filter(Boolean);

  return candidates.find((p) => fs.existsSync(p)) || null;
}

function waitForMongodReady(proc, timeoutMs = 15_000) {
  return new Promise((resolve, reject) => {
    let buffer = '';
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error(`Timed out waiting for local mongod.\n${buffer.slice(-1000)}`));
    }, timeoutMs);

    const onData = (chunk) => {
      buffer += chunk.toString();
      if (buffer.includes('Waiting for connections')) {
        cleanup();
        resolve();
      }
    };

    const onExit = (code) => {
      cleanup();
      reject(new Error(`mongod exited early with code ${code}.\n${buffer.slice(-1000)}`));
    };

    const cleanup = () => {
      clearTimeout(timer);
      proc.stdout?.off('data', onData);
      proc.stderr?.off('data', onData);
      proc.off('exit', onExit);
    };

    proc.stdout?.on('data', onData);
    proc.stderr?.on('data', onData);
    proc.once('exit', onExit);
  });
}

beforeAll(async () => {
  let uri = process.env.MONGODB_TEST_URI;

  if (!uri) {
    const localBinary = findLocalMongodBinary();
    if (localBinary) {
      const port = await findFreePort();
      localDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'applyflow-mongod-'));
      localMongodProc = spawn(
        localBinary,
        ['--dbpath', localDbDir, '--port', String(port), '--bind_ip', '127.0.0.1'],
        { stdio: ['ignore', 'pipe', 'pipe'] }
      );
      await waitForMongodReady(localMongodProc);
      uri = `mongodb://127.0.0.1:${port}/applyflow_test`;
    } else {
      mongoServer = await MongoMemoryServer.create();
      uri = mongoServer.getUri('applyflow_test');
    }
  }

  await connectDatabase(uri);
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const collection of Object.values(collections)) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  await disconnectDatabase();
  if (mongoServer) {
    await mongoServer.stop();
  }
  if (localMongodProc) {
    localMongodProc.kill('SIGTERM');
    await new Promise((resolve) => {
      localMongodProc.once('exit', resolve);
      setTimeout(resolve, 2000);
    });
  }
  if (localDbDir && fs.existsSync(localDbDir)) {
    try {
      fs.rmSync(localDbDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup race on Windows file handles.
    }
  }
});
