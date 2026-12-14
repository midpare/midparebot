import { ButtonBuilder } from '@discordjs/builders';
import { ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder } from 'discord.js';
import { Command } from '../../../managers/Command.js';
import { InteractionOption } from '../../../structures/interactions/InteractionOptions.js';
import { Utils } from '../../../structures/Utils.js';

const items = [
  {
    id: 'protection',
    label: '파괴방지권',
    price: 75000,
    description: '장비 강화 시 파괴를 막을 수 있습니다.',
  },
]

export default new Command({
  name: '구매',
  category: '기본',
  usage: '구매',
  description: '여러가지 물품들을 구매합니다.',
  execute: async ({ interaction, client }) => {
    const customIds = Utils.uuid(2);
    const [menuId, countId] = customIds;

    const menuOptions = new Array();

    for (const k in items) {
      const { id, label, price, description } = items[k];
      const option = {
        label: label,
        value: `${id} ${label} ${price}`,
        description,
      }
      menuOptions.push(option)
    }

    const selectMenu = new ActionRowBuilder<StringSelectMenuBuilder>().setComponents(
      new StringSelectMenuBuilder()
        .setCustomId(menuId)
        .setPlaceholder('여기에서 구매하고 싶은 물품을 선택해주세요.')
        .setOptions(menuOptions)
    );

    const button = new ActionRowBuilder<ButtonBuilder>().setComponents(
      new ButtonBuilder()
        .setCustomId('cancel')
        .setStyle(ButtonStyle.Secondary)
        .setLabel('취소'),
    );
    
    await interaction.reply({ content: '구매하고 싶은 물품을 선택해주세요', components: [selectMenu, button] });

    const message = await interaction.fetchReply();

    setTimeout(() => {
      if (!message.deletable)
        void message.delete().catch(error => console.error('Failed to delete expired purchase prompt:', error));
    }, 5 * 60 * 1000);

    const defaultOption = {
      ids: [interaction.user.id],
      guildId: interaction.guildId!,
      message,
      customIds,
      data: null,
    }

    client.context.registries.interactionOptions.set(menuId, new InteractionOption(Object.assign({}, defaultOption, { cmd: 'buy' })));
    client.context.registries.interactionOptions.set(countId, new InteractionOption(Object.assign({}, defaultOption, { cmd: 'buy count' })));

    return 1;
  },
});
