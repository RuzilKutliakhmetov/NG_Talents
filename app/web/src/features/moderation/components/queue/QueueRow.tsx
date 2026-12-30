import { formatSalary, getRegionLabel } from '@features/vacancies/helpers'
import { type Entry } from '@/types/moderation-queue.interface'
import { date, elapsed } from '@features/moderation/helpers'
import { TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { CompanyAvatar } from './CompanyAvatar'
import { VacancyStatusBadge } from './VacancyStatusBadge'

const shortWarning: Record<string, string> = {
	CONTACT: 'Контакты в тексте',
	LINK: 'Внешняя ссылка',
	FRAUD: 'Проверить условия',
	SALARY: 'Проверить оплату',
	LEXICON: 'Проверить текст',
	DISCRIMINATION: 'Проверить требования',
	DUPLICATE: 'Возможный дубль',
}

export function QueueRow({
	v,
	dataUpdatedAt,
	detailHref,
	onPreview,
}: {
	v: Entry
	dataUpdatedAt: number
	detailHref: string
	onPreview: (button: HTMLButtonElement) => void
}) {
	const name = v.employer.shortName || v.employer.legalName
	const active = ['FIRST', 'REPEAT'].includes(v.group)
	const warnings = v.warnings
	return (
		<tr className='border-b last:border-b-0 hover:bg-sky-50/50 max-lg:grid max-lg:grid-cols-2 max-lg:p-3'>
			<td className='h-14.5 wrap-anywhere px-2 py-1.5 leading-[1.2] first:pl-3 max-lg:h-auto max-lg:content-center'>
				<button
					className='rounded px-1 py-0.5 text-xs font-semibold text-sky-700 hover:bg-sky-50'
					title={'Скопировать ' + v.id}
					onClick={() =>
						navigator.clipboard.writeText(v.id).then(
							() => toast.success('ID скопирован'),
							() => toast.error('Не удалось скопировать ID'),
						)
					}
				>
					{v.id.slice(0, 8)}
				</button>
			</td>
			<td className='h-14.5 wrap-anywhere px-2 py-1.5 leading-[1.2] first:pl-3 max-lg:h-auto max-lg:content-center'>
				<strong>{v.title}</strong>
			</td>
			<td className='h-14.5 wrap-anywhere px-2 py-1.5 leading-[1.2] first:pl-3 max-lg:h-auto max-lg:content-center'>
				<div className='flex items-center gap-2'>
					<CompanyAvatar name={name} />
					{name}
				</div>
			</td>
			<td className='h-14.5 wrap-anywhere px-2 py-1.5 leading-[1.2] first:pl-3 max-lg:h-auto max-lg:content-center'>
				{v.locationCity || getRegionLabel(v.locationRegion) || '—'}
			</td>
			<td className='h-14.5 wrap-anywhere px-2 py-1.5 text-xs leading-[1.2] first:pl-3 max-lg:h-auto max-lg:content-center'>
				{formatSalary(v.salaryMin, v.salaryMax, v.currency)}
			</td>
			<td className='h-14.5 wrap-anywhere px-2 py-1.5 leading-[1.2] first:pl-3 max-lg:h-auto max-lg:content-center'>
				<span className='mr-1 hidden font-medium max-lg:inline'>Поступила</span>
				{date(v.round?.submittedAt)}
			</td>
			<td className='h-14.5 wrap-anywhere px-2 py-1.5 leading-[1.2] first:pl-3 max-lg:h-auto max-lg:content-center'>
				<span className='mr-1 hidden font-medium max-lg:inline'>Ожидание</span>
				{active ? elapsed(v.round?.submittedAt, dataUpdatedAt) : '—'}
			</td>
			<td className='h-14.5 wrap-anywhere px-2 py-1.5 leading-[1.2] first:pl-3 max-lg:h-auto max-lg:content-center'>
				<VacancyStatusBadge group={v.group} />
			</td>
			<td className='h-14.5 wrap-anywhere px-2 py-1.5 leading-[1.2] first:pl-3 max-lg:h-auto max-lg:content-center'>
				{!warnings ? (
					'Нет данных'
				) : warnings.length ? (
					<div
						className='flex items-center gap-2 text-xs text-amber-800'
						title={warnings[0].message}
					>
						<TriangleAlert />
						{shortWarning[warnings[0].type] || 'Проверить'}
						{warnings.length > 1 ? ' +' + (warnings.length - 1) : ''}
					</div>
				) : (
					'—'
				)}
			</td>
			<td className='h-14.5 wrap-anywhere px-2 py-1.5 leading-[1.2] first:pl-3 max-lg:h-auto max-lg:content-center'>
				<div className='flex flex-wrap items-center justify-between gap-2'>
					<button
						className='rounded px-1 py-0.5 text-xs font-semibold text-sky-700 hover:bg-sky-50'
						onClick={e => {
							onPreview(e.currentTarget)
						}}
					>
						{active && v.availableActions.length ? 'Проверить' : 'Открыть'}
					</button>
					<Link
						className='rounded px-1 py-0.5 font-semibold text-sky-700 hover:bg-sky-50'
						title='Полная карточка'
						aria-label={'Полная карточка ' + v.title}
						href={detailHref}
					>
						•••
					</Link>
				</div>
			</td>
		</tr>
	)
}
