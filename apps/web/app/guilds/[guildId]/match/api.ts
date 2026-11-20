import { VoiceChannel } from "@/types/voice";

/** 서버가 message를 실어 보낸 실패. 그대로 화면에 보여줍니다. */
export class ApiError extends Error {}

export type MoveResult = {
  moved?: string[];
  failed?: string[];
};

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(data?.message ?? '요청을 처리하지 못했습니다.');
  }

  return data as T;
}

function postJson<T>(url: string, body: unknown) {
  return request<T>(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function fetchVoiceChannels(guildId: string) {
  return request<VoiceChannel[]>(`/api/guilds/${guildId}/voice`, {
    cache: 'no-store',
  });
}

export function moveToTeamChannels(
  guildId: string,
  payload: {
    team1ChannelId: string;
    team2ChannelId: string;
    team1MemberIds: string[];
    team2MemberIds: string[];
  }
) {
  return postJson<MoveResult>(`/api/guilds/${guildId}/match/move`, payload);
}

export function returnToOriginChannel(
  guildId: string,
  payload: { originChannelId: string; memberIds: string[] }
) {
  return postJson<MoveResult>(`/api/guilds/${guildId}/match/end`, payload);
}

/** 응답이 배열이 아닐 수도 있어 개수만 안전하게 뽑아냅니다. */
export function countResult(result: MoveResult) {
  return {
    moved: Array.isArray(result?.moved) ? result.moved.length : 0,
    failed: Array.isArray(result?.failed) ? result.failed.length : 0,
  };
}