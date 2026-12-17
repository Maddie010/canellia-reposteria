import { createContext, useContext } from 'react'
export const AuthCtx = createContext(null)
export const UiCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)
export const useUi = () => useContext(UiCtx)
