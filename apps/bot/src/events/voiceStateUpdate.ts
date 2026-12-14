import { Events, TextChannel } from 'discord.js';
import { MidpareClient } from '../structures/Client.js';
import { Event } from '../managers/Event.js';
import { Utils } from '../structures/Utils.js';

export default new Event({
  name: Events.VoiceStateUpdate,
  execute: async (client: MidpareClient, oldState, newState) => {
    const guild = await Utils.requireDocument(
      client.context.models.guild.findOne({ id: newState.guild.id }),
      `Guild configuration for ${newState.guild.id}`,
    );
    const logChannel = <TextChannel>newState.guild.channels.cache.get(guild.log.voice);

    if (!logChannel || oldState.channelId == newState.channelId || oldState.member?.user.bot)
      return;

    const date = new Date().getTime();
    if (!oldState.channelId && newState.channelId) {
      logChannel.send(`<t:${date.toString().substring(0, 10)}>\n${newState.member?.displayName}님이 "${newState.channel?.name}"채널에 입장했습니다.`);  
    } else if (oldState.channelId && !newState.channelId) {
      logChannel.send(`<t:${date.toString().substring(0, 10)}>\n${oldState.member?.displayName}님이 "${oldState.channel?.name}"채널에서 퇴장했습니다.`);
    }
  }
});
