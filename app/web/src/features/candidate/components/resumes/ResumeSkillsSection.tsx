import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { type ResumeSkill } from '@/types/candidate.interface'
import { type Dispatch, type SetStateAction } from 'react'
import { toast } from 'sonner'

export function ResumeSkillsSection({
	items,
	setItems,
	draft,
	setDraft,
}: {
	items: ResumeSkill[]
	setItems: Dispatch<SetStateAction<ResumeSkill[]>>
	draft: string
	setDraft: Dispatch<SetStateAction<string>>
}) {
	const add = () => {
		const name = draft.trim()
		if (!name) return
		if (items.some(item => item.name.toLowerCase() === name.toLowerCase())) {
			toast.error('Такой навык уже добавлен.')
			return
		}
		setItems(current => [
			...current,
			{
				id: crypto.randomUUID(),
				name,
				category: null,
				level: null,
				sortOrder: current.length,
			},
		])
		setDraft('')
	}
	return (
		<Card>
			<CardHeader>
				<CardTitle>Навыки</CardTitle>
			</CardHeader>
			<CardContent className='space-y-4'>
				<div className='flex gap-2'>
					<Input
						value={draft}
						aria-label='Название навыка'
						onKeyDown={e => {
							if (e.key === 'Enter') {
								e.preventDefault()
								add()
							}
						}}
						placeholder='Название навыка'
						onChange={event => setDraft(event.currentTarget.value)}
					/>
					<Button type='button' onClick={add}>
						Добавить
					</Button>
				</div>
				<div className='flex flex-wrap gap-2'>
					{items.map((item, index) => (
						<span
							key={item.id}
							className='flex items-center gap-2 rounded-full border px-3 py-1 text-sm'
						>
							{item.name}
							<select
								aria-label={`Уровень навыка ${item.name}`}
								className='h-7 rounded border bg-background px-1 text-xs'
								value={item.level ?? ''}
								onChange={event => {
									const level = event.currentTarget.value || null
									setItems(current =>
										current.map((entry, itemIndex) =>
											itemIndex === index
												? {
														...entry,
														level,
													}
												: entry,
										),
									)
								}}
							>
								<option value=''>Уровень</option>
								<option value='BEGINNER'>Начальный</option>
								<option value='INTERMEDIATE'>Средний</option>
								<option value='ADVANCED'>Продвинутый</option>
								<option value='EXPERT'>Эксперт</option>
							</select>
							<button
								type='button'
								aria-label={`Удалить навык ${item.name}`}
								className='text-destructive'
								onClick={() =>
									setItems(current =>
										current.filter((_, itemIndex) => itemIndex !== index),
									)
								}
							>
								×
							</button>
						</span>
					))}
				</div>
			</CardContent>
		</Card>
	)
}
