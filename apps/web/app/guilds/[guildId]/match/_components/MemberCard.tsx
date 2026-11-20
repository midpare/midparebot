'use client';

import type { ReactNode } from 'react';
import { VoiceMember } from '@/types/voice';
import styles from '../page.module.css';
import { startMemberDrag } from './dnd';

type MemberCardProps = {
  member: VoiceMember;
  /** 라인 자리 안에 들어갈 때는 조금 작게 그립니다. */
  compact?: boolean;
  actions?: ReactNode;
};

export default function MemberCard({ member, compact, actions }: MemberCardProps) {
  const className = compact
    ? `${styles.memberCard} ${styles.slotMemberCard}`
    : styles.memberCard;

  return (
    <div
      className={className}
      draggable
      onDragStart={event => startMemberDrag(event, member.id)}
    >
      <img src={member.avatarURL} alt=""/>

      <div className={styles.memberInfo}>
        <strong>{member.displayName}</strong>
      </div>

      {actions && <div className={styles.quickActions}>{actions}</div>}
    </div>
  );
}