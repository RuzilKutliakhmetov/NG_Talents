import { Button } from '@/components/ui/Button'
import { useResumeStatistics } from '@features/candidate/hooks'
import { useState } from 'react'

export function ResumeStatistics({
	resumes,
}: {
	resumes: { id: string; title: string }[]
}) {
	const [id, select] = useState('')
	const [days, period] = useState('30')
	const [from, start] = useState('')
	const [to, end] = useState('')
	const { query, valid } = useResumeStatistics(id, days, from, to)
	return (
		<details className='my-4 rounded-xl border bg-card p-4'>
			<summary className='cursor-pointer font-semibold'>
				Статистика резюме
			</summary>
			<div className='my-3 flex flex-wrap gap-3'>
				<label>
					Резюме{' '}
					<select
						value={id}
						onChange={e => select(e.target.value)}
						className='rounded border bg-background p-2'
					>
						<option value=''>Все резюме</option>
						{resumes.map(r => (
							<option key={r.id} value={r.id}>
								{r.title}
							</option>
						))}
					</select>
				</label>
				<label>
					Период{' '}
					<select
						value={days}
						onChange={e => period(e.target.value)}
						className='rounded border bg-background p-2'
					>
						{['7', '30', '90'].map(n => (
							<option key={n} value={n}>
								{n} дней
							</option>
						))}
						<option value='custom'>Выбрать даты</option>
					</select>
				</label>
				{days === 'custom' && (
					<>
						<label>
							С{' '}
							<input
								type='date'
								value={from}
								onChange={e => start(e.target.value)}
							/>
						</label>
						<label>
							По{' '}
							<input
								type='date'
								value={to}
								onChange={e => end(e.target.value)}
							/>
						</label>
					</>
				)}
			</div>
			<p className='text-sm text-muted-foreground'>
				Просмотры учитываются с момента запуска статистики. Повторные открытия
				одним сотрудником в течение суток UTC объединяются. Собеседования и
				предложения отражают переходы откликов в соответствующий статус.
			</p>
			{!valid ? (
				<p>Выберите корректный диапазон дат.</p>
			) : query.isError ? (
				<Button onClick={() => void query.refetch()}>
					Не удалось загрузить. Повторить
				</Button>
			) : !query.data ? (
				<p role='status'>Загрузка…</p>
			) : (
				<>
					<div className='my-4 grid grid-cols-2 gap-3 sm:grid-cols-5'>
						{(
							[
								['Просмотры', query.data.views],
								['Организации', query.data.organizations],
								['Отклики', query.data.applications],
								['Собеседования', query.data.interviews],
								['Предложения', query.data.offers],
							] as const
						).map(([label, n]) => (
							<div key={label} className='rounded-lg border p-3'>
								<p className='text-sm'>{label}</p>
								<strong className='text-2xl'>{n}</strong>
							</div>
						))}
					</div>
					<div className='max-h-64 overflow-auto'>
						<table className='w-full text-sm'>
							<caption className='text-left font-medium'>
								Просмотры по дням (UTC)
							</caption>
							<thead>
								<tr>
									<th className='text-left'>Дата</th>
									<th>Просмотры</th>
								</tr>
							</thead>
							<tbody>
								{Object.entries(query.data.daily).map(([date, n]) => (
									<tr key={date}>
										<td>{date.split('-').reverse().join('.')}</td>
										<td className='text-center'>{n}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</>
			)}
		</details>
	)
}
