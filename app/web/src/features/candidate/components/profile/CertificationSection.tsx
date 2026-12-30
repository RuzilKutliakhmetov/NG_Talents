import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import {
	type CandidateCertification,
	type CandidateCertificationType,
} from '@/types/candidate.interface'
import { profileItemActions } from '@features/candidate/helpers'
import { type Dispatch, type SetStateAction } from 'react'

export function CertificationSection({
	items,
	setItems,
}: {
	items: CandidateCertification[]
	setItems: Dispatch<SetStateAction<CandidateCertification[]>>
}) {
	const { update, remove } = profileItemActions(setItems)
	return (
		<Card>
			<CardHeader className='flex-row items-center justify-between'>
				<CardTitle>Сертификаты и курсы</CardTitle>
				<Button
					type='button'
					variant='outline'
					size='sm'
					onClick={() =>
						setItems(current => [
							...current,
							{
								id: crypto.randomUUID(),
								type: 'COURSE',
								name: '',
								number: null,
								issuedAt: null,
								expiresAt: null,
								issuer: null,
							},
						])
					}
				>
					Добавить
				</Button>
			</CardHeader>
			<CardContent className='space-y-4'>
				{items.map((item, index) => (
					<div key={item.id} className='grid gap-3 rounded-lg border p-4'>
						<div className='grid gap-3 sm:grid-cols-2'>
							<select
								className='h-9 rounded-md border border-input bg-background px-3 text-sm'
								value={item.type}
								onChange={event =>
									update(index, {
										type: event.currentTarget
											.value as CandidateCertificationType,
									})
								}
							>
								<option value='COURSE'>Курс</option>
								<option value='OTHER'>Сертификат</option>
								<option value='A1'>A1</option>
								<option value='B1_1'>B1.1</option>
								<option value='ELECTRICAL_SAFETY'>Электробезопасность</option>
								<option value='NAKS'>НАКС</option>
							</select>
							<Input
								value={item.name}
								maxLength={300}
								aria-label='Название'
								placeholder='Название'
								onChange={event =>
									update(index, { name: event.currentTarget.value })
								}
							/>
							<Input
								value={item.issuer ?? ''}
								maxLength={300}
								aria-label='Организация'
								placeholder='Организация'
								onChange={event =>
									update(index, { issuer: event.currentTarget.value || null })
								}
							/>
							<Input
								value={item.number ?? ''}
								maxLength={100}
								aria-label='Номер сертификата'
								placeholder='Номер сертификата'
								onChange={event =>
									update(index, { number: event.currentTarget.value || null })
								}
							/>
							<Input
								type='date'
								aria-label='Дата выдачи'
								value={item.issuedAt?.slice(0, 10) ?? ''}
								onChange={event =>
									update(index, { issuedAt: event.currentTarget.value || null })
								}
							/>
							<Input
								type='date'
								aria-label='Срок действия до'
								value={item.expiresAt?.slice(0, 10) ?? ''}
								onChange={event =>
									update(index, {
										expiresAt: event.currentTarget.value || null,
									})
								}
							/>
						</div>
						<div className='flex justify-end'>
							<Button
								type='button'
								variant='destructive'
								size='sm'
								onClick={() => remove(index)}
							>
								Удалить
							</Button>
						</div>
					</div>
				))}
				{items.length === 0 ? (
					<p className='text-sm text-muted-foreground'>
						Сертификаты и курсы не добавлены.
					</p>
				) : null}
			</CardContent>
		</Card>
	)
}
