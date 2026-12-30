'use client'

import { Toaster } from '@/components/ui/Sonner'
import { SessionProvider } from '@features/auth/session'
import { queryClient } from '@/lib/QueryClient'
import { RealtimeProvider } from '@/lib/RealtimeProvider'
import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

interface AppProvidersProps {
	children: ReactNode
}

export function AppProviders({ children }: AppProvidersProps) {
	return (
		<QueryClientProvider client={queryClient}>
			<SessionProvider>
				<RealtimeProvider>
					{children}
					<Toaster position='top-center' richColors />
				</RealtimeProvider>
			</SessionProvider>
		</QueryClientProvider>
	)
}
