'use client'

import { normalizeApiError } from '@/api/api-error'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import {
	type CompanyFormValues,
	type EmployerCompany,
} from '@/types/employer.interface'
import { FormField } from '@features/employer/components/shared'
import { saveEmployerId } from '@features/employer/helpers'
import {
	useCreateEmployerCompany,
	useUnsavedChanges,
	useUpdateEmployerCompany,
} from '@features/employer/hooks'
import { companySchema } from '@features/employer/schemas'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

function formValues(company?: EmployerCompany): CompanyFormValues {
	return {
		inn: company?.inn ?? '',
		legalName: company?.legalName ?? '',
		shortName: company?.shortName ?? '',
		description: company?.description ?? '',
		website: company?.website ?? '',
		email: company?.email ?? '',
		phone: company?.phone ?? '',
		address: company?.address ?? '',
	}
}

interface EmployerCompanyFormProps {
	userId: string
	company?: EmployerCompany
}

export function EmployerCompanyForm({
	userId,
	company,
}: EmployerCompanyFormProps) {
	const createMutation = useCreateEmployerCompany()
	const updateMutation = useUpdateEmployerCompany(company?.id ?? '')
	const mutation = company ? updateMutation : createMutation
	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isDirty, isSubmitting },
	} = useForm<CompanyFormValues>({
		resolver: zodResolver(companySchema),
		defaultValues: formValues(company),
	})
	useUnsavedChanges(isDirty)

	const onSubmit = async (values: CompanyFormValues) => {
		const optionalFields = {
			shortName: values.shortName || undefined,
			description: values.description || undefined,
			website: values.website || undefined,
			email: values.email || undefined,
			phone: values.phone || undefined,
			address: values.address || undefined,
		}
		try {
			if (company) {
				const updated = await updateMutation.mutateAsync({
					legalName: values.legalName,
					...optionalFields,
				})
				reset(formValues(updated))
				toast.success('Профиль компании обновлён.')
			} else {
				const created = await createMutation.mutateAsync({
					inn: values.inn,
					legalName: values.legalName,
					...optionalFields,
				})
				saveEmployerId(userId, created.id)
				reset(formValues(created))
				toast.success('Компания создана.')
			}
		} catch (error) {
			toast.error(normalizeApiError(error).message)
		}
	}

	const pending = mutation.isPending || isSubmitting

	return (
		<form className='space-y-6' onSubmit={handleSubmit(onSubmit)}>
			<div className='grid gap-5 sm:grid-cols-2'>
				{!company ? (
					<FormField
						label='ИНН'
						error={errors.inn?.message}
						required
						hint='10 цифр для организации или 12 цифр для ИП.'
					>
						<Input
							inputMode='numeric'
							maxLength={12}
							aria-invalid={Boolean(errors.inn)}
							{...register('inn')}
						/>
					</FormField>
				) : null}
				<FormField
					label='Юридическое наименование'
					error={errors.legalName?.message}
					required
					className={!company ? '' : 'sm:col-span-2'}
				>
					<Input
						maxLength={300}
						aria-invalid={Boolean(errors.legalName)}
						{...register('legalName')}
					/>
				</FormField>
				<FormField
					label='Краткое наименование'
					error={errors.shortName?.message}
				>
					<Input
						maxLength={300}
						aria-invalid={Boolean(errors.shortName)}
						{...register('shortName')}
					/>
				</FormField>
				<FormField label='Сайт' error={errors.website?.message}>
					<Input
						type='url'
						placeholder='https://example.com'
						aria-invalid={Boolean(errors.website)}
						{...register('website')}
					/>
				</FormField>
				<FormField label='Email компании' error={errors.email?.message}>
					<Input
						type='email'
						autoComplete='email'
						aria-invalid={Boolean(errors.email)}
						{...register('email')}
					/>
				</FormField>
				<FormField label='Телефон' error={errors.phone?.message}>
					<Input
						type='tel'
						maxLength={32}
						autoComplete='tel'
						aria-invalid={Boolean(errors.phone)}
						{...register('phone')}
					/>
				</FormField>
				<FormField
					label='Адрес'
					error={errors.address?.message}
					className='sm:col-span-2'
				>
					<Input
						maxLength={500}
						aria-invalid={Boolean(errors.address)}
						{...register('address')}
					/>
				</FormField>
				<FormField
					label='Описание компании'
					error={errors.description?.message}
					className='sm:col-span-2'
				>
					<Textarea
						rows={5}
						maxLength={5000}
						aria-invalid={Boolean(errors.description)}
						{...register('description')}
					/>
				</FormField>
			</div>

			<div className='flex flex-wrap items-center gap-3 border-t pt-5'>
				<Button type='submit' disabled={pending}>
					{pending
						? 'Сохраняем...'
						: company
							? 'Сохранить изменения'
							: 'Создать компанию'}
				</Button>
				<p className='text-xs text-muted-foreground'>
					ИНН нельзя изменить после создания. Пустые необязательные поля при
					редактировании не очищают сохранённые значения.
				</p>
			</div>
		</form>
	)
}
