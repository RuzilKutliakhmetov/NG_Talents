import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import {
	type CandidateProfileLanguage,
	type LanguageLevel,
} from '@/types/candidate.interface'
import { profileItemActions } from '@features/candidate/helpers'
import { type Dispatch, type SetStateAction } from 'react'

export function LanguageSection({
	items,
	setItems,
}: {
	items: CandidateProfileLanguage[]
	setItems: Dispatch<SetStateAction<CandidateProfileLanguage[]>>
}) {
	const { update, remove } = profileItemActions(setItems)
	return (
		<Card>
			<CardHeader className='flex-row items-center justify-between'>
				<CardTitle>Иностранные языки</CardTitle>
				<Button
					type='button'
					variant='outline'
					size='sm'
					onClick={() =>
						setItems(current => [
							...current,
							{
								id: crypto.randomUUID(),
								name: '',
								level: 'B1',
								sortOrder: current.length,
							},
						])
					}
				>
					Добавить
				</Button>
			</CardHeader>
			<CardContent className='space-y-3'>
				{items.map((item, index) => (
					<div
						key={item.id}
						className='grid gap-2 rounded-md border p-3 sm:grid-cols-[1fr_12rem_auto]'
					>
						<Input
							value={item.name}
							maxLength={100}
							aria-label='Язык'
							placeholder='Язык'
							onChange={event =>
								update(index, { name: event.currentTarget.value })
							}
						/>
						<select
							className='h-9 rounded-md border border-input bg-background px-3 text-sm'
							value={item.level}
							onChange={event =>
								update(index, {
									level: event.currentTarget.value as LanguageLevel,
								})
							}
						>
							{['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'NATIVE'].map(level => (
								<option key={level} value={level}>
									{level}
								</option>
							))}
						</select>
						<Button
							type='button'
							variant='destructive'
							size='sm'
							onClick={() => remove(index)}
						>
							Удалить
						</Button>
					</div>
				))}
				{items.length === 0 ? (
					<p className='text-sm text-muted-foreground'>
						Иностранные языки не добавлены.
					</p>
				) : null}
			</CardContent>
		</Card>
	)
}
