/**
 * December One brand color tokens.
 * Source of truth for CSS variables in globals.css — keep in sync.
 */
export const colors = {
  brand: {
    primary: '#FF5A1F',
    primaryHover: '#FF7139',
    primaryMuted: 'rgba(255, 90, 31, 0.12)',
  },
  surface: {
    background: '#111111',
    card: '#1C1C1C',
    elevated: '#252525',
    hover: '#252525',
    overlay: 'rgba(0, 0, 0, 0.6)',
  },
  border: {
    default: '#2A2A2A',
    hover: '#333333',
    focus: '#FF5A1F',
  },
  text: {
    primary: '#FAFAFA',
    secondary: '#A3A3A3',
    muted: '#737373',
    inverse: '#111111',
  },
  status: {
    success: '#22C55E',
    successMuted: 'rgba(34, 197, 94, 0.12)',
    warning: '#F59E0B',
    warningMuted: 'rgba(245, 158, 11, 0.12)',
    error: '#EF4444',
    errorMuted: 'rgba(239, 68, 68, 0.12)',
    info: '#3B82F6',
    infoMuted: 'rgba(59, 130, 246, 0.12)',
    purple: '#A855F7',
    purpleMuted: 'rgba(168, 85, 247, 0.12)',
  },
  pipeline: {
    new: '#3B82F6',
    screening: '#FF5A1F',
    interview: '#A855F7',
    offer: '#22C55E',
    hired: '#16A34A',
    rejected: '#EF4444',
    onHold: '#737373',
  },
  risk: {
    low: '#22C55E',
    medium: '#F59E0B',
    high: '#F97316',
    critical: '#EF4444',
  },
  role: {
    admin: '#FF5A1F',
    teamLead: '#A855F7',
    recruiter: '#3B82F6',
  },
} as const;

export type BrandColor = keyof typeof colors.brand;
export type SurfaceColor = keyof typeof colors.surface;
export type StatusColor = keyof typeof colors.status;
export type PipelineColor = keyof typeof colors.pipeline;
export type RiskLevel = keyof typeof colors.risk;
export type UserRole = 'admin' | 'super_admin' | 'team_lead' | 'recruiter' | 'hiring_manager';
