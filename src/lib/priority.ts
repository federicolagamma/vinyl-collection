import type { Priority } from './db'

export const PRIORITY: Record<Priority, { label: string; long: string; color: string }> = {
  1: { label: 'High', long: 'Get it soon', color: '#ff5d5d' },
  2: { label: 'Medium', long: 'Sooner or later', color: '#ffb547' },
  3: { label: 'Low', long: 'If it turns up', color: '#7fb8ff' },
}
