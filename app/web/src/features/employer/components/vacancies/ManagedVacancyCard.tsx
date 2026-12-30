import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { type ManagedVacancy } from '@/types/employer.interface'
import {
	STATUS_LABELS,
	vacancyEditRestriction,
} from '@features/employer/helpers'
import {
	formatPublishedDate,
	formatSalary,
	getEmploymentLabel,
	getRegionLabel,
} from '@features/vacancies/helpers'
import { useRouter } from 'next/navigation'
import { VacancyActions } from './VacancyActions'

export function ManagedVacancyCard({
	vacancy,
	employerId,
	onEdit,
	onView,
}: {
	vacancy: ManagedVacancy
	employerId: string
	onEdit: () => void
	onView: () => void
}) {
	const router = useRouter()
	const statusLabel = STATUS_LABELS[vacancy.status] ?? 'Неизвестный статус'
	const publishedAt = formatPublishedDate(vacancy.publishedAt)
	const createdAt = formatPublishedDate(vacancy.createdAt)
	const location = [
		vacancy.locationCity,
		getRegionLabel(vacancy.locationRegion),
	]
		.filter(Boolean)
		.join(', ')

	return (
		<Card className='gap-4 p-5 sm:p-6'>
			<div className='flex flex-wrap items-start justify-between gap-3'>
				<div>
					<h2 className='text-lg font-semibold'>{vacancy.title}</h2>
					<p className='mt-1 text-sm text-muted-foreground'>
						{vacancy.employmentType
							? getEmploymentLabel(vacancy.employmentType)
							: undefined}
						{location ? ` · ${location}` : ''}
					</p>
				</div>
				<Badge
					variant={vacancy.status === 'PUBLISHED' ? 'default' : 'secondary'}
				>
					{statusLabel}
				</Badge>
			</div>
			<div className='flex flex-wrap gap-x-5 gap-y-2 text-sm'>
				<span>
					{formatSalary(vacancy.salaryMin, vacancy.salaryMax, vacancy.currency)}
				</span>
				{createdAt ? (
					<span className='text-muted-foreground'>Создана {createdAt}</span>
				) : null}
				{publishedAt ? (
					<span className='text-muted-foreground'>
						Опубликована {publishedAt}
					</span>
				) : null}
			</div>
			<p className='break-all border-t pt-3 font-mono text-xs text-muted-foreground'>
				ID компании: {employerId} · ID вакансии: {vacancy.id}
			</p>
			{vacancy.moderationComment ? (
				<p className='rounded-md bg-muted p-3 text-sm text-muted-foreground'>
					Комментарий модерации: {vacancy.moderationComment}
				</p>
			) : null}
			{vacancy.status === 'UNPUBLISHED' ? (
				<p className='rounded-md bg-amber-50 p-3 text-sm text-amber-950'>
					{vacancyEditRestriction(vacancy.status)}
				</p>
			) : vacancy.status === 'PENDING_MODERATION' ? (
				<p className='rounded-md border border-dashed p-3 text-sm text-muted-foreground'>
					Вакансия отправлена на проверку и ожидает решения модератора.
				</p>
			) : vacancy.status === 'MODERATION' ? (
				<p className='rounded-md border border-dashed p-3 text-sm text-muted-foreground'>
					Вакансия сейчас проверяется модератором.
				</p>
			) : null}
			<div className='flex flex-wrap gap-2 border-t pt-4'>
				<Button size='sm' onClick={onView}>
					Просмотреть
				</Button>
				{vacancy.status === 'PUBLISHED' ? (
					<Button
						size='sm'
						variant='outline'
						onClick={() => router.push('/vacancies/' + vacancy.id)}
					>
						Открыть публичную страницу
					</Button>
				) : null}
				{!vacancyEditRestriction(vacancy.status) ? (
					<Button size='sm' variant='outline' onClick={onEdit}>
						Редактировать
					</Button>
				) : null}
				<VacancyActions vacancy={vacancy} employerId={employerId} />
			</div>
		</Card>
	)
}
