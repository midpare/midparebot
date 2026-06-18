import { GuildType } from '@midparebot/db';
import TeamBuilder from './TeamBuilder';
import { redirect } from 'next/navigation';
import { hasGuildAuth } from '@/lib/guildAuth';

type VoiceMember = {
  id: string;
  displayName: string;
  username: string;
  avatarURL: string;
  bot: boolean;
};

type VoiceChannel = {
  id: string;
  name: string;
  members: VoiceMember[];
};

type PageProps = {
  params: Promise<{
    guildId: string;
  }>;
  searchParams: Promise<{
    voiceChannelId?: string;
    members?: string;
  }>;
};

async function getVoice(guildId: string): Promise<VoiceChannel[]> {
  const res = await fetch(
    `http://localhost:3000/api/guilds/${guildId}/voice`,
    { cache: 'no-store' }
  );

  if (!res.ok) {
    throw new Error('Failed to fetch voice channels');
  }

  return res.json();
}

async function getConfig(guildId: string): Promise<GuildType> {
  const res = await fetch(
    `http://localhost:3000/api/guilds/${guildId}/config`,
    { cache: 'no-store' }
  );

  if (!res.ok) {
    throw new Error('Failed to fetch guild config');
  }

  return res.json();
}

export default async function CivilWarPage({ params, searchParams }: PageProps) {
  const { guildId } = await params;
  
  if (guildId != "1372970709730594957")
    redirect(`/guilds/1372970709730594957/civil-war`);
  
  if (!(await hasGuildAuth(guildId))) {
    redirect(`/guilds/${guildId}/login`);
  }

  const { voiceChannelId, members } = await searchParams;


  const selectedMemberIds = members
    ? members.split(',').filter(Boolean)
    : [];

  const [voiceChannels, guildConfig] = await Promise.all([
    getVoice(guildId),
    getConfig(guildId),
  ]);

  const voiceChannel = voiceChannels.find(
    channel => channel.id === voiceChannelId
  );

  const selectedMembers =
    voiceChannel?.members.filter(member =>
      selectedMemberIds.includes(member.id)
    ) ?? [];

  return (
    <TeamBuilder
      guildId={guildId}
      originChannelId={voiceChannelId ?? '0'}
      voiceChannelName={voiceChannel?.name ?? '알 수 없는 음성채널'}
      initialMembers={selectedMembers}
      team1ChannelId={guildConfig.civilWar?.[0] ?? '0'}
      team2ChannelId={guildConfig.civilWar?.[1] ?? '0'}
    />
  );
}