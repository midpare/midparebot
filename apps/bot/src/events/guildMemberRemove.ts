import { Events, TextChannel } from 'discord.js';
import { MidpareClient } from '../structures/Client.js';
import { Event } from '../managers/Event.js';
import { Utils } from '../structures/Utils.js';

export default new Event({
  name: Events.GuildMemberRemove,
  execute: async (client: MidpareClient, member) => {
    const { id, guild: { id: guildId } } = member;
    (await client.context.models.config.deleteOne({ id, guildId })).deletedCount;

    const guild = await Utils.requireDocument(
      client.context.models.guild.findOne({ id: guildId }),
      `Guild configuration for ${guildId}`,
    );
    const logChannel = <TextChannel>member.guild.channels.cache.get(guild.log.join);
    if (!logChannel)
      return;

    const date = new Date().getTime()
    logChannel.send(`<t:${date.toString().substring(0, 10)}>\n${member.displayName}#${member.user.tag}님이 퇴장했습니다.`);
  }
});
