import { normalizeApiError } from '@/api/api-error'
import { Badge } from '@/components/ui/Badge'
import { Button, buttonVariants } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { APPLICATION_STATUS_LABELS } from '@/constants/applications.constants'
import { type CandidateApplication } from '@/types/applications.interface'
import { useWithdrawCandidateApplication } from '@features/applications/hooks'
import { formatPublishedDate } from '@features/vacancies/helpers'
import { cn } from 'cn'
import Link from 'next/link'
import { toast } from 'sonner'

export function CandidateApplicationCard({
	application,
}: {
	application: CandidateApplication
}) {
	const withdrawMutation = useWithdrawCandidateApplication(application.id)
	const vacancyIsPublic = application.vacancy.status === 'PUBLISHED'
	const { canWithdraw } = application
	const employer =
		application.vacancy.employer.shortName ||
		application.vacancy.employer.legalName

	const withdraw = async () => {
		if (!window.confirm('Отозвать отклик? Это действие нельзя отменить.')) {
			return
		}
		try {
			const updated = await withdrawMutation.mutateAsync()
			toast.success(
				`Отклик отозван. Статус: ${APPLICATION_STATUS_LABELS[updated.status]}.`,
			)
		} catch (error) {
			toast.error(normalizeApiError(error).message)
		}
	}

	return (
		<Card className='gap-1 rounded-2xl border p-5 shadow-none transition-colors hover:border-primary/40 sm:p-6'>
			<div className='flex flex-wrap items-start justify-between gap-3'>
				<div>
					<h2 className='text-lg font-semibold'>{application.vacancy.title}</h2>
					<p className='mt-1 text-sm text-muted-foreground'>{employer}</p>
				</div>
				<Badge variant='secondary'>
					{APPLICATION_STATUS_LABELS[application.status]}
				</Badge>
			</div>
			<div className='mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground'>
				<span>
					Отклик отправлен {formatPublishedDate(application.appliedAt) ?? '—'}
				</span>
				<span>
					Обновлён {formatPublishedDate(application.updatedAt) ?? '—'}
				</span>
				{application.resume ? (
					<span>
						Профессия: {application.resume.desiredPosition || 'Не указана'}
					</span>
				) : null}
			</div>
			{application.coverLetter ? (
				<p className='mt-4 line-clamp-3 whitespace-pre-wrap text-sm'>
					{application.coverLetter}
				</p>
			) : null}
			<div className='mt-4 flex flex-wrap gap-2 border-t pt-4'>
				<Link
					href={`/candidate/applications/${encodeURIComponent(application.id)}`}
					className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
				>
					Подробнее и история
				</Link>
				{vacancyIsPublic ? (
					<Link
						href={`/vacancies/${encodeURIComponent(application.vacancyId)}`}
						className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}
					>
						Открыть вакансию
					</Link>
				) : (
					<span className='self-center text-xs text-muted-foreground'>
						Вакансия больше не опубликована
					</span>
				)}
				{canWithdraw ? (
					<Button
						size='sm'
						variant='destructive'
						disabled={withdrawMutation.isPending}
						onClick={() => void withdraw()}
					>
						{withdrawMutation.isPending ? 'Отзываем...' : 'Отозвать'}
					</Button>
				) : null}
			</div>
		</Card>
	)
}
