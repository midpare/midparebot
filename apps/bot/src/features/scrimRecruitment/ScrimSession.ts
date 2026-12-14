import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  Message,
  Snowflake,
  StringSelectMenuBuilder,
} from 'discord.js';

type UserVote = {
  times: number[];
  votedAt: Date;
};

export class ScrimSession {
  public readonly guildId: Snowflake;
  public readonly creatorId: Snowflake;
  public readonly label: string[];
  public readonly customId: string;
  public readonly cancelButtonCustomId: string;
  public readonly notificationButtonCustomId: string;
  public readonly addItemButtonCustomId: string;
  public readonly deleteItemButtonCustomId: string;
  public message!: Message;
  public notificationMessage: Message | null = null;
  public readonly timesByUser: Record<Snowflake, UserVote> = {};
  public readonly temporaryInteractionIds = new Set<string>();

  constructor(
    guildId: Snowflake,
    creatorId: Snowflake,
    label: string[],
    customId: string,
    cancelButtonCustomId: string,
    notificationButtonCustomId: string,
    addItemButtonCustomId: string,
    deleteItemButtonCustomId: string,
  ) {
    this.guildId = guildId;
    this.creatorId = creatorId;
    this.label = label;
    this.customId = customId;
    this.cancelButtonCustomId = cancelButtonCustomId;
    this.notificationButtonCustomId = notificationButtonCustomId;
    this.addItemButtonCustomId = addItemButtonCustomId;
    this.deleteItemButtonCustomId = deleteItemButtonCustomId;
  }

  get embed(): EmbedBuilder {
    const userList: { userId: string; votedAt: Date }[][] =
      Array.from({ length: this.label.length }, () => []);

    for (const [userId, vote] of Object.entries(this.timesByUser)) {
      for (const index of vote.times) {
        if (userList[index])
          userList[index].push({ userId, votedAt: vote.votedAt });
      }
    }

    const fields = this.label.map((label, index) => {
      const votes = userList[index].sort((a, b) => a.votedAt.getTime() - b.votedAt.getTime());
      const value = votes.length
        ? '>>> ' + votes.map(({ userId, votedAt }) => {
            const votedTime = votedAt.toLocaleTimeString('ko-KR', {
              timeZone: 'Asia/Seoul',
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            });
            return `\`[${votedTime}]\` <@${userId}>`;
          }).join('\n')
        : '> 아직 신청자가 없습니다.';

      return { name: `🕒  ${label}  ·  ${votes.length}명`, value };
    });

    return new EmbedBuilder()
      .setTitle('🎮 내전 참가 인원 모집')
      .setColor(0x5865f2)
      .setDescription('원하는 내전 시작 시각에 투표해주세요.')
      .setFields(fields)
      .setFooter({ text: '아래 메뉴에서 원하는 시간을 선택하세요.' });
  }

  editUser(id: Snowflake, times: number[], votedAt: Date): void {
    this.timesByUser[id] = { times, votedAt };
  }

  cancelUserVote(id: Snowflake): void {
    delete this.timesByUser[id];
  }

  createSelectMenu(): ActionRowBuilder<StringSelectMenuBuilder> {
    const options = this.label.map((label, index) => ({
      label,
      value: String(index),
    }));

    return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId(this.customId)
        .setPlaceholder('투표할 항목 선택')
        .setOptions(options),
    );
  }

  createControlButtons(): ActionRowBuilder<ButtonBuilder> {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(this.cancelButtonCustomId)
        .setLabel('투표 취소')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(this.notificationButtonCustomId)
        .setLabel(this.notificationMessage ? '알림 취소' : '내전 알림')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(this.addItemButtonCustomId)
        .setLabel('항목 추가')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(this.label.length >= 25),
      new ButtonBuilder()
        .setCustomId(this.deleteItemButtonCustomId)
        .setLabel('항목 삭제')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(this.label.length <= 1),
      new ButtonBuilder()
        .setURL(`https://lgdjong.kro.kr/guilds/${this.guildId}/match`)
        .setLabel('팀 짜러가기')
        .setStyle(ButtonStyle.Link),
    );
  }
}
