import { GuildType } from '@midparebot/db';
import { redirect } from 'next/navigation';
import { hasGuildAuth } from '@/lib/guildAuth';
import styles from './page.module.css';
import CivilWarPanel from './CivilWarPanel';

type Channel = {
  id: string;
  name: string;
  type: number;
  typeName: 'text' | 'voice' | 'other';
  parentId: string | null;
};

type VoiceChannel = {
  id: string;
  name: string;
  members: {
    id: string;
    displayName: string;
    username: string;
    avatarURL: string;
    bot: boolean;
  }[];
};

type PageProps = {
  params: Promise<{
    guildId: string;
  }>;
};

async function getChannels(guildId: string): Promise<Channel[]> {
  const res = await fetch(
    `http://localhost:3000/api/guilds/${guildId}/channels`,
    { cache: 'no-store' }
  );

  if (!res.ok) {
    let message = `HTTP ${res.status} ${res.statusText}: Failed to fetch channels`; // 기본 폴백

    try {
      const data = await res.json();

      if (data?.message) {
        message = data.message;
      } else if (data?.error) {
        message = data.error;
      }
    } catch {

    }

    throw new Error(message);
  }

  return res.json();
}

async function getVoice(guildId: string): Promise<VoiceChannel[]> {
  const res = await fetch(
    `http://localhost:3000/api/guilds/${guildId}/voice`,
    { cache: 'no-store' }
  );
  if (!res.ok) {
    let message = `HTTP ${res.status} ${res.statusText}: Failed to fetch voice channels `; // 기본 폴백

    try {
      const data = await res.json();

      if (data?.message) {
        message = data.message;
      } else if (data?.error) {
        message = data.error;
      }
    } catch {

    }

    throw new Error(message);
  }

  return res.json();
}

async function getConfig(guildId: string): Promise<GuildType> {
  const res = await fetch(
    `http://localhost:3000/api/guilds/${guildId}/config`,
    { cache: 'no-store' }
  );

  if (!res.ok) {
        let message = `HTTP ${res.status} ${res.statusText}: Failed to to fetch guild config `; // 기본 폴백

    try {
      const data = await res.json();

      if (data?.message) {
        message = data.message;
      } else if (data?.error) {
        message = data.error;
      }
    } catch {

    }

    throw new Error(message);
  }

  return res.json();
}

function isUnset(value?: string | null) {
  return !value || value === '0';
}

function resolveChannel(channels: Channel[], channelId?: string | null) {
  if (isUnset(channelId)) {
    return {
      label: '미설정',
      detail: '채널이 설정되지 않았습니다.',
      empty: true,
    };
  }

  const channel = channels.find(channel => channel.id === channelId);

  if (!channel) {
    return {
      label: '알 수 없는 채널',
      detail: channelId!,
      empty: false,
    };
  }

  const prefix = channel.typeName === 'voice' ? '🔊' : '#';

  return {
    label: `${prefix} ${channel.name}`,
    empty: false,
  };
}

function resolveMessage(messageId?: string | null) {
  if (isUnset(messageId)) {
    return {
      label: '미설정',
      detail: '메시지가 설정되지 않았습니다.',
      empty: true,
    };
  }

  return {
    label: '메시지 ID',
    detail: messageId!,
    empty: false,
  };
}

function resolveRole(roleId?: string | null) {
  if (isUnset(roleId)) {
    return {
      label: '미설정',
      detail: '기본 역할이 설정되지 않았습니다.',
      empty: true,
    };
  }

  return {
    label: '역할 ID',
    detail: roleId!,
    empty: false,
  };
}

function SettingCard({
  title,
  description,
  value,
  type,
  channels,
}: {
  title: string;
  description?: string;
  value?: string | null;
  type: 'channel' | 'message' | 'role';
  channels: Channel[];
}) {
  const resolved =
    type === 'channel'
      ? resolveChannel(channels, value)
      : type === 'message'
        ? resolveMessage(value)
        : resolveRole(value);

  return (
    <div className={styles.settingCard}>
      <div className={styles.settingTop}>
        <div>
          <p className={styles.settingTitle}>{title}</p>
          <p className={styles.settingDescription}>{description}</p>
        </div>

        <span
          className={`${styles.badge} ${
            resolved.empty ? styles.badgeEmpty : styles.badgeActive
          }`}
        >
          {resolved.empty ? 'OFF' : 'ON'}
        </span>
      </div>

      <div className={styles.settingValue}>
        <strong>{resolved.label}</strong>
        <span>{resolved.detail}</span>
      </div>
    </div>
  );
}

