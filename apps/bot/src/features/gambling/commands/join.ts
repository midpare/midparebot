import { GuildMember } from 'discord.js';
import { Command } from '../../../managers/Command.js';
import { Utils } from '../../../structures/Utils.js';

export default new Command({
  name: '가입',
  category: '도박',
  usage: '가입',
  description: '도박 관련 명령어를 사용할수있게 가입을 합니다.',
  execute: async ({ interaction, client }) => {
    const { guildId, user: { id }} = interaction
    const user = await client.context.models.gambling.findOne({ id, guildId });
    if (user) {
      await Utils.reply(interaction, client.context.messages.gambling.join.alreadyJoin);
      return 0;
    }
    const name = (<GuildMember>interaction.member).displayName;

    const newUser = new client.context.models.gambling({ id, name, guildId, coin: [] });
    await newUser.save();
    await interaction.reply(client.context.messages.gambling.join.success);
    return 1;
  },
}); 