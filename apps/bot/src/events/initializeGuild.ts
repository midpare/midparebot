import { Guild } from 'discord.js';
import { MidpareClient } from '../structures/Client.js';
import { Utils } from '../structures/Utils.js';

export async function initializeGuild(client: MidpareClient, guild: Guild): Promise<void> {
  const guildWrite = await client.context.models.guild.updateOne(
    { id: guild.id },
    { $setOnInsert: { id: guild.id } },
    { upsert: true },
  );
  Utils.assertMatched(guildWrite, `Guild configuration for ${guild.id}`);

  const members = await guild.members.fetch();
  const memberIds = Array.from(members.keys());
  const batchSize = 500;

  for (let start = 0; start < memberIds.length; start += batchSize) {
    const batch = memberIds.slice(start, start + batchSize);
    const result = await client.context.models.config.bulkWrite(
      batch.map(id => ({
        updateOne: {
          filter: { id, guildId: guild.id },
          update: {
            $setOnInsert: {
              id,
              guildId: guild.id,
              slangs: [],
              warning: 0,
              banTime: 0,
              MuteTime: 0,
            },
          },
          upsert: true,
        },
      })),
      { ordered: false },
    );

    if (result.matchedCount + result.upsertedCount !== batch.length)
      throw new Error(`Failed to initialize all member configurations for guild ${guild.id}`);
  }
}
