'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { ChannelSelection } from '../useChannelSelection';
import MatchIcon from './MatchIcon';
import styles from './ChannelSelect.module.css';

type ChannelSelectProps = {
  channels: ChannelSelection['channels'];
  value: string;
  disabled?: boolean;
  onChange: (id: string) => void;
};

export default function ChannelSelect({ channels, value, disabled, onChange }: ChannelSelectProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState(value);
  const selected = channels.find(channel => channel.id === value);
  const unavailable = disabled || channels.length === 0;
  const expanded = open && !unavailable;
  const activeIndex = channels.findIndex(channel => channel.id === activeId);
  const selectedIndex = channels.findIndex(channel => channel.id === value);
  const highlighted = activeIndex >= 0 ? activeIndex : Math.max(0, selectedIndex);
  const count = selected?.members.filter(member => !member.bot).length ?? 0;

  useEffect(() => {
    if (!expanded) return;

    function handleOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [expanded]);

  useEffect(() => {
    if (expanded) {
      document.getElementById(`${id}-option-${highlighted}`)?.scrollIntoView({ block: 'nearest' });
    }
  }, [expanded, highlighted, id]);

  function show(index = Math.max(0, selectedIndex)) {
    if (unavailable) return;
    setActiveId(channels[index]?.id ?? value);
    setOpen(true);
  }

  function choose(nextId: string) {
    setOpen(false);
    // Selecting the current channel must not reset manually checked members.
    if (nextId !== value) onChange(nextId);
    trigger.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (unavailable) return;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!expanded) {
          show();
          return;
        }
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const index = Math.max(0, Math.min(channels.length - 1, highlighted + step));
        setActiveId(channels[index].id);
        return;
      }
      case 'Home':
      case 'End':
        if (!expanded) return;
        event.preventDefault();
        setActiveId(channels[event.key === 'Home' ? 0 : channels.length - 1].id);
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (expanded && channels[highlighted]) choose(channels[highlighted].id);
        else show();
        return;
      case 'Escape':
        if (!expanded) return;
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        return;
      case 'Tab':
        setOpen(false);
        return;
    }
  }

  return (
    <div className={styles.root} ref={root} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <div className={styles.labelRow}>
        <span id={`${id}-label`}>음성채팅방</span>
        {selected && <span className={styles.status} data-online={count > 0}>
          <span className={styles.dot} />{count}명 접속 중
        </span>}
      </div>
      <button
        ref={trigger}
        type="button"
        role="combobox"
        aria-labelledby={`${id}-label ${id}-value`}
        aria-controls={expanded ? `${id}-list` : undefined}
        aria-haspopup="listbox"
        aria-expanded={expanded}
        aria-activedescendant={expanded ? `${id}-option-${highlighted}` : undefined}
        className={styles.trigger}
        disabled={unavailable}
        onClick={() => expanded ? setOpen(false) : show()}
        onKeyDown={handleKeyDown}
      >
        <span className={styles.channelIcon}><MatchIcon name="voice" /></span>
        <span className={styles.triggerCopy}>
          <strong id={`${id}-value`} title={selected?.name}>{selected?.name ?? (channels.length ? '채널 선택' : '사용 가능한 채널 없음')}</strong>
        </span>
        <MatchIcon name="chevron" className={styles.chevron} />
      </button>
      {expanded && (
        <div className={styles.dropdown}>
          <div className={styles.dropdownHeader}>
            <span>사용 가능한 음성채널</span><span>{channels.length}개</span>
          </div>
          <div id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} className={styles.list}>
            {channels.map((channel, index) => {
              const isSelected = channel.id === value;
              const memberCount = channel.members.filter(member => !member.bot).length;
              return (
                <div
                  key={channel.id}
                  id={`${id}-option-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  className={styles.option}
                  data-active={index === highlighted}
                  onMouseDown={event => event.preventDefault()}
                  onMouseEnter={() => setActiveId(channel.id)}
                  onClick={() => choose(channel.id)}
                >
                  <MatchIcon name="voice" className={styles.optionVoice} />
                  <span className={styles.optionName} title={channel.name}>{channel.name}</span>
                  <span className={styles.optionCount}><MatchIcon name="people" />{memberCount}명</span>
                  <span className={styles.check}>{isSelected && <MatchIcon name="check" />}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
