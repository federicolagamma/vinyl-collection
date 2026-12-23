import { createContext, useContext } from 'react'

export interface Toast {
  id: number
  text: string
  action?: { label: string; run: () => void }
}

export const ToastCtx = createContext<(t: Omit<Toast, 'id'>) => void>(() => {})
export const useToast = () => useContext(ToastCtx)
