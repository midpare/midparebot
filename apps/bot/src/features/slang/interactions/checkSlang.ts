import { ActionRowBuilder, ButtonBuilder } from '@discordjs/builders';
import { ButtonInteraction, ButtonStyle, Colors, EmbedBuilder } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { Utils } from '../../../structures/Utils.js';

export default new Interaction<ButtonInteraction, null>({
  name: 'check slang',
  execute: async ({ interaction, client }) => {
    await interaction.deferUpdate();
    
    const { user: { id }, guildId } = interaction;
    if (!guildId) {
      await Utils.reply(interaction, "서버에서 명령어를 실행해주세요.");
      return;
    }

    const guild = await Utils.requireDocument(client.context.models.guild.findOne({ id: guildId }), 'Guild configuration');
    const row = new ActionRowBuilder<ButtonBuilder>().setComponents(
      new ButtonBuilder()
        .setCustomId('delete dm message')
        .setLabel('메시지 삭제')
        .setStyle(ButtonStyle.Primary),
    );
    
    if (!guild.slangAvailible.includes(id)) {
      const embed = new EmbedBuilder()
        .setTitle('망언을 확인할 권한이 없습니다.')
        .setDescription('망언을 보유한 유저만이 다른 유저의 망언을 확인할 수 있습니다.')
        .setColor(Colors.Red);
      await interaction.user.send({ embeds: [embed], components: [row] });
      return;
    }
    
    const targetId = interaction.message.embeds[0].data.title?.split('(')[1]?.split(')')[0];
    if (!targetId) {
      return;
    }
    const user = await Utils.requireDocument(client.context.models.config.findOne({ id: targetId, guildId }), 'Target member configuration');
    
    for (let i = 0; i < user.slangs.length; i++) {
      user.slangs[i] = `${i + 1}. ${user.slangs[i]}`;
    }

    const username = await Utils.getUsername(client, guildId, targetId);
    const embed = new EmbedBuilder()
      .setTitle(`${username}(${user.id})님의 망언`)
      .setDescription(user.slangs.join('\n'));
    
    await interaction.user.send({ embeds: [embed], components: [row] });
  },
});
