import { messagesService } from '@/api/services/messages.service'
import { Button } from '@/components/ui/Button'
import { useCurrentUserId, useMessageTemplates } from '@features/messages/hooks'
import { toast } from 'sonner'

const defaultMessageTemplates = [
	{
		id: 'interview',
		title: 'Приглашение на собеседование',
		body: 'Здравствуйте! Хотим пригласить вас на собеседование по вакансии «{{vacancyTitle}}». Подскажите, когда вам удобно созвониться?',
	},
	{
		id: 'documents',
		title: 'Запрос документов',
		body: 'Здравствуйте! Для продолжения рассмотрения отклика пришлите, пожалуйста, необходимые документы.',
	},
	{
		id: 'thanks',
		title: 'Благодарность за отклик',
		body: 'Спасибо за отклик на вакансию «{{vacancyTitle}}». Мы изучим резюме и вернёмся с ответом.',
	},
]

interface MessageTemplateMenuProps {
	draft: string
	templatesQuery: ReturnType<typeof useMessageTemplates>
	onSelect: (body: string) => void
	onClose: () => void
}
export function MessageTemplateMenu({
	draft,
	templatesQuery,
	onSelect,
	onClose,
}: MessageTemplateMenuProps) {
	const currentUserId = useCurrentUserId()
	return (
		<div className='absolute bottom-full left-3 right-3 z-20 mb-2 rounded-xl border bg-popover p-3 shadow-xl sm:max-w-sm'>
			<div className='max-h-48 overflow-y-auto'>
				{[...defaultMessageTemplates, ...(templatesQuery.data ?? [])].map(
					template => (
						<button
							key={template.id}
							type='button'
							className='block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-muted'
							onClick={() => {
								onSelect(template.body)
							}}
						>
							{template.title}
						</button>
					),
				)}
			</div>
			<Button
				type='button'
				variant='outline'
				size='sm'
				className='mt-2 w-full'
				disabled={!draft.trim()}
				onClick={async () => {
					const title = window.prompt('Название шаблона')
					if (!title?.trim() || !currentUserId) return
					try {
						await messagesService.createMessageTemplate({
							title: title.trim(),
							body: draft,
						})
						void templatesQuery.refetch()
						onClose()
					} catch {
						toast.error('Не удалось сохранить шаблон')
					}
				}}
			>
				Сохранить новый шаблон
			</Button>
		</div>
	)
}
