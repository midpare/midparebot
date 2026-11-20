'use client';

import { useMemo, useState } from 'react';
import styles from './page.module.css';
import { VoiceChannel, VoiceMember } from '@/types/voice';

type Props = {
  guildId: string;
  voiceChannels: VoiceChannel[];
};

export default function MatchPanel({ guildId, voiceChannels }: Props) {
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

  const selectedChannel = useMemo(() => {
    return voiceChannels.find(channel => channel.id === selectedChannelId) ?? null;
  }, [voiceChannels, selectedChannelId]);

  const selectableMembers = selectedChannel?.members.filter(member => !member.bot) ?? [];
  const canCreateTeams = selectedMemberIds.length >= 2;

  function openMemberSelectModal(channelId: string) {
    const channel = voiceChannels.find(channel => channel.id === channelId);
    if (!channel) return;
    
    const members = channel.members.filter(member => !member.bot) ?? [];
    
    setSelectedChannelId(channelId);
    setSelectedMemberIds(members.map(member => member.id));
    setIsModalOpen(true);
  }

  function toggleMember(memberId: string) {
    setSelectedMemberIds(prev => {
      return prev.includes(memberId) ? prev.filter(id => id !== memberId) : [...prev, memberId];
    });
  }

  function openTeamPage() {
    if (!selectedChannel || selectedMemberIds.length === 0) return;

    const query = new URLSearchParams({
      voiceChannelId: selectedChannel.id,
      members: selectedMemberIds.join(','),
    });

    window.open(
      `/guilds/${guildId}/match`
    );

    setIsModalOpen(false);
  }

  return (
    <section className={styles.card}>
      <div className={styles.sectionHeader}>
        <div>
          <h2>음성 채팅방</h2>
          <p>내전을 시작할 음성채널을 선택하세요.</p>
        </div>
      </div>
      <div className={styles.voiceList}>
        {voiceChannels.map(channel => {
          const selected = channel.id === selectedChannelId;

          return (
            <button
              key={channel.id}
              type="button"
              className={`${styles.voiceCardButton} ${
                selected ? styles.voiceCardSelected : ''
              }`}
              onClick={() => openMemberSelectModal(channel.id)}
            >
              <div className={styles.voiceHeader}>
                <strong>🔊 {channel.name}</strong>
                <span>{channel.members.length}명</span>
              </div>

              {channel.members.length === 0 ? (
                <p className={styles.emptyText}>현재 접속자가 없습니다.</p>
              ) : (
                <ul className={styles.memberList}>
                  {channel.members.map(member => (
                    <li key={member.id}>
                      <img src={member.avatarURL} alt="" />
                      <div>
                        <strong>{member.displayName}</strong>        
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </button>
          );
        })}
      </div>

      {isModalOpen && selectedChannel && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <h2>내전 참가자 선택</h2>
                <p>🔊 {selectedChannel.name}</p>
              </div>

              <button
                type="button"
                className={styles.iconButton}
                onClick={() => setIsModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className={styles.selectMemberList}>
              {selectableMembers.map(member => {
                const checked = selectedMemberIds.includes(member.id);

                return (
                  <label
                    key={member.id}
                    className={`${styles.selectMemberRow} ${
                      checked ? styles.selectMemberRowActive : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMember(member.id)}
                    />

                    <img src={member.avatarURL} alt="" />

                    <div>
                      <strong>{member.displayName}</strong>
                      <span>@{member.username}</span>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className={styles.modalFooter}>
              <span>{selectedMemberIds.length}명 선택됨</span>

              <button
                type="button"
                className={styles.primaryButton}
                disabled={!canCreateTeams}
                onClick={openTeamPage}
              >
                팀 짜러 가기
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}