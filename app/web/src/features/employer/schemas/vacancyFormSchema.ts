import {
	CERTIFICATION_TYPES,
	EMPLOYMENT_TYPES,
	VACANCY_REGIONS,
	WORK_FORMATS,
} from '@/constants/employer.constants'
import { z } from 'zod'

const employmentSchema = z
	.union([z.literal(''), z.enum(EMPLOYMENT_TYPES)])
	.refine(value => value !== '', 'Выберите тип занятости.')
	.transform(value => value as (typeof EMPLOYMENT_TYPES)[number])
const regionSchema = z
	.union([z.literal(''), z.enum(VACANCY_REGIONS)])
	.refine(value => value !== '', 'Выберите регион.')
	.transform(value => value as (typeof VACANCY_REGIONS)[number])
const workFormatSchema = z
	.union([z.literal(''), z.enum(WORK_FORMATS)])
	.transform(value =>
		value === '' ? undefined : (value as (typeof WORK_FORMATS)[number]),
	)
const certificationSchema = z
	.union([z.literal(''), z.enum(CERTIFICATION_TYPES)])
	.refine(value => value !== '', 'Выберите тип сертификата.')
	.transform(value => value as (typeof CERTIFICATION_TYPES)[number])

const salarySchema = z
	.string()
	.refine(
		value =>
			value === '' ||
			(/^\d+$/.test(value) && Number.isSafeInteger(Number(value))),
		'Укажите неотрицательное целое число.',
	)

export const vacancyFormSchema = z
	.object({
		title: z.string().trim().min(1, 'Укажите название вакансии.').max(200),
		description: z
			.string()
			.trim()
			.min(1, 'Добавьте описание вакансии.')
			.max(20000, 'Максимум 20 000 символов.'),
		employmentType: employmentSchema,
		workFormat: workFormatSchema,
		locationRegion: regionSchema,
		locationCity: z.string().trim().max(200, 'Максимум 200 символов.'),
		locationAddress: z.string().trim().max(500, 'Максимум 500 символов.'),
		schedule: z.string().trim().max(300, 'Максимум 300 символов.'),
		salaryMin: salarySchema,
		salaryMax: salarySchema,
		salaryCurrency: z.string().trim().max(8, 'Максимум 8 символов.'),
		salaryGross: z
			.enum(['', 'gross', 'net'])
			.transform(value => (value === '' ? undefined : value === 'gross')),
		requirements: z.string().trim().max(10000, 'Максимум 10 000 символов.'),
		conditions: z.string().trim().max(10000, 'Максимум 10 000 символов.'),
		housingProvided: z.boolean(),
		travelProvided: z.boolean(),
		medicalInsurance: z.boolean(),
		requirementsList: z.array(
			z.object({
				text: z
					.string()
					.trim()
					.min(1, 'Укажите требование.')
					.max(1000, 'Максимум 1000 символов.'),
				isRequired: z.boolean(),
			}),
		),
		certifications: z.array(
			z.object({
				type: certificationSchema,
				name: z.string().trim().max(300, 'Максимум 300 символов.'),
				isRequired: z.boolean(),
			}),
		),
	})
	.superRefine((values, context) => {
		if (
			values.salaryMin !== '' &&
			values.salaryMax !== '' &&
			Number(values.salaryMin) > Number(values.salaryMax)
		) {
			context.addIssue({
				code: 'custom',
				message: 'Минимальная зарплата не может быть выше максимальной.',
				path: ['salaryMax'],
			})
		}
	})
