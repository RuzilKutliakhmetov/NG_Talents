import { normalizeApiError } from '@/api/api-error'
import { authService } from '@/api/services/auth.service'
import type { RegisterFormValues } from '@/types/auth.interface'
import { authRoute } from '@features/auth/helpers'
import { registerSchema } from '@features/auth/schemas'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

export function useRegisterForm() {
	const router = useRouter()
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<RegisterFormValues>({
		resolver: zodResolver(registerSchema),
		defaultValues: {
			role: 'CANDIDATE',
			firstName: '',
			lastName: '',
			middleName: '',
			email: '',
			phone: '',
			password: '',
			confirmPassword: '',
		},
	})

	const onSubmit = async (values: RegisterFormValues) => {
		try {
			await authService.register({
				role: values.role,
				email: values.email,
				password: values.password,
				firstName: values.firstName,
				lastName: values.lastName,
				middleName: values.middleName || undefined,
				phone: values.phone || undefined,
			})
			toast.success('Аккаунт создан. Теперь можно войти в систему.')
			router.push(
				values.role === 'CANDIDATE'
					? authRoute('/login', window.location.search)
					: '/login',
			)
		} catch (error) {
			const apiError = normalizeApiError(error)
			toast.error(apiError.message || 'Не удалось создать аккаунт.')
		}
	}

	function goToLogin() {
		router.push(authRoute('/login', window.location.search))
	}
	return {
		register,
		errors,
		isSubmitting,
		submit: handleSubmit(onSubmit),
		goToLogin,
	}
}
