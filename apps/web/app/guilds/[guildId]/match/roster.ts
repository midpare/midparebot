import { VoiceMember } from '@/types/voice';
/* ── 라인 ─────────────────────────────────────────── */

export const ROLES = ['top', 'jungle', 'mid', 'adc', 'support'] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  top: '탑',
  jungle: '정글',
  mid: '미드',
  adc: '원딜',
  support: '서폿',
};

/* ── 팀 ───────────────────────────────────────────── */

export const TEAMS = ['team1', 'team2'] as const;

export type TeamKey = (typeof TEAMS)[number];

export const TEAM_LABELS: Record<TeamKey, string> = {
  team1: '1팀',
  team2: '2팀',
};

export function opponentOf(team: TeamKey): TeamKey {
  return team === 'team1' ? 'team2' : 'team1';
}

/* ── 편성판 ───────────────────────────────────────── */

/** 한 팀의 라인별 자리. null이면 빈 자리입니다. */
export type Roster = Record<Role, VoiceMember | null>;

/** 편성판 전체. 아직 라인을 못 받은 사람은 unassigned에 있습니다. */
export type Board = {
  unassigned: VoiceMember[];
  team1: Roster;
  team2: Roster;
};

export function createEmptyRoster(): Roster {
  return { top: null, jungle: null, mid: null, adc: null, support: null };
}

export function createBoard(members: VoiceMember[] = []): Board {
  return {
    unassigned: members,
    team1: createEmptyRoster(),
    team2: createEmptyRoster(),
  };
}

/* ── 조회 ─────────────────────────────────────────── */

export function rosterMembers(roster: Roster): VoiceMember[] {
  return ROLES.map(role => roster[role]).filter(
    (member): member is VoiceMember => member !== null
  );
}

export function firstOpenRole(roster: Roster): Role | null {
  return ROLES.find(role => roster[role] === null) ?? null;
}

export function isRosterFull(roster: Roster): boolean {
  return firstOpenRole(roster) === null;
}

export function allMembers(board: Board): VoiceMember[] {
  return [
    ...board.unassigned,
    ...rosterMembers(board.team1),
    ...rosterMembers(board.team2),
  ];
}

/* ── 상태 전이 ────────────────────────────────────── */

export type BoardAction =
  | { type: 'load'; members: VoiceMember[] }
  | { type: 'assign'; memberId: string; team: TeamKey; role: Role }
  | { type: 'unassign'; memberId: string }
  | { type: 'unassignAll' };

export function boardReducer(board: Board, action: BoardAction): Board {
  switch (action.type) {
    case 'load':
      return createBoard(action.members);
    case 'assign':
      return assign(board, action.memberId, action.team, action.role);
    case 'unassign':
      return unassign(board, action.memberId);
    case 'unassignAll':
      return createBoard(allMembers(board));
  }
}

/** 계산된 키 대신 명시적으로 갈라서 팀 키 타입을 지킵니다. */
function withRoster(board: Board, team: TeamKey, roster: Roster): Board {
  return team === 'team1'
    ? { ...board, team1: roster }
    : { ...board, team2: roster };
}

/** 멤버를 현재 위치에서 떼어낸 편성판과 그 멤버를 함께 돌려줍니다. */
function detach(
  board: Board,
  memberId: string
): { board: Board; member: VoiceMember | null } {
  const waiting = board.unassigned.find(member => member.id === memberId);

  if (waiting) {
    return {
      board: {
        ...board,
        unassigned: board.unassigned.filter(member => member.id !== memberId),
      },
      member: waiting,
    };
  }

  for (const team of TEAMS) {
    for (const role of ROLES) {
      const member = board[team][role];

      if (member?.id === memberId) {
        return {
          board: withRoster(board, team, { ...board[team], [role]: null }),
          member,
        };
      }
    }
  }

  return { board, member: null };
}

function assign(
  board: Board,
  memberId: string,
  team: TeamKey,
  role: Role
): Board {
  const { board: rest, member } = detach(board, memberId);

  if (!member) {
    return board;
  }

  const occupant = rest[team][role];
  const next = withRoster(rest, team, { ...rest[team], [role]: member });

  // 그 자리에 있던 사람은 미배정으로 밀려납니다.
  return occupant
    ? { ...next, unassigned: [...next.unassigned, occupant] }
    : next;
}

function unassign(board: Board, memberId: string): Board {
  const { board: rest, member } = detach(board, memberId);

  if (!member) {
    return board;
  }

  return { ...rest, unassigned: [...rest.unassigned, member] };
}