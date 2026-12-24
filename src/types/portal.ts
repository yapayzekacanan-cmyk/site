export type AttendanceStatus = 'var' | 'yok' | 'izinli' | 'gec' | 'bos';
export type HomeworkCheckStatus = 'yapildi' | 'eksik' | 'yapilmadi' | 'bos';

export type WeekDayKey = 'pazartesi' | 'sali' | 'carsamba' | 'persembe' | 'cuma';

export type ActiveTab = 'ozet' | 'takip' | 'odevler' | 'soz-hakki' | 'plan-not';

export interface Student {
  id: string;
  firstName: string;
  maskedSurname: string;
  number: number;
  grade: string;
  trackedWeekly: boolean;
  handRaised: boolean;
  spokenCount: number;
  lastSpokenAt?: string;
}

export interface DailyTrackingRecord {
  attendance: AttendanceStatus;
  homework: HomeworkCheckStatus;
}

export interface WeeklyRecord {
  /** Keyed by `${studentId}_${dayKey}` */
  entries: Record<string, DailyTrackingRecord>;
  note?: string;
}

export interface HomeworkItem {
  id: string;
  title: string;
  subject: string;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:mm
  weekNumber: number;
  description: string;
  reminderNote?: string;
  createdAt: string;
}

export interface GameItem {
  id: string;
  title: string;
  url: string;
  category: string;
  description?: string;
  createdAt: string;
}

export interface LessonPlanItem {
  id: string;
  weekNumber: number;
  day: WeekDayKey;
  lessonHour: string;
  subject: string;
  topic: string;
  objectives: string;
  notes?: string;
  completed: boolean;
  attachmentName?: string;
  attachmentType?: string;
  attachmentContent?: string; // Text content or data URL for small uploads
  createdAt: string;
}

export interface ResourceItem {
  id: string;
  title: string;
  subject: string;
  kind: 'baglanti' | 'dosya' | 'not';
  url?: string;
  description: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentContent?: string;
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  author: string;
  pinned: boolean;
  createdAt: string;
}

export interface QuoteItem {
  id: string;
  text: string;
  author: string;
  source?: string;
  isCustom?: boolean;
}

export interface PortalData {
  version: number;
  portalTitle: string;
  teachersLabel: string;
  currentWeek: number;
  students: Student[];
  weeklyTracking: Record<string, WeeklyRecord>; // keyed by `week-${number}`
  homeworks: HomeworkItem[];
  games: GameItem[];
  lessonPlans: LessonPlanItem[];
  resources: ResourceItem[];
  announcements: AnnouncementItem[];
  customQuotes: QuoteItem[];
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}
