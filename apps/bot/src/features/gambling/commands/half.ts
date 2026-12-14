import { Command } from '../../../managers/Command.js';
import { Utils } from '../../../structures/Utils.js';

export default new Command({
  name: '하프',
  aliases: ['ㅎㅍ'],
  category: '도박',
  usage: '하프',
  description: '자신의 돈의 절반을 걸고 도박을 진행합니다. (성공시: 2배, 실패시: 0배)',
  execute: async ({ interaction, client }) => {
    const { guildId, user: { id } } = interaction;
    const user = await Utils.requireDocument(client.context.models.gambling.findOne({ id, guildId }), 'Gambling account');

    if (user.money == 0) {
      await Utils.reply(interaction, client.context.messages.noneMoney);
      return 0;
    }

    const money = Math.floor(user.money);
    const random = Math.floor(Math.random() * 2);

    if (random == 1) {
      Utils.assertMatched(await client.context.models.gambling.updateOne({ id, guildId }, { $set: { money: Math.floor(money * 1.5) } }), 'gambling update')
      await interaction.reply(client.context.messages.gambling.successGamb(user.money, Math.round(user.money * 0.5)))
    } else if (random == 0) {
      Utils.assertMatched(await client.context.models.gambling.updateOne({ id, guildId }, { $set: { money: Math.floor(money * 0.5) } }), 'gambling update')
      await interaction.reply(client.context.messages.gambling.failureGamb(user.money, Math.round(user.money * 0.5)));
    }
    return 1;
  },
});