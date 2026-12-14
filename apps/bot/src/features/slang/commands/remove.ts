import { ApplicationCommandOptionType, TextChannel, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { Command } from '../../../managers/Command.js';
import { InteractionOption } from '../../../structures/interactions/InteractionOptions.js';
import { Utils } from '../../../structures/Utils.js';

export default new Command({
  name: '망언삭제',
  category: '기본',
  usage: '망언삭제 <유저> <망언>',
  description: '유저의 망언을 삭제합니다.',
  options: [
    {
      name: '유저',
      description: '망언을 삭제할 유저를 입력합니다.',
      type: ApplicationCommandOptionType.User,
      required: true,
    },
  ],
  execute: async ({ interaction, options, client }) => {
    const target = options.getUser('유저', true);

    const { user: { id }, guildId } = interaction;
    const { id: targetId } = target;

    if (!guildId)
      return 0;

    const guild = await Utils.requireDocument(client.context.models.guild.findOne({ id: guildId }), 'Guild configuration');
    const channel = <TextChannel>interaction.guild?.channels.cache.get(guild.slang);

    if (!channel) {
      await Utils.reply(interaction, '망언 채널을 등록해주시기 바랍니다.');
      return 0;
    }

    if (id == targetId) {
      await Utils.reply(interaction, '자신의 망언을 삭제할 수 없습니다.');
      return 0;
    }

    const user = await Utils.requireDocument(client.context.models.config.findOne({ id: targetId, guildId }), 'Target member configuration');
    if (user.slangs.length < 1) {
      await Utils.reply(interaction, '이 유저는 삭제할 망언이 없습니다.');
      return 0;
    }
    
    const customIds = Utils.uuid(3);
    const [menuId, nextId, prevId] = customIds;

    const selectMenuOptions = new Array();
    for (const i in user.slangs) {
      const option = {
        label: `${parseInt(i) + 1}번 망언`,
        description: user.slangs[i],
        value: user.slangs[i],
      };
      selectMenuOptions.push(option);
    }

    const selectMenuOptionsBox = Utils.packing(selectMenuOptions, 25);

    const message = (await channel.messages.fetch()).filter(m => {
      if (m.embeds.length > 0) 
        return m.embeds[0].data.title?.split('(')[1]?.split(')')[0] == targetId
    }).first();
    
    const menu = new ActionRowBuilder<StringSelectMenuBuilder>().setComponents(
      new StringSelectMenuBuilder()
        .setCustomId(menuId)
        .setPlaceholder('이곳을 눌러 선택하세요')
        .setOptions(selectMenuOptionsBox[0]),
    );

    const button = new ActionRowBuilder<ButtonBuilder>().setComponents(
      new ButtonBuilder()
        .setCustomId(prevId)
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

    await interaction.reply({ content: '삭제할 망언을 선택해주세요', components: [menu, button] });

    const fetchMessage = await interaction.fetchReply();
    const defaultOption = {
      ids: [id],
      guildId,
      customIds,
      message: fetchMessage,
    };
    
    const menuOption = Object.assign({}, defaultOption, {
      cmd: 'delete slang',
      data: {
        id: targetId,
        message,
      },
    });

    const pageBaseData = {
      box: selectMenuOptionsBox,
      present: 0,
      messageOption: { content: '삭제할 망언을 선택해주세요' },
      menuOption,
    };

    const prevPageOption = new InteractionOption(Object.assign({}, defaultOption, {
      cmd: 'move page',
      data: {
        ...pageBaseData,
        action: 'prev',
      },
    }));

    const nextPageOption = new InteractionOption(Object.assign({}, defaultOption, {
      cmd: 'move page',
      data: {
        ...pageBaseData,
        action: 'next',
      },
    }));

    client.context.registries.interactionOptions.set(menuId, new InteractionOption(menuOption));
    client.context.registries.interactionOptions.set(nextId, nextPageOption);
    client.context.registries.interactionOptions.set(prevId, prevPageOption);

    return 1;
  },
});
