import { Utils } from '../../../structures/Utils.js';
import { ApplicationCommandOptionType } from 'discord.js';
import { Command } from '../../../managers/Command.js';

export default new Command({
  name: '코인풀매도',
  category: '코인',
  usage: '코인풀매도 <코인이름>',
  description: '현재 갖고있는 코인을 전부 판매합니다.',
  options: [
    {
      name: '이름',
      description: '판매할 코인의 이름을 입력합니다.',
      type: ApplicationCommandOptionType.String,
      required: true,
    },
  ],
  execute: async ({ interaction, options, client }) => {
    const { guildId, user: { id } } = interaction;
    const user = await Utils.requireDocument(client.context.models.gambling.findOne({ id, guildId }), 'Gambling account');
    const coinName = options.getString('이름', true);
    const userCoin = user.coin.filter((element: { name: string }) => element.name == coinName)[0];

    const coinId = client.context.features.coin.get(coinName)
    if (!coinId) {
      await Utils.reply(interaction, '정확한 코인을 입력해주시기바랍니다.');
      return 0;
    }

    const url = `https://crix-api-endpoint.upbit.com/v1/crix/candles/days/?code=CRIX.UPBIT.${coinId}&count=1&to`
    const res = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    })
    const coin = await res.json();
    
    if (!coin) {
      await Utils.reply(interaction, '정확한 코인을 입력해주시기바랍니다.');
      return 0;
    }

    if (!userCoin) {
      await Utils.reply(interaction, '이 코인을 가지고 있지 않습니다.');
      return 0;
    }

    const coinMoney = coin[0].tradePrice;
    const count = userCoin.count;
    const money = coinMoney * count;

    const profit = Math.floor((coinMoney - userCoin.money) * count).toLocaleString();
    const profitShown = money < userCoin.money * count ? profit : '+' + profit;

    const persent = Math.round((coinMoney / userCoin.money - 1) * 100 * 100) / 100;
    const persentShown = persent < 0 ? persent : '+' + persent;

    Utils.assertMatched(await client.context.models.gambling.updateOne({ id, guildId }, { $pull: { coin: userCoin }, $inc: { money: Math.round(money) } }), 'gambling update')
    await interaction.reply(`성공적으로 ${coinName} ${count.toLocaleString()}개를 ${money.toLocaleString()}원(개당 ${coinMoney}원)에 판매했습니다!\n손익: ${profitShown}원(${persentShown}%)`);
    return 1;
  },
});