import { normalizeApiError } from '@/api/api-error'
import { moderationService } from '@/api/services/moderation.service'
import { queryKeys } from '@/config/query-cache.config'
import { outcomes } from '@/constants/moderation.constants'
import { type Command, type Decision } from '@/types/moderation-queue.interface'
import { type ReviewVacancy } from '@/types/moderation.interface'
import { date } from '@features/moderation/helpers'
import { useModerationRules } from '@features/moderation/hooks'
import {
	formatSalary,
	getEmploymentLabel,
	getRegionLabel,
} from '@features/vacancies/helpers'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { TriangleAlert } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { CompanyAvatar } from './CompanyAvatar'
import { VacancyStatusBadge } from './VacancyStatusBadge'

const questions: Record<string, string> = {
	title: 'Заголовок соответствует описанию',
	description: 'Описание заполнено',
	requirements: 'Требования проверены',
	conditions: 'Условия проверены',
	materials: 'Запрещённых материалов нет',
	fraud: 'Признаков мошенничества нет',
	employer: 'Работодатель проверен',
}

export function QuickReview({
	v,
	stale,
	close,
	protect,
	lock,
}: {
	v: ReviewVacancy
	stale: boolean
	close: () => void
	protect: (value: boolean) => void
	lock: (value: boolean) => void
}) {
	const client = useQueryClient()
	const [comment, setComment] = useState(''),
		[choice, choose] = useState<Decision | null>(null),
		[reason, select] = useState('')
	const [failure, fail] = useState('')
	const [stamp, remember] = useState('')
	const retryKey = useRef({ key: '', id: '' })
	const r = v.round,
		actions = v.availableActions
	const owner = actions.includes('RELEASE')
	const active = ['FIRST', 'REPEAT'].includes(v.group)
	const rules = useModerationRules({ enabled: owner, retry: false })
	const answers = Array.isArray(r?.answers) ? r.answers : []
	const ready =
		rules.data?.checklist.every(k => answers.includes(k)) &&
		v.previousIssues.every(x => x.resolved)
	const name = v.employer.shortName || v.employer.legalName
	const write = useMutation({
		retry: false,
		mutationFn: async ({ path, payload, patch }: Command) => {
			if (!r) throw Error('Нет активной заявки')

			const body = { roundId: r.id, version: r.version, ...payload }
			if (patch) {
				await moderationService.submitCommand(v.id, path, body, true)
				return
			}
			const key = JSON.stringify([path, body])
			if (retryKey.current.key !== key)
				retryKey.current = { key, id: crypto.randomUUID() }
			await moderationService.submitCommand(v.id, path, {
				...body,
				requestId: retryKey.current.id,
			})
		},
		onMutate: () => {
			lock(true)
			fail('')
		},
		onSuccess: async (_, cmd) => {
			choose(null)
			select('')
			const keys = cmd.final
				? [
						queryKeys.moderation.all,
						queryKeys.vacancies.all,
						queryKeys.employer.all,
						queryKeys.publicEmployer.all,
						queryKeys.notifications.all,
						queryKeys.candidate.all,
						queryKeys.applications.all,
					]
				: [queryKeys.moderation.all]
			await Promise.all(
				keys.map(queryKey => client.invalidateQueries({ queryKey })),
			)
			if (cmd.final) {
				toast.success('Решение сохранено')
				close()
			}
		},
		onError: async error => {
			const e = normalizeApiError(error)
			if (e.statusCode === 409) {
				choose(null)
				select('')
				fail('Заявка изменилась. Сверьте данные перед повторным решением.')
			} else fail(e.message)
			await client.invalidateQueries({ queryKey: queryKeys.moderation.all })
		},
		onSettled: () => lock(false),
	})
	const currentStamp = r ? r.id + ':' + r.version : ''
	const changed = !!choice && currentStamp !== stamp
	const disabled = stale || write.isPending || changed
	function decide(action: Decision) {
		remember(currentStamp)
		choose(action)
		select('')
		fail('')
	}
	return (
		<>
			<div className='flex items-center gap-3'>
				<CompanyAvatar name={name} />
				<div>
					{v.id.slice(0, 8)} · {name}
					<h2 className='text-2xl font-semibold tracking-tight text-foreground'>
						{v.title}
					</h2>
				</div>
			</div>
			<VacancyStatusBadge group={v.group} />
			{changed && (
				<p role='alert'>
					Заявка обновилась. Проверьте изменения и выберите решение заново.{' '}
					<button
						className='rounded px-1 py-0.5 font-semibold text-sky-700 underline hover:bg-sky-50'
						onClick={() => choose(null)}
					>
						К проверке
					</button>
				</p>
			)}
			<div className='grid grid-cols-2 gap-3 rounded-xl bg-canvas p-4 max-sm:grid-cols-1'>
				{Object.entries({
					Город: v.locationCity,
					Регион: getRegionLabel(v.locationRegion),
					Зарплата: formatSalary(v.salaryMin, v.salaryMax, v.currency),
					Занятость: getEmploymentLabel(v.employmentType),
					Поступила: date(r?.submittedAt),
					Исполнитель: owner
						? 'Вы'
						: r?.assignedTo
							? [r.assignedTo.firstName, r.assignedTo.lastName]
									.filter(Boolean)
									.join(' ') || 'Назначен'
							: 'Не назначен',
				}).map(([label, value]) => (
					<div key={label}>
						{label}
						<strong className='block font-bold text-foreground'>
							{value || '—'}
						</strong>
					</div>
				))}
			</div>
			{!v.warnings ? (
				<p className='text-muted-foreground'>
					Нет данных об автоматической проверке
				</p>
			) : (
				v.warnings.map(w => (
					<div
						className='flex items-start gap-2 wrap-anywhere rounded-lg bg-orange-50 p-3 text-orange-900'
						key={w.field + w.type}
					>
						<TriangleAlert />
						{w.message}
					</div>
				))
			)}
			<details className='wrap-anywhere rounded-xl border p-3'>
				<summary className='cursor-pointer font-semibold text-sky-700'>
					Описание и условия вакансии
				</summary>
				{Object.entries({
					Описание: v.description,
					Обязанности: v.responsibilities,
					Требования: v.requirementsText,
					Условия: v.conditions,
					График: v.schedule,
					'Ответ работодателя': r?.employerReply,
				}).map(
					([label, value]) =>
						value && (
							<p key={label}>
								<strong className='mt-2 block font-semibold text-foreground'>
									{label}
								</strong>
								<span className='my-2 block whitespace-pre-wrap'>{value}</span>
							</p>
						),
				)}
			</details>
			{failure && (
				<p className='text-red-700' role='alert'>
					{failure}
				</p>
			)}
			{active && actions.includes('START_MODERATION') && (
				<button
					className='min-h-11 rounded-lg bg-sky-700 px-4 font-semibold text-white hover:bg-sky-800 disabled:cursor-default disabled:opacity-45'
					disabled={disabled}
					onClick={() => write.mutate({ path: 'start' })}
				>
					Взять в работу
				</button>
			)}
			{active && owner && (
				<>
					{rules.isError && (
						<button
							className='rounded px-2 py-1 font-semibold text-sky-700 underline hover:bg-sky-50'
							onClick={() => rules.refetch()}
						>
							Повторить загрузку правил проверки
						</button>
					)}
					<details className='rounded-xl border p-3'>
						<summary className='cursor-pointer font-semibold text-sky-700'>
							Проверка перед публикацией · {answers.length} из{' '}
							{rules.data?.checklist.length ?? '…'}
						</summary>
						{rules.data?.checklist.map(k => (
							<label className='my-3 block' key={k}>
								<input
									type='checkbox'
									checked={answers.includes(k)}
									disabled={disabled}
									onChange={e =>
										write.mutate({
											path: 'checklist',
											patch: true,
											payload: {
												answers: e.target.checked
													? [...answers, k]
													: answers.filter(a => a !== k),
											},
										})
									}
								/>{' '}
								{questions[k] || k}
							</label>
						))}
						{v.previousIssues.map(issue => (
							<label className='my-3 block' key={issue.id}>
								<input
									disabled={disabled}
									type='checkbox'
									checked={!!issue.resolved}
									onChange={e =>
										write.mutate({
											path: 'issues/' + issue.id,
											patch: true,
											payload: { resolved: e.target.checked },
										})
									}
								/>{' '}
								Исправлено · {issue.quote} — {issue.comment}
							</label>
						))}
					</details>
					{!choice ? (
						<div className='flex flex-wrap items-center gap-2'>
							{(Object.keys(outcomes) as Decision[]).map(
								action =>
									actions.includes(action) && (
										<button
											key={action}
											disabled={
												disabled ||
												!rules.data ||
												(action === 'APPROVE' && !ready)
											}
											className={
												'min-h-11 rounded-lg border px-4 font-semibold disabled:cursor-default disabled:opacity-45 ' +
												(action === 'APPROVE'
													? 'border-green-800 bg-green-800 text-white hover:bg-green-900'
													: action === 'REJECT'
														? 'border-red-200 bg-red-50 text-red-800 hover:bg-red-100'
														: 'border-orange-200 bg-orange-50 text-orange-800 hover:bg-orange-100')
											}
											onClick={() => decide(action)}
										>
											{outcomes[action][1]}
										</button>
									),
							)}
							<button
								className='rounded px-3 py-2 font-semibold text-sky-700 hover:bg-sky-50 disabled:cursor-default disabled:opacity-45'
								disabled={disabled}
								onClick={() => {
									if (
										!comment ||
										confirm('Освободить заявку и удалить черновик комментария?')
									) {
										setComment('')
										protect(false)
										write.mutate({ path: 'release' })
									}
								}}
							>
								Освободить
							</button>
						</div>
					) : (
						<form
							className='space-y-3'
							onSubmit={e => {
								e.preventDefault()
								if (
									disabled ||
									!actions.includes(choice) ||
									(choice === 'APPROVE'
										? !ready
										: !reason || comment.trim().length < 3)
								)
									return
								write.mutate({
									path: outcomes[choice][0],
									final: true,
									payload:
										choice === 'APPROVE'
											? {}
											: { reasons: [reason], comment: comment.trim() },
								})
							}}
						>
							<h3 className='text-lg font-semibold tracking-tight text-foreground'>
								{outcomes[choice][1]}?
							</h3>
							{choice === 'APPROVE' ? (
								<p>Вакансия станет доступна кандидатам.</p>
							) : (
								<>
									<label className='block font-semibold text-foreground'>
										Причина
										<select
											className='mt-1 min-h-11 w-full rounded-lg border bg-white px-3 font-normal text-foreground'
											required
											value={reason}
											onChange={e => select(e.target.value)}
										>
											<option value=''>Выберите причину</option>
											{Object.entries(rules.data?.reasons[choice] ?? {}).map(
												([key, title]) => (
													<option key={key} value={key}>
														{title}
													</option>
												),
											)}
										</select>
									</label>
									<label className='block font-semibold text-foreground'>
										Комментарий работодателю
										<textarea
											className='mt-1 block h-header w-full rounded-lg border px-3 py-2 font-normal text-foreground'
											required
											minLength={3}
											maxLength={2000}
											value={comment}
											onChange={e => {
												setComment(e.target.value)
												protect(!!e.target.value.trim())
											}}
										/>
									</label>
								</>
							)}
							<div className='flex flex-wrap items-center gap-2'>
								<button
									className='rounded-lg px-3 py-2 font-semibold text-sky-700 hover:bg-sky-50 disabled:cursor-default disabled:opacity-45'
									type='button'
									disabled={write.isPending}
									onClick={() => choose(null)}
								>
									Назад
								</button>
								<button
									className={
										'min-h-11 rounded-lg border px-4 font-semibold disabled:cursor-default disabled:opacity-45 ' +
										(choice === 'APPROVE'
											? 'border-green-800 bg-green-800 text-white hover:bg-green-900'
											: choice === 'REJECT'
												? 'border-red-200 bg-red-50 text-red-800 hover:bg-red-100'
												: 'border-orange-200 bg-orange-50 text-orange-800 hover:bg-orange-100')
									}
									disabled={
										disabled ||
										!actions.includes(choice) ||
										(choice === 'APPROVE'
											? !ready
											: !reason || comment.trim().length < 3)
									}
								>
									Подтвердить
								</button>
							</div>
						</form>
					)}
				</>
			)}
			{!owner && comment && (
				<label className='block font-semibold text-foreground'>
					Сохранённый текст комментария
					<textarea
						className='mt-1 block h-header w-full rounded-lg border px-3 py-2 font-normal'
						readOnly
						value={comment}
					/>
				</label>
			)}
			{write.isPending && (
				<p className='text-muted-foreground' role='status'>
					Сохранение…
				</p>
			)}
		</>
	)
}
