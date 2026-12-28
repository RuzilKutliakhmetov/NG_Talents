import { AppProviders } from '@/providers/app-providers'
import type { Metadata } from 'next'
import { Suspense, type ReactNode } from 'react'
import './globals.css'

export const metadata: Metadata = {
	title: 'NG Talents',
	description: 'Платформа для поиска работы и сотрудников.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
	return (
		<html lang='ru' className='h-full antialiased'>
			<body className='flex min-h-full flex-col'>
				<AppProviders>
					<Suspense fallback={null}></Suspense>
					{children}
				</AppProviders>
			</body>
		</html>
	)
}
