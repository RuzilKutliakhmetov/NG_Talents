import { Button } from '@/components/ui/Button'

interface VacancyEmptyStateProps {
	onReset: () => void
}

export function VacancyEmptyState({ onReset }: VacancyEmptyStateProps) {
	return (
		<section className='rounded-2xl border bg-card px-6 py-12 text-center'>
			<h2 className='text-xl font-semibold'>Вакансии не найдены</h2>
			<p className='mt-2 text-sm text-muted-foreground'>
				По вашему запросу вакансии не найдены. Измените условия поиска или
				сбросьте фильтры.
			</p>
			<Button className='mt-5' variant='outline' onClick={onReset}>
				Сбросить фильтры
			</Button>
		</section>
	)
}
