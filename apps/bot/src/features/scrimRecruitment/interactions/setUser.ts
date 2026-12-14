import { StringSelectMenuInteraction } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { ScrimRecruitmentService } from '../ScrimRecruitmentService.js';

export function createScrimRecruitmentInteraction(service: ScrimRecruitmentService): Interaction<StringSelectMenuInteraction, string> {
  return new Interaction<StringSelectMenuInteraction, string>({
    name: 'match set user',
    execute: async ({ interaction, options }) => {
      await service.recordVote(interaction, options.data);
    },
  });
}
