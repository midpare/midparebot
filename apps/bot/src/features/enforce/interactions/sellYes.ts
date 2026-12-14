import { ButtonInteraction, ChannelType, GuildMember } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { enforceTable, Item } from '../Enforce.js';
import { Utils } from '../../../structures/Utils.js';

export default new Interaction<ButtonInteraction, Item>({
  name: 'enforce sell yes',
  execute: async ({ interaction, options, client }) => {
    const { guildId, user: { id } } = interaction;
    
    const equipment = options.data;
    const { sell: money } = enforceTable[equipment.rank - 2];
    
    Utils.assertMatched(await client.context.models.gambling.updateOne({ id, guildId }, { $pull: { items: equipment }, $inc: { money } }), 'gambling update')

    if (interaction.member instanceof GuildMember && interaction.channel?.type == ChannelType.GuildText)
      await interaction.channel?.send(`${interaction.member.displayName}님이 "${equipment.name}"을(를) ${money.toLocaleString()}원에 판매했습니다!`);

    await options.message.delete();
    await interaction.deferUpdate();
  },
});