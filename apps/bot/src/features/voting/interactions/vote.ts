import { ButtonInteraction } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { Utils } from '../../../structures/Utils.js';

export default new Interaction<ButtonInteraction, null>({
  name: 'vote',
  execute: async ({ interaction, options, client }) => {
    const { user: { id } } = interaction;
    const vote = await client.context.models.vote.findOne({ id })
    const score = parseInt(interaction.customId.split(' ')[1]) + 1;

    if (!vote) {
      const newUser = new client.context.models.vote({ id, score });
      await newUser.save();
    } else {
      Utils.assertMatched(await client.context.models.vote.updateOne({ id }, { $set: { score } }), 'vote update')
    }

    await interaction.reply({ content: `성공적으로 결과가 반영되었습니다!\n점수: ${score}점`, ephemeral: true });
    console.log(await client.context.models.vote.findOne({ id }));
  },
});