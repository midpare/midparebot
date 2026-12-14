import { Events, GuildMember, TextChannel } from 'discord.js';
import { Event } from '../managers/Event.js';
import { MidpareClient } from '../structures/Client.js';
import { Utils } from '../structures/Utils.js';

export default new Event({
  name: Events.GuildMemberAdd,
  execute: async (client: MidpareClient, member: GuildMember) => {
    const { id, guild: { id: guildId } } = member;
    const guild = await Utils.requireDocument(
      client.context.models.guild.findOne({ id: guildId }),
      `Guild configuration for ${guildId}`,
    );

    if (guild.baseRole && guild.baseRole != '0')
      await member.roles.add(guild.baseRole);

    const configWrite = await client.context.models.config.updateOne(
      { id, guildId },
      {
        $setOnInsert: {
          id,
          guildId,
          slangs: [],
          warning: 0,
          banTime: 0,
          MuteTime: 0,
        },
      },
      { upsert: true },
    );
    Utils.assertMatched(configWrite, `Member configuration for ${id} in ${guildId}`);

    const channel = <TextChannel>client.guilds.cache.get(member.guild.id)?.channels.cache.get(guild.log.join);

    if (!channel)
      return;

    const date = new Date().getTime();
    channel?.send(`<t:${date.toString().substring(0, 10)}>\n${member.displayName}#${member.user.tag}님이 서버에 입장하였습니다.`);
  },
});
