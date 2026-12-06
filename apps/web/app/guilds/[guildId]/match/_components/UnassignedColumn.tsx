'use client';

import type { VoiceMember } from '@/types/voice';
import styles from '../page.module.css';
import { allowMemberDrop, readDraggedMemberId } from './dnd';
import MemberCard, { type MoveMember } from './MemberCard';
import MatchIcon from './MatchIcon';

type UnassignedColumnProps = {
  members: VoiceMember[];
  onUnassign: (memberId: string) => void;
  onMove: MoveMember;
  disabled: boolean;
};

export default function UnassignedColumn({ 
  members, 
  onUnassign, 
  disabled 
}: UnassignedColumnProps) {
  return (
    <section
      className={styles.column}
      data-kind="waiting"
      aria-label="대기 인원"
      onDragOver={event => { if (!disabled) allowMemberDrop(event); }}
      onDrop={event => {
        event.preventDefault();
        event.stopPropagation();
        if (disabled) return;
        const memberId = readDraggedMemberId(event);
        if (memberId) onUnassign(memberId);
      }}
    >
      <div className={styles.columnHeader}>
        <div>
          <p className={styles.columnKicker}>WAITING</p>
          <h2>대기 인원</h2>
          <p>원하는 라인으로 이동하세요.</p>
        </div>
        <span className={styles.countBadge}>{members.length}</span>
      </div>
      <div className={styles.memberList}>
        {members.length === 0 ? (
          <div className={styles.dropHint}>
            <MatchIcon name="check" />
            <strong>모두 이동했어요</strong>
            <span>대기시킬 멤버를 이곳에 놓으세요.</span>
          </div>
        ) : members.map(member => (
          <MemberCard key={member.id} member={member} disabled={disabled} />
        ))}
      </div>
    </section>
  );
}
