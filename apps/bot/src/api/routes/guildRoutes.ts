import { Router } from 'express';
import { MidpareClient } from '../../structures/Client.js';
import { ChannelType } from 'discord.js';
import { createMatchRouter } from './matchRoutes.js';

export function createGuildRouter(client: MidpareClient) {
  const router = Router();

  router.get('/', (req, res) => {
    const guilds = client.guilds.cache.map(guild => ({
      id: guild.id,
      name: guild.name,
      iconURL: guild.iconURL(),
      memberCount: guild.memberCount,
    }));

    res.json(guilds);
  });

  router.get('/:guildId/channels', (req, res) => {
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

  router.get('/:guildId/voice', (req, res) => {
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

  return router;
}