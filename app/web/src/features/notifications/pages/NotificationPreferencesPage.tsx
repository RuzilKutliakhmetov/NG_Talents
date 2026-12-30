'use client'

import { normalizeApiError } from '@/api/api-error'
import { Button, buttonVariants } from '@/components/ui/Button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
} from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import type { NotificationType } from '@/types/notifications.interface'
import { NotificationPreferenceItem } from '@features/notifications/components'
import {
	useNotificationPreferences,
	useUpdateNotificationPreference,
} from '@features/notifications/hooks'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

export function NotificationPreferencesPage() {
	const preferencesQuery = useNotificationPreferences()
	const updatePreference = useUpdateNotificationPreference()

	const handleChange = async (type: NotificationType, enabled: boolean) => {
		try {
			await updatePreference.mutateAsync({ type, enabled })
			toast.success('Настройки сохранены.')
		} catch (error) {
			toast.error(normalizeApiError(error).message)
		}
	}

	return (
		<main className='mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6'>
			<div className='mb-5'>
				<Link
					href='/notifications'
					className={buttonVariants({ variant: 'ghost', size: 'sm' })}
				>
					<ArrowLeft aria-hidden='true' />К уведомлениям
				</Link>
			</div>
			<Card>
				<CardHeader>
					<h1 className='text-3xl font-bold tracking-tight'>
						Настройки уведомлений
					</h1>
					<CardDescription>
						Управляйте уведомлениями внутри приложения. Внешние каналы доставки
						пока недоступны.
					</CardDescription>
				</CardHeader>
				<CardContent>
					{preferencesQuery.isPending ? (
						<div className='space-y-4'>
							{Array.from({ length: 5 }, (_, index) => (
								<Skeleton key={index} className='h-14 w-full' />
							))}
						</div>
					) : preferencesQuery.isError ? (
						<div className='text-center'>
							<p role='alert' className='text-sm text-destructive'>
								{normalizeApiError(preferencesQuery.error).message}
							</p>
							<Button
								type='button'
								variant='outline'
								className='mt-3'
								onClick={() => void preferencesQuery.refetch()}
							>
								Повторить
							</Button>
						</div>
					) : (
						<ul className='grid gap-3 md:grid-cols-2'>
							{preferencesQuery.data.map(preference => (
								<NotificationPreferenceItem
									key={`${preference.type}-${preference.channel}`}
									preference={preference}
									disabled={updatePreference.isPending}
									onChange={handleChange}
								/>
							))}
						</ul>
					)}
				</CardContent>
			</Card>
		</main>
	)
}
