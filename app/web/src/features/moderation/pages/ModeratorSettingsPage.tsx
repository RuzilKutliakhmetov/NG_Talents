'use client'

import { normalizeApiError } from '@/api/api-error'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Switch } from '@/components/ui/Switch'
import {
	useNotificationPreferences,
	useUpdateNotificationPreference,
} from '@features/notifications/hooks'
import { QueryFeedback } from '@features/moderation/components/shared'
import { ModeratorWorkspacePreferences } from '@features/moderation/components/workspace'

export function ModeratorSettingsPage() {
	const query = useNotificationPreferences()
	const save = useUpdateNotificationPreference()
	const pref = query.data?.find(row => row.type === 'VACANCY_SUBMITTED')
	return (
		<>
			<h1 className='text-2xl font-semibold tracking-tight'>Настройки</h1>
			<Card>
				<CardHeader>
					<CardTitle>Уведомления</CardTitle>
				</CardHeader>
				<CardContent>
					<QueryFeedback query={query} />
					{pref ? (
						<>
							<label className='flex items-center gap-3 text-sm font-medium'>
								<Switch
									checked={pref.enabled}
									disabled={save.isPending || query.isError}
									onCheckedChange={enabled =>
										save.mutate({ type: pref.type, enabled })
									}
								/>
								Уведомления о новых заявках
							</label>
							<p className='mt-2 text-sm text-muted-foreground'>
								Присылать уведомления в кабинете при первой и повторной подаче
								вакансии.
							</p>
						</>
					) : (
						query.isSuccess && <p>Настройка уведомлений пока недоступна.</p>
					)}
					{save.isPending && <p role='status'>Сохранение…</p>}
					{save.isSuccess && <p role='status'>Настройка сохранена</p>}
					{save.isError && (
						<p role='alert'>
							{normalizeApiError(save.error).message} Изменение не сохранено.
						</p>
					)}
				</CardContent>
			</Card>
			<section className='grid gap-3'>
				<h2 className='text-xl font-semibold tracking-tight'>
					Настройки рабочего места
				</h2>
				<ModeratorWorkspacePreferences />
			</section>
		</>
	)
}
