import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { type ReactNode } from 'react'

export function ResumeProfileSection({
	title,
	children,
}: {
	title: string
	children: ReactNode[]
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>{title}</CardTitle>
			</CardHeader>
			<CardContent className='space-y-3 text-sm'>
				{children.length ? (
					children
				) : (
					<p className='text-muted-foreground'>В профиле пока нет записей.</p>
				)}
			</CardContent>
		</Card>
	)
}
