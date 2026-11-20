'use client';

import { useState } from 'react';
import { getVoiceChannelMembers } from '@/lib/voice';
import { VoiceChannel } from '@/types/voice';
import { ApiError, fetchVoiceChannels } from './api';

const UNKNOWN_CHANNEL = '알 수 없는 음성채널';

/**
 * 편성판을 만들기 전 단계 — 어떤 음성채널의 누구를 데려올지 고르는 상태만 담당합니다.
 * 팀 배정과는 완전히 분리되어 있습니다.
 */
export function useChannelSelection(
  guildId: string,
  initialChannels: VoiceChannel[]
) {
  const firstChannelId = initialChannels[0]?.id ?? '0';

  const [channels, setChannels] = useState(initialChannels);
  const [channelId, setChannelId] = useState(firstChannelId);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    getVoiceChannelMembers(initialChannels, firstChannelId).map(
      member => member.id
    )
  );

  const channelMembers = getVoiceChannelMembers(channels, channelId);
  const selectedMembers = channelMembers.filter(member =>
    selectedIds.includes(member.id)
  );

  function channelNameOf(id: string) {
    return channels.find(channel => channel.id === id)?.name ?? UNKNOWN_CHANNEL;
  }

  function selectChannel(nextChannelId: string) {
    setChannelId(nextChannelId);
    setSelectedIds(
      getVoiceChannelMembers(channels, nextChannelId).map(member => member.id)
    );
  }

  function toggleMember(memberId: string) {
    setSelectedIds(current =>
      current.includes(memberId)
        ? current.filter(id => id !== memberId)
        : [...current, memberId]
    );
  }

  function selectAll() {
    setSelectedIds(channelMembers.map(member => member.id));
  }

  function clearAll() {
    setSelectedIds([]);
  }

  /** 디스코드 쪽 인원이 바뀌었을 때 다시 읽어옵니다. 결과 메시지를 돌려줍니다. */
  async function refresh(): Promise<string> {
    try {
      const nextChannels = await fetchVoiceChannels(guildId);

      const nextChannelId = nextChannels.some(
        channel => channel.id === channelId
      )
        ? channelId
        : nextChannels[0]?.id ?? '0';

      const nextMembers = getVoiceChannelMembers(nextChannels, nextChannelId);
      const stillHere = selectedIds.filter(id =>
        nextMembers.some(member => member.id === id)
      );

      setChannels(nextChannels);
      setChannelId(nextChannelId);
      setSelectedIds(
        stillHere.length > 0 ? stillHere : nextMembers.map(member => member.id)
      );

      return '음성채널 정보를 새로고침했습니다.';
    } catch (error) {
      return error instanceof ApiError
        ? error.message
        : '음성채널 정보를 새로고침하는 중 오류가 발생했습니다.';
    }
  }

  return {
    channelId,
    channelMembers,
    selectedIds,
    selectedMembers,
    channelNameOf,
    channels,
    selectChannel,
    toggleMember,
    selectAll,
    clearAll,
    refresh,
  };
}

export type ChannelSelection = ReturnType<typeof useChannelSelection>;