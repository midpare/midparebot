import { StringSelectMenuInteraction } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { Enforce } from '../Enforce.js';
import { Utils } from '../../../structures/Utils.js';

export default new Interaction<StringSelectMenuInteraction, null>({
  name: 'select enforce',
  execute: async ({ interaction, options, client }) => {
    const { guildId, user: { id } } = interaction;
    const user = await Utils.requireDocument(client.context.models.gambling.findOne({ id, guildId }), 'Gambling account');
    const equipment = user.items.filter((e: { name: string }) => e.name == interaction.values[0])[0]

    if (equipment.rank > 9) {
      await interaction.reply('이 장비는 이미 10강까지 강화를 완료했습니다.');
      return; 
    }

    const enforce = new Enforce(client, options, interaction.values[0], user);

    await enforce.send({ content: null, embeds: [enforce.embed], components: [enforce.button] });

    await interaction.deferUpdate();
  },
});
