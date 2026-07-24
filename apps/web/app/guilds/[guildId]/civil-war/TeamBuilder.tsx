'use client';

import { useMemo, useState } from 'react';
import styles from './page.module.css';
import { getVoiceChannelMembers, VoiceChannel, VoiceMember } from '@/lib/voice';

const ROLES = ['top', 'jungle', 'mid', 'adc', 'support'] as const;
type Role = (typeof ROLES)[number];

const ROLE_LABELS: Record<Role, string> = {
  top: '탑',
  jungle: '정글',
  mid: '미드',
  adc: '원딜',
  support: '서폿',
};

type TeamKey = 'team1' | 'team2';

type TeamRoster = Record<Role, VoiceMember | null>;

type TeamState = {
  unassigned: VoiceMember[];
  team1: TeamRoster;
  team2: TeamRoster;
};

type DropTarget =
  | { type: 'unassigned' }
  | { type: 'slot'; team: TeamKey; role: Role };

type Props = {
  guildId: string;
  voiceChannels: VoiceChannel[];
  team1ChannelId: string;
  team2ChannelId: string;
};

function emptyRoster(): TeamRoster {
  return { top: null, jungle: null, mid: null, adc: null, support: null };
}

function rosterMembers(roster: TeamRoster): VoiceMember[] {
  return ROLES.map(role => roster[role]).filter(
    (member): member is VoiceMember => member !== null
  );
}

function pickMembersByIds(
  voiceChannels: VoiceChannel[],
  channelId: string,
  memberIds: string[]
) {
  const members = getVoiceChannelMembers(voiceChannels, channelId);

  return members.filter(member => memberIds.includes(member.id));
}

