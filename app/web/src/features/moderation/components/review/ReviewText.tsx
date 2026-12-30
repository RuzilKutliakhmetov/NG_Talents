import { normalizeApiError } from '@/api/api-error'
import { moderationService } from '@/api/services/moderation.service'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Textarea } from '@/components/ui/Textarea'
import { queryKeys } from '@/config/query-cache.config'
import { fields } from '@/constants/moderation.constants'
import { authStore } from '@features/auth/store'
import { type History } from '@/types/moderation-history.interface'
import { type Field, type ReviewVacancy } from '@/types/moderation.interface'
import { fieldNames } from '@features/moderation/helpers'
import { useProtectDraft } from '@features/moderation/hooks'
import { DetailSection } from '@features/vacancies/components'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { RevisionComparison } from './RevisionComparison'

export function ReviewText({
	v,
	onDraft,
}: {
	v: ReviewVacancy
	onDraft: (key: string) => void
}) {
	const actor = authStore(s => s.user?.id)
	const [page, setPage] = useState(1)
	const [compare, setCompare] = useState(false)
	const [share, setShare] = useState(false)
	const history = useQuery({
		queryKey: queryKeys.moderation.versions(actor, v.id, v.round?.id, page),
		queryFn: async () => moderationService.getVersions<History>(v.id, { page }),
		retry: false,
	})
	const snapshot =
		history.data?.target?.number === v.round?.number
			? history.data?.target?.snapshot
			: null
	const [field, setField] = useState<Field>('description'),
		[quote, setQuote] = useState(''),
		[start, setStart] = useState(0),
		[comment, setComment] = useState('')
	useEffect(() => {
		function highlight(event: Event) {
			if (
				comment.trim() &&
				!window.confirm('Заменить цитату для текущего замечания?')
			)
				return
			const issue = (event as CustomEvent).detail
			setCompare(false)
			setField(issue.field)
			setStart(issue.startOffset)
			setQuote(issue.quote)
			requestAnimationFrame(() =>
				document
					.getElementById('review-' + issue.field)
					?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
			)
		}
		window.addEventListener('review-highlight', highlight)
		return () => window.removeEventListener('review-highlight', highlight)
	}, [comment])
	const text = snapshot?.[field] || ''
	const valid =
		!!quote.trim() &&
		quote.length <= 2000 &&
		start >= 0 &&
		text.slice(start, start + quote.length) === quote
	const client = useQueryClient()
	const save = useMutation({
		retry: false,
		mutationFn: async () =>
			moderationService.submitCommand(v.id, 'quote', {
				roundId: v.round?.id,
				version: v.round?.version,
				field,
				startOffset: start,
				endOffset: start + quote.length,
				quote,
				comment: comment.trim(),
				visibleToEmployer: share,
			}),
		onSuccess: async () => {
			setComment('')
			setShare(false)
			setQuote('')
			toast.success('Замечание сохранено')
			await client.invalidateQueries({ queryKey: queryKeys.moderation.details })
		},
		onError: async e => {
			toast.error(normalizeApiError(e).message)
			await client.invalidateQueries({ queryKey: queryKeys.moderation.details })
		},
	})
	useProtectDraft(!!comment.trim())
	useEffect(() => {
		onDraft(comment.trim() ? v.id + v.round?.id : '')
	}, [onDraft, comment, v.id, v.round?.id])
	return (
		<>
			<div className='flex flex-wrap gap-2'>
				<Button
					aria-pressed={!compare}
					variant={compare ? 'outline' : 'default'}
					onClick={() => setCompare(false)}
				>
					Текущая версия
				</Button>
				<Button
					aria-pressed={compare}
					disabled={!history.data || !!comment.trim()}
					variant={compare ? 'default' : 'outline'}
					onClick={() => setCompare(true)}
				>
					Сравнить изменения
				</Button>
			</div>
			{compare && history.data ? (
				<RevisionComparison latest={history.data} id={v.id} />
			) : (
				<Card className='gap-5 p-5'>
					{comment.trim() &&
						(!snapshot || !v.availableActions.includes('RELEASE')) && (
							<div>
								Несохранённое замечание
								<Textarea value={comment} readOnly />
								<Button onClick={() => setComment('')}>Отбросить</Button>
							</div>
						)}
					{(Object.keys(fields) as Field[]).map(k => {
						const content = snapshot?.[k] ?? v[k]
						if (!content) return null
						return (
							<DetailSection key={k} title={fields[k]}>
								<p
									className='scroll-mt-24 whitespace-pre-wrap wrap-anywhere text-sm text-foreground'
									id={'review-' + k}
									onMouseUp={e => {
										const sel = window.getSelection()
										if (
											!sel?.rangeCount ||
											sel.isCollapsed ||
											!snapshot ||
											save.isPending
										)
											return
										const range = sel.getRangeAt(0)
										if (
											!e.currentTarget.contains(range.commonAncestorContainer)
										)
											return
										const before = range.cloneRange()
										before.selectNodeContents(e.currentTarget)
										before.setEnd(range.startContainer, range.startOffset)
										setStart(before.toString().length)
										setQuote(range.toString())
										setField(k)
									}}
								>
									{field === k && valid ? (
										<>
											{content.slice(0, start)}
											<mark className='bg-amber-200'>{quote}</mark>
											{content.slice(start + quote.length)}
										</>
									) : (
										content
									)}
								</p>
							</DetailSection>
						)
					})}
					{v.availableActions.includes('RELEASE') && snapshot && (
						<fieldset
							disabled={save.isPending}
							className='grid min-w-0 gap-3 rounded-xl bg-slate-50 p-4 text-sm'
						>
							<b>
								{share ? 'Замечание для работодателя' : 'Внутреннее замечание'}
							</b>
							<label>
								<input
									type='checkbox'
									checked={share}
									onChange={e => setShare(e.target.checked)}
								/>{' '}
								Показать работодателю при возврате или отклонении
							</label>
							<p>
								Выделите фрагмент выше или введите точную цитату из выбранного
								поля.
							</p>
							<select
								aria-label='Поле замечания'
								className='rounded-lg border bg-white p-2'
								value={field}
								onChange={e => {
									setField(e.target.value as Field)
									setQuote('')
								}}
							>
								{Object.entries(fields).map(([k, label]) => (
									<option key={k} value={k}>
										{label}
									</option>
								))}
							</select>
							<Textarea
								aria-label='Цитата'
								placeholder='Цитата'
								maxLength={2000}
								value={quote}
								onChange={e => {
									setQuote(e.target.value)
									setStart(text.indexOf(e.target.value))
								}}
							/>
							{quote && !valid && (
								<p role='alert'>
									Проверьте совпадение со снимком и длину до 2000 символов.
								</p>
							)}
							<Textarea
								aria-label='Текст замечания'
								placeholder={
									share ? 'Что нужно исправить?' : 'Комментарий для модераторов'
								}
								value={comment}
								maxLength={2000}
								onChange={e => setComment(e.target.value)}
							/>
							<Button
								disabled={!valid || comment.trim().length < 3}
								onClick={() => save.mutate()}
							>
								Добавить замечание
							</Button>
						</fieldset>
					)}
				</Card>
			)}
			<Card className='gap-3 p-5'>
				<h2 className='text-lg font-semibold'>История изменений</h2>
				{history.isPending ? (
					'Загрузка версий…'
				) : history.isError ? (
					<Button onClick={() => history.refetch()}>
						Повторить загрузку версий
					</Button>
				) : (
					<>
						{!history.data.items.length && 'Нет сохранённых версий'}
						{history.data.items.map(x => (
							<p key={x.number}>
								Раунд {x.number} ·{' '}
								{x.submittedAt
									? new Date(x.submittedAt).toLocaleString('ru-RU')
									: 'Дата неизвестна'}{' '}
								· {x.submittedBy?.firstName} {x.submittedBy?.lastName}
							</p>
						))}
						{page === 1 && history.data.changedFields && (
							<p>
								Изменения последней версии ·{' '}
								{history.data.changedFields
									.map(k => fieldNames[k] || k)
									.join(', ') || 'Нет изменений'}
							</p>
						)}
						{history.data.meta.totalPages > 1 && (
							<div>
								<Button disabled={page === 1} onClick={() => setPage(page - 1)}>
									Назад
								</Button>
								<Button
									disabled={page >= history.data.meta.totalPages}
									onClick={() => setPage(page + 1)}
								>
									Далее
								</Button>
							</div>
						)}
					</>
				)}
			</Card>
		</>
	)
}
