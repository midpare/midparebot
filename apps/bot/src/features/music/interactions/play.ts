import { StringSelectMenuInteraction, GuildMember, BaseGuildTextChannel } from 'discord.js';
import { createAudioPlayer, getVoiceConnection, joinVoiceChannel } from '@discordjs/voice'
import { Interaction } from '../../../managers/Interaction.js';
import { Music } from '../Music.js';
import { Utils } from '../../../structures/Utils.js';

export default new Interaction<StringSelectMenuInteraction, string>({
  name: 'play music',
  execute: async ({ interaction, client }) => {
    const { guild, member } = interaction;
    if (!guild || !(member instanceof GuildMember))
      return;

    if (!member.voice.channelId) {
      await interaction.reply({ content: '먼저 음성채널에 접속해주시기 바랍니다.', ephemeral: true });
      return;
    }

    await interaction.deferUpdate();

    const { id, voiceAdapterCreator } = guild;
    const { music: { channel: channelId, message: messageId } } = await Utils.requireDocument(
      client.context.models.guild.findOne({ id }),
      'Guild configuration',
    );
    const channel = await guild.channels.fetch(channelId)
    if (!(channel instanceof BaseGuildTextChannel))
      return;

    const musicMesssage = (await channel.messages.fetch()).filter(e => e.id == messageId).first();

    const connection = getVoiceConnection(id) ?? joinVoiceChannel({
      channelId: member.voice.channelId,
      guildId: id,
      adapterCreator: voiceAdapterCreator,
      selfDeaf: false,
    });

    const { message, data: { url, search, title, duration } } = client.context.registries.interactionOptions.get(interaction.values[0])!
    await message.delete();

    const data = {
      url,
      title,
      search,
      duration,
      requestBy: member.displayName,
    }
    const player = createAudioPlayer();

    let music = client.context.features.music.get(id);
    if (!music) {
      music = new Music(connection, player, musicMesssage!)
      client.context.features.music.set(id, music);
    } else if (music && !music.currunt) {
      music.connection = connection;
    }

    await music.pushData(data);
  },
});
