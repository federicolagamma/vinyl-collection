import { createContext, useContext } from 'react'

export type AddMode = 'collection' | 'wishlist'

export interface AddRequest {
  mode: AddMode
  /** Jump straight to the version picker for this title. */
  masterId?: number
  /** When buying something from the wishlist: remove it once added. */
  wishId?: string
  /** Adding to the wishlist as a dream record. */
  dream?: boolean
}

export interface UI {
  openAdd: (r?: Partial<AddRequest>) => void
  openRecord: (id: string) => void
  openWish: (id: string) => void
  openSettings: () => void
}

export const UICtx = createContext<UI>({ openAdd: () => {}, openRecord: () => {}, openWish: () => {}, openSettings: () => {} })
export const useUI = () => useContext(UICtx)
