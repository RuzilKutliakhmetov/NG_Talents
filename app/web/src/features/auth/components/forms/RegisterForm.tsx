'use client'

import { Button } from '@/components/ui/Button'
import { useRegisterForm } from '@features/auth/hooks'
import { AccountRoleSelector } from './AccountRoleSelector'
import { AuthField } from './AuthField'

export function RegisterForm() {
	const { register, errors, isSubmitting, submit, goToLogin } =
		useRegisterForm()
	return (
		<form className='space-y-4' onSubmit={submit} noValidate>
			<AccountRoleSelector register={register} disabled={isSubmitting} />
			<div className='grid gap-4 sm:grid-cols-2'>
				<AuthField
					registration={register('firstName')}
					type='text'
					label='Имя'
					autoComplete='given-name'
					placeholder='Иван'
					error={errors.firstName?.message}
				/>
				<AuthField
					registration={register('lastName')}
					type='text'
					label='Фамилия'
					autoComplete='family-name'
					placeholder='Иванов'
					error={errors.lastName?.message}
				/>
			</div>
			<AuthField
				registration={register('middleName')}
				type='text'
				label='Отчество (необязательно)'
				autoComplete='additional-name'
				placeholder='Иванович'
				error={errors.middleName?.message}
			/>
			<AuthField
				registration={register('email')}
				type='email'
				label='Email'
				autoComplete='email'
				placeholder='you@example.com'
				error={errors.email?.message}
			/>
			<AuthField
				registration={register('phone')}
				type='tel'
				label='Телефон (необязательно)'
				autoComplete='tel'
				placeholder='+7 999 123 45 67'
				error={errors.phone?.message}
			/>
			<AuthField
				registration={register('password')}
				type='password'
				label='Пароль'
				autoComplete='new-password'
				placeholder='Минимум 8 символов'
				error={errors.password?.message}
			/>
			<AuthField
				registration={register('confirmPassword')}
				type='password'
				label='Подтвердите пароль'
				autoComplete='new-password'
				placeholder='Повторите пароль'
				error={errors.confirmPassword?.message}
			/>
			<Button type='submit' className='w-full' disabled={isSubmitting}>
				{isSubmitting ? 'Создаём аккаунт...' : 'Создать аккаунт'}
			</Button>

			<p className='text-center text-sm text-muted-foreground'>
				Уже есть аккаунт?{' '}
				<button
					type='button'
					className='font-medium text-primary'
					onClick={goToLogin}
				>
					Войти
				</button>
			</p>
		</form>
	)
}
