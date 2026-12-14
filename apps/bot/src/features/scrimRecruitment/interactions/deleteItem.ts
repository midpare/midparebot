import { ModalSubmitInteraction } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { ScrimRecruitmentService, ScrimSessionLabelSelection } from '../ScrimRecruitmentService.js';

export function createScrimRecruitmentDeleteItemInteraction(service: ScrimRecruitmentService): Interaction<ModalSubmitInteraction, ScrimSessionLabelSelection> {
  return new Interaction<ModalSubmitInteraction, ScrimSessionLabelSelection>({
    name: 'match delete item',
    execute: async ({ interaction, options }) => {
      await service.deleteItem(interaction, options.data);
    },
  });
}
