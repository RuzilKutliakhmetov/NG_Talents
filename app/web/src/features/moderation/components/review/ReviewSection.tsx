import { Card } from '@/components/ui/Card'
import { type ReactNode } from 'react'

export function ReviewSection({
	title,
	children,
}: {
	title: string
	children: ReactNode
}) {
	return (
		<Card className='p-5 sm:p-6'>
			<h2 className='mb-4 text-lg font-semibold'>{title}</h2>
			<div className='grid gap-4 sm:grid-cols-2'>{children}</div>
		</Card>
	)
}
