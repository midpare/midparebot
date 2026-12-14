import { Command } from '../../../managers/Command.js';
import { Utils } from '../../../structures/Utils.js';

export default new Command({
  name: '올인',
  aliases: ['ㅇㅇ'],
  category: '도박',
  usage: '올인',
  description: '자신의 모든 돈을 걸고 도박을 진행합니다. (성공시: 2배, 실패시: 0배)',
  execute: async ({ interaction, client }) => {
    const { user: { id }, guildId } = interaction
    const user = await Utils.requireDocument(client.context.models.gambling.findOne({ id, guildId }), 'Gambling account');
    if (user.money <= 0) {
      await Utils.reply(interaction, client.context.messages.noneMoney);
      return 0;
    }

    const random = Math.floor(Math.random() * 2);

    if (random == 1) {
      Utils.assertMatched(await client.context.models.gambling.updateOne({ id, guildId }, { $mul: { money: 2 } }), 'gambling update')
      await interaction.reply(client.context.messages.gambling.successGamb(user.money, user.money));
    } else if (random == 0) {
      Utils.assertMatched(await client.context.models.gambling.updateOne({ id, guildId }, { $set: { money: 0 } }), 'gambling update')
      await interaction.reply(client.context.messages.gambling.failureGamb(user.money, user.money));
    }
    return 1;
  },
});