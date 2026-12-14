import { loadImage } from 'canvas';
import { ButtonInteraction, channelLink, ChannelType, GuildMember } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { Gomoku } from '../GomokuSession.js';

export default new Interaction<ButtonInteraction, Array<GuildMember>>({
  name: 'accept gomoku',
  execute: async ({ interaction, options, client }) => {
    await interaction.deferUpdate();

    const { data: players } = options;
    const baseImage = await loadImage(`${process.cwd()}/assests/gomoku.png`);
    const gomoku = new Gomoku(client, baseImage, players);

    for (const { id } of players) {
      client.context.features.gomoku.set(id, gomoku);
    }
    
    const { file, embed, components } = gomoku;

    await options.message.delete();
    if (interaction.channel?.type == ChannelType.GuildText) {      
      const message = await interaction.channel?.send({ embeds: [embed], components, files: [file] });
      gomoku.setInteractionOptions(message!);
    }
  },
});