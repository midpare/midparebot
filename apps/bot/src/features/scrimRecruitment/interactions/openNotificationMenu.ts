import { ButtonInteraction } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { ScrimRecruitmentService } from '../ScrimRecruitmentService.js';

export function createScrimRecruitmentNotificationInteraction(service: ScrimRecruitmentService): Interaction<ButtonInteraction, string> {
  return new Interaction<ButtonInteraction, string>({
    name: 'match open notification',
    execute: async ({ interaction, options }) => {
      await service.toggleNotificationButton(interaction, options.data);
    },
  });
}
