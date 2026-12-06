'use client';

import styles from '../page.module.css';
import { ROLE_LABELS, ROLES, createDrawResult } from '../roster';
import type { Role, LinePool, DrawResult } from '../roster';
import { allowMemberDrop, readDraggedMemberId } from './dnd';
import MemberCard, { type MoveMember } from './MemberCard';
import MatchIcon from './MatchIcon';

const ROLE_ABBR: Record<Role, string> = {
  top: 'TOP', jungle: 'JGL', mid: 'MID', adc: 'BOT', support: 'SUP',
};

type LinePoolColumnProps = {
  linePool: LinePool;
  onMoveToLinePool: (memberId: string, role: Role) => void;
  drawLineUp: () => void;
  clearAssignments: () => void;
  disabled: boolean;
  isAdjusting: boolean
};

export default function LinePoolColumn({ 
  linePool, 
  onMoveToLinePool, 
  drawLineUp,
  clearAssignments,
  disabled,
  isAdjusting,
}: LinePoolColumnProps) {
  const count = ROLES.reduce((total, role) => total + linePool[role].length, 0);

  return (
    <section className={styles.column} data-kind="pool" aria-label="라인별 후보">
      <div className={styles.columnHeader}>
        <div>
          <p className={styles.columnKicker}>ROLE POOL</p>
          <h2>라인별 후보</h2>
          <p>라인별 최대 2명씩 팀에 배정합니다.</p>
        </div>
        <span className={styles.countBadge}>{count}</span>
      </div>
      <div className={styles.roleSlotList}>
        {ROLES.map(role => (
          <div
            key={role}
            className={styles.roleSlot + ' ' + styles.poolRole}
            data-filled={linePool[role].length > 0}
            onDragOver={event => { if (!disabled) allowMemberDrop(event); }}
            onDrop={event => {
              event.preventDefault();
              event.stopPropagation();
              if (disabled) return;
              const memberId = readDraggedMemberId(event);
              if (memberId) onMoveToLinePool(memberId, role);
            }}
          >
            <div className={styles.poolRoleHeading}>
              <span className={styles.roleLabel}>
                <span className={styles.roleAbbr}>{ROLE_ABBR[role]}</span>
                <span className={styles.roleName}>{ROLE_LABELS[role]}</span>
              </span>
              <span className={styles.poolRoleCount}>{linePool[role].length}명</span>
            </div>
            <div className={styles.poolMembers}>
              {linePool[role].length > 0 ? linePool[role].map(member => (
                <MemberCard key={member.id} member={member} compact disabled={disabled} />
              )) : <div className={styles.slotHint}>+ 후보를 놓으세요</div>}
            </div>
          </div>
        ))}
      </div>
      <div className={styles.poolActions}>
        <button
          type="button"
          className={styles.primaryButton}
          disabled={disabled || count === 0}
          onClick={() => drawLineUp()}
        >
          <MatchIcon name="shuffle" />팀 추첨하기
        </button>
        <button 
          type="button" 
          className={styles.secondaryButton} 
          onClick={clearAssignments} 
          disabled={!isAdjusting}
          title="모든 참가자를 대기 목록으로 이동"
        >
          <MatchIcon name="refresh" />
          배정 초기화
        </button>
        <p>초과 인원은 벤치로 이동합니다.</p>
      </div>
    </section>
  );
}
