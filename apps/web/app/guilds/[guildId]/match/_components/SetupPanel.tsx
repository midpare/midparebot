'use client';

import styles from '../page.module.css';
import type { ChannelSelection } from '../useChannelSelection';

type SetupPanelProps = {
  selection: ChannelSelection;
  originChannelName: string;
  locked: boolean;
  hasBoard: boolean;
  onRefresh: () => void;
  onApply: () => void;
};

export default function SetupPanel({
  selection,
  originChannelName,
  locked,
  hasBoard,
  onRefresh,
  onApply,
}: SetupPanelProps) {
  const {
    channelId,
    channelMembers,
    selectedIds,
    selectedMembers,
    channels,
    selectChannel,
    toggleMember,
    selectAll,
    clearAll,
  } = selection;

  return (
    <section className={styles.editCard}>
      <div className={styles.sectionHeader}>
        <div>
          <h2>내전 설정</h2>
          <p>
            음성채팅방과 참가자를 선택한 뒤 편성판을 만드세요. 팀 확정 전에는
            언제든 다시 선택할 수 있습니다.
          </p>
        </div>

        {locked && <span className={styles.lockBadge}>확정 후 변경 불가</span>}
      </div>

      <div className={styles.editGrid}>
        <label className={styles.field}>
          음성채팅방
          <select
            value={channelId}
            disabled={locked}
            onChange={event => selectChannel(event.target.value)}
          >
            {channels.map(channel => (
              <option key={channel.id} value={channel.id}>
                {channel.name} (
                {channel.members.filter(member => !member.bot).length}명)
              </option>
            ))}
          </select>
        </label>

        <div className={styles.memberPicker}>
          <div className={styles.memberPickerHeader}>
            <strong>참가자 선택</strong>
            <span>
              {selectedMembers.length} / {channelMembers.length}명
            </span>
          </div>

          <div className={styles.memberPickerActions}>
            <button
              type="button"
              className={styles.smallButton}
              disabled={locked}
              onClick={selectAll}
            >
              전체 선택
            </button>

            <button
              type="button"
              className={styles.smallButton}
              disabled={locked}
              onClick={clearAll}
            >
              전체 해제
            </button>

            <button
              type="button"
              className={styles.smallButton}
              disabled={locked}
              onClick={onRefresh}
            >
              새로고침
            </button>
          </div>

          <div className={styles.memberPickerList}>
            {channelMembers.length === 0 ? (
              <p className={styles.emptyText}>
                이 음성채널에는 참가자가 없습니다.
              </p>
            ) : (
              channelMembers.map(member => (
                <label key={member.id} className={styles.memberCheckRow}>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(member.id)}
                    disabled={locked}
                    onChange={() => toggleMember(member.id)}
                  />
                  <span>{member.displayName}</span>
                </label>
              ))
            )}
          </div>
        </div>
      </div>

      <div className={styles.editFooter}>
        {/* <div className={styles.currentInfo}>
          현재 음성채팅방: <strong>{originChannelName}</strong>
        </div> */}

        <button
          type="button"
          className={styles.secondaryButton}
          disabled={locked || selectedIds.length === 0}
          onClick={onApply}
        >
          {hasBoard ? '이 설정으로 다시 편성' : '편성판 만들기'}
        </button>
      </div>
    </section>
  );
}