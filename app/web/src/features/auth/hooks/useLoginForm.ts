import { normalizeApiError } from '@/api/api-error'
import { authService } from '@/api/services/auth.service'
import type { LoginFormValues } from '@/types/auth.interface'
import { authRoute } from '@features/auth/helpers'
import { loginSchema } from '@features/auth/schemas'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

export function useLoginForm() {
	const router = useRouter()
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<LoginFormValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: { email: '', password: '' },
	})

	const onSubmit = async (values: LoginFormValues) => {
		try {
			await authService.login(values)
			toast.success('Вход выполнен успешно.')
		} catch (error) {
			const apiError = normalizeApiError(error)
			toast.error(apiError.message || 'Не удалось выполнить вход.')
		}
	}

	function goToRegister() {
		router.push(authRoute('/register', window.location.search))
	}
	return {
		register,
		errors,
		isSubmitting,
		submit: handleSubmit(onSubmit),
		goToRegister,
	}
}
