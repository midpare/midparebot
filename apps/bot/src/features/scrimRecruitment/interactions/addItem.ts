import { ModalSubmitInteraction } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { ScrimRecruitmentService, ScrimSessionLabelSelection } from '../ScrimRecruitmentService.js';

export function createScrimRecruitmentAddItemInteraction(service: ScrimRecruitmentService): Interaction<ModalSubmitInteraction, ScrimSessionLabelSelection> {
  return new Interaction<ModalSubmitInteraction, ScrimSessionLabelSelection>({
    name: 'match add item',
    execute: async ({ interaction, options }) => {
      await service.addItem(interaction, options.data);
    },
  });
}
