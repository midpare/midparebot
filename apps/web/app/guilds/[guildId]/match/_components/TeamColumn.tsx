'use client';

import styles from '../page.module.css';
import { opponentOf, ROLES, ROLE_LABELS, rosterMembers, TEAM_LABELS } from '../roster';
import type { Role, Roster, TeamKey } from '../roster';
import { allowMemberDrop, readDraggedMemberId } from './dnd';
import MemberCard, { type MoveMember } from './MemberCard';
import MatchIcon from './MatchIcon';

const ROLE_ABBR: Record<Role, string> = {
  top: 'TOP', jungle: 'JGL', mid: 'MID', adc: 'BOT', support: 'SUP',
};

type TeamColumnProps = {
  team: TeamKey;
  roster: Roster;
  onAssign: (memberId: string, role: Role) => void;
  onMoveToOpponent: (memberId: string, role: Role) => void;
  onMoveToBench: (memberId: string) => void;
  disabled: boolean;
  isFirstPick: boolean;
};

export default function TeamColumn({ 
  team, 
  roster, 
  onAssign, 
  onMoveToOpponent, 
  onMoveToBench, 
  disabled,
  isFirstPick,
}: TeamColumnProps) {
  const filled = rosterMembers(roster).length;
  const opponentLabel = TEAM_LABELS[opponentOf(team)];

  return (
    <section className={styles.column} data-kind="team" data-team={team} aria-label={TEAM_LABELS[team]}>
      <div className={styles.columnHeader}>
        <div>
          <p className={styles.columnKicker}>
            {team === 'team1' ? 'BLUE SIDE' : 'RED SIDE'}
          </p>
          <h2>
            <span className={styles.teamMark} aria-hidden="true" />
            {TEAM_LABELS[team]}
              {isFirstPick && (
              <span className={styles.firstPickBadge}>
                <MatchIcon name="crown" />
                선픽
              </span>
            )}
          </h2>
          <p>
            {filled === ROLES.length ? '모든 라인이 채워졌습니다.' : '각 라인에 한 명씩 배정하세요.'}
          </p>
        </div>
        <span className={styles.countBadge}>
          {filled}<span>/ {ROLES.length}</span>
        </span>
      </div>
      <div className={styles.teamProgress} aria-hidden="true">
        <div className={styles.teamProgressFill} style={{ width: (filled / ROLES.length * 100) + '%' }} />
      </div>
      <div className={styles.roleSlotList + ' ' + styles.teamRoleList}>
        {ROLES.map(role => {
          const member = roster[role];
          return (
            <div
              key={role}
              className={styles.roleSlot}
              data-filled={Boolean(member)}
              onDragOver={event => { if (!disabled) allowMemberDrop(event); }}
              onDrop={event => {
                event.preventDefault();
                event.stopPropagation();
                if (disabled) return;
                const memberId = readDraggedMemberId(event);
                if (memberId) onAssign(memberId, role);
              }}
            >
              <span className={styles.roleLabel}>
                <span className={styles.roleAbbr}>{ROLE_ABBR[role]}</span>
                <span className={styles.roleName}>{ROLE_LABELS[role]}</span>
              </span>
              {member ? (
                <MemberCard
                  key={member.id}
                  member={member}
                  compact
                  disabled={disabled}
                  actions={
                    <>
                      <button
                        type="button"
                        disabled={disabled}
                        title={opponentLabel + '으로 이동'}
                        aria-label={member.displayName + ': ' + opponentLabel + ' 같은 라인으로 이동'}
                        onClick={() => onMoveToOpponent(member.id, role)}
                      >{team == "team1" ? <MatchIcon name="arrowRight"/> : <MatchIcon name="arrowLeft"/>}</button>
                      <button
                        type="button"
                        disabled={disabled}
                        title="벤치로 이동"
                        aria-label={member.displayName + ': 벤치로 이동'}
                        onClick={() => onMoveToBench(member.id)}
                      ><MatchIcon name="bench" /></button>
                    </>
                  }
                />
              ) : <div className={styles.slotHint}>+ {ROLE_LABELS[role]} 배정</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
