'use client'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/Select'
import { actions } from '@/constants/moderation.constants'
import { useSection } from '@/hooks/useSection'
import { type AuditEvent, type Paged } from '@/types/moderation.interface'
import {
	AuditFeed,
	ModerationPagination,
	QueryFeedback,
} from '@features/moderation/components/shared'
import { businessDay } from '@features/moderation/helpers'
import { ListFilter } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'

const audit = '/moderator/audit'

const fields = {
	from: 'С',
	to: 'По',
	actorId: 'ID автора',
	employerId: 'ID компании',
	vacancyId: 'ID вакансии',
}

export function ModerationAuditPage() {
	const search = useSearchParams()
	const params = new URLSearchParams(search)
	if (!params.has('limit')) params.set('limit', '18')
	const query = useSection<Paged<AuditEvent>>('audit', params)
	const data = query.data
	const filter =
		params.get('action') ||
		(params.get('reviewsOnly') === 'true'
			? 'reviews'
			: params.get('decisionsOnly') === 'true'
				? 'decisions'
				: '')
	const caption =
		filter === 'reviews'
			? 'Решения по заявкам'
			: filter === 'decisions'
				? 'Все решения'
				: Object.prototype.hasOwnProperty.call(actions, filter)
					? actions[filter as keyof typeof actions]
					: ''
	const active = !!filter || Object.keys(fields).some(k => params.has(k))
	return (
		<>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<h1 className='text-2xl font-semibold tracking-tight'>
					История действий
				</h1>
				<details key={search.toString()} className='group relative'>
					<summary className='flex h-9 cursor-pointer list-none items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium shadow-xs hover:bg-muted [&::-webkit-details-marker]:hidden'>
						<ListFilter className='size-4' />
						Фильтры
					</summary>
					<form
						action={audit}
						onSubmit={e => {
							const fd = new FormData(e.currentTarget)
							const value = String(fd.get('filter') || '')
							fd.delete('filter')
							if (value === 'reviews') fd.set('reviewsOnly', 'true')
							else if (value === 'decisions') fd.set('decisionsOnly', 'true')
							else if (value && value !== 'all') fd.set('action', value)
							e.preventDefault()
							if (
								fd.get('from') &&
								fd.get('to') &&
								String(fd.get('from')) > String(fd.get('to'))
							) {
								toast.error('Начало периода не может быть позже окончания')
								return
							}
							e.currentTarget.closest('details')?.removeAttribute('open')
							const p = new URLSearchParams()
							fd.forEach((v, k) => {
								if (String(v).trim()) p.set(k, String(v).trim())
							})
							window.history.pushState(null, '', audit + '?' + p)
						}}
						className='absolute right-0 top-full z-50 mt-2 hidden w-[min(22rem,90vw)] gap-3 rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg group-open:grid'
					>
						{Object.entries(fields).map(([key, title]) => (
							<label key={key} className='grid gap-1 text-sm'>
								{title}
								<Input
									type={key === 'from' || key === 'to' ? 'date' : 'text'}
									name={key}
									defaultValue={params.get(key) || ''}
								/>
							</label>
						))}
						<label className='grid gap-1 text-sm'>
							Действие
							<Select name='filter' defaultValue={filter || 'all'}>
								<SelectTrigger className='w-full'>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value='all'>Все действия</SelectItem>
									<SelectItem value='reviews'>Решения по заявкам</SelectItem>
									<SelectItem value='decisions'>Все решения</SelectItem>
									{Object.entries(actions).map(([k, label]) => (
										<SelectItem key={k} value={k}>
											{label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</label>
						<Button type='submit'>Применить</Button>
					</form>
				</details>
			</div>
			{active && (
				<div className='mt-3 flex flex-wrap items-center gap-2'>
					{caption && <Badge variant='secondary'>{caption}</Badge>}
					{Object.entries(fields).map(
						([k, label]) =>
							params.has(k) && (
								<Badge key={k} variant='outline'>
									{label} {params.get(k)}
								</Badge>
							),
					)}
					<Button
						variant='ghost'
						size='sm'
						nativeButton={false}
						render={<Link href={audit} />}
					>
						Сбросить
					</Button>
				</div>
			)}
			<QueryFeedback query={query} />
			{data && (
				<Card className='mt-4 p-4'>
					<CardContent className='gap-0 px-0'>
						<AuditFeed
							today={businessDay(query.dataUpdatedAt)}
							items={data.items}
							comments
						/>
						<ModerationPagination root={audit} meta={data.meta} />
					</CardContent>
				</Card>
			)}
		</>
	)
}
