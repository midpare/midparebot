'use client';

import type { VoiceMember } from '@/types/voice';
import styles from '../page.module.css';
import { allowMemberDrop, readDraggedMemberId } from './dnd';
import MemberCard, { type MoveMember } from './MemberCard';

type BenchProps = {
  members: VoiceMember[];
  onMoveToBench: (memberId: string) => void;
  disabled: boolean;
};

export default function Bench({ members, onMoveToBench, disabled }: BenchProps) {
  return (
    <section
      className={styles.column}
      data-kind="bench"
      aria-label="벤치"
      onDragOver={event => { if (!disabled) allowMemberDrop(event); }}
      onDrop={event => {
        event.preventDefault();
        event.stopPropagation();
        if (disabled) return;
        const memberId = readDraggedMemberId(event);
        if (memberId) onMoveToBench(memberId);
      }}
    >
      <div className={styles.columnHeader}>
        <div>
          <h2>벤치 <span className={styles.countBadge}>{members.length}</span></h2>
          <p>초과 인원이 대기합니다.</p>
        </div>
      </div>
      <div className={styles.memberList}>
        {members.length === 0 ? (
          <div className={styles.dropHint}>벤치가 비어 있습니다. 대기시킬 멤버를 이곳으로 옮기세요.</div>
        ) : members.map(member => (
          <MemberCard key={member.id} member={member} disabled={disabled} />
        ))}
      </div>
    </section>
  );
}
