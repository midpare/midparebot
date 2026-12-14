import { ApplicationCommandOptionType, EmbedBuilder } from 'discord.js';
import { Command } from '../../../managers/Command.js';
import { Utils } from '../../../structures/Utils.js';

export default new Command({
  name: '랭킹',
  aliases: ['순위'],
  category: '도박',
  usage: '랭킹',
  description: '이 서버의 도박 순위를 확인합니다.',
  options: [
      {
        name: '범위',
        description: '어디까지의 랭킹을 확인할지 선택합니다.',
        type: ApplicationCommandOptionType.String,
        required: true,
        choices: [
          {
            name: '서버',
            value: '서버',
          },
          {
            name: '전체',
            value: '전체',
          },
        ],
      },
  ],
  execute: async ({ interaction, options, client }) => {
    const { guildId } = interaction;

    if (!guildId) {
      await Utils.reply(interaction, "서버에서 명령어를 실행해주세요.");
      return 0;
    }
    
    const range = options.getString('범위');
    const embed = new EmbedBuilder()
    .setTitle('랭킹')
    .setDescription('유저의 돈 순위를 확인합니다.');
    if (range == '서버') {
      const users = await client.context.models.gambling.find({ money: { $gt: 0 }, guildId }).sort({ money: -1 });

      for (const user of users) {
        const displayName = await Utils.getUsername(client, guildId, user.id);
        embed.addFields({ name: displayName, value: `${user.money.toLocaleString()}원`, inline: false });
      }
    } else if (range == '전체') {
      const users = await client.context.models.gambling.find({ money: { $gt: 0 } }).sort({ money: -1 });

      for (const user of users) {
        const displayName = await Utils.getUsername(client, guildId, user.id);
        embed.addFields({ name: displayName, value: `${user.money.toLocaleString()}원`, inline: false });
      }
    }
    await interaction.reply({ embeds: [embed] });
    return 1;
  },
});