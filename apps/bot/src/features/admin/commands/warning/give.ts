import { TextChannel, ApplicationCommandOptionType, PermissionFlagsBits } from 'discord.js';
import { Command } from '../../../../managers/Command.js';
import { Utils } from '../../../../structures/Utils.js';

export default new Command({
  name: '경고부여',
  aliases: ['주기'],
  category: '관리자',
  usage: '경고부여 <유저> <횟수> [사유]',
  description: '유저에게 경고를 부여합니다.',
  options: [
    {
      name: '유저',
      description: '경고를 부여할 유저를 입력합니다.',
      type: ApplicationCommandOptionType.User,
      required: true,
    },
    {
      name: '횟수',
      description: '경고를 차감할 횟수를 입력합니다.',
      type: ApplicationCommandOptionType.Integer,
      required: true,
      min_value: 1,
      max_value: 10,
    },
    {
      name: '사유',
      description: '사유를 입력합니다.',
      type: ApplicationCommandOptionType.String,
      required: false,
    },
  ],
  default_member_permissions: PermissionFlagsBits.BanMembers,
  execute: async ({ interaction, options, client }) => {
    const { guildId } = interaction;

    if (!guildId)
      return 0;

    const guild = await Utils.requireDocument(client.context.models.guild.findOne({ id: guildId }), 'Guild configuration');
    const channel = <TextChannel>interaction.guild?.channels.cache.get(guild.punishment);

    if (!channel) {
      await Utils.reply(interaction, '처벌내역방을 등록해주시기 바랍니다.');
      return 0;
    }


    
    const target = options.getUser('유저', true);
    const count = options.getInteger('횟수', true);

    const { id } = target;
    const user = await Utils.requireDocument(client.context.models.config.findOne({ id, guildId }), 'Target member configuration');
    const reason = options.getString('사유');

    await channel.send(client.context.messages.admin.warning.give.success(target, count, user.warning + count, reason ?? ''));
    Utils.assertMatched(await client.context.models.config.updateOne({ id, guildId }, { $inc: { warning: count } }, { upsert: true }), 'config update')

    await Utils.reply(interaction, '성공적으로 경고를 부여했습니다!');
    return 1;
  },
});
