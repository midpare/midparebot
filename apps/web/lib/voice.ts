import { VoiceChannel } from "@/types/voice";

export async function getVoice(guildId: string): Promise<VoiceChannel[]> {
  const res = await fetch(
    `http://localhost:3000/api/guilds/${guildId}/voice`,
    { cache: 'no-store' }
  );
  if (!res.ok) {
    let message = `HTTP ${res.status} ${res.statusText}: Failed to fetch voice channels `;

    try {
      const data = await res.json();

      if (data?.message) {
        message = data.message;
      } else if (data?.error) {
        message = data.error;
      }
    } catch {

    }

    throw new Error(message);
  }

  return res.json();
}

export function getVoiceChannelMembers(
  voiceChannels: VoiceChannel[],
  channelId: string
) {
  return (
    voiceChannels
      .find(channel => channel.id === channelId)
      ?.members.filter(member => !member.bot) ?? []
  );
}