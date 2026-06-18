import { Events } from 'discord.js';
import { Event } from '../managers/Event.js';
import { MidpareClient } from '../structures/Client.js';
import { startApiServer } from '../api/server.js';

export default new Event({
  name: Events.ClientReady,
  execute: async (client: MidpareClient) => {
    startApiServer(client);
    
    for (const guild of client.guilds.cache.values()) {
      const exist = await client.models.guild.findOne({ id: guild.id });

      if (exist)
        continue;

      await client.models.guild.create({
        id: guild.id,
        name: guild.name,
      });
      const members = await guild.members.fetch();
      for (const member of members.values()) {
        const { id, displayName: name, guild: { id: guildId } } = member;

        const exist = await client.models.config.findOne({ id, name, guildId });
        if (exist)
          return;

        const newUser = new client.models.config({ id, name, guildId });
        newUser.save();
      }
    }
    console.log(`Successfully logged in to ${client.guilds.cache.size} servers!`);
  },
});