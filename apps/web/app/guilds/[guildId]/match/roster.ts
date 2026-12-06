import { shuffle } from '@/lib/utils';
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

export type Roster = Record<Role, VoiceMember | null>;


export type LinePool = Record<Role, VoiceMember[]>

export type Board = {
  unassigned: VoiceMember[];
  linePool: LinePool;
  team1: Roster;
  team2: Roster;
  bench: VoiceMember[];
};

export type DrawResult = {
  team1: Roster;
  team2: Roster;
  bench: VoiceMember[];
};

export function createEmptyRoster(): Roster {
  return { top: null, jungle: null, mid: null, adc: null, support: null };
}

export function createEmptyLinePool(): LinePool {
  return { top: [], jungle: [], mid: [], adc: [], support: [] };
}
export function createBoard(members: VoiceMember[] = []): Board {
  return {
    unassigned: members,
    linePool: createEmptyLinePool(),
    team1: createEmptyRoster(),
    team2: createEmptyRoster(),
    bench: [],
  };  
}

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
    ...ROLES.flatMap(role => board.linePool[role]),
    ...rosterMembers(board.team1),
    ...rosterMembers(board.team2),
    ...board.bench,
  ];
}

export function createDrawResult(linePool: LinePool): DrawResult {
  const team1 = createEmptyRoster();
  const team2 = createEmptyRoster();
  const bench: VoiceMember[] = [];

  for (const role of ROLES) {
    const candidates = [...linePool[role]];

    if (candidates.length === 0) {
      continue;
    }

    if (candidates.length === 1) {
      team1[role] = candidates[0] ?? null;
      continue;
    }

    const firstIndex = Math.floor(Math.random() * candidates.length);
    team1[role] = candidates.splice(firstIndex, 1)[0] ?? null;

    const secondIndex = Math.floor(Math.random() * candidates.length);
    team2[role] = candidates.splice(secondIndex, 1)[0] ?? null;

    bench.push(...candidates);
  }
  return { team1, team2, bench: shuffle(bench) };
}
/* ── 상태 전이 ────────────────────────────────────── */

export type BoardAction =
  | { type: 'load'; members: VoiceMember[] }
  | { type: 'moveToLinePool', memberId: string, role: Role }
  | { type: 'drawLineup'; result: DrawResult }
  | { type: "moveToBench"; memberId: string }
  | { type: 'assign'; memberId: string; team: TeamKey; role: Role }
  | { type: 'unassign'; memberId: string }
  | { type: 'unassignAll' };

export function boardReducer(board: Board, action: BoardAction): Board {
  switch (action.type) {
    case 'load':
      return createBoard(action.members);
    case 'moveToLinePool':
      return moveToLinePool(board, action.memberId, action.role);
    case 'drawLineup':
      return applyDrawResult(board, action.result);
    case 'moveToBench':
      return moveToBench(board, action.memberId);
    case 'assign':
      return assign(board, action.memberId, action.team, action.role);
    case 'unassign':
      return unassign(board, action.memberId);
    case 'unassignAll':
      return createBoard(allMembers(board));
  }
}

function applyDrawResult(board: Board, result: DrawResult): Board {
  if (ROLES.every(role => board.linePool[role].length === 0)) {
    return board;
  }

  return {
    ...board,
    unassigned: [
      ...board.unassigned,
      ...rosterMembers(board.team1),
      ...rosterMembers(board.team2),
    ],
    linePool: createEmptyLinePool(),
    team1: result.team1,
    team2: result.team2,
    bench: [...board.bench, ...result.bench],
  };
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

  const bench = board.bench.find(member => member.id === memberId);

  if (bench) {
    return {
      board: {
        ...board,
        bench: board.bench.filter(member => member.id !== memberId),
      },
      member: bench,
    };
  }

  for (const role of ROLES) {
    const members = board.linePool[role];
    const member = members.find(candidate => candidate.id === memberId);

    if (!member) {
      continue;
    }

    return {
      board: {
        ...board,
        linePool: {
          ...board.linePool,
          [role]: members.filter(candidate => candidate.id !== memberId),
        },
      },
      member,
    };
  }

  for (const team of TEAMS) {
    for (const role of ROLES) {
      const member = board[team][role];

      if (member?.id === memberId) {
        return {
          board: {
            ...board,
            [team]: { ...board[team], [role]: null },
          },
          member,
        };
      }
    }
  }

  return { board, member: null };
}

function moveToBench(board: Board, memberId: string): Board {
  const { board: rest, member } = detach(board, memberId);
  if (!member) 
    return board;

  return {
    ...rest,
    bench: [...rest.bench, member],
  }
}


function moveToLinePool(board: Board, memberId: string, role: Role) {
  const { board: rest, member } = detach(board, memberId);
  if (!member) 
    return board 
  return {
    ...rest,
    linePool: {
      ...rest.linePool,
      [role]: [...rest.linePool[role], member],
    },
  };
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

  const next = {
    ...rest,
    [team]: { ...rest[team], [role]: member },
  };

  if (!occupant) {
    return next;
  }

  for (const sourceTeam of TEAMS) {
    for (const sourceRole of ROLES) {
      if (board[sourceTeam][sourceRole]?.id === memberId) {
        return {
          ...next,
          [sourceTeam]: {
            ...next[sourceTeam],
            [sourceRole]: occupant,
          },
        };
      }
    }
  }

  return {
    ...next,
    bench: [...next.bench, occupant],
  };
}

function unassign(board: Board, memberId: string): Board {
  const { board: rest, member } = detach(board, memberId);

  if (!member) {
    return board;
  }

  return { ...rest, unassigned: [...rest.unassigned, member] };
}