import { ModalSubmitInteraction } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { ScrimRecruitmentService, ScrimSessionLabelSelection } from '../ScrimRecruitmentService.js';

export function createScrimRecruitmentSendNotificationInteraction(service: ScrimRecruitmentService): Interaction<ModalSubmitInteraction, ScrimSessionLabelSelection> {
  return new Interaction<ModalSubmitInteraction, ScrimSessionLabelSelection>({
    name: 'match send notification',
    execute: async ({ interaction, options }) => {
      await service.sendNotification(interaction, options.data);
    },
  });
}
