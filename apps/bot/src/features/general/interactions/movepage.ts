import { ButtonInteraction, APISelectMenuOption, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, MessageEditOptions } from 'discord.js';
import { Interaction } from '../../../managers/Interaction.js';
import { InteractionOption } from '../../../structures/interactions/InteractionOptions.js';
import { Utils } from '../../../structures/Utils.js';

export default new Interaction<ButtonInteraction, {
  box: Array<APISelectMenuOption[]>;
  present: number;
  messageOption: MessageEditOptions;
  menuOption: InteractionOption<unknown>;
  action: string;
}>({
  name: 'move page',
  execute: async ({ interaction, options, client }) => {
    switch (options.data.action) {
      case 'prev':
        if (options.data.present < 1) {
          options.data.present = options.data.box.length;
        }
        options.data.present -= 1;
        break;

      case 'next':
        options.data.present += 1;
        if (options.data.box.length <= options.data.present) {
          options.data.present = 0;
        }
        break;
    }

    const { message: messages, data: { box, present, messageOption, menuOption } } = options;
    
    const customIds = Utils.uuid(3);
    const [menuId, nextId, previousId] = customIds;

    await interaction.deferUpdate();
      
    const menu = new ActionRowBuilder<StringSelectMenuBuilder>().setComponents(
      new StringSelectMenuBuilder()
        .setCustomId(menuId)
        .setPlaceholder('이곳을 눌러 선택하세요')
        .setOptions(box[present]),
    );

    const button = new ActionRowBuilder<ButtonBuilder>().setComponents(
      new ButtonBuilder()
        .setCustomId(previousId)
        .setStyle(ButtonStyle.Primary)
        .setLabel('이전 페이지'),
      new ButtonBuilder()
        .setCustomId(nextId)
        .setStyle(ButtonStyle.Primary)
        .setLabel('다음 페이지'),
      new ButtonBuilder()
        .setCustomId('cancel')
        .setStyle(ButtonStyle.Secondary)
        .setLabel('취소'),
    );

    await messages.edit(Object.assign(messageOption, { components: [menu, button] }));

    client.context.registries.interactionOptions.set(menuId, new InteractionOption(menuOption));
    client.context.registries.interactionOptions.set(nextId, options);
    client.context.registries.interactionOptions.set(previousId, options);
  },
});