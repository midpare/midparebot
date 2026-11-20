'use client';

import { useReducer, useState } from 'react';
import { VoiceChannel } from '@/types/voice';
import styles from './page.module.css';
import {
  ApiError,
  countResult,
  moveToTeamChannels,
  returnToOriginChannel,
} from './api';
import {
  boardReducer,
  createBoard,
  firstOpenRole,
  isRosterFull,
  opponentOf,
  rosterMembers,
  TEAMS,
  TeamKey,
  TEAM_LABELS,
} from './roster';
import { useChannelSelection } from './useChannelSelection';
import SetupPanel from './_components/SetupPanel';
import TeamColumn from './_components/TeamColumn';
import UnassignedColumn from './_components/UnassignedColumn';

/**
 * setup     편성판 없음 — 채널/참가자를 고르는 중
 * assigning 편성판을 짜는 중
 * moving    팀 음성채널로 이동 요청 중
 * confirmed 이동 완료 — 설정 잠김
 * ending    원래 채널로 복귀 요청 중
 */
type Phase = 'setup' | 'assigning' | 'moving' | 'confirmed' | 'ending';

type TeamBuilderProps = {
  guildId: string;
  voiceChannels: VoiceChannel[];
  team1ChannelId: string;
  team2ChannelId: string;
};

