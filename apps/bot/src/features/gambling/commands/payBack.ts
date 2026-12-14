import { ApplicationCommandOptionType } from 'discord.js';
import { Command } from '../../../managers/Command.js';
import { Utils } from '../../../structures/Utils.js';

export default new Command({
  name: '빚갚기',
  aliases: ['돈갚기'],
  category: '도박',
  usage: '빚갚기 <돈>',
  description: '자신의 빚을 갚습니다.',
  options: [
    {
      name: '돈',
      description: '갚을 돈을 입력합니다.',
      type: ApplicationCommandOptionType.Integer,
      required: true,
      min_value: 1,
    },
  ],
  execute: async ({ interaction, options, client }) => {
    const { guildId, user: { id } } = interaction;
    const user = await Utils.requireDocument(client.context.models.gambling.findOne({ id, guildId }), 'Gambling account');

    const money = options.getInteger('돈', true);

    if (user.money < money) {
      await Utils.reply(interaction, client.context.messages.overMoney(user.money));
      return 0;
    }

    if (user.debt < money) {
      await Utils.reply(interaction, client.context.messages.gambling.payBack.overMoney(user.debt));
      return 0;
    }

    Utils.assertMatched(await client.context.models.gambling.updateOne({ id, guildId }, { $inc: { money: -money, debt: -money } }), 'gambling update')
    await interaction.reply(client.context.messages.gambling.payBack.success(user.debt, money));
    return 1;
  },
}); 