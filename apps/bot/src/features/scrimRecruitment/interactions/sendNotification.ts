import { ModalSubmitInteraction } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { ScrimRecruitmentService } from '../ScrimRecruitmentService.js';

export function createScrimRecruitmentSendNotificationInteraction(service: ScrimRecruitmentService): Interaction<ModalSubmitInteraction, string> {
  return new Interaction<ModalSubmitInteraction, string>({
    name: 'match send notification',
    execute: async ({ interaction, options }) => {
      await service.sendNotification(interaction, options.data);
    },
  });
}
