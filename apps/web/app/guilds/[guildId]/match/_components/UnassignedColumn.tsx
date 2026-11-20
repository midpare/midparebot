'use client';

import { VoiceMember } from '@/types/voice';
import styles from '../page.module.css';
import { TEAMS, TeamKey, TEAM_LABELS } from '../roster';
import { allowMemberDrop, readDraggedMemberId } from './dnd';
import MemberCard from './MemberCard';

type UnassignedColumnProps = {
  members: VoiceMember[];
  fullTeams: TeamKey[];
  onUnassign: (memberId: string) => void;
  onQuickAssign: (memberId: string, team: TeamKey) => void;
};

export default function UnassignedColumn({
  members,
  fullTeams,
  onUnassign,
  onQuickAssign,
}: UnassignedColumnProps) {
  return (
    <div  
      className={styles.column}
      onDragOver={allowMemberDrop}
      onDrop={event => {
        const memberId = readDraggedMemberId(event);
        if (memberId) onUnassign(memberId);
      }}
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
            <MemberCard
              key={member.id}
              member={member}
              actions={TEAMS.map(team => (
                <button
                  key={team}
                  type="button"
                  disabled={fullTeams.includes(team)}
                  onClick={() => onQuickAssign(member.id, team)}
                >
                  {TEAM_LABELS[team]}
                </button>
              ))}
            />
          ))
        )}
      </div>
    </div>
  );
}