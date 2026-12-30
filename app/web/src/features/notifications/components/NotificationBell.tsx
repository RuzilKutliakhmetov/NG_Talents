'use client'

import { normalizeApiError } from '@/api/api-error'
import { Button } from '@/components/ui/Button'
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from '@/components/ui/Sheet'
import {
	useNotificationActions,
	useNotificationUnreadCount,
	useNotifications,
} from '@features/notifications/hooks'
import { Bell, CheckCheck, Settings2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { NotificationList } from './NotificationList'

export function NotificationBell() {
	const router = useRouter()
	const [open, setOpen] = useState(false)
	const listQuery = useNotifications({ page: 1, limit: 6, unreadOnly: false })
	const countQuery = useNotificationUnreadCount()
	const { listProps, markAllAsRead, isMarkingAll } = useNotificationActions({
		onNavigate: () => setOpen(false),
	})
	const count = countQuery.data ?? 0

	return (
		<Sheet open={open} onOpenChange={setOpen}>
			<SheetTrigger
				render={
					<Button
						type='button'
						variant='ghost'
						size='icon'
						aria-label={
							count > 0 ? `Уведомления, непрочитанных: ${count}` : 'Уведомления'
						}
						className='relative'
					/>
				}
			>
				<Bell aria-hidden='true' />
				{count > 0 ? (
					<span className='absolute -top-1 -right-1 min-w-5 rounded-full bg-destructive px-1 text-center text-[10px] leading-5 text-destructive-foreground'>
						{count > 99 ? '99+' : count}
					</span>
				) : null}
			</SheetTrigger>
			<SheetContent className='w-full sm:max-w-md'>
				<SheetHeader className='border-b'>
					<SheetTitle>Уведомления</SheetTitle>
					<SheetDescription>
						Новые события по откликам, вакансиям и сообщениям.
					</SheetDescription>
				</SheetHeader>
				<div className='flex min-h-0 flex-1 flex-col overflow-y-auto'>
					<div className='flex items-center justify-between gap-2 px-4 py-3'>
						<span className='text-sm text-muted-foreground'>
							Непрочитанных: {count}
						</span>
						<Button
							type='button'
							variant='ghost'
							size='sm'
							disabled={count === 0 || isMarkingAll}
							onClick={() => void markAllAsRead()}
						>
							<CheckCheck aria-hidden='true' />
							Прочитать все
						</Button>
					</div>
					{countQuery.isError ? (
						<p role='alert' className='px-4 pb-3 text-xs text-destructive'>
							Не удалось обновить счётчик уведомлений.
						</p>
					) : null}
					{listQuery.isPending ? (
						<p className='px-4 py-8 text-center text-sm text-muted-foreground'>
							Загружаем уведомления…
						</p>
					) : listQuery.isError ? (
						<div className='px-4 py-8 text-center'>
							<p className='text-sm text-destructive'>
								{normalizeApiError(listQuery.error).message}
							</p>
							<Button
								type='button'
								variant='outline'
								size='sm'
								className='mt-3'
								onClick={() => void listQuery.refetch()}
							>
								Повторить
							</Button>
						</div>
					) : (
						<NotificationList
							compact
							items={listQuery.data.items}
							{...listProps}
						/>
					)}
				</div>
				<div className='flex gap-2 border-t p-4'>
					<Button
						type='button'
						variant='outline'
						className='flex-1'
						onClick={() => {
							setOpen(false)
							router.push('/notifications')
						}}
					>
						Все уведомления
					</Button>
					<Button
						type='button'
						variant='ghost'
						size='icon'
						aria-label='Настройки уведомлений'
						title='Настройки уведомлений'
						onClick={() => {
							setOpen(false)
							router.push('/notifications/preferences')
						}}
					>
						<Settings2 aria-hidden='true' />
					</Button>
				</div>
			</SheetContent>
		</Sheet>
	)
}
