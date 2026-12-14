import { Events, Guild } from 'discord.js';
import { Event } from '../managers/Event.js';
import { MidpareClient } from '../structures/Client.js';
import { initializeGuild } from './initializeGuild.js';

export default new Event({
  name: Events.GuildCreate,
  execute: async (client: MidpareClient, guild: Guild) => {
    await initializeGuild(client, guild);
  },
});
