export type Judge = 'codeforces' | 'atcoder' | 'codechef' | 'leetcode' | 'vjudge';
export type HandleStatus = 'unverified' | 'pending' | 'verified' | 'failed' | 'manual_review';
export type MemberRole = 'member' | 'mentor' | 'admin';
export type MemberStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type PostStatus = 'draft' | 'pending' | 'published' | 'rejected';

export type Social = { github?: string; linkedin?: string; facebook?: string; website?: string };

export type Profile = {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  bio: string;
  student_id: string | null;
  batch: string | null;
  section: string | null;
  department: 'CSE' | 'CSIT' | 'Other' | null;
  social: Social;
  role: MemberRole;
  status: MemberStatus;
  created_at: string;
};

export type JudgeAccount = {
  id: number;
  profile_id: string;
  judge: Judge;
  handle: string;
  status: HandleStatus;
  challenge: string | null;
  challenge_issued_at: string | null;
  verified_at: string | null;
  note: string | null;
  rating: number | null;
  max_rating: number | null;
  rank: string | null;
  solved_total: number | null;
  solved_30d: number | null;
  last_synced_at: string | null;
  sync_error: string | null;
};

export type LeaderRow = {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  batch: string | null;
  section: string | null;
  department: string | null;
  cf_handle: string | null;
  cf_rating: number | null;
  cf_max: number | null;
  cf_rank: string | null;
  ac_rating: number | null;
  cc_rating: number | null;
  lc_rating: number | null;
  solved_30d: number;
  club_points: number;
  score: number | null;
};

export type CalendarContest = {
  id: string;
  platform: string;
  name: string;
  url: string | null;
  start_at: string;
  duration_seconds: number | null;
  source: 'auto' | 'manual';
  location: string | null;
  note: string | null;
};

export type Post = {
  id: number;
  author_id: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  kind: 'blog' | 'editorial';
  tags: string[];
  status: PostStatus;
  review_note: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ClubEvent = {
  id: number;
  title: string;
  description: string;
  kind: 'workshop' | 'contest' | 'session' | 'meetup' | 'other';
  starts_at: string;
  ends_at: string | null;
  location: string | null;
  cover_url: string | null;
  registration_url: string | null;
};

export type Announcement = { id: number; title: string; body: string; pinned: boolean; created_at: string };

export type Achievement = {
  id: number;
  title: string;
  contest: string;
  year: number;
  result: string;
  team_name: string | null;
  members: string[];
  description: string;
  sort_order: number;
};

export type AboutSettings = {
  intro: string;
  mission: string;
  facebook: string;
  email: string;
  committee: { name: string; role: string }[];
};

export type ScoreWeights = { codeforces: number; others: number; solved: number; club: number };
