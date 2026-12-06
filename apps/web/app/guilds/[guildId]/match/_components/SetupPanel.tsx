'use client';

import styles from '../page.module.css';
import type { ChannelSelection } from '../useChannelSelection';
import MatchIcon from './MatchIcon';

type SetupPanelProps = {
  selection: ChannelSelection;
  originChannelName: string;
  locked: boolean;
  hasBoard: boolean;
  expanded: boolean;
  refreshing: boolean;
  onToggle: () => void;
  onRefresh: () => void;
  onApply: () => void;
};

export default function SetupPanel({ selection, originChannelName, locked, hasBoard, expanded, refreshing, onToggle, onRefresh, onApply }: SetupPanelProps) {
  const { channelId, channelMembers, selectedIds, selectedMembers, channels, selectChannel, toggleMember, selectAll, clearAll } = selection;

  return (
    <section className={styles.editCard} aria-labelledby="setup-title">
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitle}>
          <span className={styles.sectionKicker}>01</span>
          <div>
            <h2 id="setup-title">참가자 설정</h2>
            <p className={styles.sectionMeta}>{selection.channelNameOf(channelId)} · {selectedMembers.length}명 선택</p>
          </div>
        </div>
        {locked && 
          <span className={styles.lockBadge}>
            <MatchIcon name="lock" /> 편성 잠김
          </span>
        }
        <button
          type="button"
          className={styles.settingsToggle}
          aria-expanded={expanded}
          aria-controls="setup-content"
          onClick={onToggle}
        >
          {expanded ? '접기' : locked ? '설정 보기' : '설정 변경'} <MatchIcon name="chevron" />
        </button>
      </div>
      <div id="setup-content" className={styles.editBody} hidden={!expanded}>
        <div className={styles.editGrid}>
          <div>
            <label className={styles.field}>
              <span><MatchIcon name="voice" /> 음성채팅방</span>
              <select value={channelId} disabled={locked || refreshing} onChange={event => selectChannel(event.target.value)}>
                {channels.length === 0 && <option value="0">사용 가능한 채널이 없습니다</option>}
                {channels.map(channel => (
                  <option key={channel.id} value={channel.id}>{channel.name} ({channel.members.filter(member => !member.bot).length}명)</option>
                ))}
              </select>
            </label>
            <p className={styles.fieldHint}>같이 플레이할 참가자를 선택하세요.<br />봇은 참가자 목록에서 제외됩니다.</p>
          </div>
          <div className={styles.memberPicker}>
            <div className={styles.memberPickerHeader}>
              <strong>참가자 선택 <span>{selectedMembers.length} / {channelMembers.length}</span></strong>
              <div className={styles.memberPickerActions}>
                <button type="button" className={styles.smallButton} disabled={locked || refreshing} onClick={selectAll}>전체 선택</button>
                <button type="button" className={styles.smallButton} disabled={locked || refreshing} onClick={clearAll}>해제</button>
                <button type="button" className={styles.smallButton} disabled={locked || refreshing} onClick={onRefresh} aria-label="음성채널 새로고침" aria-busy={refreshing}>
                  <MatchIcon name="refresh" /> {refreshing ? '불러오는 중' : '새로고침'}
                </button>
              </div>
            </div>
            <div className={styles.memberPickerList}>
              {channelMembers.length === 0 ? <p className={styles.emptyText}>이 음성채널에는 참가자가 없습니다.</p> : channelMembers.map(member => (
                <label key={member.id} className={styles.memberCheckRow} data-selected={selectedIds.includes(member.id)}>
                  <input type="checkbox" checked={selectedIds.includes(member.id)} disabled={locked || refreshing} onChange={() => toggleMember(member.id)} />
                  <span title={member.displayName}>{member.displayName}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className={styles.editFooter}>
          <p className={styles.currentInfo}>{hasBoard ? '현재 편성 기준: ' + originChannelName + ' · 다시 편성하면 기존 배정이 초기화됩니다.' : '선택한 참가자로 팀 편성을 시작합니다.'}</p>
          <button type="button" className={styles.primaryButton} disabled={locked || refreshing || selectedIds.length === 0} onClick={onApply}>
            {hasBoard ? '이 설정으로 다시 편성' : '편성 시작하기'} <MatchIcon name="arrowRight" />
          </button>
        </div>
      </div>
    </section>
  );
}
