import TeamBuilder from './TeamBuilder';
import { redirect } from 'next/navigation';
import { hasGuildAuth } from '@/lib/guildAuth';
import { getVoice } from '@/lib/voice';
import { getConfig } from '@/lib/config';

type PageProps = {
  params: Promise<{
    guildId: string;
  }>;
};

export default async function CivilWarPage({ params }: PageProps) {
  const { guildId } = await params;

  if (!(await hasGuildAuth(guildId))) {
    redirect(`/guilds/${guildId}/login`);
  }

  const [voiceChannels, guildConfig] = await Promise.all([
    getVoice(guildId),
    getConfig(guildId),
  ]);

  return (
    <TeamBuilder
      guildId={guildId}
      voiceChannels={voiceChannels}
      team1ChannelId={guildConfig.civilWar?.[0] ?? '0'}
      team2ChannelId={guildConfig.civilWar?.[1] ?? '0'}
    />
  );
}