import { type Overview } from '@/types/employer.interface'

export function ApplicationTrend({ daily }: { daily: Overview['daily'] }) {
	const max = Math.max(1, ...daily.map(d => d.count))
	const points = daily.map((d, i) => [
		daily.length === 1 ? 300 : (i * 600) / (daily.length - 1),
		150 - (140 * d.count) / max,
	])
	const line = points.map(p => p.join(',')).join(' ')
	const date = (s: string) => s.slice(5).split('-').reverse().join('.')
	return (
		<section className='min-w-0 rounded-2xl border bg-card p-5'>
			<h2 className='text-xl font-bold'>Динамика откликов</h2>
			{daily.length > 0 && (
				<p className='mt-1 text-sm text-muted-foreground'>
					Все вакансии · {date(daily[0].date)} —{' '}
					{date(daily[daily.length - 1].date)}
				</p>
			)}
			{daily.some(d => d.count) ? (
				<div className='mt-5 flex gap-3'>
					<div className='flex flex-col justify-between pb-7 text-xs text-muted-foreground'>
						<span>{max}</span>
						<span>0</span>
					</div>
					<div className='min-w-0 flex-1'>
						<svg
							viewBox='0 0 600 160'
							preserveAspectRatio='none'
							className='h-44 w-full overflow-visible text-primary'
							aria-hidden
						>
							<defs>
								<linearGradient id='trend' x2='0' y2='1'>
									<stop stopColor='currentColor' stopOpacity='.25' />
									<stop offset='1' stopColor='currentColor' stopOpacity='.02' />
								</linearGradient>
							</defs>
							{[10, 45, 80, 115, 150].map(y => (
								<path
									key={y}
									d={'M0 ' + y + ' h600'}
									className='stroke-border'
									strokeDasharray='4 4'
								/>
							))}
							<polygon
								points={'0,150 ' + line + ' 600,150'}
								fill='url(#trend)'
							/>
							<polyline
								points={line}
								fill='none'
								stroke='currentColor'
								strokeWidth='2'
								vectorEffect='non-scaling-stroke'
							/>
							{points.map(([x, y], i) => (
								<circle
									key={i}
									cx={x}
									cy={y}
									r={daily.length > 30 ? 2 : 4}
									className='fill-card stroke-primary'
									strokeWidth='2'
								>
									<title>{`${date(daily[i].date)} — ${daily[i].count}`}</title>
								</circle>
							))}
						</svg>
						<div className='flex justify-between text-xs text-muted-foreground'>
							{[0, 0.25, 0.5, 0.75, 1].map(n => (
								<span key={n}>
									{date(daily[Math.round(n * (daily.length - 1))].date)}
								</span>
							))}
						</div>
					</div>
				</div>
			) : (
				<p className='py-12 text-center text-muted-foreground'>
					За выбранный период откликов нет.
				</p>
			)}
			<details className='mt-4 text-sm'>
				<summary className='cursor-pointer text-primary'>
					Данные по дням
				</summary>
				<ul className='max-h-48 overflow-auto'>
					{daily.map(d => (
						<li key={d.date} className='flex justify-between border-b py-1'>
							<time>{d.date}</time>
							<span>{d.count}</span>
						</li>
					))}
				</ul>
			</details>
		</section>
	)
}
