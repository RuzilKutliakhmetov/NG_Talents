import type {
	NotificationPreference,
	NotificationType,
} from '@/types/notifications.interface'

const preferenceLabels: Record<
	NotificationType,
	{ title: string; description: string }
> = {
	VACANCY_SUBMITTED: {
		title: 'Заявки на модерацию',
		description: 'Новые и повторные подачи вакансий на проверку.',
	},
	NEW_APPLICATION: {
		title: 'Новый отклик',
		description: 'Когда кандидат откликается на вакансию.',
	},
	APPLICATION_STATUS_CHANGED: {
		title: 'Изменение статуса отклика',
		description: 'Когда работодатель обновляет статус вашего отклика.',
	},
	NEW_MESSAGE: {
		title: 'Новое сообщение',
		description: 'Когда участник диалога отправляет сообщение.',
	},
	VACANCY_PUBLISHED: {
		title: 'Публикация вакансии',
		description: 'Когда вакансия проходит модерацию и публикуется.',
	},
	VACANCY_REJECTED: {
		title: 'Отклонение вакансии',
		description: 'Когда вакансия отклонена модерацией.',
	},
	EMPLOYER_VERIFIED: {
		title: 'Проверка работодателя',
		description: 'Когда меняется результат проверки работодателя.',
	},
	VACANCY_SUBSCRIPTION: {
		title: 'Подписки на вакансии',
		description: 'Новые вакансии по сохранённым поискам.',
	},
	SYSTEM: {
		title: 'Системные уведомления',
		description: 'Важные сообщения о работе платформы.',
	},
}

interface NotificationPreferenceItemProps {
	preference: NotificationPreference
	disabled: boolean
	onChange: (type: NotificationType, enabled: boolean) => void
}

export function NotificationPreferenceItem({
	preference,
	disabled,
	onChange,
}: NotificationPreferenceItemProps) {
	const label = preferenceLabels[preference.type]
	return (
		<li className='flex items-start justify-between gap-5 rounded-xl border p-4 transition-colors has-checked:border-primary/30 has-checked:bg-secondary/40'>
			<span className='min-w-0'>
				<span className='block font-medium'>{label.title}</span>
				<span className='mt-1 block text-sm text-muted-foreground'>
					{label.description}
				</span>
				<span className='mt-1 block text-xs text-muted-foreground'>
					Канал: внутри приложения
				</span>
			</span>
			<input
				type='checkbox'
				className='mt-1 size-5 shrink-0 accent-primary'
				checked={preference.enabled}
				disabled={disabled}
				aria-label={`Уведомление: ${label.title}`}
				onChange={event =>
					onChange(preference.type, event.currentTarget.checked)
				}
			/>
		</li>
	)
}
