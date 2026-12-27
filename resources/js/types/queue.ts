export type QueueStatus = 'waiting' | 'in_room' | 'done' | 'absent';

export type TeamNote = {
    id: number;
    body: string;
    author: string | null;
    at: string;
    can_delete: boolean;
};

export type QueueTeam = {
    id: number;
    team_number: number;
    team_name: string;
    is_rookie: boolean;
    status: QueueStatus;
    room: number | null;
    entered_at: string | null;
    finished_at: string | null;
    notes: TeamNote[];
};

export type JudgingQueue = {
    event_id: number;
    rooms: number;
    teams: QueueTeam[];
};
