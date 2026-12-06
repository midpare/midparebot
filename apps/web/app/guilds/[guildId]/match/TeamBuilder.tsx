'use client';

import { useEffect, useReducer, useRef, useState } from 'react';
import type { VoiceChannel } from '@/types/voice';
import styles from './page.module.css';
import { ApiError, countResult, moveToTeamChannels, returnToOriginChannel } from './api';
import { boardReducer, createBoard, opponentOf, rosterMembers, ROLES, TEAMS, TeamKey } from './roster';
import { useChannelSelection } from './useChannelSelection';
import SetupPanel from './_components/SetupPanel';
import TeamColumn from './_components/TeamColumn';
import UnassignedColumn from './_components/UnassignedColumn';
import LinePoolColumn from './_components/LinePoolColumn';
import Bench from './_components/Bench';
import MatchIcon from './_components/MatchIcon';

type Phase = 'setup' | 'assigning' | 'moving' | 'confirmed' | 'ending';

type TeamBuilderProps = {
  guildId: string;
  voiceChannels: VoiceChannel[];
  team1ChannelId: string;
  team2ChannelId: string;
};

export default function TeamBuilder({ guildId, voiceChannels, team1ChannelId, team2ChannelId }: TeamBuilderProps) {
  const selection = useChannelSelection(guildId, voiceChannels);
  const [board, dispatch] = useReducer(boardReducer, undefined, () => createBoard());
  const [phase, setPhase] = useState<Phase>('setup');
  const [message, setMessage] = useState<string | null>(null);
  const [originChannelId, setOriginChannelId] = useState(selection.channelId);
  const [setupExpanded, setSetupExpanded] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [firstPick, setFirstPick] = useState<TeamKey | null>(null);
  const boardHeadingRef = useRef<HTMLHeadingElement>(null);
  const shouldFocusBoardRef = useRef(false);

  const team1 = rosterMembers(board.team1);
  const team2 = rosterMembers(board.team2);
  const assignedCount = team1.length + team2.length;
  const poolCount = ROLES.reduce((total, role) => total + board.linePool[role].length, 0);
  const hasBoard = phase !== 'setup';
  const isEditable = phase === 'setup' || phase === 'assigning';
  const participantCount = hasBoard
    ? board.unassigned.length + poolCount + assignedCount + board.bench.length
    : selection.selectedMembers.length;
  const teamChannelsReady = team1ChannelId !== '0' && team2ChannelId !== '0';

  useEffect(() => {
    if (hasBoard && !setupExpanded && shouldFocusBoardRef.current) {
      boardHeadingRef.current?.focus();
      shouldFocusBoardRef.current = false;
    }
  }, [hasBoard, setupExpanded]);

  const canConfirm =
    phase === 'assigning' &&
    teamChannelsReady &&
    board.unassigned.length === 0 &&
    poolCount === 0 &&
    team1.length > 0 &&
    team2.length > 0;

  function buildBoard() {
    const members = selection.selectedMembers;
    shouldFocusBoardRef.current = true;
    setOriginChannelId(selection.channelId);
    dispatch({ type: 'load', members });
    setFirstPick(null);
    setPhase('assigning');
    setSetupExpanded(false);
    setMessage(members.length + '명의 참가자로 편성을 시작했습니다.');
  }


  function drawFirstPick() {
    setFirstPick(Math.random() < 0.5 ? 'team1' : 'team2');
  }

  function clearAssignments() {
    if (!isEditable || !hasBoard) return;
    dispatch({ type: 'unassignAll' });
    setFirstPick(null);
    setPhase('assigning');
    setMessage('모든 참가자를 대기 목록으로 옮겼습니다.');
  }

  // The native select provides the same moves without relying on a pointer drag.
  function moveMember(memberId: string, destination: string) {
    if (!isEditable) return;
    if (destination === 'unassigned') {
      dispatch({ type: 'unassign', memberId });
      return;
    }
    if (destination === 'bench') {
      dispatch({ type: 'moveToBench', memberId });
      return;
    }
    const [target, roleName] = destination.split(':');
    const role = ROLES.find(candidate => candidate === roleName);
    if (!role) return;
    if (target === 'pool') {
      dispatch({ type: 'moveToLinePool', memberId, role });
      return;
    }
    if (target === 'team1' || target === 'team2') {
      dispatch({ type: 'assign', memberId, team: target, role });
    }
  }

  async function refreshChannels() {
    setRefreshing(true);
    try {
      setMessage(await selection.refresh());
    } finally {
      setRefreshing(false);
    }
  }

  async function confirmTeams() {
    if (!canConfirm) return;
    setPhase('moving');
    setMessage(null);
    try {
      const result = await moveToTeamChannels(guildId, {
        team1ChannelId,
        team2ChannelId,
        team1MemberIds: team1.map(member => member.id),
        team2MemberIds: team2.map(member => member.id),
      });
      const { moved, failed } = countResult(result);
      setPhase('confirmed');
      setMessage('이동 완료: ' + moved + '명 / 실패: ' + failed + '명');
    } catch (error) {
      setPhase('assigning');
      setMessage(toMessage(error, '팀 이동 중 오류가 발생했습니다.'));
    }
  }

  async function endMatch() {
    if (phase !== 'confirmed') return;
    setPhase('ending');
    setMessage(null);
    try {
      const result = await returnToOriginChannel(guildId, {
        originChannelId,
        memberIds: [...team1, ...team2].map(member => member.id),
      });
      const { moved, failed } = countResult(result);
      setPhase('assigning');
      setMessage('내전 종료 완료: ' + moved + '명 복귀 / 실패: ' + failed + '명');
    } catch (error) {
      setPhase('confirmed');
      setMessage(toMessage(error, '내전 종료 중 오류가 발생했습니다.'));
    }
  }

  const phaseLabel = {
    setup: '참가자 선택', assigning: '편성 중', moving: '채널 이동 중',
    confirmed: '팀 확정 완료', ending: '채널 복귀 중',
  }[phase];
  const activeStep = !hasBoard ? 0 : isEditable ? 1 : 2;
  const footerTitle = phase === 'moving' ? '팀 음성채널로 이동하고 있어요'
    : phase === 'confirmed' ? '팀 확정 완료. 즐거운 게임 되세요!'
      : phase === 'ending' ? '원래 음성채널로 돌아가고 있어요'
        : !hasBoard ? '함께할 참가자를 선택해 주세요'
          : canConfirm ? '팀을 확정할 준비가 됐어요'
            : '팀 배정을 마무리해 주세요';
  const footerDescription = phase === 'confirmed'
    ? '내전이 끝나면 종료 버튼으로 참가자를 원래 채널에 모을 수 있습니다.'
    : phase === 'moving' || phase === 'ending' ? '이동이 완료될 때까지 잠시 기다려 주세요.'
      : !teamChannelsReady ? '서버 설정에서 1팀과 2팀의 음성채널을 지정해 주세요.'
        : !hasBoard ? '참가자 설정에서 편성을 시작하면 라인별로 멤버를 배치할 수 있습니다.'
          : board.unassigned.length + poolCount > 0
            ? '대기 ' + board.unassigned.length + '명 · 라인 후보 ' + poolCount + '명을 팀 또는 벤치로 이동해 주세요.'
            : canConfirm ? '배정된 ' + assignedCount + '명이 각 팀 음성채널로 이동합니다. 벤치 인원은 남아 있습니다.'
              : '양 팀에 참가자를 한 명 이상 배정해 주세요.';

  return (
    <main className={styles.page} lang="ko">
      <div className={styles.pageInner}>
        <nav className={styles.topbar} aria-label="페이지 탐색">
          <a className={styles.backLink} href={'/guilds/' + guildId}><MatchIcon name="back" /> 
            서버로
          </a>
          <div className={styles.brand}>
            <span className={styles.brandMark}>
              <MatchIcon name="grid" />
            </span>
            <span className={styles.brandText}>
              MATCH ROOM
            </span>
          </div>
          <span className={styles.topbarMeta}>
            라인 기반 팀 빌더
          </span>
        </nav>

        <header className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>YOUR TEAM. YOUR GAME.</p>
            <h1>내전 팀 편성 <span className={styles.phaseBadge} data-phase={phase}>{phaseLabel}</span></h1>
            <p className={styles.subText}><MatchIcon name="voice" /> {selection.channelNameOf(hasBoard ? originChannelId : selection.channelId)} <span>·</span> 함께할 팀을 한눈에 구성하세요.</p>
          </div>
          <div className={styles.heroActions}>
            <div className={styles.statBox}>
              <strong>
                {participantCount}<small>명</small>
              </strong>
              <span>전체 참가자</span>
            </div>
            <div className={styles.statBox}>
              <strong>
                {assignedCount}<small>/ 10</small>
              </strong>
              <span>팀 배정</span>
            </div>
            <div className={styles.statBox}>
              <strong>
                {board.bench.length}<small>명</small>
              </strong>
              <span>벤치</span>
            </div>
          </div>
        </header>

        <ol className={styles.steps} aria-label="편성 진행 단계">
          {['참가자 선택', '라인 · 팀 배정', '팀 확정'].map((label, index) => (
            <li 
              key={label} 
              className={styles.step} 
              data-state={index < activeStep ? 'complete' : index === activeStep ? 'current' : 'pending'} 
              aria-current={index === activeStep ? 'step' : undefined}
            >
              <span className={styles.stepNumber}>
                {index < activeStep ? <MatchIcon name="check" /> : '0' + (index + 1)}
              </span>
              <span>{label}</span>
            </li>
          ))}
        </ol>

        {!teamChannelsReady && 
          <p className={styles.warningText} role="alert">
            팀 음성채널이 설정되어 있지 않습니다.<a href={'/guilds/' + guildId}>서버 설정</a>에서 지정한 뒤 팀을 확정해 주세요.
          </p>
        }
        {message && <p className={styles.notice} role="status">{message}</p>}

        <SetupPanel
          selection={selection}
          originChannelName={selection.channelNameOf(originChannelId)}
          locked={!isEditable}
          hasBoard={hasBoard}
          expanded={setupExpanded}
          refreshing={refreshing}
          onToggle={() => setSetupExpanded(current => !current)}
          onRefresh={refreshChannels}
          onApply={buildBoard}
        />

        {!hasBoard ? (
          <section className={styles.emptyPanel}>
            <span className={styles.emptyIcon}><MatchIcon name="grid" /></span>
            <p className={styles.eyebrow}>READY WHEN YOU ARE</p>
            <h2>오늘의 팀을 만들어 볼까요?</h2>
            <p>위에서 참가자를 선택하고 편성을 시작하세요.<br />라인별 후보를 모아 추첨하거나, 직접 팀에 배정할 수 있습니다.</p>
            <div className={styles.emptySteps}>
              <span>참가자 선택</span>
              <MatchIcon name="arrowRight" />
              <span>라인 배정</span><MatchIcon name="arrowRight" />
              <span>팀 확정</span>
            </div>
          </section>
        ) : (
          <>
            <div className={styles.boardHeading}>
              <div className={styles.boardHeadingCopy}>
                <span className={styles.sectionKicker}>02</span>
                <h2 ref={boardHeadingRef} tabIndex={-1}>팀 편성판</h2>
                <p>{isEditable ? '카드를 드래그하거나 이동 메뉴를 사용하세요.' : '확정된 편성입니다. 내전 종료 후 다시 변경할 수 있습니다.'}</p>
              </div>
              <div className={styles.boardLegend}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={drawFirstPick}
                  disabled={firstPick !== null || !isEditable}
                >
                  <MatchIcon name="shuffle" />
                  선픽 추첨
                </button>
                <span data-team="team1">1팀</span>
                <span data-team="team2">2팀</span>
              </div>
            </div>
            <section className={styles.board} aria-label="팀 편성판">
              <UnassignedColumn 
                members={board.unassigned} 
                onUnassign={memberId => dispatch({ type: 'unassign', memberId })} 
                onMove={moveMember} disabled={!isEditable} 
              />
              <LinePoolColumn 
                linePool={board.linePool} 
                onMoveToLinePool={(memberId, role) => dispatch({ type: 'moveToLinePool', memberId, role })} 
                drawLineUp={result => dispatch({ type: 'drawLineup', result })} 
                clearAssignments={clearAssignments}
                disabled={!isEditable} 
              />
              {TEAMS.map(team => (
                <TeamColumn
                  key={team}
                  team={team}
                  roster={board[team]}
                  onAssign={(memberId, role) => dispatch({ type: 'assign', memberId, team, role })}
                  onMoveToOpponent={(memberId, role) => dispatch({ type: 'assign', memberId, team: opponentOf(team), role })}
                  onMoveToBench={memberId => dispatch({ type: 'moveToBench', memberId })}
                  disabled={!isEditable}
                  isFirstPick={firstPick==team}
                />
              ))}
              <Bench 
                members={board.bench} 
                onMoveToBench={memberId => dispatch({ type: 'moveToBench', memberId })} 
                disabled={!isEditable} 
              />
            </section>
          </>
        )}

        <footer 
          className={styles.footer} 
          data-ready={canConfirm || phase === 'confirmed'} 
          aria-busy={phase === 'moving' || phase === 'ending'}
        >
          <span className={styles.footerIndicator} aria-hidden="true">
            <MatchIcon name={canConfirm || phase === 'confirmed' ? 'check' : 'grid'} />
          </span>
          <div className={styles.footerCopy} aria-live="polite">
            <strong>{footerTitle}</strong>
            <p>{footerDescription}</p>
          </div>
          <div className={styles.footerActions}>
            <button type="button" className={styles.primaryButton} disabled={!canConfirm} onClick={confirmTeams}>
              <MatchIcon name="check" /> 
              {phase === 'moving' ? '이동 중…' : phase === 'confirmed' ? '팀 확정됨' : '팀 확정하기'}
            </button>
            <button 
              type="button" 
              className={styles.dangerButton} 
              disabled={phase !== 'confirmed'} 
              onClick={endMatch}>
                {phase === 'ending' ? '종료 중…' : '내전 종료'}
            </button>
          </div>
        </footer>
      </div>
    </main>
  );
}

function toMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) return error.message;
  console.error(error);
  return fallback;
}
