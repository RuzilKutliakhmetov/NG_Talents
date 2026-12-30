'use client'

import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef } from 'react'
import {
	useWorkspaceQueue,
	useQueueListState,
} from '@features/moderation/hooks'
import {
	QuickReviewDialog,
	QueueFilters,
	QueueRow,
} from '@features/moderation/components/queue'

const tabs = {
	ALL: 'Все',
	FIRST: 'На проверке',
	REPEAT: 'Повторная проверка',
	REVISION: 'На доработке',
	PUBLISHED: 'Опубликованные',
	REJECTED: 'Отклонённые',
	UNPUBLISHED: 'Снятые с публикации',
}

export function VacancyQueuePage() {
	const { params, href } = useQueueListState()
	const search = useSearchParams()
	const rawId = search.get('preview') ?? ''
	const preview = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(rawId)
		? rawId
		: null
	const router = useRouter()
	const launch = useRef<HTMLButtonElement | null>(null)
	const { data, isError, isFetching, refetch, dataUpdatedAt } =
		useWorkspaceQueue(params)
	const total = data?.meta.total ?? 0,
		page = data?.meta.page ?? 1,
		limit = data?.meta.limit ?? 10,
		last = Math.max(1, data?.meta.totalPages ?? 1)
	const group = params.get('group') || 'ALL'
	function go(changes: Record<string, string>, replace = false) {
		const next = new URLSearchParams(params)
		for (const [k, v] of Object.entries(changes))
			if (v) next.set(k, v)
			else next.delete(k)
		router[replace ? 'replace' : 'push']('/moderator/inbox?' + next, {
			scroll: false,
		})
	}
	useEffect(() => {
		if (page > last && !preview) {
			const p = new URLSearchParams(search)
			p.set('page', String(last))
			router.replace('/moderator/inbox?' + p, { scroll: false })
		}
	}, [page, last, preview, search, router])
	useEffect(() => {
		if (!preview && launch.current) {
			if (launch.current.isConnected) launch.current.focus()
			else document.getElementById('inbox-title')?.focus()
			launch.current = null
		}
	}, [preview])
	return (
		<div className='min-h-[calc(100dvh-65px)] bg-canvas text-sm leading-[1.4] text-[#526078] [&_svg]:size-4.25 [&_svg]:shrink-0 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-sky-600 [&_button:focus-visible]:outline-offset-2 [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-sky-600 [&_a:focus-visible]:outline-offset-2'>
			<main className='mx-auto w-full space-y-4 p-4 md:p-5 lg:px-8'>
				{rawId && !preview && (
					<p role='alert' className='text-sm text-red-700'>
						Некорректный номер заявки.{' '}
						<button
							className='rounded px-1 py-0.5 font-semibold text-sky-700 underline hover:bg-sky-50'
							onClick={() => go({ preview: '' }, true)}
						>
							Вернуться к списку
						</button>
					</p>
				)}
				<div className='flex flex-wrap items-center justify-between gap-3'>
					<p className='text-xs font-bold uppercase tracking-[0.13em] text-pink-800'>
						Кабинет модератора
					</p>
					<button
						className='rounded-md border bg-white px-3 py-2 font-semibold text-sky-700 transition-colors hover:bg-sky-50 disabled:cursor-default disabled:opacity-45'
						disabled={isFetching}
						onClick={() => refetch()}
					>
						<RefreshCw />
						Обновить
					</button>
				</div>
				<h1
					id='inbox-title'
					tabIndex={-1}
					className='text-3xl leading-tight font-semibold tracking-tight text-foreground max-sm:text-2xl'
				>
					Модерация вакансий
				</h1>
				<p className='text-muted-foreground'>
					Просматривайте заявки и принимайте решения о публикации
				</p>
				<div className='mt-5 flex flex-wrap items-center gap-1 rounded-xl border bg-white p-2 max-sm:flex-nowrap max-sm:overflow-x-auto'>
					{Object.entries(tabs).map(([key, title]) => (
						<button
							key={key}
							aria-pressed={key === group}
							className='shrink-0 rounded-lg px-3 py-2.5 text-[13px] text-slate-600 aria-pressed:bg-sky-100 aria-pressed:text-sky-800'
							onClick={() =>
								go({
									scope: 'all',
									group: key === 'ALL' ? '' : key,
									status: '',
									page: '',
								})
							}
						>
							{title}
							<small className='ml-auto rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-600'>
								{data?.counts[key] ?? '…'}
							</small>
						</button>
					))}
				</div>
				<QueueFilters params={params} go={go} limit={limit} />
				{isError && (
					<p role='alert' className='text-red-700'>
						Не удалось обновить очередь. {data && 'Данные могли измениться.'}{' '}
						<button
							className='rounded px-1 py-0.5 font-semibold text-sky-700 underline hover:bg-sky-50'
							onClick={() => refetch()}
						>
							Повторить
						</button>
					</p>
				)}
				{!data && !isError && (
					<p role='status' className='text-muted-foreground'>
						Загрузка вакансий…
					</p>
				)}
				{data && (
					<div className='overflow-auto rounded-xl border bg-white text-[13px] text-slate-800 max-[1399px]:overflow-x-auto max-lg:overflow-visible'>
						<table className='w-full table-fixed border-collapse text-left max-[1399px]:min-w-275 max-lg:block max-lg:min-w-0'>
							<thead className='max-lg:hidden'>
								<tr>
									{[
										['ID', 'w-[7%]'],
										['Должность', 'w-[14%]'],
										['Компания', 'w-[13%]'],
										['Город', 'w-[9%]'],
										['Зарплата', 'w-[9%]'],
										['Поступила', 'w-[8%]'],
										['Ожидание', 'w-[8%]'],
										['Статус', 'w-[12%]'],
										['Предупреждения', 'w-[10%]'],
										['Действия', 'w-[10%]'],
									].map(([h, width], index) => (
										<th
											className={`h-14.5 bg-slate-100 px-2 py-1.5 text-xs font-medium text-slate-600 ${width} ${index === 0 ? 'rounded-tl-xl pl-3' : ''} ${index === 9 ? 'rounded-tr-xl' : ''}`}
											key={h}
										>
											{h}
										</th>
									))}
								</tr>
							</thead>
							<tbody className='max-lg:block'>
								{data.items.map(v => (
									<QueueRow
										key={v.id}
										v={v}
										dataUpdatedAt={dataUpdatedAt}
										detailHref={href({}, v.id)}
										onPreview={button => {
											launch.current = button
											go({ preview: v.id })
										}}
									/>
								))}
							</tbody>
						</table>
						{!total && (
							<p className='px-4 py-2 text-sm text-muted-foreground'>
								Вакансий по выбранным условиям нет.
							</p>
						)}
						<div className='flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-slate-600'>
							<span>
								{total ? (page - 1) * limit + 1 : 0}–
								{Math.min(page * limit, total)} из {total}
							</span>
							<label className='flex items-center gap-2'>
								На странице
								<select
									className='min-h-10 rounded-lg border bg-white px-3 text-foreground'
									value={limit}
									onChange={e => go({ limit: e.target.value, page: '' })}
								>
									{[10, 20, 50].map(n => (
										<option key={n}>{n}</option>
									))}
								</select>
							</label>
							<div className='flex items-center gap-2'>
								<button
									className='rounded-md border bg-white p-2 text-sky-700 hover:bg-sky-50 disabled:cursor-default disabled:opacity-45'
									disabled={page <= 1}
									aria-label='Назад'
									onClick={() => go({ page: String(page - 1) })}
								>
									<ChevronLeft />
								</button>
								{page} / {last}
								<button
									className='rounded-md border bg-white p-2 text-sky-700 hover:bg-sky-50 disabled:cursor-default disabled:opacity-45'
									disabled={page >= last}
									aria-label='Далее'
									onClick={() => go({ page: String(page + 1) })}
								>
									<ChevronRight />
								</button>
							</div>
						</div>
					</div>
				)}
				{preview && (
					<QuickReviewDialog
						key={preview}
						id={preview}
						close={() => go({ preview: '' }, true)}
					/>
				)}
			</main>
		</div>
	)
}
