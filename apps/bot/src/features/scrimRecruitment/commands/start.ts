import { Command } from '../../../managers/Command.js';
import { ScrimRecruitmentService } from '../ScrimRecruitmentService.js';

export function createScrimRecruitmentCommand(service: ScrimRecruitmentService): Command {
  return new Command({
    name: '내전모집',
    category: '내전',
    usage: '내전모집',
    description: '내전을 모집합니다.',
    execute: async ({ interaction }) => {
      if (!interaction.guildId)
        return 0;

      await service.start(interaction);
      return 1;
    },
  });
}
