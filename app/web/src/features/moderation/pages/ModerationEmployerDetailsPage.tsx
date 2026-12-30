'use client'

import { Button } from '@/components/ui/Button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/Card'
import { type Employer } from '@/types/moderation-employers.interface'
import Link from 'next/link'
import { useSection } from '@/hooks/useSection'
import { QueryFeedback } from '@features/moderation/components/shared'
import { companyQueue } from '@features/moderation/helpers'

const verification: Record<string, string> = {
	VERIFIED: 'Подтверждена',
	PENDING: 'Ожидает проверки',
	REJECTED: 'Отклонена',
	NOT_VERIFIED: 'Не подтверждена',
	REQUIRES_ATTENTION: 'Требует внимания',
}

const audit = '/moderator/audit'

const employers = '/moderator/employers'

export function ModerationEmployerDetailsPage({ id }: { id: string }) {
	const query = useSection<Employer>(
		'employers/' + encodeURIComponent(id),
		new URLSearchParams(),
	)
	const e = query.data
	return (
		<>
			<Button
				variant='ghost'
				size='sm'
				nativeButton={false}
				render={<Link href={employers} />}
				className='mb-2'
			>
				Все работодатели
			</Button>
			<QueryFeedback query={query} />
			{e && (
				<>
					<h1 className='mb-4 text-2xl font-semibold tracking-tight'>
						{e.legalName}
					</h1>
					<Card>
						<CardHeader>
							<CardTitle>Данные работодателя</CardTitle>
							<CardDescription>
								Информация о компании и её активности
							</CardDescription>
						</CardHeader>
						<CardContent className='gap-4'>
							{e.description && (
								<p className='whitespace-pre-wrap text-sm text-muted-foreground'>
									{e.description}
								</p>
							)}
							<div className='grid gap-3 rounded-lg bg-muted/50 p-4 sm:grid-cols-2'>
								{Object.entries({
									ИНН: e.inn,
									Верификация:
										verification[e.verificationStatus] || e.verificationStatus,
									'Дата подтверждения': e.verifiedAt
										? new Date(e.verifiedAt).toLocaleDateString('ru-RU')
										: null,
									Опубликовано: e.active,
									'Ранее отклонено': e.previouslyRejected,
									Адрес: e.address,
									Телефон: e.phone,
									Сайт: e.website,
									Почта: e.email,
								}).map(([label, value]) => (
									<div
										key={label}
										className='grid gap-1 text-xs text-muted-foreground'
									>
										<span>{label}</span>
										<strong className='break-all text-sm font-medium text-foreground'>
											{value ?? '—'}
										</strong>
									</div>
								))}
							</div>
							<div className='flex flex-wrap gap-2'>
								<Button
									nativeButton={false}
									render={<Link href={companyQueue(id)} />}
								>
									Вакансии компании · {e.visible}
								</Button>
								<Button
									variant='outline'
									nativeButton={false}
									render={<Link href={audit + '?employerId=' + id} />}
								>
									История действий
								</Button>
							</div>
						</CardContent>
					</Card>
				</>
			)}
		</>
	)
}
