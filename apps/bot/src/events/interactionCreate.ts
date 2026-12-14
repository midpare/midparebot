import { BaseInteraction, CommandInteractionOptionResolver, CacheType, Events, TextChannel, GuildMember, CommandInteractionOption, ApplicationCommandOptionType } from 'discord.js';
import { MidpareClient } from '../structures/Client.js';
import { Event } from '../managers/Event.js';
import { Utils } from '../structures/Utils.js';
import { InteractionOption } from '../structures/interactions/InteractionOptions.js';

export default new Event({
  name: Events.InteractionCreate,
  execute: async (client: MidpareClient, interaction: BaseInteraction) => {
    const { guildId, user: { id } } = interaction;

    try {
      if (interaction.isChatInputCommand()) {
        if (!guildId) {
          await interaction.reply('이 명령어는 서버에서만 사용할 수 있습니다.')
          return;
        }

        const time = new Date().getTime();

        const { commandName, options } = interaction;

        const guild = await client.context.models.guild.findOne({ id: guildId });
        if (!guild) {
          console.error(`Guild configuration is missing for guild ${guildId}`);
          await interaction.reply({
            content: '서버 설정을 찾을 수 없습니다. 잠시 후 다시 시도하거나 관리자에게 문의해주세요.',
            ephemeral: true,
          });
          return;
        }

        const gambChannel = interaction.guild?.channels.cache.get(guild.gambling);
        const cmdChannel = interaction.guild?.channels.cache.get(guild.command);
        const event = client.context.registries.commands.get(commandName)!;

        if (!event)
          return;

        switch (event.category) {
          case '도박':
          case '베팅':
          case '코인':
          case '강화':
            if (event.name == '가입')
              break;

            const gambUser = await client.context.models.gambling.findOne({ id, guildId });
            if (event.name != '가입' && !gambUser) {
              await Utils.reply(interaction, '가입되지 않은 유저입니다 /가입 을 통해 가입해주시기 바랍니다.');
              return;
            }

            const leftTime = 1000 * 60 * 10 - time + gambUser.bankruptcyTime;
            const leftminute = Math.floor(leftTime / (1000 * 60));
            const leftsecond = leftTime / 1000 - leftminute * 60;

            if (leftTime > 0) {
              await Utils.reply(interaction, `파산한 유저는 한시간동안 도박을 할 수 없습니다.\n남은 시간: ${leftminute}분 ${Math.floor(leftsecond)}초`);
              return;
            }

            if (!gambChannel)
              break;

            if (interaction.channel != gambChannel) {
              await Utils.reply(interaction, '이 명령어는 도박방에서만 사용할 수 있습니다.');
              return;
            }
            break;
          case '기본':
          case '관리자':
            break;
          default:
            if (!cmdChannel)
              break;

            if (interaction.channel != cmdChannel) {
              await Utils.reply(interaction, '이 명령어는 명령어사용방에서만 사용할 수 있습니다.');
              return;
            }
            break;
        }

        const result = await event.execute({ interaction, options: options as CommandInteractionOptionResolver<CacheType>, client });
        if (result == 0)
          return;

        const logChannel = <TextChannel>interaction.guild?.channels.cache.get(guild.log.command);
        if (!logChannel)
          return;

        const member = <GuildMember>interaction.member;
        const getOptions = (e: CommandInteractionOption) => {
          switch(e.name) {
            case '돈':
              return `${e.name}: ${e.value}원`
            case '수량':
            case '개수':
              return `${e.name}: ${e.value}개`
          }
          switch(e.type) {
            case ApplicationCommandOptionType.String:
              return `${e.name}: "${e.value}"`
            case ApplicationCommandOptionType.User:
              return `${e.name}: ${e.user?.username}`
            case ApplicationCommandOptionType.Channel:
              return `${e.name}: ${e.channel?.name}`
            case ApplicationCommandOptionType.Role:
              return `${e.name}: ${e.role?.name}`
          }
          return `${e.name}: ${e.value}`
        }

        await logChannel.send(`<t:${interaction.createdTimestamp.toString().substring(0, 10)}>\n${member.displayName}님이 "${commandName}"${options.data[0] ? `(${options.data.map(getOptions)})` : ''}명령어를 사용했습니다.`)
      } else if (interaction.isButton() || interaction.isStringSelectMenu() || interaction.isModalSubmit()) {
        let event = client.context.registries.interactions.get(interaction.customId.split(' ')[0]);

        if (event) {
          const options = {} as InteractionOption<any>;
          await event.execute({ interaction, options, client });
          return;
        }

        const options = client.context.registries.interactionOptions.get(interaction.customId);
        if (!options) {
          await interaction.reply({ content: '사용되지 않거나 종료된, 또는 개발 중인 상호작용입니다.', ephemeral: true });
          return;
        }

        event = client.context.registries.interactions.get(options.cmd);
        if (!event || (options.ids.length > 0 && !options.ids.includes(id))) {
          await interaction.reply({ content: '이 상호작용할 권한이 없습니다.', ephemeral: true });
          return;
        }

        if (options.consumeOnUse) {
          for (const id of options.customIds)
            client.context.registries.interactionOptions.delete(id);
        }

        await event.execute({ interaction, options, client });
      }
    } catch (error) {
      console.error(`Failed to handle interaction ${interaction.id}:`, error);

      if (!interaction.isRepliable())
        return;

      try {
        const response = {
          content: '요청을 처리하는 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
          ephemeral: true,
        };

        if (interaction.deferred || interaction.replied)
          await interaction.followUp(response);
        else
          await interaction.reply(response);
      } catch (responseError) {
        console.error(`Failed to send interaction error response ${interaction.id}:`, responseError);
      }
    }
  },
});