export default function TeamBuilder({
  guildId,
  voiceChannels,
  team1ChannelId,
  team2ChannelId,
}: Props) {
  const initialChannelId = voiceChannels[0]?.id ?? '0';

  const [voiceChannelList, setVoiceChannelList] =
    useState<VoiceChannel[]>(voiceChannels);
  const [originChannelId, setOriginChannelId] = useState(initialChannelId);
  const [draftChannelId, setDraftChannelId] = useState(initialChannelId);
  const [draftMemberIds, setDraftMemberIds] = useState<string[]>(() =>
    getVoiceChannelMembers(voiceChannels, initialChannelId).map(
      member => member.id
    )
  );

  const [hasApplied, setHasApplied] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [draggingMemberId, setDraggingMemberId] = useState<string | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);

  const [teams, setTeams] = useState<TeamState>({
    unassigned: [],
    team1: emptyRoster(),
    team2: emptyRoster(),
  });

  const originChannelName =
    voiceChannelList.find(channel => channel.id === originChannelId)?.name ??
    '알 수 없는 음성채널';

  const draftChannelMembers = getVoiceChannelMembers(
    voiceChannelList,
    draftChannelId
  );

  const selectedDraftMembers = pickMembersByIds(
    voiceChannelList,
    draftChannelId,
    draftMemberIds
  );

  const team1Members = rosterMembers(teams.team1);
  const team2Members = rosterMembers(teams.team2);
  const totalAssigned = team1Members.length + team2Members.length;
  const totalParticipants = teams.unassigned.length + totalAssigned;

  const isTeamChannelConfigured =
    team1ChannelId !== '0' && team2ChannelId !== '0';

  const canComplete = useMemo(() => {
    return (
      isTeamChannelConfigured &&
      hasApplied &&
      teams.unassigned.length === 0 &&
      team1Members.length > 0 &&
      team2Members.length > 0 &&
      !isMoving
    );
  }, [
    teams,
    team1Members.length,
    team2Members.length,
    hasApplied,
    isTeamChannelConfigured,
    isMoving,
  ]);

  function moveMember(memberId: string, target: DropTarget) {
    setTeams(prev => {
      let moving: VoiceMember | undefined;

      const unassigned = prev.unassigned.filter(member => {
        if (member.id === memberId) {
          moving = member;
          return false;
        }
        return true;
      });

      const team1 = { ...prev.team1 };
      const team2 = { ...prev.team2 };

      for (const role of ROLES) {
        if (team1[role]?.id === memberId) {
          moving = team1[role]!;
          team1[role] = null;
        }
        if (team2[role]?.id === memberId) {
          moving = team2[role]!;
          team2[role] = null;
        }
      }

      if (!moving) {
        return prev;
      }

      if (target.type === 'unassigned') {
        return { unassigned: [...unassigned, moving], team1, team2 };
      }

      const roster = target.team === 'team1' ? team1 : team2;
      const occupant = roster[target.role];
      roster[target.role] = moving;

      // 이미 그 라인에 있던 사람은 미배정으로 밀어냅니다.
      return {
        unassigned: occupant ? [...unassigned, occupant] : unassigned,
        team1,
        team2,
      };
    });
  }

  function quickAssign(memberId: string, team: TeamKey) {
    const roster = teams[team];
    const firstEmptyRole = ROLES.find(role => roster[role] === null);

    if (!firstEmptyRole) {
      setResultMessage(
        `${team === 'team1' ? '1팀' : '2팀'}의 라인이 모두 찼습니다.`
      );
      return;
    }

    moveMember(memberId, { type: 'slot', team, role: firstEmptyRole });
  }

  function handleDragStart(memberId: string) {
    setDraggingMemberId(memberId);
  }

  function handleDragEnd() {
    setDraggingMemberId(null);
  }

  function handleDrop(target: DropTarget) {
    if (!draggingMemberId) return;

    moveMember(draggingMemberId, target);
    setDraggingMemberId(null);
  }

  function resetTeams() {
    setTeams(prev => ({
      unassigned: [
        ...prev.unassigned,
        ...rosterMembers(prev.team1),
        ...rosterMembers(prev.team2),
      ],
      team1: emptyRoster(),
      team2: emptyRoster(),
    }));

    setIsConfirmed(false);
    setResultMessage(null);
  }

  function changeDraftChannel(channelId: string) {
    if (isConfirmed) {
      return;
    }

    const nextMemberIds = getVoiceChannelMembers(
      voiceChannelList,
      channelId
    ).map(member => member.id);

    setDraftChannelId(channelId);
    setDraftMemberIds(nextMemberIds);
    setResultMessage(null);
  }

  function toggleDraftMember(memberId: string) {
    if (isConfirmed) {
      return;
    }

    setDraftMemberIds(current => {
      if (current.includes(memberId)) {
        return current.filter(id => id !== memberId);
      }

      return [...current, memberId];
    });

    setResultMessage(null);
  }

  function selectAllDraftMembers() {
    if (isConfirmed) {
      return;
    }

    setDraftMemberIds(draftChannelMembers.map(member => member.id));
  }

  function clearDraftMembers() {
    if (isConfirmed) {
      return;
    }

    setDraftMemberIds([]);
  }

  function applyDraftSelection() {
    if (isConfirmed) {
      return;
    }

    const nextMembers = pickMembersByIds(
      voiceChannelList,
      draftChannelId,
      draftMemberIds
    );

    setOriginChannelId(draftChannelId);

    setTeams({
      unassigned: nextMembers,
      team1: emptyRoster(),
      team2: emptyRoster(),
    });

    setHasApplied(true);
    setResultMessage(
      `${nextMembers.length}명의 참가자로 편성판을 만들었습니다.`
    );
  }

  async function reloadVoiceChannels() {
    if (isConfirmed) {
      return;
    }

    try {
      const res = await fetch(`/api/guilds/${guildId}/voice`, {
        cache: 'no-store',
      });

      const data = await res.json();

      if (!res.ok) {
        setResultMessage(data.message ?? '음성채널 정보를 새로고침하지 못했습니다.');
        return;
      }

      const nextVoiceChannels = data as VoiceChannel[];

      setVoiceChannelList(nextVoiceChannels);

      const nextChannelId = nextVoiceChannels.some(
        channel => channel.id === draftChannelId
      )
        ? draftChannelId
        : nextVoiceChannels[0]?.id ?? '0';

      const nextChannelMembers = getVoiceChannelMembers(
        nextVoiceChannels,
        nextChannelId
      );

      const validIds = draftMemberIds.filter(memberId =>
        nextChannelMembers.some(member => member.id === memberId)
      );

      setDraftChannelId(nextChannelId);
      setDraftMemberIds(
        validIds.length > 0
          ? validIds
          : nextChannelMembers.map(member => member.id)
      );

      setResultMessage('음성채널 정보를 새로고침했습니다.');
    } catch {
      setResultMessage('음성채널 정보를 새로고침하는 중 오류가 발생했습니다.');
    }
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
          team1MemberIds: team1Members.map(member => member.id),
          team2MemberIds: team2Members.map(member => member.id),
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
        ...team1Members.map(member => member.id),
        ...team2Members.map(member => member.id),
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
          <p className={styles.subText}>선택된 음성채널: 🔊 {originChannelName}</p>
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
            <strong>{totalParticipants}</strong>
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

      <section className={styles.editCard}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>내전 설정</h2>
            <p>
              음성채팅방과 참가자를 선택한 뒤 편성판을 만드세요. 팀 확정 전에는
              언제든 다시 선택할 수 있습니다.
            </p>
          </div>

          {isConfirmed && (
            <span className={styles.lockBadge}>
              확정 후 변경 불가
            </span>
          )}
        </div>

        <div className={styles.editGrid}>
          <label className={styles.field}>
            음성채팅방
            <select
              value={draftChannelId}
              disabled={isConfirmed}
              onChange={event => changeDraftChannel(event.target.value)}
            >
              {voiceChannelList.map(channel => (
                <option key={channel.id} value={channel.id}>
                  {channel.name} ({channel.members.filter(member => !member.bot).length}명)
                </option>
              ))}
            </select>
          </label>

          <div className={styles.memberPicker}>
            <div className={styles.memberPickerHeader}>
              <strong>참가자 선택</strong>
              <span>
                {selectedDraftMembers.length} / {draftChannelMembers.length}명
              </span>
            </div>

            <div className={styles.memberPickerActions}>
              <button
                type="button"
                className={styles.smallButton}
                disabled={isConfirmed}
                onClick={selectAllDraftMembers}
              >
                전체 선택
              </button>

              <button
                type="button"
                className={styles.smallButton}
                disabled={isConfirmed}
                onClick={clearDraftMembers}
              >
                전체 해제
              </button>

              <button
                type="button"
                className={styles.smallButton}
                disabled={isConfirmed}
                onClick={reloadVoiceChannels}
              >
                새로고침
              </button>
            </div>

            <div className={styles.memberPickerList}>
              {draftChannelMembers.length === 0 ? (
                <p className={styles.emptyText}>이 음성채널에는 참가자가 없습니다.</p>
              ) : (
                draftChannelMembers.map(member => (
                  <label key={member.id} className={styles.memberCheckRow}>
                    <input
                      type="checkbox"
                      checked={draftMemberIds.includes(member.id)}
                      disabled={isConfirmed}
                      onChange={() => toggleDraftMember(member.id)}
                    />
                    <span>{member.displayName}</span>
                  </label>
                ))
              )}
            </div>
          </div>
        </div>

        <div className={styles.editFooter}>
          <div className={styles.currentInfo}>
            현재 음성채팅방:{' '}
            <strong>{originChannelName}</strong>
          </div>

          <button
            type="button"
            className={styles.secondaryButton}
            disabled={isConfirmed || draftMemberIds.length === 0}
            onClick={applyDraftSelection}
          >
            {hasApplied ? '이 설정으로 다시 편성' : '편성판 만들기'}
          </button>
        </div>
      </section>

      {!hasApplied ? (
        <section className={styles.emptyPanel}>
          <h2>아직 편성판이 없습니다.</h2>
          <p>위에서 음성채팅방과 참가자를 선택한 뒤 편성판을 만들어주세요.</p>
        </section>
      ) : (
        <section className={styles.board}>
          <UnassignedColumn
            members={teams.unassigned}
            teams={teams}
            onDrop={handleDrop}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            quickAssign={quickAssign}
          />

          <TeamColumn
            title="1팀"
            teamKey="team1"
            roster={teams.team1}
            onDrop={handleDrop}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            moveMember={moveMember}
          />

          <TeamColumn
            title="2팀"
            teamKey="team2"
            roster={teams.team2}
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
            모든 참가자를 각 팀의 라인에 배정하면 음성채널로 이동시킬 수 있습니다.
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

function UnassignedColumn({
  members,
  teams,
  onDrop,
  onDragStart,
  onDragEnd,
  quickAssign,
}: {
  members: VoiceMember[];
  teams: TeamState;
  onDrop: (target: DropTarget) => void;
  onDragStart: (memberId: string) => void;
  onDragEnd: () => void;
  quickAssign: (memberId: string, team: TeamKey) => void;
}) {
  const team1Full = ROLES.every(role => teams.team1[role] !== null);
  const team2Full = ROLES.every(role => teams.team2[role] !== null);

  return (
    <div
      className={styles.column}
      onDragOver={event => event.preventDefault()}
      onDrop={() => onDrop({ type: 'unassigned' })}
    >
      <div className={styles.columnHeader}>
        <div>
          <h2>미배정</h2>
          <p>참가자를 각 팀의 라인 자리로 드래그하세요.</p>
        </div>

        <span>{members.length}명</span>
      </div>

      <div className={styles.memberList}>
        {members.length === 0 ? (
          <div className={styles.dropHint}>
            팀에서 뺀 참가자가 이곳으로 돌아옵니다.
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
                <button
                  type="button"
                  disabled={team1Full}
                  onClick={() => quickAssign(member.id, 'team1')}
                >
                  1팀
                </button>

                <button
                  type="button"
                  disabled={team2Full}
                  onClick={() => quickAssign(member.id, 'team2')}
                >
                  2팀
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function TeamColumn({
  title,
  teamKey,
  roster,
  onDrop,
  onDragStart,
  onDragEnd,
  moveMember,
}: {
  title: string;
  teamKey: TeamKey;
  roster: TeamRoster;
  onDrop: (target: DropTarget) => void;
  onDragStart: (memberId: string) => void;
  onDragEnd: () => void;
  moveMember: (memberId: string, target: DropTarget) => void;
}) {
  const filledCount = rosterMembers(roster).length;

  return (
    <div className={styles.column}>
      <div className={styles.columnHeader}>
        <div>
          <h2>{title}</h2>
          <p>각 라인 자리에 참가자를 드래그해서 배정하세요.</p>
        </div>

        <span>{filledCount} / {ROLES.length}</span>
      </div>

      <div className={styles.roleSlotList}>
        {ROLES.map(role => {
          const member = roster[role];

          return (
            <div
              key={role}
              className={styles.roleSlot}
              onDragOver={event => event.preventDefault()}
              onDrop={event => {
                event.stopPropagation();
                onDrop({ type: 'slot', team: teamKey, role });
              }}
            >
              <span className={styles.roleLabel}>{ROLE_LABELS[role]}</span>

              {member ? (
                <div
                  className={`${styles.memberCard} ${styles.slotMemberCard}`}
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
                    <button
                      type="button"
                      onClick={() =>
                        moveMember(member.id, {
                          type: 'slot',
                          team: teamKey === 'team1' ? 'team2' : 'team1',
                          role,
                        })
                      }
                    >
                      {teamKey === 'team1' ? '2팀' : '1팀'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        moveMember(member.id, { type: 'unassigned' })
                      }
                    >
                      해제
                    </button>
                  </div>
                </div>
              ) : (
                <div className={styles.slotHint}>
                  비어 있음 — 드래그해서 배정
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}