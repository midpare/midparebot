import express from 'express';
import { ChannelType, Guild, PermissionFlagsBits, VoiceChannel } from 'discord.js';
import { MidpareClient } from '../structures/Client.js';

export function startApiServer(client: MidpareClient) {
  const app = express();

  app.use(express.json());

  app.post('/guilds/:guildId/civil-war/move', async (req, res) => {
    const { guildId } = req.params;

    const {
      team1ChannelId,
      team2ChannelId,
      team1MemberIds,
      team2MemberIds,
    } = req.body as {
      team1ChannelId?: string;
      team2ChannelId?: string;
      team1MemberIds?: string[];
      team2MemberIds?: string[];
    };

    if (!team1ChannelId || !team2ChannelId) {
      return res.status(400).json({
        message: '내전 1팀/2팀 음성채널이 설정되지 않았습니다.',
      });
    }

    if (!Array.isArray(team1MemberIds) || !Array.isArray(team2MemberIds)) {
      return res.status(400).json({
        message: 'team1MemberIds/team2MemberIds가 올바르지 않습니다.',
      });
    }

    const guild = client.guilds.cache.get(guildId);

    if (!guild) {
      return res.status(404).json({
        message: 'Guild not found',
      });
    }

    const team1Channel = guild.channels.cache.get(team1ChannelId);
    const team2Channel = guild.channels.cache.get(team2ChannelId);

    if (!team1Channel || team1Channel.type !== ChannelType.GuildVoice) {
      return res.status(400).json({
        message: '내전 1팀 음성채널을 찾을 수 없습니다.',
      });
    }

    if (!team2Channel || team2Channel.type !== ChannelType.GuildVoice) {
      return res.status(400).json({
        message: '내전 2팀 음성채널을 찾을 수 없습니다.',
      });
    }

    const me = guild.members.me;

    if (!me) {
      return res.status(500).json({
        message: '봇 멤버 정보를 찾을 수 없습니다.',
      });
    }

    const team1Permissions = team1Channel.permissionsFor(me);
    const team2Permissions = team2Channel.permissionsFor(me);

    if (
      !team1Permissions?.has(PermissionFlagsBits.Connect) ||
      !team1Permissions?.has(PermissionFlagsBits.MoveMembers)
    ) {
      return res.status(403).json({
        message: '봇에게 내전 1팀 채널 Connect/Move Members 권한이 없습니다.',
      });
    }

    if (
      !team2Permissions?.has(PermissionFlagsBits.Connect) ||
      !team2Permissions?.has(PermissionFlagsBits.MoveMembers)
    ) {
      return res.status(403).json({
        message: '봇에게 내전 2팀 채널 Connect/Move Members 권한이 없습니다.',
      });
    }

    const moved: {
      userId: string;
      team: 'team1' | 'team2';
      channelId: string;
    }[] = [];

    const failed: {
      userId: string;
      team: 'team1' | 'team2';
      reason: string;
    }[] = [];

    async function moveMembers(
      guild: Guild,
      memberIds: string[],
      targetChannel: VoiceChannel,
      team: 'team1' | 'team2'
    ) {
      for (const memberId of memberIds) {
        try {
          const member =
            guild.members.cache.get(memberId) ??
            (await guild.members.fetch(memberId));

          if (!member.voice.channelId) {
            failed.push({
              userId: memberId,
              team,
              reason: '유저가 현재 음성채널에 접속해 있지 않습니다.',
            });
            continue;
          }

          await member.voice.setChannel(
            targetChannel,
            'Civil war team assignment'
          );

          moved.push({
            userId: memberId,
            team,
            channelId: targetChannel.id,
          });
        } catch (err) {
          failed.push({
            userId: memberId,
            team,
            reason: err instanceof Error ? err.message : 'Unknown error',
          });
        }
      }
    }

    await moveMembers(guild, team1MemberIds, team1Channel as VoiceChannel, 'team1');
    await moveMembers(guild, team2MemberIds, team2Channel as VoiceChannel, 'team2');

    res.json({
      moved,
      failed,
    });
  });

  app.post('/guilds/:guildId/civil-war/end', async (req, res) => {
    const { guildId } = req.params;

    const {
      originChannelId,
      memberIds,
    } = req.body as {
      originChannelId?: string;
      memberIds?: string[];
    };

    if (!originChannelId || originChannelId === '0') {
      return res.status(400).json({
        message: '원래 음성채널이 설정되지 않았습니다.',
      });
    }

    if (!Array.isArray(memberIds)) {
      return res.status(400).json({
        message: 'memberIds가 올바르지 않습니다.',
      });
    }

    const guild = client.guilds.cache.get(guildId);

    if (!guild) {
      return res.status(404).json({
        message: 'Guild not found',
      });
    }

    const originChannel = guild.channels.cache.get(originChannelId);

    if (!originChannel || originChannel.type !== ChannelType.GuildVoice) {
      return res.status(400).json({
        message: '원래 음성채널을 찾을 수 없습니다.',
      });
    }

    const me = guild.members.me;

    if (!me) {
      return res.status(500).json({
        message: '봇 멤버 정보를 찾을 수 없습니다.',
      });
    }

    const permissions = originChannel.permissionsFor(me);

    if (
      !permissions?.has(PermissionFlagsBits.Connect) ||
      !permissions?.has(PermissionFlagsBits.MoveMembers)
    ) {
      return res.status(403).json({
        message: '봇에게 원래 음성채널 Connect/Move Members 권한이 없습니다.',
      });
    }

    const moved: {
      userId: string;
      channelId: string;
    }[] = [];

    const failed: {
      userId: string;
      reason: string;
    }[] = [];

    for (const memberId of memberIds) {
      try {
        const member =
          guild.members.cache.get(memberId) ??
          (await guild.members.fetch(memberId));

        if (!member.voice.channelId) {
          failed.push({
            userId: memberId,
            reason: '유저가 현재 음성채널에 접속해 있지 않습니다.',
          });
          continue;
        }

        await member.voice.setChannel(
          originChannel as VoiceChannel,
          'Civil war ended'
        );

        moved.push({
          userId: memberId,
          channelId: originChannel.id,
        });
      } catch (err) {
        failed.push({
          userId: memberId,
          reason: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }

    return res.json({
      moved,
      failed,
    });
  });

  app.get('/guilds', (req, res) => {
    const guilds = client.guilds.cache.map(guild => ({
      id: guild.id,
      name: guild.name,
      iconURL: guild.iconURL(),
      memberCount: guild.memberCount,
    }));

    res.json(guilds);
  });

  app.get('/guilds/:guildId/channels', (req, res) => {
    const guild = client.guilds.cache.get(req.params.guildId);
    if (!guild) {
      
      return res.status(404).json({ message: 'Guild not found' });
    }

    const channels = guild.channels.cache.map(channel => ({
      id: channel.id,
      name: channel.name,
      type: channel.type,
      typeName:
        channel.type === ChannelType.GuildText
          ? 'text'
          : channel.type === ChannelType.GuildVoice
            ? 'voice'
            : 'other',
      parentId: channel.parentId,
    }));
    res.json(channels);
  });

  app.get('/guilds/:guildId/voice', (req, res) => {
    const guild = client.guilds.cache.get(req.params.guildId);

    if (!guild) {
      return res.status(404).json({ message: 'Guild not found' });
    }

    const voiceChannels = guild.channels.cache
      .filter(channel => channel.type === ChannelType.GuildVoice)
      .map(channel => {
        const voiceChannel = channel;

        return {
          id: voiceChannel.id,
          name: voiceChannel.name,
          members: voiceChannel.members.map(member => ({
            id: member.id,
            displayName: member.displayName,
            username: member.user.username,
            avatarURL: member.user.displayAvatarURL(),
            bot: member.user.bot,
          })),
        };
      });

    res.json(voiceChannels);
  });

  const port = Number(process.env.BOT_API_PORT ?? 3001);

  app.listen(port, '127.0.0.1', () => {
    console.log(`[Bot API] listening on http://127.0.0.1:${port}`);
  });
}