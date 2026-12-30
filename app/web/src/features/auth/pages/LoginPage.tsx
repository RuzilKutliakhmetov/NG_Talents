import { AuthShell, LoginForm } from '@features/auth/components'

export function LoginPage() {
	return (
		<AuthShell
			title='Вход'
			description='Введите email и пароль для доступа к вашему разделу.'
		>
			<LoginForm />
		</AuthShell>
	)
}
