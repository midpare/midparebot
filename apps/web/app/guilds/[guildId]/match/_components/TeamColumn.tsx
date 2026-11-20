'use client';

import styles from '../page.module.css';
import {
  opponentOf,
  Role,
  ROLES,
  ROLE_LABELS,
  Roster,
  rosterMembers,
  TeamKey,
  TEAM_LABELS,
} from '../roster';
import { allowMemberDrop, readDraggedMemberId } from './dnd';
import MemberCard from './MemberCard';

type TeamColumnProps = {
  team: TeamKey;
  roster: Roster;
  onAssign: (memberId: string, role: Role) => void;
  onMoveToOpponent: (memberId: string, role: Role) => void;
  onUnassign: (memberId: string) => void;
};

export default function TeamColumn({
  team,
  roster,
  onAssign,
  onMoveToOpponent,
  onUnassign,
}: TeamColumnProps) {
  const filled = rosterMembers(roster).length;
  const opponentLabel = TEAM_LABELS[opponentOf(team)];

  return (
    <div className={styles.column}>
      <div className={styles.columnHeader}>
        <div>
          <h2>{TEAM_LABELS[team]}</h2>
          <p>각 라인 자리에 참가자를 드래그해서 배정하세요.</p>
        </div>

        <span>
          {filled} / {ROLES.length}
        </span>
      </div>

      <div className={styles.roleSlotList}>
        {ROLES.map(role => {
          const member = roster[role];

          return (
            <div
              key={role}
              className={styles.roleSlot}
              onDragOver={allowMemberDrop}
              onDrop={event => {
                event.stopPropagation();
                const memberId = readDraggedMemberId(event);
                if (memberId) onAssign(memberId, role);
              }}
            >
              <span className={styles.roleLabel}>{ROLE_LABELS[role]}</span>

              {member ? (
                <MemberCard
                  member={member}
                  compact
                  actions={
                    <>
                      <button
                        type="button"
                        onClick={() => onMoveToOpponent(member.id, role)}
                      >
                        {opponentLabel}
                      </button>

                      <button type="button" onClick={() => onUnassign(member.id)}>
                        해제
                      </button>
                    </>
                  }
                />
              ) : (
                <div className={styles.slotHint}>비어 있음 — 드래그해서 배정</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}