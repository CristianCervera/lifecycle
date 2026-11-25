export type Role = 'USER' | 'ADMIN' | 'SUPERADMIN';
export type ManageableRole = Exclude<Role, 'SUPERADMIN'>;

export const isStaff = (role?: Role) => role === 'ADMIN' || role === 'SUPERADMIN';
export type UserStatus = 'PENDING' | 'ACTIVE' | 'DISABLED';
export type Locale = 'en' | 'es';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  status: UserStatus;
  locale: Locale;
  adminId: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export type Bleeding = 'NONE' | 'SPOTTING' | 'LIGHT' | 'MODERATE' | 'HEAVY';
export type Sensation = 'DRY' | 'MOIST' | 'WET' | 'SLIPPERY';
export type Mucus = import('./billings-engine').MucusType;

export interface ObservationData {
  bleeding: Bleeding;
  sensation: Sensation;
  mucus: Mucus;
  peak: boolean;
  intercourse: boolean;
  notes?: string | null;
  /** What she felt / saw, in her own words. */
  sensationText?: string | null;
  mucusText?: string | null;
  /** Marked by hand as the first day of a period (e.g. the Peak was not recorded). */
  startsCycle?: boolean;
  /** Stamp chosen by the woman; null/undefined = the one suggested by the rules. */
  symbol?: SymbolCode | null;
}

export interface Observation extends ObservationData {
  id: string;
  date: string;
}

export type { Bip, Fertility, RuleCode, Stamp, SymbolCode } from './billings-engine';
import type { Bip, Fertility, RuleCode, Stamp, SymbolCode } from './billings-engine';

export interface CycleDay {
  date: string;
  dayOfCycle: number;
  observation: Observation | null;
  stamp: Stamp;
  fertility: Fertility;
  phase: 'MENSTRUAL' | 'PRE_PEAK' | 'PEAK' | 'POST_PEAK';
  rule: RuleCode;
  symbol: SymbolCode | null;
  suggestedSymbol: SymbolCode | null;
  isPeak: boolean;
  peakCount: number | null;
  /** 1-2-3 count of BIP days after a change (Early Day Rule 4). */
  changeCount: number | null;
}

export interface Cycle {
  index: number;
  startDate: string;
  endDate: string;
  length: number;
  incompleteStart: boolean;
  isCurrent: boolean;
  peakDate: string | null;
  peakDay: number | null;
  peakSource: 'MANUAL' | 'AUTO' | null;
  postPeakLength: number | null;
  days: CycleDay[];
}

export interface CycleStats {
  completedCycles: number;
  averageLength: number | null;
  shortestLength: number | null;
  longestLength: number | null;
  averagePeakDay: number | null;
  averagePostPeakLength: number | null;
}

export interface CyclesResponse {
  cycles: Cycle[];
  stats: CycleStats;
  /** The user's Basic Infertile Pattern used to interpret the chart. */
  bip: Bip;
}

export interface FeedbackItem {
  id: string;
  date: string | null;
  body: string;
  readAt: string | null;
  createdAt: string;
  author: { id: string; firstName: string; lastName: string } | null;
}

export interface PersonRef {
  id: string;
  firstName: string;
  lastName: string;
}

export interface Instructor extends PersonRef {
  email: string;
  role: Role;
  status: UserStatus;
}

export interface ManagedUser extends User {
  instructor: PersonRef | null;
  /** Number of users supervised (only for ADMIN rows). */
  assignedUsers: number | null;
  lastObservation: string | null;
  currentCycle: { startDate: string; day: number; peakDate: string | null; todayStamp: Stamp | null } | null;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  pendingUsers: number;
  disabledUsers: number;
  totalAdmins: number;
  totalRegularUsers: number;
  chartingThisWeek: number;
}

export type Relationship = 'MARRIED' | 'PARTNER';

export interface CoupleInfo {
  id: string;
  status: 'PENDING' | 'ACCEPTED';
  relationship: Relationship;
  isRequester: boolean;
  /** True when the shared chart is my own chart. */
  ownsChart: boolean;
  partner: { id: string; firstName: string; lastName: string; email: string } | null;
  createdAt: string;
  acceptedAt: string | null;
}

export interface CoupleState {
  couple: CoupleInfo | null;
  incoming: CoupleInfo[];
}
