import { EmbedBuilder } from 'discord.js';
import { Command } from '../../../managers/Command.js';
import { Utils } from '../../../structures/Utils.js';

export default new Command({
  name: '장비보유',
  category: '강화',
  usage: '장비보유',
  description: '현재 보유한 장비를 확인합니다.',
  execute: async ({ interaction, client }) => {
    const { guildId, user: { id } } = interaction;
    if (!guildId) {
      await Utils.reply(interaction, "서버에서 명령어를 실행해주세요.");
      return 0;
    }
    const user = await Utils.requireDocument(client.context.models.gambling.findOne({ guildId, id }), 'Gambling account');

    if (!user.items[0]) {
      await Utils.reply(interaction, '보유한 장비가 없습니다.');
      return 0;
    }

    const items = user.items.map((e: { name: String, rank: number }) => {
      return {
        name: e.name,
        value: `강화 횟수: ${e.rank}강`,
        inline: false,
      }
    });

    const embed = new EmbedBuilder()
      .setTitle(`${interaction.user.displayName}님의 장비`)
      .setDescription(`${items.length}/5개 보유중`)
      .setFields(items);
    
    await interaction.reply({ embeds: [embed] });
    return 1;
  },
});