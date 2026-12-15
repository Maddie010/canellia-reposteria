import { createContext, useContext } from 'react'
export const AuthCtx = createContext(null)
export const I18nCtx = createContext(null)
export const UiCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)
export const useI18n = () => useContext(I18nCtx)
export const useUi = () => useContext(UiCtx)
