import { Command } from '../../../managers/Command.js';
import { Utils } from '../../../structures/Utils.js';

export default new Command({
  name: '출석체크',
  aliases: ['출첵', 'ㅊㅊ'],
  category: '도박',
  usage: '출석체크',
  description: '하루에 한번 50,000 ~ 100,000만원의 돈을 획득합니다.',
  execute: async ({ interaction, client }) => {
    const { guildId, user: { id } } = interaction;
    const user = await Utils.requireDocument(client.context.models.gambling.findOne({ id, guildId }), 'Gambling account');

    const date = new Date();
    const today = parseInt('' + date.getFullYear() + date.getMonth() + date.getDate());

    if (user.dailyDate == today) {
      await Utils.reply(interaction, client.context.messages.gambling.daily.today);
      return 0;
    }

    const money = Math.floor(Math.random() * 50000 + 50000);
    Utils.assertMatched(await client.context.models.gambling.updateOne({ id, guildId }, { $inc: { money }, $set: { dailyDate: today } }), 'gambling update')
    await interaction.reply(client.context.messages.gambling.daily.success(user.money, money));
    return 1;
  },
});