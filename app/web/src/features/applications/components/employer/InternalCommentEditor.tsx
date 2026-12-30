import { normalizeApiError } from '@/api/api-error'
import { Button } from '@/components/ui/Button'
import { useState } from 'react'

const EMPLOYER_COMMENT_LIMIT = 1000

export function InternalCommentEditor({
	savedComment,
	disabled,
	onSave,
}: {
	savedComment: string | null
	disabled: boolean
	onSave: (comment: string) => Promise<void>
}) {
	const [comment, setComment] = useState(savedComment ?? '')
	const [error, setError] = useState<string | null>(null)

	const length = Array.from(comment).length
	const validationError =
		length > EMPLOYER_COMMENT_LIMIT
			? 'Сократите комментарий до 1000 символов.'
			: (comment !== '' && !comment.trim()) || comment.includes('\0')
				? 'Введите текст или полностью очистите поле.'
				: null
	const canSave =
		!disabled && !validationError && comment !== (savedComment ?? '')

	const save = async () => {
		if (!canSave) return
		setError(null)
		try {
			await onSave(comment)
			setComment(comment.trim())
		} catch (saveError) {
			setError(normalizeApiError(saveError).message)
		}
	}

	return (
		<div className='mt-5 space-y-2 border-t pt-4'>
			<label
				htmlFor='employer-internal-comment'
				className='text-sm font-semibold'
			>
				Редактировать внутренний комментарий
			</label>
			<textarea
				id='employer-internal-comment'
				aria-invalid={Boolean(validationError)}
				aria-describedby='internal-comment-hint internal-comment-error'
				className='min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm'
				value={comment}
				onChange={event => {
					setComment(event.target.value)
					setError(null)
				}}
				disabled={disabled}
			/>
			<p id='internal-comment-hint' className='text-xs text-muted-foreground'>
				{length}/{EMPLOYER_COMMENT_LIMIT} символов. Чтобы удалить заметку,
				очистите поле и сохраните.
			</p>
			<p
				id='internal-comment-error'
				className='text-sm text-destructive empty:hidden'
				role='alert'
			>
				{validationError ?? error}
			</p>
			<Button variant='outline' disabled={!canSave} onClick={() => void save()}>
				{disabled ? 'Сохраняем...' : 'Сохранить комментарий'}
			</Button>
		</div>
	)
}
