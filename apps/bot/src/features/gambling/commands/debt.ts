import { Command } from '../../../managers/Command.js';
import { Utils } from '../../../structures/Utils.js';

export default new Command({
  name: '빚',
  category: '도박',
  usage: '빚',
  description: '자신의 현재 빚을 확인합니다.',
  execute: async ({ interaction, client }) => {
    const { guildId, user: { id } } = interaction;
    if (!guildId) {
      await Utils.reply(interaction, "서버에서 명령어를 실행해주세요.");
      return 0;
    }
    
    const user = await Utils.requireDocument(client.context.models.gambling.findOne({ id, guildId }), 'Gambling account');
    await interaction.reply(client.context.messages.gambling.debt(interaction.user.displayName, user.debt));
    return 1;
  },
});