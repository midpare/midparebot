import { ApplicationCommandOptionType, GuildMember, VoiceChannel } from 'discord.js';
import { Command } from '../../../managers/Command.js';
import { Utils } from '../../../structures/Utils.js';

export default new Command({
  name: '알람',
  category: '관리자',
  usage: '알람 <유저>',
  description: '헤드셋과 마이크를 모두 끈 유저를 여러번 이동시킵니다.',
  options: [
    {
      name: '유저',
      description: '알람을 할 유저를 입력합니다.',
      type: ApplicationCommandOptionType.User,
      required: true,
    }
  ],
  execute: async ({ interaction, options, client }) => {
    const target = options.getMember('유저');
    
    const { guildId } = interaction;

    if (!guildId)
      return 0;

    const guild = await Utils.requireDocument(client.context.models.guild.findOne({ id: guildId }), 'Guild configuration');

    const channel1 = <VoiceChannel>interaction.guild?.channels.cache.get(guild.alarm[0] ?? '0');
    const channel2 = <VoiceChannel>interaction.guild?.channels.cache.get(guild.alarm[1] ?? '0');

    if (!channel1 || !channel2) {
      await Utils.reply(interaction, '알람채널을 등록해주시기 바랍니다.');
      return 0;
    }
    
    if (!(target instanceof GuildMember)) {
      await Utils.reply(interaction, '정확한 유저를 입력해주시기 바랍니다.');
      return 0;
    }

    if (client.context.features.alarmMembers.get(target.id)) {
      await Utils.reply(interaction, '이미 알람을 작동중인 유저입니다.');
      return 0;
    }

    if (target.user.bot) {
      await Utils.reply(interaction, client.context.messages.admin.alarm.bot);
      return 0;
    }

    if (target.voice.channelId == null) {
      await Utils.reply(interaction, client.context.messages.missingVoiceChannelUser);
      return 0;
    }

    if (!target.voice.selfDeaf) {
      await Utils.reply(interaction, client.context.messages.admin.alarm.missingSelfDeaf);
      return 0;
    }


    const userChannel = target.voice.channel;
    await target.voice.setChannel(channel1);
    client.context.features.alarmMembers.set(target.id, target);
    
    await Utils.reply(interaction, '성공적으로 알람을 작동했습니다!');
    
    const previousInterval = setInterval(() => {
      if (target.voice.channelId == null || !target.voice.selfDeaf)
        return;
      void target.voice.setChannel(channel1).catch(error => console.error('Failed to move alarm target to the first channel:', error));
      void target.voice.setChannel(channel2).catch(error => console.error('Failed to move alarm target to the second channel:', error));
    }, 1000);
    
    setTimeout(() => {
      clearInterval(previousInterval);
      void target.voice.setChannel(userChannel).catch(error => console.error('Failed to restore alarm target voice channel:', error));
      client.context.features.alarmMembers.delete(target.id);
    }, 5000);
    return 1;
  },
});
