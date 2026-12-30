'use client'

import { Button } from '@/components/ui/Button'
import { useLoginForm } from '@features/auth/hooks'
import { AuthField } from './AuthField'

export function LoginForm() {
	const { register, errors, isSubmitting, submit, goToRegister } =
		useLoginForm()
	return (
		<form className='space-y-5' onSubmit={submit} noValidate>
			<AuthField
				registration={register('email')}
				type='email'
				label='Email'
				autoComplete='email'
				placeholder='you@example.com'
				error={errors.email?.message}
			/>
			<AuthField
				registration={register('password')}
				type='password'
				label='Пароль'
				autoComplete='current-password'
				placeholder='••••••••'
				error={errors.password?.message}
			/>
			<Button type='submit' className='w-full' disabled={isSubmitting}>
				{isSubmitting ? 'Входим...' : 'Войти'}
			</Button>

			<p className='text-center text-sm text-muted-foreground'>
				Нет аккаунта?{' '}
				<button
					type='button'
					className='font-medium text-primary'
					onClick={goToRegister}
				>
					Зарегистрироваться
				</button>
			</p>
		</form>
	)
}