export default function TeamBuilder({
  guildId,
  voiceChannels,
  team1ChannelId,
  team2ChannelId,
}: TeamBuilderProps) {
  const selection = useChannelSelection(guildId, voiceChannels);

  const [board, dispatch] = useReducer(boardReducer, undefined, () =>
    createBoard()
  );
  const [phase, setPhase] = useState<Phase>('setup');
  const [message, setMessage] = useState<string | null>(null);
  const [originChannelId, setOriginChannelId] = useState(selection.channelId);

  const team1 = rosterMembers(board.team1);
  const team2 = rosterMembers(board.team2);
  const assignedCount = team1.length + team2.length;
  const participantCount = board.unassigned.length + assignedCount;

  const hasBoard = phase !== 'setup';
  const isEditable = phase === 'setup' || phase === 'assigning';
  const teamChannelsReady = team1ChannelId !== '0' && team2ChannelId !== '0';

  const canConfirm =
    phase === 'assigning' &&
    teamChannelsReady &&
    board.unassigned.length === 0 &&
    team1.length > 0 &&
    team2.length > 0;

  /* ── 편성 ───────────────────────────────────────── */

  function buildBoard() {
    const members = selection.selectedMembers;

    setOriginChannelId(selection.channelId);
    dispatch({ type: 'load', members });
    setPhase('assigning');
    setMessage(`${members.length}명의 참가자로 편성판을 만들었습니다.`);
  }

  function assignToOpenRole(memberId: string, team: TeamKey) {
    const role = firstOpenRole(board[team]);

    if (!role) {
      setMessage(`${TEAM_LABELS[team]}의 라인이 모두 찼습니다.`);
      return;
    }

    dispatch({ type: 'assign', memberId, team, role });
  }

  function clearAssignments() {
    dispatch({ type: 'unassignAll' });
    setPhase(hasBoard ? 'assigning' : 'setup');
    setMessage(null);
  }

  async function refreshChannels() {
    setMessage(await selection.refresh());
  }

  /* ── 이동 ───────────────────────────────────────── */

  async function confirmTeams() {
    if (!canConfirm) return;

    setPhase('moving');
    setMessage(null);

    try {
      const result = await moveToTeamChannels(guildId, {
        team1ChannelId,
        team2ChannelId,
        team1MemberIds: team1.map(member => member.id),
        team2MemberIds: team2.map(member => member.id),
      });

      const { moved, failed } = countResult(result);

      setPhase('confirmed');
      setMessage(`이동 완료: ${moved}명 / 실패: ${failed}명`);
    } catch (error) {
      setPhase('assigning');
      setMessage(toMessage(error, '팀 이동 중 오류가 발생했습니다.'));
    }
  }

  async function endMatch() {
    if (phase !== 'confirmed') return;

    setPhase('ending');
    setMessage(null);

    try {
      const result = await returnToOriginChannel(guildId, {
        originChannelId,
        memberIds: [...team1, ...team2].map(member => member.id),
      });

      const { moved, failed } = countResult(result);

      setPhase('assigning');
      setMessage(`내전 종료 완료: ${moved}명 복귀 / 실패: ${failed}명`);
    } catch (error) {
      setPhase('confirmed');
      setMessage(toMessage(error, '내전 종료 중 오류가 발생했습니다.'));
    }
  }

  /* ── 화면 ───────────────────────────────────────── */

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>MATCH TEAM BUILDER</p>
          <h1>내전 팀 구성</h1>
          <p className={styles.subText}>
            선택된 음성채널: 🔊 {selection.channelNameOf(originChannelId)}
          </p>
          {!teamChannelsReady && (
            <p className={styles.warningText}>
              내전 1팀/2팀 음성채널이 아직 설정되지 않았습니다.
            </p>
          )}

          {message && <p className={styles.resultText}>{message}</p>}
        </div>

        <div className={styles.heroActions}>
          <div className={styles.statBox}>
            <strong>{participantCount}</strong>
            <span>참가자</span>
          </div>

          <div className={styles.statBox}>
            <strong>{assignedCount}</strong>
            <span>배정됨</span>
          </div>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={clearAssignments}
            disabled={phase === 'moving' || phase === 'ending'}
          >
            초기화
          </button>
        </div>
      </header>

      <SetupPanel
        selection={selection}
        originChannelName={selection.channelNameOf(originChannelId)}
        locked={!isEditable}
        hasBoard={hasBoard}
        onRefresh={refreshChannels}
        onApply={buildBoard}
      />

      {!hasBoard ? (
        <section className={styles.emptyPanel}>
          <h2>아직 편성판이 없습니다.</h2>
          <p>위에서 음성채팅방과 참가자를 선택한 뒤 편성판을 만들어주세요.</p>
        </section>
      ) : (
        <section className={styles.board}>
          <UnassignedColumn
            members={board.unassigned}
            fullTeams={TEAMS.filter(team => isRosterFull(board[team]))}
            onUnassign={memberId => dispatch({ type: 'unassign', memberId })}
            onQuickAssign={assignToOpenRole}
          />

          {TEAMS.map(team => (
            <TeamColumn
              key={team}
              team={team}
              roster={board[team]}
              onAssign={(memberId, role) =>
                dispatch({ type: 'assign', memberId, team, role })
              }
              onMoveToOpponent={(memberId, role) =>
                dispatch({
                  type: 'assign',
                  memberId,
                  team: opponentOf(team),
                  role,
                })
              }
              onUnassign={memberId => dispatch({ type: 'unassign', memberId })}
            />
          ))}
        </section>
      )}

      <footer className={styles.footer}>
        <div>
          <strong>
            {canConfirm
              ? '팀 구성이 완료되었습니다.'
              : '아직 팀 구성이 완료되지 않았습니다.'}
          </strong>
          <p>
            모든 참가자를 각 팀의 라인에 배정하면 음성채널로 이동시킬 수
            있습니다.
          </p>
        </div>

        <div className={styles.footerActions}>
          <button
            type="button"
            className={styles.primaryButton}
            disabled={!canConfirm}
            onClick={confirmTeams}
          >
            {phase === 'moving'
              ? '이동 중...'
              : phase === 'confirmed'
                ? '팀 확정됨'
                : '팀 확정'}
          </button>

          <button
            type="button"
            className={styles.dangerButton}
            disabled={phase !== 'confirmed'}
            onClick={endMatch}
          >
            {phase === 'ending' ? '종료 중...' : '종료'}
          </button>
        </div>
      </footer>
    </main>
  );
}

function toMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    return error.message;
  }

  console.error(error);
  return fallback;
}