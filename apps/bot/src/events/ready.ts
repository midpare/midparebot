import { Events, ChannelType, REST, Routes } from 'discord.js';
import { Event } from '../managers/Event.js';
import { MidpareClient } from '../structures/Client.js';
import { startApiServer } from '../api/server.js';
import { initializeGuild } from './initializeGuild.js';

export default new Event({
  name: Events.ClientReady,
  execute: async (client: MidpareClient) => {
    for (const guild of client.guilds.cache.values()) {
      await initializeGuild(client, guild);
    }

    startApiServer(client);
    console.log(`Successfully logged in to ${client.guilds.cache.size} servers!`);
  },
});
