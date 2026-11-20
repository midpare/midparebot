import { Guild, VoiceChannel } from "discord.js";

export async function moveMembers(
  guild: Guild,
  memberIds: string[],
  targetChannel: VoiceChannel,
  reason: string
) {
  const moved: { userId: string; channelId: string }[] = [];
  const failed: { userId: string; reason: string }[] = [];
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
        targetChannel,
        reason
      );

      moved.push({
        userId: memberId,
        channelId: targetChannel.id,
      });
    } catch (err) {
      failed.push({
        userId: memberId,
        reason: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  }
  return { moved, failed }
}