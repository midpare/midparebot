import { MidpareClient } from '../../structures/Client.js';
import { createScrimRecruitmentCommand } from './commands/start.js';
import { createScrimRecruitmentCancelInteraction } from './interactions/cancelVote.js';
import { createScrimRecruitmentNotificationInteraction } from './interactions/openNotificationMenu.js';
import { createScrimRecruitmentSendNotificationInteraction } from './interactions/sendNotification.js';
import { createScrimRecruitmentInteraction } from './interactions/setUser.js';
import { createScrimRecruitmentAddItemInteraction } from './interactions/addItem.js';
import { createScrimRecruitmentDeleteItemInteraction } from './interactions/deleteItem.js';
import { createScrimRecruitmentOpenAddItemInteraction } from './interactions/openAddItem.js';
import { createScrimRecruitmentOpenDeleteItemInteraction } from './interactions/openDeleteItem.js';
import { ScrimRecruitmentService } from './ScrimRecruitmentService.js';

export default function registerScrimRecruitment(client: MidpareClient): void {
  const { commands, interactions } = client.context.registries;
  const service = new ScrimRecruitmentService(option => {
    client.context.registries.interactionOptions.set(option.customIds[0], option);
  }, customIds => {
    for (const customId of customIds)
      client.context.registries.interactionOptions.delete(customId);
  });
  const command = createScrimRecruitmentCommand(service);
  const interactionsToRegister = [
    createScrimRecruitmentInteraction(service),
    createScrimRecruitmentCancelInteraction(service),
    createScrimRecruitmentNotificationInteraction(service),
    createScrimRecruitmentSendNotificationInteraction(service),
    createScrimRecruitmentOpenAddItemInteraction(service),
    createScrimRecruitmentAddItemInteraction(service),
    createScrimRecruitmentOpenDeleteItemInteraction(service),
    createScrimRecruitmentDeleteItemInteraction(service),
  ];

  if (commands.has(command.name))
    throw new Error(`Duplicate command name: ${command.name}`);
  for (const interaction of interactionsToRegister) {
    if (interactions.has(interaction.name))
      throw new Error(`Duplicate interaction name: ${interaction.name}`);
  }

  commands.set(command.name, command);
  for (const interaction of interactionsToRegister)
    interactions.set(interaction.name, interaction);
}
