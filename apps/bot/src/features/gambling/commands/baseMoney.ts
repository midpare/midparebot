import { Command } from '../../../managers/Command.js';
import { Utils } from '../../../structures/Utils.js';

export default new Command({
  name: '기초자금',
  aliases: ['초기자금', '돈', 'ㄷ', '기본자금'],
  category: '도박',
  usage: '기초자금',
  description: '기초자금 25,000원을 획득합니다. 돈이 0원일때만 명령어 사용이 가능합니다. 쿨타임: 30초',
  execute: async ({ interaction, client }) => {
    const { guildId, user: { id } } = interaction;
    const user = await client.context.models.gambling.findOne({ id, guildId });
    if (!user) {
      await Utils.reply(interaction, '가입되지 않은 유저입니다 /가입 을 통해 가입해주시기 바랍니다.');
      return 0;
    }

    if (user.money > 0 || user.coin[0]) {
      await Utils.reply(interaction, client.context.messages.gambling.baseMoney.haveMoney);
      return 0;
    }

    const time = new Date().getTime();
    const coolTime = 30 * 1000;
    const userTime = user.baseMoneyTime;
    
    if (time - userTime < coolTime) {
      await Utils.reply(interaction, client.context.messages.coolTime(Math.round((coolTime - (time - userTime)) / 1000)));
      return 0;
    }

    const baseMoney = 25000;

    Utils.assertMatched(await client.context.models.gambling.updateOne({ id, guildId }, { $set: { money: baseMoney, baseMoneyTime: time } }), 'gambling update')
    await interaction.reply(client.context.messages.gambling.baseMoney.success(baseMoney));
    return 1;
  },
});
