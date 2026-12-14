import { ButtonInteraction } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { ScrimRecruitmentService } from '../ScrimRecruitmentService.js';

export function createScrimRecruitmentOpenDeleteItemInteraction(service: ScrimRecruitmentService): Interaction<ButtonInteraction, string> {
  return new Interaction<ButtonInteraction, string>({
    name: 'match open delete item',
    execute: async ({ interaction, options }) => {
      await service.openDeleteItemModal(interaction, options.data);
    },
  });
}
