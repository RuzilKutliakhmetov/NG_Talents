import { z } from 'zod'
import { loginSchema } from './loginSchema'

export const registerSchema = loginSchema
	.extend({
		role: z.enum(['CANDIDATE', 'EMPLOYER']),
		firstName: z.string().trim().min(1, 'Введите имя.'),
		lastName: z.string().trim().min(1, 'Введите фамилию.'),
		middleName: z.string().trim().optional(),
		phone: z.string().trim().optional().or(z.literal('')),
		password: z.string().min(8, 'Пароль должен содержать минимум 8 символов.'),
		confirmPassword: z.string().min(1, 'Подтвердите пароль.'),
	})
	.refine(data => data.password === data.confirmPassword, {
		message: 'Пароли не совпадают.',
		path: ['confirmPassword'],
	})
