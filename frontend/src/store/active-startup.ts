import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type State = {
  startupId: number | null
  setStartupId: (id: number | null) => void
}

export const useActiveStartup = create<State>()(
  persist(
    (set) => ({
      startupId: null,
      setStartupId: (id) => set({ startupId: id }),
    }),
    { name: 'bn_active_startup' },
  ),
)
