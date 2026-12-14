import { ButtonInteraction } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { ScrimRecruitmentService } from '../ScrimRecruitmentService.js';

export function createScrimRecruitmentOpenAddItemInteraction(service: ScrimRecruitmentService): Interaction<ButtonInteraction, string> {
  return new Interaction<ButtonInteraction, string>({
    name: 'match open add item',
    execute: async ({ interaction, options }) => {
      await service.openAddItemModal(interaction, options.data);
    },
  });
}
