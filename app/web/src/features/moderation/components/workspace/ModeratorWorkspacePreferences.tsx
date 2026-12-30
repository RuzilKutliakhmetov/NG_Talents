import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/Select'
import { Switch } from '@/components/ui/Switch'
import { useModeratorPreferences } from '@features/moderation/hooks'
import Link from 'next/link'

export function ModeratorWorkspacePreferences() {
	const { prefs, update } = useModeratorPreferences()
	return (
		<Card>
			<CardContent className='gap-4 pt-4'>
				<div className='flex items-center justify-between gap-4 text-sm'>
					<span>Вакансий на странице</span>
					<Select
						value={String(prefs.limit)}
						onValueChange={value => {
							if (value) update({ limit: Number(value) })
						}}
					>
						<SelectTrigger aria-label='Вакансий на странице' className='w-24'>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{[10, 20, 50].map(n => (
								<SelectItem key={n} value={String(n)}>
									{n}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<label className='flex items-center gap-3 text-sm'>
					<Switch
						checked={prefs.compact}
						onCheckedChange={compact => update({ compact })}
					/>{' '}
					Свёрнутое меню
				</label>
				<label className='flex items-center gap-3 text-sm'>
					<Switch
						checked={prefs.advance}
						onCheckedChange={advance => update({ advance })}
					/>{' '}
					После решения переходить к следующей вакансии
				</label>
				<p className='text-sm text-muted-foreground'>
					Настройки сохраняются для вашей учётной записи в этом браузере.
				</p>
				<Button
					variant='link'
					className='h-auto w-fit p-0'
					nativeButton={false}
					render={<Link href='/notifications/preferences' />}
				>
					Настроить уведомления
				</Button>
			</CardContent>
		</Card>
	)
}
