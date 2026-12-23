export type Option = { value: string; label: string };

export type NamedOption = { id: number; name: string };

export type Paginated<T> = {
    data: T[];
    from: number | null;
    to: number | null;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

export type Sorting = { sort: string; direction: 'asc' | 'desc' };

export type UserRole = 'judge' | 'admin' | 'super_admin';

export type SheetStatus = 'pending' | 'draft' | 'submitted';

export type Criterion = {
    id: number;
    name: string;
    description: string | null;
    weight: number;
    max_score: number;
};

export type SheetCriterion = Criterion & {
    score: number | null;
    is_submitted: boolean;
};

export type ScoringTeam = {
    id: number;
    team_number: number;
    team_name: string;
    is_rookie: boolean;
};

export type ScoringAward = {
    id: number;
    name: string;
    description: string | null;
    criteria: Criterion[];
};

export type ScoringEvent = NamedOption & {
    teams: ScoringTeam[];
    awards: ScoringAward[];
};

export type StoredScore = {
    team_id: number;
    criterion_id: number;
    score: number;
    is_submitted: boolean;
};

export type ScoringData = {
    generated_at: number;
    events: ScoringEvent[];
    scores: StoredScore[];
};

export type ScoreSheet = {
    key: string;
    award: ScoringAward;
    team: ScoringTeam;
    status: SheetStatus;
    is_waiting: boolean;
    criteria: SheetCriterion[];
};

export type ScoringStats = {
    teams: number;
    judges: number;
    submitted: number;
    possible: number;
    completion: number;
};

export type Variance = 'low' | 'medium' | 'high';

export type Ranking = {
    team_id: number;
    team_number: number;
    team_name: string;
    is_rookie: boolean;
    rank: number;
    is_tied: boolean;
    weighted_score: number;
    completion: number;
    variance: Variance;
    criteria: {
        id: number;
        name: string;
        weight: number;
        max_score: number;
        average: number | null;
        contribution: number;
        high_variance: boolean;
    }[];
    judges: { id: number; name: string; scores: Record<number, number> }[];
};

export type Level = { level: number; label: string; is_available: boolean };

export type Winner = {
    level: number;
    team_id: number;
    team_number: number;
    team_name: string;
    is_override: boolean;
    comment: string | null;
};

export type DeliberationAward = {
    id: number;
    name: string;
    is_ranked: boolean;
    is_locked: boolean;
    is_finalized: boolean;
    team_count: number;
    levels: Level[];
    winners: Winner[];
    weights_total: number;
    weights_valid: boolean;
    stats: ScoringStats;
    rankings: Ranking[];
};

export type AwardSummary = {
    id: number;
    name: string;
    code: string;
    status: AwardStatus;
    ftc_live_places: number;
    levels: Level[];
    winners: Winner[];
    stats: ScoringStats;
    weights_valid: boolean;
    scored_teams: number;
    is_locked: boolean;
    is_finalized: boolean;
    top_teams: Pick<
        Ranking,
        'team_id' | 'team_number' | 'team_name' | 'weighted_score' | 'rank'
    >[];
};

export type AwardStatus = 'Open' | 'Locked' | 'Finalized';
