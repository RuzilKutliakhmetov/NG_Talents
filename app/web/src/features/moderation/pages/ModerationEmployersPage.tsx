'use client'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { useSection } from '@/hooks/useSection'
import { type Employer } from '@/types/moderation-employers.interface'
import { type Paged } from '@/types/moderation.interface'
import { ChevronRight, Info, Search } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
	QueryFeedback,
	ModerationPagination,
} from '@features/moderation/components/shared'
import { companyQueue } from '@features/moderation/helpers'

const employers = '/moderator/employers'

export function ModerationEmployersPage() {
	const p = useSearchParams()
	const params = new URLSearchParams(p)
	if (!params.has('limit')) params.set('limit', '10')
	const query = useSection<Paged<Employer>>('employers', params)
	const data = query.data
	return (
		<>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<h1 className='text-2xl font-semibold tracking-tight'>Работодатели</h1>
				<form
					key={p.toString()}
					action={employers}
					className='flex w-full max-w-sm items-center gap-2'
					onSubmit={e => {
						e.preventDefault()
						const term = String(
							new FormData(e.currentTarget).get('search') || '',
						).trim()
						window.history.pushState(
							null,
							'',
							term
								? employers + '?search=' + encodeURIComponent(term)
								: employers,
						)
					}}
				>
					<Input
						aria-label='Название или ИНН'
						name='search'
						defaultValue={p.get('search') || ''}
						maxLength={200}
						placeholder='Название или ИНН'
					/>
					<Button
						type='submit'
						variant='outline'
						size='icon'
						aria-label='Искать'
					>
						<Search />
					</Button>
					{p.has('search') && (
						<Button
							type='button'
							variant='ghost'
							size='sm'
							nativeButton={false}
							render={<Link href={employers} />}
						>
							Сбросить
						</Button>
					)}
				</form>
			</div>
			<QueryFeedback query={query} />
			{data && (
				<Card className='mt-4 p-4'>
					<CardContent className='gap-0 px-0'>
						{!data.items.length && (
							<p className='py-8 text-center text-sm text-muted-foreground'>
								Компании не найдены
							</p>
						)}
						{data.items.map(e => (
							<div
								key={e.id}
								className='flex items-center gap-3 border-b py-3 last:border-0'
							>
								<Link
									className='flex min-w-0 flex-1 items-center gap-3 text-foreground hover:bg-muted/50'
									href={companyQueue(e.id)}
								>
									<span className='grid size-10 shrink-0 place-items-center rounded-lg bg-violet-100 text-sm font-semibold text-violet-700'>
										{(e.shortName || e.legalName)
											.trim()
											.split(/\s+/)
											.slice(0, 2)
											.map(word => word[0])
											.join('')
											.toUpperCase()}
									</span>
									<strong className='min-w-0 flex-1 truncate font-medium'>
										{e.shortName || e.legalName}
									</strong>
									<Badge
										variant='secondary'
										title='Вакансии, доступные модератору'
									>
										{e.visible}
									</Badge>
									<ChevronRight className='size-4 shrink-0 text-muted-foreground' />
								</Link>
								<Button
									variant='ghost'
									size='icon'
									aria-label={'Профиль ' + e.legalName}
									title='Профиль компании'
									nativeButton={false}
									render={<Link href={employers + '/' + e.id} />}
								>
									<Info className='size-4' />
								</Button>
							</div>
						))}
						<ModerationPagination root={employers} meta={data.meta} />
					</CardContent>
				</Card>
			)}
		</>
	)
}
