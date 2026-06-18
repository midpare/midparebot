'use client';

import { useMemo, useState } from 'react';
import styles from './page.module.css';

type VoiceMember = {
  id: string;
  displayName: string;
  username: string;
  avatarURL: string;
  bot: boolean;
};

type TeamKey = 'unassigned' | 'team1' | 'team2';

type TeamState = Record<TeamKey, VoiceMember[]>;

type Props = {
  guildId: string;
  originChannelId: string;
  voiceChannelName: string;
  initialMembers: VoiceMember[];
  team1ChannelId: string;
  team2ChannelId: string;
};

export default function TeamBuilder({
  guildId,
  originChannelId,
  voiceChannelName,
  initialMembers,
  team1ChannelId,
  team2ChannelId,
}: Props) {
  const [teams, setTeams] = useState<TeamState>({
    unassigned: initialMembers,
    team1: [],
    team2: [],
  });

  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [draggingMemberId, setDraggingMemberId] = useState<string | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  const totalAssigned = teams.team1.length + teams.team2.length;

  const isTeamChannelConfigured =
    team1ChannelId !== '0' && team2ChannelId !== '0';

  const canComplete = useMemo(() => {
    return (
      isTeamChannelConfigured &&
      teams.unassigned.length === 0 &&
      teams.team1.length > 0 &&
      teams.team2.length > 0 &&
      !isMoving
    );
  }, [teams, isTeamChannelConfigured, isMoving]);

  function moveMember(memberId: string, targetTeam: TeamKey) {
    setTeams(prev => {
      let movingMember: VoiceMember | undefined;

      const next: TeamState = {
        unassigned: [],
        team1: [],
        team2: [],
      };

      for (const key of Object.keys(prev) as TeamKey[]) {
        for (const member of prev[key]) {
          if (member.id === memberId) {
            movingMember = member;
          } else {
            next[key].push(member);
          }
        }
      }

      if (!movingMember) {
        return prev;
      }

      next[targetTeam].push(movingMember);
      return next;
    });
  }

  function handleDragStart(memberId: string) {
    setDraggingMemberId(memberId);
  }

  function handleDragEnd() {
    setDraggingMemberId(null);
  }

  function handleDrop(targetTeam: TeamKey) {
    if (!draggingMemberId) return;

    moveMember(draggingMemberId, targetTeam);
    setDraggingMemberId(null);
  }

  function resetTeams() {
    setTeams({
      unassigned: initialMembers,
      team1: [],
      team2: [],
    });
    setIsConfirmed(false);
    setResultMessage(null);
  }

  async function confirmTeams() {
    if (!canComplete) return;

    setIsMoving(true);
    setResultMessage(null);

    try {
      const res = await fetch(`/api/guilds/${guildId}/civil-war/move`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          team1ChannelId,
          team2ChannelId,
          team1MemberIds: teams.team1.map(member => member.id),
          team2MemberIds: teams.team2.map(member => member.id),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setResultMessage(data.message ?? '팀 이동에 실패했습니다.');
        return;
      }

      const movedCount = Array.isArray(data.moved) ? data.moved.length : 0;
      const failedCount = Array.isArray(data.failed) ? data.failed.length : 0;

      setIsConfirmed(true);

      setResultMessage(
        `이동 완료: ${movedCount}명 / 실패: ${failedCount}명`
      );
    } catch (err) {
      console.error(err);
      setResultMessage('팀 이동 중 오류가 발생했습니다.');
    } finally {
      setIsMoving(false);
    }
  }

  async function endCivilWar() {
    if (!isConfirmed || isEnding) {
      return;
    }

    setIsEnding(true);
    setResultMessage(null);

    try {
      const memberIds = [
        ...teams.team1.map(member => member.id),
        ...teams.team2.map(member => member.id),
      ];

      const res = await fetch(`/api/guilds/${guildId}/civil-war/end`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          originChannelId,
          memberIds,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setResultMessage(data.message ?? '내전 종료에 실패했습니다.');
        console.error(data);
        return;
      }

      const movedCount = Array.isArray(data.moved) ? data.moved.length : 0;
      const failedCount = Array.isArray(data.failed) ? data.failed.length : 0;

      setIsConfirmed(false);

      setResultMessage(
        `내전 종료 완료: ${movedCount}명 복귀 / 실패: ${failedCount}명`
      );
    } catch (err) {
      console.error(err);
      setResultMessage('내전 종료 중 오류가 발생했습니다.');
    } finally {
      setIsEnding(false);
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>CIVIL WAR TEAM BUILDER</p>
          <h1>내전 팀 구성</h1>
          <p className={styles.subText}>선택된 음성채널: 🔊 {voiceChannelName}</p>
          <p className={styles.guildId}>Guild ID: {guildId}</p>

          {!isTeamChannelConfigured && (
            <p className={styles.warningText}>
              내전 1팀/2팀 음성채널이 아직 설정되지 않았습니다.
            </p>
          )}

          {resultMessage && (
            <p className={styles.resultText}>{resultMessage}</p>
          )}
        </div>

        <div className={styles.heroActions}>
          <div className={styles.statBox}>
            <strong>{initialMembers.length}</strong>
            <span>참가자</span>
          </div>

          <div className={styles.statBox}>
            <strong>{totalAssigned}</strong>
            <span>배정됨</span>
          </div>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={resetTeams}
            disabled={isMoving}
          >
            초기화
          </button>
        </div>
      </header>

      {initialMembers.length === 0 ? (
        <section className={styles.emptyPanel}>
          <h2>선택된 참가자가 없습니다.</h2>
          <p>음성채널에서 내전에 참가할 사람을 먼저 선택해주세요.</p>
        </section>
      ) : (
        <section className={styles.board}>
          <TeamColumn
            title="미배정"
            description="여기 있는 사람들을 1팀 또는 2팀으로 드래그하세요."
            teamKey="unassigned"
            members={teams.unassigned}
            onDrop={handleDrop}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            moveMember={moveMember}
          />

          <TeamColumn
            title="1팀"
            description="1팀으로 배정된 사람들입니다."
            teamKey="team1"
            members={teams.team1}
            onDrop={handleDrop}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            moveMember={moveMember}
          />

          <TeamColumn
            title="2팀"
            description="2팀으로 배정된 사람들입니다."
            teamKey="team2"
            members={teams.team2}
            onDrop={handleDrop}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            moveMember={moveMember}
          />
        </section>
      )}

      <footer className={styles.footer}>
        <div>
          <strong>
            {canComplete
              ? '팀 구성이 완료되었습니다.'
              : '아직 팀 구성이 완료되지 않았습니다.'}
          </strong>
          <p>
            모든 참가자를 1팀 또는 2팀에 배정하면 음성채널로 이동시킬 수 있습니다.
          </p>
        </div>

        <div className={styles.footerActions}>
          <button
            type="button"
            className={styles.primaryButton}
            disabled={!canComplete || isConfirmed}
            onClick={confirmTeams}
          >
            {isMoving ? '이동 중...' : isConfirmed ? '팀 확정됨' : '팀 확정'}
          </button>

          <button
            type="button"
            className={styles.dangerButton}
            disabled={!isConfirmed || isEnding}
            onClick={endCivilWar}
          >
            {isEnding ? '종료 중...' : '종료'}
          </button>
        </div>
      </footer>
    </main>
  );
}

function TeamColumn({
  title,
  description,
  teamKey,
  members,
  onDrop,
  onDragStart,
  onDragEnd,
  moveMember,
}: {
  title: string;
  description: string;
  teamKey: TeamKey;
  members: VoiceMember[];
  onDrop: (teamKey: TeamKey) => void;
  onDragStart: (memberId: string) => void;
  onDragEnd: () => void;
  moveMember: (memberId: string, targetTeam: TeamKey) => void;
}) {
  return (
    <div
      className={styles.column}
      onDragOver={event => event.preventDefault()}
      onDrop={() => onDrop(teamKey)}
    >
      <div className={styles.columnHeader}>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>

        <span>{members.length}명</span>
      </div>

      <div className={styles.memberList}>
        {members.length === 0 ? (
          <div className={styles.dropHint}>
            이곳으로 참가자를 드래그하세요.
          </div>
        ) : (
          members.map(member => (
            <div
              key={member.id}
              className={styles.memberCard}
              draggable
              onDragStart={() => onDragStart(member.id)}
              onDragEnd={onDragEnd}
            >
              <img src={member.avatarURL} alt="" />

              <div className={styles.memberInfo}>
                <strong>{member.displayName}</strong>
                <span>@{member.username}</span>
              </div>

              <div className={styles.quickActions}>
                {teamKey !== 'team1' && (
                  <button
                    type="button"
                    onClick={() => moveMember(member.id, 'team1')}
                  >
                    1팀
                  </button>
                )}

                {teamKey !== 'team2' && (
                  <button
                    type="button"
                    onClick={() => moveMember(member.id, 'team2')}
                  >
                    2팀
                  </button>
                )}

                {teamKey !== 'unassigned' && (
                  <button
                    type="button"
                    onClick={() => moveMember(member.id, 'unassigned')}
                  >
                    해제
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

