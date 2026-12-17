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
  /** Profile photo, relative to the API (see `apiUrl`), or null. */
  avatarPath?: string | null;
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

export interface ChatMessage {
  id: string;
  body: string;
  /** Day of the chart the message refers to. */
  date: string | null;
  createdAt: string;
  readAt: string | null;
  /** Written by the person viewing the conversation. */
  mine: boolean;
  sender: { id: string; firstName: string; lastName: string; role: Role } | null;
}

export interface PersonRef {
  id: string;
  firstName: string;
  lastName: string;
  avatarPath?: string | null;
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
  /** Messages from this user the instructor has not read. */
  unreadMessages: number;
  lastObservation: string | null;
  /** Has not signed the consent for their instructor yet (chart hidden). */
  consentPending: boolean;
  currentCycle: { startDate: string; day: number; peakDate: string | null; todayStamp: Stamp | null } | null;
}

/** Conversation in the staff inbox (linked accounts share one). */
export interface Conversation {
  id: string;
  /** Person whose page and chat endpoints are used. */
  userId: string;
  people: (PersonRef & { status: UserStatus })[];
  unread: number;
  lastMessage: { body: string; createdAt: string; mine: boolean; fromUser: string | null } | null;
}

export interface Appointment {
  id: string;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  timeZone: string;
  location: string | null;
  /** Video call link (e.g. Google Meet). */
  meetingUrl: string | null;
  notes: string | null;
  /** Instructor's private session notes (only in staff responses). */
  staffNotes?: string | null;
  staffNotesUpdatedAt?: string | null;
  status: 'SCHEDULED' | 'CANCELLED';
  /** Chart owner and, for linked accounts, both people. */
  user: { id: string; members: PersonRef[] };
  instructor: PersonRef | null;
}

export interface AppointmentInput {
  startsAt: string;
  durationMinutes: number;
  timeZone: string;
  location?: string | null;
  meetingUrl?: string | null;
  notes?: string | null;
}

/** Private note of the instructor about a day of the chart. */
export interface DayNote {
  date: string;
  body: string;
  updatedAt: string;
  author: PersonRef | null;
}

export interface Consent {
  id: string;
  code: string;
  status: 'PENDING' | 'SIGNED';
  signerName: string | null;
  signerSerial: string | null;
  signerIssuer: string | null;
  certValidFrom: string | null;
  certValidTo: string | null;
  signedAt: string | null;
  uploadedAt: string | null;
  originalIntact: boolean | null;
  instructor: PersonRef | null;
}

export interface ConsentState {
  /** The user has to sign the consent for their current instructor. */
  required: boolean;
  instructor: PersonRef | null;
  current: Consent | null;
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

export interface CoupleInfo {
  id: string;
  status: 'PENDING' | 'ACCEPTED';
  isRequester: boolean;
  /** True when the shared chart is my own chart. */
  ownsChart: boolean;
  partner: { id: string; firstName: string; lastName: string; email: string; avatarPath?: string | null } | null;
  createdAt: string;
  acceptedAt: string | null;
}

export interface CoupleState {
  couple: CoupleInfo | null;
  incoming: CoupleInfo[];
}
