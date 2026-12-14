import { ButtonInteraction } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { Enforce } from '../Enforce.js';

export default new Interaction<ButtonInteraction, Enforce>({
  name: 'increase chance',
  execute: async ({ interaction, options }) => {
    const enforce = options.data;

    enforce.increaseChance = !enforce.increaseChance

    await enforce.send({ content: '확률 증가권을 사용했습니다!', embeds: [enforce.embed], components: [enforce.button] });
    await interaction.deferUpdate();
  },
});