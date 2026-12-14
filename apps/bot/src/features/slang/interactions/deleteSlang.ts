import { StringSelectMenuInteraction, Snowflake, Message } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { Utils } from '../../../structures/Utils.js';

export default new Interaction<StringSelectMenuInteraction, { id: Snowflake, message: Message<true> }>({
  name: 'delete slang',
  execute: async ({ interaction, options, client }) => {
    const content = interaction.values[0];
    const { data: { id, message }, message: messages } = options;
    const { guildId } = interaction;

    await messages?.delete();
    await interaction.fetchReply().then((m) => {
      setTimeout(() => {
        void m.delete().catch(error => console.error('Failed to delete temporary slang reply:', error));
      }, 3000);
    });
    Utils.assertMatched(await client.context.models.config.updateOne({ id, guildId }, { $pull: { slangs: content } }), 'config update')
    
    const user = await Utils.requireDocument(client.context.models.config.findOne({ id, guildId }), 'Member configuration');
    if (user.slangs.length < 1) {
      await message.delete()
    }
    await interaction.reply(`성공적으로 망언을 삭제했습니다!\n망언 내용: ${content}`);
  },
});
