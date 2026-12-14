import { Client, ClientOptions } from 'discord.js';
import { BotContext } from './BotContext.js';

export class MidpareClient extends Client {
  public readonly context: BotContext;

  constructor(options: ClientOptions) {
    super(options);
    this.context = new BotContext();
  }
}
