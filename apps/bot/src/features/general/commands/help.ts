import { ActionRowBuilder, ButtonBuilder, ButtonStyle, Colors, EmbedBuilder, StringSelectMenuBuilder } from 'discord.js';
import { Command } from '../../../managers/Command.js';
import { InteractionOption } from '../../../structures/interactions/InteractionOptions.js';
import { Utils } from '../../../structures/Utils.js';

export default new Command({
  name: 'help',
  aliases: ['도움말', '명령어'],
  category: '기본',
  usage: 'help [카테고리]',
  description: '봇의 명령어를 확인합니다.',
  execute: async ({ interaction, client }) => {
    const { guildId, user: { id } } = interaction;

    if (!guildId)
      return 0;

    const directories = [...new Set(client.context.registries.commands.map(command => command.category).filter(category => category != undefined))];

    const menuOptions = new Array();
    const categories = new Map();

    for (const category of directories) {
      const option = {
        label: category,
        description: `${category} 카테고리를 선택합니다.`,
        value: category
      }
      menuOptions.push(option)

      const commands = [...new Set(client.context.registries.commands
        .filter(commands => commands.category == category)
        .map(command => {
          return {
            name: command.usage,
            description: command.description
          }
        })
      )];
      categories.set(category, commands)
    }

    const menuId = Utils.uuid();
    const menu = new ActionRowBuilder<StringSelectMenuBuilder>().setComponents(
      new StringSelectMenuBuilder()
        .setCustomId(menuId)
        .setPlaceholder('이곳에서 카테고리를 선택하세요')
        .setOptions(menuOptions)
    );

    const button = new ActionRowBuilder<ButtonBuilder>().setComponents(
      new ButtonBuilder()
        .setCustomId('cancel')
        .setStyle(ButtonStyle.Secondary)
        .setLabel('종료'),
    );

    const embed = new EmbedBuilder()
      .setDescription('카테고리를 선택해주세요')
      .setColor(Colors.Red);

    await interaction.reply({ embeds: [embed], components: [menu, button] });

    const message = await interaction.fetchReply();
    client.context.registries.interactionOptions.set(menuId, new InteractionOption({
      ids: [id],
      guildId,
      cmd: 'help',
      message,
      customIds: [menuId],
      data: categories,
    }));
    return 1;
  },
});

