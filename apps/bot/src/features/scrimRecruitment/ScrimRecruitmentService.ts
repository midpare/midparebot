import {
  ButtonInteraction,
  ChatInputCommandInteraction,
  EmbedBuilder,
  LabelBuilder,
  ModalBuilder,
  ModalSubmitInteraction,
  PermissionFlagsBits,
  StringSelectMenuBuilder,
  StringSelectMenuInteraction,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';
import { InteractionOption } from '../../structures/interactions/InteractionOptions.js';
import { Utils } from '../../structures/Utils.js';
import { ScrimSession } from './ScrimSession.js';

type RegisterInteractionOption = (option: InteractionOption<any>) => void;
type UnregisterInteractionOptions = (customIds: string[]) => void;
type ScrimVoteInteraction = ButtonInteraction | StringSelectMenuInteraction;

export type ScrimSessionLabelSelection = {
  sessionId: string;
  labels: string[];
};

const SESSION_INACTIVITY_TIMEOUT_MS = 24 * 60 * 60 * 1000;

export class ScrimRecruitmentService {
  private readonly sessions = new Map<string, ScrimSession>();
  private readonly sessionQueues = new Map<string, Promise<void>>();
  private readonly expirationTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly expirationGenerations = new Map<string, number>();

  constructor(
    private readonly registerInteractionOption: RegisterInteractionOption,
    private readonly unregisterInteractionOptions: UnregisterInteractionOptions,
  ) {}

  async start(interaction: ChatInputCommandInteraction): Promise<void> {
    const guildId = interaction.guildId;
    if (!guildId)
      throw new Error('Scrim recruitment can only start inside a guild');

    const sessionId = Utils.uuid();
    const session = new ScrimSession(
      guildId,
      interaction.user.id,
      ['9시 30분', '10시', '10시 30분'],
      Utils.uuid(),
      Utils.uuid(),
      Utils.uuid(),
      Utils.uuid(),
      Utils.uuid(),
    );
    this.sessions.set(sessionId, session);

    try {
      await interaction.reply({
        content: '@everyone',
        embeds: [session.embed],
        allowedMentions: { parse: ['everyone'] },
      });
      session.message = await interaction.fetchReply();
      const optionBase = {
        ids: [],
        guildId: session.guildId,
        message: session.message,
        data: sessionId,
        consumeOnUse: false,
      };
      this.registerInteractionOption(new InteractionOption<string>({
        ...optionBase,
        cmd: 'match set user',
        customIds: [session.customId],
      }));
      this.registerInteractionOption(new InteractionOption<string>({
        ...optionBase,
        cmd: 'match cancel vote',
        customIds: [session.cancelButtonCustomId],
      }));
      this.registerInteractionOption(new InteractionOption<string>({
        ...optionBase,
        cmd: 'match open notification',
        customIds: [session.notificationButtonCustomId],
      }));
      this.registerInteractionOption(new InteractionOption<string>({
        ...optionBase,
        cmd: 'match open add item',
        customIds: [session.addItemButtonCustomId],
      }));
      this.registerInteractionOption(new InteractionOption<string>({
        ...optionBase,
        cmd: 'match open delete item',
        customIds: [session.deleteItemButtonCustomId],
      }));
      await this.refreshMessage(session);
      this.scheduleExpiration(sessionId);
    } catch (error) {
      this.sessions.delete(sessionId);
      const timer = this.expirationTimers.get(sessionId);
      if (timer)
        clearTimeout(timer);
      this.expirationTimers.delete(sessionId);
      this.expirationGenerations.delete(sessionId);
      this.unregisterInteractionOptions(this.getSessionCustomIds(session));
      throw error;
    }
  }

  async recordVote(interaction: StringSelectMenuInteraction, sessionId: string): Promise<void> {
    await this.processVoteInteraction(interaction, sessionId, session => {
      session.editUser(
        interaction.user.id,
        interaction.values.map(Number),
        interaction.createdAt,
      );
    });
  }

  async cancelVote(interaction: ButtonInteraction, sessionId: string): Promise<void> {
    await this.processVoteInteraction(interaction, sessionId, session => {
      session.cancelUserVote(interaction.user.id);
    });
  }

  async openAddItemModal(interaction: ButtonInteraction, sessionId: string): Promise<void> {
    const session = this.getSession(sessionId);
    this.assertRecruitmentManager(session, interaction);
    if (session.label.length >= 25)
      throw new Error('Scrim recruitment cannot have more than 25 options');

    const customId = Utils.uuid();
    const modal = new ModalBuilder()
      .setCustomId(customId)
      .setTitle('모집 항목 추가')
      .addLabelComponents(
        new LabelBuilder()
          .setLabel('추가 위치')
          .setDescription('맨 앞 또는 선택한 항목 바로 뒤에 추가합니다.')
          .setStringSelectMenuComponent(
            new StringSelectMenuBuilder()
              .setCustomId('insert_position')
              .setPlaceholder('추가할 위치 선택')
              .setOptions([
                { label: '맨 앞에 추가', value: '0' },
                ...session.label.map((label, index) => ({
                  label: `${index + 1}번 항목 뒤 (${label.slice(0, 75)})`,
                  value: String(index + 1),
                })),
              ]),
          ),
        new LabelBuilder()
          .setLabel('항목 이름')
          .setDescription('최대 80자까지 입력할 수 있습니다.')
          .setTextInputComponent(
            new TextInputBuilder()
              .setCustomId('item_name')
              .setStyle(TextInputStyle.Short)
              .setPlaceholder('예: 11시')
              .setMinLength(1)
              .setMaxLength(80)
              .setRequired(true),
          ),
      );

    this.registerTemporaryModal(session, customId, 'match add item', {
      sessionId,
      labels: [...session.label],
    });
    await this.showRecruitmentModal(interaction, session, modal, customId);
  }

  async addItem(
    interaction: ModalSubmitInteraction,
    selection: ScrimSessionLabelSelection,
  ): Promise<void> {
    const session = this.getSession(selection.sessionId);
    this.assertRecruitmentManager(session, interaction);
    const position = Number(interaction.fields.getStringSelectValues('insert_position')[0]);
    const itemName = interaction.fields.getTextInputValue('item_name').trim();
    if (!Number.isInteger(position) || position < 0 || position > selection.labels.length)
      throw new Error(`Invalid scrim recruitment insertion position: ${position}`);
    if (itemName.length === 0 || itemName.length > 80)
      throw new Error('Scrim recruitment item name must contain between 1 and 80 characters');

    await interaction.deferUpdate();
    await this.enqueueSessionUpdate(selection.sessionId, async () => {
      if (this.sessions.get(selection.sessionId) !== session || !this.hasSameLabels(session, selection.labels))
        return;
      if (session.label.length >= 25)
        return;

      for (const vote of Object.values(session.timesByUser))
        vote.times = vote.times.map(timeIndex => timeIndex >= position ? timeIndex + 1 : timeIndex);
      session.label.splice(position, 0, itemName);
      await this.refreshMessage(session);
      this.scheduleExpiration(selection.sessionId);
    });
  }

  async openDeleteItemModal(interaction: ButtonInteraction, sessionId: string): Promise<void> {
    const session = this.getSession(sessionId);
    this.assertRecruitmentManager(session, interaction);
    if (session.label.length <= 1)
      throw new Error('Scrim recruitment must keep at least one option');

    const customId = Utils.uuid();
    const modal = new ModalBuilder()
      .setCustomId(customId)
      .setTitle('모집 항목 삭제')
      .addLabelComponents(
        new LabelBuilder()
          .setLabel('삭제할 항목')
          .setDescription('선택한 항목과 해당 항목에 대한 투표가 삭제됩니다.')
          .setStringSelectMenuComponent(
            new StringSelectMenuBuilder()
              .setCustomId('delete_index')
              .setPlaceholder('삭제할 항목 선택')
              .setOptions(session.label.map((label, index) => ({
                label: `${label.slice(0, 95)}`,
                value: String(index),
              }))),
          ),
      );

    this.registerTemporaryModal(session, customId, 'match delete item', {
      sessionId,
      labels: [...session.label],
    });
    await this.showRecruitmentModal(interaction, session, modal, customId);
  }

  async deleteItem(
    interaction: ModalSubmitInteraction,
    selection: ScrimSessionLabelSelection,
  ): Promise<void> {
    const session = this.getSession(selection.sessionId);
    this.assertRecruitmentManager(session, interaction);
    const index = Number(interaction.fields.getStringSelectValues('delete_index')[0]);
    if (!Number.isInteger(index) || index < 0 || index >= selection.labels.length)
      throw new Error(`Invalid scrim recruitment item index: ${index}`);

    await interaction.deferUpdate();
    await this.enqueueSessionUpdate(selection.sessionId, async () => {
      if (this.sessions.get(selection.sessionId) !== session || !this.hasSameLabels(session, selection.labels))
        return;
      if (session.label.length <= 1)
        return;

      session.label.splice(index, 1);
      for (const [userId, vote] of Object.entries(session.timesByUser)) {
        const times = vote.times
          .filter(timeIndex => timeIndex !== index)
          .map(timeIndex => timeIndex > index ? timeIndex - 1 : timeIndex);
        if (times.length > 0)
          vote.times = times;
        else
          delete session.timesByUser[userId];
      }

      await this.refreshMessage(session);
      this.scheduleExpiration(selection.sessionId);
    });
  }

  async toggleNotificationButton(interaction: ButtonInteraction, sessionId: string): Promise<void> {
    const session = this.getSession(sessionId);
    this.assertRecruitmentManager(session, interaction);

    if (session.notificationMessage) {
      await interaction.deferUpdate();

      await this.enqueueSessionUpdate(sessionId, async () => {
        const notificationMessage = session.notificationMessage;
        if (!notificationMessage)
          return;

        try {
          await notificationMessage.delete();
        } catch (error) {
          if ((error as { code?: number }).code !== 10008)
            throw error;
        }

        session.notificationMessage = null;
        await this.refreshMessage(session);
      });
      return;
    }

    await this.openNotificationModal(interaction, sessionId, session);
  }

  private async openNotificationModal(
    interaction: ButtonInteraction,
    sessionId: string,
    session: ScrimSession,
  ): Promise<void> {
    const customId = Utils.uuid();
    const option = new InteractionOption<ScrimSessionLabelSelection>({
      ids: [],
      guildId: session.guildId,
      message: interaction.message,
      cmd: 'match send notification',
      customIds: [customId],
      data: { sessionId, labels: [...session.label] },
    });
    this.registerInteractionOption(option);
    session.temporaryInteractionIds.add(customId);

    const modal = new ModalBuilder()
      .setCustomId(customId)
      .setTitle('내전 알림 설정')
      .addLabelComponents(
        new LabelBuilder()
          .setLabel('내전 인원수')
          .setDescription('알림할 내전 규모를 선택해 주세요.')
          .setStringSelectMenuComponent(
            new StringSelectMenuBuilder()
              .setCustomId('capacity')
              .setPlaceholder('인원수 선택')
              .addOptions(
                { label: '10인 내전', value: '10' },
                { label: '15인 내전', value: '15' },
                { label: '20인 내전', value: '20' },
              ),
          ),
        new LabelBuilder()
          .setLabel('내전 시간')
          .setDescription('알림을 보낼 시작 시간을 선택해 주세요.')
          .setStringSelectMenuComponent(
            new StringSelectMenuBuilder()
              .setCustomId('time')
              .setPlaceholder('시간 선택')
              .setOptions(session.label.map((label, index) => ({
                label,
                value: String(index),
              }))),
          ),
      );

    try {
      await interaction.showModal(modal);
    } catch (error) {
      this.unregisterInteractionOptions([customId]);
      session.temporaryInteractionIds.delete(customId);
      throw error;
    }
  }

  async sendNotification(
    interaction: ModalSubmitInteraction,
    selection: ScrimSessionLabelSelection,
  ): Promise<void> {
    const { sessionId } = selection;
    const session = this.getSession(sessionId);
    this.assertRecruitmentManager(session, interaction);
    if (!this.hasSameLabels(session, selection.labels))
      throw new Error('Scrim recruitment options changed while the notification form was open');
    const capacity = Number(interaction.fields.getStringSelectValues('capacity')[0]);
    if (![10, 15, 20].includes(capacity))
      throw new Error(`Invalid scrim notification capacity: ${capacity}`);

    const timeIndex = Number(interaction.fields.getStringSelectValues('time')[0]);
    const timeLabel = selection.labels[timeIndex];
    if (!timeLabel)
      throw new Error(`Invalid scrim notification time index: ${timeIndex}`);

    await interaction.deferUpdate();
    await this.enqueueSessionUpdate(sessionId, async () => {
      if (this.sessions.get(sessionId) !== session || !this.hasSameLabels(session, selection.labels))
        return;

      if (session.notificationMessage)
        return;

      const recipients = Object.entries(session.timesByUser)
        .filter(([, vote]) => vote.times.some(votedTimeIndex => votedTimeIndex <= timeIndex))
        .sort(([firstId, firstVote], [secondId, secondVote]) =>
          firstVote.votedAt.getTime() - secondVote.votedAt.getTime() || firstId.localeCompare(secondId),
        )
        .slice(0, capacity);

      if (recipients.length === 0)
        return;

      const recipientIds = recipients.map(([id]) => id);
      const mentions = recipientIds.map(id => `<@${id}>`).join(' ');
      const progressBar = `${'🟦'.repeat(recipients.length)}${'⬜'.repeat(capacity - recipients.length)}`;
      const notificationEmbed = new EmbedBuilder()
        .setColor(0x5865f2)
        .setTitle('🎮 내전 참가 안내')
        .addFields(
          { name: '🕒 시작 시간', value: `**${timeLabel}**`, inline: true },
          { name: '👥 내전 규모', value: `**${capacity}인 내전**`, inline: true },
          { name: '모집 현황', value: `${progressBar}  ${recipients.length}/${capacity}명` },
        )
        .setFooter({ text: '참석이 어려워지면 모집 메시지에서 투표를 취소해 주세요.' })
        .setTimestamp();

      session.notificationMessage = await session.message.reply({
        content: `🔔 ${mentions}`,
        embeds: [notificationEmbed],
        allowedMentions: { users: recipientIds },
      });
      await this.refreshMessage(session);
    });
  }

  private async processVoteInteraction(
    interaction: ScrimVoteInteraction,
    sessionId: string,
    updateVote: (session: ScrimSession) => void,
  ): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session)
      throw new Error(`Scrim recruitment session ${sessionId} was not found`);

    await interaction.deferUpdate();
    await this.enqueueSessionUpdate(sessionId, async () => {
      if (this.sessions.get(sessionId) !== session)
        return;

      updateVote(session);
      await this.refreshMessage(session);
      this.scheduleExpiration(sessionId);
    });
  }

  private async refreshMessage(session: ScrimSession): Promise<void> {
    await session.message.edit({
      content: '@everyone',
      embeds: [session.embed],
      components: [session.createSelectMenu(), session.createControlButtons()],
      allowedMentions: { parse: ['everyone'] },
    });
  }

  private getSession(sessionId: string): ScrimSession {
    const session = this.sessions.get(sessionId);
    if (!session)
      throw new Error(`Scrim recruitment session ${sessionId} was not found`);
    return session;
  }

  private assertRecruitmentManager(
    session: ScrimSession,
    interaction: ButtonInteraction | ModalSubmitInteraction,
  ): void {
    const isCreator = session.creatorId === interaction.user.id;
    const isServerAdministrator = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) ?? false;
    if (!isCreator && !isServerAdministrator)
      throw new Error('Only the recruitment creator or a server administrator can manage this scrim recruitment');
  }

  private registerTemporaryModal<T>(
    session: ScrimSession,
    customId: string,
    cmd: string,
    data: T,
  ): void {
    this.registerInteractionOption(new InteractionOption<T>({
      ids: [],
      guildId: session.guildId,
      message: session.message,
      cmd,
      customIds: [customId],
      data,
    }));
    session.temporaryInteractionIds.add(customId);
  }

  private async showRecruitmentModal(
    interaction: ButtonInteraction,
    session: ScrimSession,
    modal: ModalBuilder,
    customId: string,
  ): Promise<void> {
    try {
      await interaction.showModal(modal);
    } catch (error) {
      this.unregisterInteractionOptions([customId]);
      session.temporaryInteractionIds.delete(customId);
      throw error;
    }
  }

  private hasSameLabels(session: ScrimSession, labels: string[]): boolean {
    return session.label.length === labels.length && session.label.every((label, index) => label === labels[index]);
  }

  private getSessionCustomIds(session: ScrimSession): string[] {
    return [
      session.customId,
      session.cancelButtonCustomId,
      session.notificationButtonCustomId,
      session.addItemButtonCustomId,
      session.deleteItemButtonCustomId,
      ...session.temporaryInteractionIds,
    ];
  }

  private async enqueueSessionUpdate(sessionId: string, update: () => Promise<void>): Promise<void> {
    const previousUpdate = this.sessionQueues.get(sessionId) ?? Promise.resolve();
    const currentUpdate = previousUpdate.catch(() => undefined).then(update);
    this.sessionQueues.set(sessionId, currentUpdate);

    return currentUpdate.finally(() => {
      if (this.sessionQueues.get(sessionId) === currentUpdate)
        this.sessionQueues.delete(sessionId);
    });
  }

  private scheduleExpiration(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (!session)
      return;

    const currentTimer = this.expirationTimers.get(sessionId);
    if (currentTimer)
      clearTimeout(currentTimer);

    const generation = (this.expirationGenerations.get(sessionId) ?? 0) + 1;
    this.expirationGenerations.set(sessionId, generation);
    const timer = setTimeout(() => {
      void this.expireSession(sessionId, session, generation).catch(error => {
        console.error(`Failed to expire scrim recruitment session ${sessionId}:`, error);
      });
    }, SESSION_INACTIVITY_TIMEOUT_MS);

    this.expirationTimers.set(sessionId, timer);
  }

  private async expireSession(sessionId: string, session: ScrimSession, generation: number): Promise<void> {
    await this.enqueueSessionUpdate(sessionId, async () => {
      if (this.sessions.get(sessionId) !== session || this.expirationGenerations.get(sessionId) !== generation)
        return;

      this.sessions.delete(sessionId);
      this.expirationTimers.delete(sessionId);
      this.expirationGenerations.delete(sessionId);
      this.unregisterInteractionOptions(this.getSessionCustomIds(session));
      await session.message.edit({ components: [] });
    });
  }
}
