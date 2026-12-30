'use client'

import { Button } from '@/components/ui/Button'
import { authStore } from '@features/auth/store'
import {
	useFavoriteVacancies,
	useFavoriteVacancyMutation,
} from '@features/candidate/hooks'
import { Heart } from 'lucide-react'

export function FavoriteVacancyToggle({ vacancyId }: { vacancyId: string }) {
	const role = authStore(state => state.user?.role)
	const favorites = useFavoriteVacancies(role === 'CANDIDATE')
	const mutation = useFavoriteVacancyMutation()
	if (role !== 'CANDIDATE') return null
	const favorite = (favorites.data ?? []).some(
		(item: { vacancyId: string }) => item.vacancyId === vacancyId,
	)
	return (
		<Button
			type='button'
			variant='outline'
			size='icon'
			aria-label={favorite ? 'Удалить из избранного' : 'Добавить в избранное'}
			disabled={mutation.isPending}
			onClick={() => mutation.mutate({ vacancyId, favorite: !favorite })}
		>
			<Heart
				className={favorite ? 'fill-current text-red-500' : ''}
				aria-hidden='true'
			/>
		</Button>
	)
}
