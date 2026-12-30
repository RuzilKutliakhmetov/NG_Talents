'use client'

import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { watchSession } from './watchSession'

interface SessionProviderProps {
	children: ReactNode
}

export function SessionProvider({ children }: SessionProviderProps) {
	useEffect(() => watchSession(), [])
	return children
}
