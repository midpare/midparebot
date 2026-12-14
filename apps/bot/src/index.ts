import 'dotenv/config';
import mongoose from 'mongoose';
import { MidpareClient } from './structures/Client.js';
import { Utils } from './structures/Utils.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const client = new MidpareClient({ intents: 131071 });

async function startBot(): Promise<void> {
  try {
    const mongoUrl = process.env.MONGO_DB_URL;
    const discordToken = process.env.DISCORD_TOKEN;

    if (!mongoUrl)
      throw new Error('MONGO_DB_URL is not configured');
    if (!discordToken)
      throw new Error('DISCORD_TOKEN is not configured');

    mongoose.set('strictQuery', false);
    await mongoose.connect(mongoUrl);

    const handlerFiles: string[] = [];
    Utils.getPath(handlerFiles, path.join(__dirname, 'handler'));

    const handlerOrder = ['model', 'events', 'commands', 'features', 'intervals'];
    handlerFiles.sort((a, b) => handlerOrder.indexOf(path.parse(a).name) - handlerOrder.indexOf(path.parse(b).name));

    for (const handlerPath of handlerFiles) {
      const handler = (await import(handlerPath)).default;
      await handler(client);
    }

    await client.login(discordToken);
  } catch (error) {
    console.error('Failed to start Midparebot:', error);
    await mongoose.disconnect().catch(disconnectError => {
      console.error('Failed to disconnect MongoDB after startup failure:', disconnectError);
    });
    process.exitCode = 1;
  }
}

void startBot();
