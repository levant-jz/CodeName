import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import { Server } from 'socket.io';
import { registerSocketHandlers } from './socketHandlers.js';
import { roomManager } from './roomManager.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isDev = process.env.NODE_ENV !== 'production';

async function main() {
  const app = Fastify({ logger: true });

  await app.register(cors, {
    origin: isDev ? true : process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  });

  app.get('/health', async () => ({ ok: true }));

  app.get('/api/room/:code', async (req) => {
    const { code } = req.params as { code: string };
    const room = roomManager.getRoom(code);
    return {
      exists: !!room,
      code: code.toUpperCase(),
      playerCount: room?.players.length ?? 0,
      phase: room?.phase,
    };
  });

  const clientDist = path.join(__dirname, '../../client/dist');
  await app.register(fastifyStatic, {
    root: clientDist,
    prefix: '/',
  });

  app.setNotFoundHandler((req, reply) => {
    if (req.method === 'GET' && !req.url.startsWith('/socket.io')) {
      return reply.sendFile('index.html');
    }
    return reply.code(404).send({ error: 'Not found' });
  });

  await app.listen({ port: PORT, host: '0.0.0.0' });

  const io = new Server(app.server, {
    cors: {
      origin: isDev ? true : process.env.CORS_ORIGIN || 'http://localhost:5173',
      credentials: true,
    },
  });

  registerSocketHandlers(io);
  console.log(`Server running on http://localhost:${PORT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
