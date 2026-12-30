import { buttonVariants } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useVacancyApplication } from '@features/applications/hooks'
import { authStore } from '@features/auth/store'
import { FavoriteVacancyToggle } from '@features/candidate/components'
import type { PublicVacancy } from '@/types/vacancies.interface'
import {
	formatPublishedDate,
	formatSalary,
	getEmploymentLabel,
	getRegionLabel,
	getWorkFormatLabel,
} from '@features/vacancies/helpers'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { useState } from 'react'

export interface VacancyHeaderProps {
	vacancy: PublicVacancy
	management?: ReactNode
	backHref: string
}

export function VacancyHeader({
	vacancy,
	management,
	backHref,
}: VacancyHeaderProps) {
	const location = [
		vacancy.locationCity,
		getRegionLabel(vacancy.locationRegion),
	]
		.filter(Boolean)
		.join(', ')
	const publishedAt = formatPublishedDate(vacancy.publishedAt)
	const user = authStore(state => state.user)
	const candidate = user?.role === 'CANDIDATE'
	const applied = useVacancyApplication(vacancy.id, candidate).data?.items[0]
	const [now] = useState(() => Date.now())
	const closed = Boolean(
		vacancy.closedAt ||
		(vacancy.expiresAt && Date.parse(vacancy.expiresAt) <= now),
	)
	const tags = [
		getWorkFormatLabel(vacancy.workFormat),
		getEmploymentLabel(vacancy.employmentType),
		vacancy.schedule,
		location,
		vacancy.locationAddress,
	]
	return (
		<Card className='gap-5 rounded-2xl border p-5 shadow-none sm:p-7'>
			{publishedAt && (
				<p className='text-sm text-muted-foreground'>
					Опубликована {publishedAt}
				</p>
			)}
			<h1 className='text-3xl font-bold tracking-tight sm:text-[2.6875rem] sm:leading-tight'>
				{vacancy.title}
			</h1>
			<p className='text-xl font-bold sm:text-2xl'>
				{formatSalary(vacancy.salaryMin, vacancy.salaryMax, vacancy.currency)}
				{(vacancy.salaryMin != null || vacancy.salaryMax != null) &&
					typeof vacancy.salaryGross === 'boolean' &&
					(vacancy.salaryGross ? ' до вычета налогов' : ' на руки')}
			</p>
			<div className='flex flex-wrap gap-2'>
				{Array.from(new Set(tags.filter(Boolean))).map(tag => (
					<span className='rounded-md bg-muted px-3 py-1 text-sm' key={tag}>
						{tag}
					</span>
				))}
			</div>
			{management ?? (
				<div className='flex flex-wrap items-center gap-3'>
					{applied ? (
						<Link
							className={buttonVariants()}
							href={'/candidate/applications/' + applied.id}
						>
							Мой отклик
						</Link>
					) : closed ? (
						<span role='status'>Приём откликов завершён</span>
					) : (
						(!user || candidate) && (
							<Link
								className={buttonVariants({ size: 'lg' })}
								href={
									'/vacancies/' +
									vacancy.id +
									'/apply' +
									backHref.slice('/vacancies'.length)
								}
							>
								Откликнуться
							</Link>
						)
					)}
					<FavoriteVacancyToggle vacancyId={vacancy.id} />
				</div>
			)}
		</Card>
	)
}