function ArraySection({
  title,
  description,
  items,
}: {
  title: string;
  description?: string;
  items?: unknown[];
}) {
  const safeItems = Array.isArray(items) ? items : [];

  return (
    <section className={styles.card}>
      <div className={styles.sectionHeader}>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <span className={styles.countBadge}>{safeItems.length}</span>
      </div>

      {safeItems.length === 0 ? (
        <p className={styles.emptyText}>등록된 항목이 없습니다.</p>
      ) : (
        <div className={styles.chipList}>
          {safeItems.map((item, index) => (
            <span key={index} className={styles.chip}>
              {typeof item === 'string' ? item : JSON.stringify(item)}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

export default async function GuildPage({ params }: PageProps) {
  const { guildId } = await params;

  if (!(await hasGuildAuth(guildId))) {
    redirect(`/guilds/${guildId}/login`);
  }

  const [channels, voiceChannels, guildConfig] = await Promise.all([
    getChannels(guildId),
    getVoice(guildId),
    getConfig(guildId),
  ]);

  const textChannels = channels.filter(channel => channel.typeName === 'text');

  const mainChannelSettings = [
    {
      key: 'punishment',
      title: '처벌 채널',
      value: guildConfig.punishment,
    },
    {
      key: 'gambling',
      title: '도박 채널',
      value: guildConfig.gambling,
    },
    {
      key: 'command',
      title: '명령어 채널',
      value: guildConfig.command,
    },
    {
      key: 'slang',
      title: '망언 채널',
      value: guildConfig.slang,
    },
  ];

  const logSettings = [
    {
      key: 'log.join',
      title: '입장 로그',
      value: guildConfig.log?.join,
    },
    {
      key: 'log.command',
      title: '명령어 로그',
      value: guildConfig.log?.command,
    },
    {
      key: 'log.message',
      title: '메시지 로그',
      value: guildConfig.log?.message,
    },
    {
      key: 'log.voice',
      title: '음성 로그',
      value: guildConfig.log?.voice,
    },
  ];

  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>MIDPARE BOT DASHBOARD</p>
          <h1>{guildConfig.name}</h1>
          <p className={styles.guildId}>Guild ID: {guildConfig.id}</p>
        </div>

        <div className={styles.heroStats}>
          <div>
            <strong>{textChannels.length}</strong>
            <span>채팅방</span>
          </div>
          <div>
            <strong>{voiceChannels.length}</strong>
            <span>음성방</span>
          </div>
        </div>
      </header>

      <section className={styles.grid}>
        <section className={styles.card}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>기본 설정</h2>
              <p>서버의 주요 채널 설정입니다.</p>
            </div>
          </div>

          <div className={styles.settingGrid}>
            {mainChannelSettings.map(setting => (
              <SettingCard
                key={setting.key}
                title={setting.title}
                value={setting.value}
                type="channel"
                channels={channels}
              />
            ))}

            <SettingCard
              title="기본 역할"
              value={guildConfig.baseRole}
              type="role"
              channels={channels}
            />
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>로그 설정</h2>
              <p>입장, 명령어, 메시지, 음성 로그 채널입니다.</p>
            </div>
          </div>

          <div className={styles.settingGrid}>
            {logSettings.map(setting => (
              <SettingCard
                key={setting.key}
                title={setting.title}
                value={setting.value}
                type="channel"
                channels={channels}
              />
            ))}
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>음악 메시지</h2>
              <p>음악 플레이어 채널과 메시지 설정입니다.</p>
            </div>
          </div>

          <div className={styles.settingGrid}>
            <SettingCard
              title="음악 채널"
              value={guildConfig.music?.channel}
              type="channel"
              channels={channels}
            />

            <SettingCard
              title="음악 메시지"
              value={guildConfig.music?.message}
              type="message"
              channels={channels}
            />
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>채팅방 목록</h2>
              <p>서버에 있는 텍스트 채널입니다.</p>
            </div>
            <span className={styles.countBadge}>{textChannels.length}</span>
          </div>

          <div className={styles.channelList}>
            {textChannels.map(channel => (
              <div key={channel.id} className={styles.channelRow}>
                <span># {channel.name}</span>
              </div>
            ))}
          </div>
        </section>

        <CivilWarPanel
          guildId={guildId}
          voiceChannels={voiceChannels}
        />

        <ArraySection
          title="비속어 목록"
          description='비속어로 설정된 목록입니다.'
          items={guildConfig.slangAvailible}
        />

        <ArraySection
          title="알람 설정"
          description='유저 알람에 사용되는 채널입니다'
          items={guildConfig.alarm}
        />

        <section className={styles.card}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>내전 설정</h2>
              <p>내전 팀 이동에 사용할 음성채널입니다.</p>
            </div>
          </div>

          <div className={styles.settingGrid}>
            <SettingCard
              title="내전 1팀 음성채널"
              value={guildConfig.civilWar?.[0]}
              type="channel"
              channels={channels}
            />

            <SettingCard
              title="내전 2팀 음성채널"
              value={guildConfig.civilWar?.[1]}
              type="channel"
              channels={channels}
            />
          </div>
        </section>
      </section>
    </main>
  );
}