import { createContext, useContext } from 'react'

export const ModeratorWorkspaceContext = createContext(false)

export const useModeratorWorkspace = () => useContext(ModeratorWorkspaceContext)
