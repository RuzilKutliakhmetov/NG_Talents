import type { RegisterFormValues } from '@/types/auth.interface'
import type { UseFormRegister } from 'react-hook-form'

export function AccountRoleSelector({
	register,
	disabled,
}: {
	register: UseFormRegister<RegisterFormValues>
	disabled: boolean
}) {
	return (
		<fieldset disabled={disabled}>
			<legend className='mb-2 text-sm font-medium'>Тип аккаунта</legend>
			<div className='grid gap-2 sm:grid-cols-2'>
				<label className='flex cursor-pointer items-center gap-3 rounded-xl border p-3 has-checked:border-primary has-checked:bg-secondary has-checked:text-primary'>
					<input
						type='radio'
						value='CANDIDATE'
						className='size-4 accent-primary'
						{...register('role')}
					/>
					<span className='text-sm font-semibold'>
						Кандидат
						<span className='block text-xs font-normal'>Ищу работу</span>
					</span>
				</label>
				<label className='flex cursor-pointer items-center gap-3 rounded-xl border p-3 has-checked:border-blue-700 has-checked:bg-blue-50 has-checked:text-blue-800'>
					<input
						type='radio'
						value='EMPLOYER'
						className='size-4 accent-blue-700'
						{...register('role')}
					/>
					<span className='text-sm font-semibold'>
						Работодатель
						<span className='block text-xs font-normal'>Ищу сотрудников</span>
					</span>
				</label>
			</div>
		</fieldset>
	)
}
