'use client'

import { Button, buttonVariants } from '@/components/ui/button'
import { logout } from '@/features/auth/api'
import { MessagesNavigationLink } from '@/features/messages/components/messages-navigation-link'
import { NotificationBell } from '@/features/notifications/components/notification-bell'
import { normalizeApiError } from '@/lib/api/api-error'
import { Plus } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { CompactPanel } from './compact-panel'

const links = {
	candidate: [
		['Вакансии', '/vacancies', '/candidate/favorites', '/candidate/history'],
		['Моё резюме', '/candidate/resumes'],
		[
			'Отклики',
			'/candidate/applications',
			'/candidate/invitations',
			'/candidate/calendar',
		],
	],
	employer: [
		['Обзор', '/employer'],
		['Вакансии', '/employer/vacancies'],
		['Кандидаты', '/employer/applications'],
	],
} as const

export function WorkspaceHeader({ role }: { role: keyof typeof links }) {
	const pathname = usePathname()
	const router = useRouter()
	const hiring = role === 'employer'
	const profile = hiring ? '/employer/company' : '/candidate/profile'

	async function signOut() {
		try {
			await logout()
			router.replace('/login')
		} catch (error) {
			toast.error(normalizeApiError(error).message)
		}
	}

	return (
		<header data-workspace={role} className='border-b bg-background'>
			<div className='mx-auto flex min-h-header max-w-workspace flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-6 min-[1360px]:px-0'>
				<Link
					href={hiring ? '/employer' : '/candidate'}
					className='flex items-center gap-2 text-xl font-bold tracking-tight'
				>
					<span
						aria-hidden='true'
						className='grid size-8 place-items-center rounded-lg bg-primary text-sm text-primary-foreground'
					>
						NG
					</span>
					NG Talents
					{hiring && (
						<span className='rounded bg-secondary px-2 py-1 text-xs font-medium tracking-normal text-secondary-foreground'>
							Для бизнеса
						</span>
					)}
				</Link>
				<CompactPanel menu label='Меню'>
					<nav
						aria-label='Разделы кабинета'
						className='flex w-full flex-wrap gap-x-5 text-sm font-medium lg:w-auto'
					>
						{links[role].map(([label, href, ...related]) => {
							const active = [href, ...related].some(
								path =>
									pathname === path ||
									(path !== '/employer' && pathname.startsWith(path + '/')),
							)
							return (
								<Link
									key={href}
									href={href}
									aria-current={active ? 'page' : undefined}
									className='py-2 text-muted-foreground hover:text-primary aria-[current=page]:text-primary aria-[current=page]:underline underline-offset-8'
								>
									{label}
								</Link>
							)
						})}
					</nav>
					<div className='flex flex-wrap items-center gap-1 sm:ml-auto'>
						{hiring && (
							<Link
								href='/employer/vacancies/new'
								className={buttonVariants({ size: 'sm' })}
							>
								<Plus aria-hidden='true' />
								Разместить вакансию
							</Link>
						)}
						<MessagesNavigationLink
							href={hiring ? '/employer/messages' : '/candidate/messages'}
						/>
						<NotificationBell />
						<Link
							href={profile}
							aria-current={pathname === profile ? 'page' : undefined}
							className={buttonVariants({ variant: 'secondary', size: 'sm' })}
						>
							{hiring ? 'Профиль компании' : 'Мой профиль'}
						</Link>
						<Button variant='ghost' size='sm' onClick={signOut}>
							Выйти
						</Button>
					</div>
				</CompactPanel>
			</div>
		</header>
	)
}
