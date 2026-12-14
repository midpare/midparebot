import { EmbedBuilder, GuildMember } from 'discord.js';
import { Command } from '../../../managers/Command.js';
import { Utils } from '../../../structures/Utils.js';

export default new Command({
  name: '코인보유',
  aliases: ['코인보유량'],
  category: '코인',
  usage: '코인보유',
  description: '현재 갖고있는 코인을 확인합니다.',
  execute: async ({ interaction, client }) => {
    const { guildId, user: { id } } = interaction;
    const embed = new EmbedBuilder();
    const user = await Utils.requireDocument(client.context.models.gambling.findOne({ id, guildId }), 'Gambling account');
    
    if (user.coin.length < 1) {
      await Utils.reply(interaction, '보유한 코인이 없습니다.');
      return 0;
    }
    await interaction.deferReply()
    embed
    .setTitle(`${(<GuildMember>interaction.member).displayName}님의 코인 보유 현황`);
    
    for (const element of user.coin) {


      const url = `https://crix-api-endpoint.upbit.com/v1/crix/candles/days/?code=CRIX.UPBIT.${client.context.features.coin.get(element.name)}&count=1&to`
      const res = await fetch(url, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      })
      const coin = await res.json();

      const persent = Math.round((coin[0].tradePrice / element.money - 1) * 100 * 100) / 100;
      const persentShown = persent < 0 ? persent : '+' + persent;

      const profit = Math.round((coin[0].tradePrice - element.money) * element.count);
      const profitShown = profit < 0 ? profit.toLocaleString() : '+' + profit.toLocaleString();
      embed.addFields({ name: element.name, value: `수량: ${element.count.toLocaleString()}개, 평단가: ${Math.floor(element.money).toLocaleString()}원\n손익: ${profitShown}원(${persentShown}%)`, inline: false});
    }
    await interaction.editReply({ embeds: [embed] });
    return 1;
  },
});