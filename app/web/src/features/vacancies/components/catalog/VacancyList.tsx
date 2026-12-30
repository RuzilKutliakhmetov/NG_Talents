import type {
	PublicVacancy,
	VacancyListParams,
} from '@/types/vacancies.interface'
import { VacancyCard } from './VacancyCard'

interface VacancyListProps {
	vacancies: PublicVacancy[]
	searchContext: VacancyListParams
}

export function VacancyList({ vacancies, searchContext }: VacancyListProps) {
	return (
		<div className='space-y-4'>
			{vacancies.map(vacancy => (
				<VacancyCard
					key={vacancy.id}
					vacancy={vacancy}
					searchContext={searchContext}
				/>
			))}
		</div>
	)
}
