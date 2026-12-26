import { createContext, useContext } from 'react'

export const EmbeddedViewContext = createContext(false)

export const useIsEmbeddedView = () => useContext(EmbeddedViewContext)
