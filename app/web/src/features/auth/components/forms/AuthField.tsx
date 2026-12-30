import { Input } from '@/components/ui/Input'
import { Label } from '@/components/ui/Label'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'

interface AuthFieldProps {
	registration: UseFormRegisterReturn
	label: string
	error?: string
	type?: 'text' | 'password' | 'email' | 'tel'
	placeholder: string
	autoComplete: string
}

export function AuthField({
	registration,
	label,
	error,
	type = 'text',
	placeholder,
	autoComplete,
}: AuthFieldProps) {
	const [visible, setVisible] = useState(false)
	const { name } = registration
	const password = type === 'password'
	return (
		<div className='space-y-2'>
			<Label htmlFor={name}>{label}</Label>
			<div className='relative'>
				<Input
					{...registration}
					id={name}
					type={password && visible ? 'text' : type}
					className={password ? 'pr-10' : undefined}
					autoComplete={autoComplete}
					placeholder={placeholder}
					aria-invalid={Boolean(error)}
					aria-describedby={error ? name + '-error' : undefined}
				/>
				{password && (
					<button
						type='button'
						className='absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground'
						onClick={() => setVisible(value => !value)}
						aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
						aria-controls={name}
					>
						{visible ? <EyeOff size={18} /> : <Eye size={18} />}
					</button>
				)}
			</div>
			{error && (
				<p
					id={name + '-error'}
					role='alert'
					className='text-sm text-destructive'
				>
					{error}
				</p>
			)}
		</div>
	)
}
