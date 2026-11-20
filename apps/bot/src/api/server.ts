import express from 'express';
import { MidpareClient } from '../structures/Client.js';
import { createGuildRouter } from './routes/guildRoutes.js';
import { createMatchRouter } from './routes/matchRoutes.js';

export function startApiServer(client: MidpareClient) {
  const app = express();

  app.use(express.json());

  const port = Number(process.env.BOT_API_PORT ?? 3001);

  app.use("/guilds", createGuildRouter(client))
  app.use("/guilds", createMatchRouter(client))
  app.listen(port, '127.0.0.1', () => {
    console.log(`[Bot API] listening on http://127.0.0.1:${port}`);
  });
}