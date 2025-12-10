import React, { createContext, useContext, useState, ReactNode } from 'react'

interface SceneGroundContextType {
  groundLevel: number | null
  setGroundLevel: (level: number) => void
}

const SceneGroundContext = createContext<SceneGroundContextType | undefined>(undefined)

export function SceneGroundProvider({ children }: { children: ReactNode }) {
  const [groundLevel, setGroundLevel] = useState<number | null>(null)

  return (
    <SceneGroundContext.Provider value={{ groundLevel, setGroundLevel }}>
      {children}
    </SceneGroundContext.Provider>
  )
}

export function useSceneGround() {
  const context = useContext(SceneGroundContext)
  if (context === undefined) {
    // 如果不在 Provider 内，返回默认值
    return { groundLevel: null, setGroundLevel: () => {} }
  }
  return context
}

