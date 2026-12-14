import { ButtonInteraction } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { ScrimRecruitmentService } from '../ScrimRecruitmentService.js';

export function createScrimRecruitmentCancelInteraction(service: ScrimRecruitmentService): Interaction<ButtonInteraction, string> {
  return new Interaction<ButtonInteraction, string>({
    name: 'match cancel vote',
    execute: async ({ interaction, options }) => {
      await service.cancelVote(interaction, options.data);
    },
  });
}
