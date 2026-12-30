import {
	type ManagedVacancy,
	type VacancyFormInput,
	type VacancyFormOutput,
	type VacancyWriteInput,
} from '@/types/employer.interface'

export function emptyVacancyValues(): VacancyFormInput {
	return {
		title: '',
		description: '',
		employmentType: '',
		workFormat: '',
		locationRegion: '',
		locationCity: '',
		locationAddress: '',
		schedule: '',
		salaryMin: '',
		salaryMax: '',
		salaryCurrency: 'RUB',
		salaryGross: '',
		requirements: '',
		conditions: '',
		housingProvided: false,
		travelProvided: false,
		medicalInsurance: false,
		requirementsList: [],
		certifications: [],
	}
}

export function vacancyValues(vacancy: ManagedVacancy): VacancyFormInput {
	return {
		title: vacancy.title,
		description: vacancy.description,
		employmentType: vacancy.employmentType,
		workFormat: vacancy.workFormat,
		locationRegion: vacancy.locationRegion,
		locationCity: vacancy.locationCity ?? '',
		locationAddress: vacancy.locationAddress ?? '',
		schedule: vacancy.schedule ?? '',
		salaryMin: vacancy.salaryMin === null ? '' : String(vacancy.salaryMin),
		salaryMax: vacancy.salaryMax === null ? '' : String(vacancy.salaryMax),
		salaryCurrency: vacancy.currency ?? '',
		salaryGross:
			vacancy.salaryGross === null ? '' : vacancy.salaryGross ? 'gross' : 'net',
		requirements: vacancy.requirementsText ?? '',
		conditions: vacancy.conditions ?? '',
		housingProvided: vacancy.housingProvided,
		travelProvided: vacancy.travelProvided,
		medicalInsurance: vacancy.medicalInsurance,
		requirementsList: (vacancy.requirements ?? []).map(requirement => ({
			text: requirement.name,
			isRequired: requirement.required,
		})),
		certifications: (vacancy.certifications ?? []).map(certification => ({
			type: certification.type,
			name: certification.name ?? '',
			isRequired: certification.required,
		})),
	}
}

export function toVacancyWriteInput(
	values: VacancyFormOutput,
): VacancyWriteInput {
	return {
		title: values.title,
		description: values.description,
		employmentType: values.employmentType,
		locationRegion: values.locationRegion,
		...(values.workFormat ? { workFormat: values.workFormat } : {}),
		...(values.salaryMin !== '' ? { salaryMin: Number(values.salaryMin) } : {}),
		...(values.salaryMax !== '' ? { salaryMax: Number(values.salaryMax) } : {}),
		...(values.salaryCurrency ? { salaryCurrency: values.salaryCurrency } : {}),
		...(typeof values.salaryGross === 'boolean'
			? { salaryGross: values.salaryGross }
			: {}),
		...(values.locationCity ? { locationCity: values.locationCity } : {}),
		...(values.locationAddress
			? { locationAddress: values.locationAddress }
			: {}),
		...(values.schedule ? { schedule: values.schedule } : {}),
		...(values.requirements ? { requirements: values.requirements } : {}),
		...(values.conditions ? { conditions: values.conditions } : {}),
		housingProvided: values.housingProvided,
		travelProvided: values.travelProvided,
		medicalInsurance: values.medicalInsurance,
		requirementsList: values.requirementsList.map((requirement, index) => ({
			text: requirement.text,
			isRequired: requirement.isRequired,
			sortOrder: index,
		})),
		certifications: values.certifications.map(certification => ({
			type: certification.type,
			...(certification.name ? { name: certification.name } : {}),
			isRequired: certification.isRequired,
		})),
	}
}
