import { AuthShell, RegisterForm } from '@features/auth/components'

export function RegisterPage() {
	return (
		<AuthShell
			title='Регистрация'
			description='Создайте аккаунт для кандидата или работодателя.'
		>
			<RegisterForm />
		</AuthShell>
	)
}
