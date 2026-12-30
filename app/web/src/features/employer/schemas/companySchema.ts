import { z } from 'zod'

export const companySchema = z.object({
	inn: z
		.string()
		.trim()
		.regex(/^(\d{10}|\d{12})$/, 'ИНН должен содержать 10 или 12 цифр.'),
	legalName: z
		.string()
		.trim()
		.min(1, 'Укажите юридическое наименование.')
		.max(300, 'Максимум 300 символов.'),
	shortName: z.string().trim().max(300, 'Максимум 300 символов.'),
	description: z.string().trim().max(5000, 'Максимум 5000 символов.'),
	website: z
		.string()
		.trim()
		.refine(
			value =>
				value === '' ||
				z.string().url().safeParse(value).success ||
				/^https?:\/\/localhost(?::\d+)?(?:\/.*)?$/i.test(value),
			'Укажите корректный URL, например https://example.com.',
		),
	email: z
		.string()
		.trim()
		.refine(
			value => value === '' || z.string().email().safeParse(value).success,
			'Укажите корректный email.',
		),
	phone: z.string().trim().max(32, 'Максимум 32 символа.'),
	address: z.string().trim().max(500, 'Максимум 500 символов.'),
})
