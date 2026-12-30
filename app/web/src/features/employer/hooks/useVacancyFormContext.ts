import {
	type VacancyFormInput,
	type VacancyFormOutput,
} from '@/types/employer.interface'
import { useFormContext } from 'react-hook-form'

export function useVacancyFormContext() {
	return useFormContext<VacancyFormInput, unknown, VacancyFormOutput>()
}
