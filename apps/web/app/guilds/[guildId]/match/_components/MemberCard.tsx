'use client';

import type { ReactNode } from 'react';
import type { VoiceMember } from '@/types/voice';
import styles from '../page.module.css';
import { startMemberDrag } from './dnd';
import MatchIcon from './MatchIcon';

export type MoveMember = (memberId: string, destination: string) => void;

type MemberCardProps = {
  member: VoiceMember;
  compact?: boolean;
  actions?: ReactNode;
  disabled?: boolean;
};

export default function MemberCard({
  member,
  compact,
  actions,
  disabled = false,
}: MemberCardProps) {
  const className = compact
    ? styles.memberCard + ' ' + styles.slotMemberCard
    : styles.memberCard;

  return (
    <div
      className={className}
      data-locked={disabled || undefined}
      draggable={!disabled}
      onDragStart={event => {
        if (!disabled) startMemberDrag(event, member.id);
      }}
    >
      <span className={styles.dragHandle}><MatchIcon name="grip" /></span>
      <div className={styles.memberAvatar} aria-hidden="true">
        <span className={styles.avatarFallback}>{member.displayName.slice(0, 1)}</span>
        {member.avatarURL && (
          <img
            src={member.avatarURL}
            alt=""
            draggable={false}
            onError={event => { event.currentTarget.hidden = true; }}
          />
        )}
      </div>
      <div className={styles.memberInfo}>
        <strong title={member.displayName}>{member.displayName}</strong>
      </div>
      {actions && <div className={styles.quickActions}>{actions}</div>}
    </div>
  );
}
