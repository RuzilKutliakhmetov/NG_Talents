'use client'

import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarHeader,
	SidebarInset,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarProvider,
	SidebarRail,
	SidebarTrigger,
} from '@/components/ui/sidebar'
import { logout } from '@/features/auth/api'
import { authStore } from '@/features/auth/store'
import { apiClient } from '@/lib/api/client'
import { useQuery } from '@tanstack/react-query'
import {
	Building2,
	History,
	Inbox,
	LayoutDashboard,
	LogOut,
	Settings,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createContext, useContext, type ReactNode } from 'react'
import { toast } from 'sonner'
import { useModeratorPreferences } from './moderator-workspace-preferences'

const Workspace = createContext(false)
export const useModeratorWorkspace = () => useContext(Workspace)
const items = [
	[LayoutDashboard, 'Обзор', '/moderator'],
	[Inbox, 'Модерация вакансий', '/moderator/inbox'],
	[Building2, 'Работодатели', '/moderator/employers'],
	[History, 'История действий', '/moderator/audit'],
	[Settings, 'Настройки', '/moderator/settings'],
] as const

export function ModeratorWorkspace({
	children,
}: {
	children: ReactNode
}) {
	const user = authStore(s => s.user)
	const flags = useQuery({
		queryKey: ['moderation', 'capabilities', user?.id],
		enabled: !!user,
		queryFn: async () =>
			(await apiClient.get('/moderation/vacancies/capabilities')).data,
		retry: false,
	})
	const { prefs } = useModeratorPreferences()
	const path = usePathname(),
		router = useRouter()
	if (!user || flags.isPending) return <p className='p-6'>Загрузка кабинета…</p>
	if (flags.isError && !flags.data)
		return (
			<div className='p-6'>
				Кабинет временно недоступен.{' '}
				<Button onClick={() => flags.refetch()}>Повторить</Button>
			</div>
		)
	const active = (url: string) =>
		path === url || (url !== '/moderator' && path.startsWith(url + '/'))
	return (
		<Workspace.Provider value>
			<SidebarProvider defaultOpen={!prefs.compact}>
				<Sidebar collapsible='icon'>
					<SidebarHeader>
						<SidebarMenu>
							<SidebarMenuItem>
								<div
									className='flex h-12 w-full items-center gap-1.5 overflow-hidden rounded-md p-2 text-base font-bold tracking-tight group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:p-0'
								>
									<span
										aria-hidden='true'
										className='grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-sm text-primary-foreground'
									>
										NG
									</span>
									<div className='flex min-w-0 items-center gap-1.5 whitespace-nowrap group-data-[collapsible=icon]:hidden'>
										<span className='shrink-0 text-xl'>NG Talents</span>
										<span className='shrink-0 rounded bg-secondary px-1.5 py-1 text-xs font-medium tracking-normal text-secondary-foreground'>
											Модерация
										</span>
									</div>
								</div>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarHeader>
					<SidebarContent>
						<SidebarGroup>
							<SidebarMenu>
								{items.map(([Icon, label, url]) => (
									<SidebarMenuItem key={url}>
										<SidebarMenuButton
											render={<Link href={url} />}
											isActive={active(url)}
											tooltip={label}
										>
											<Icon />
											<span>{label}</span>
										</SidebarMenuButton>
									</SidebarMenuItem>
								))}
							</SidebarMenu>
						</SidebarGroup>
					</SidebarContent>
					<SidebarFooter>
						<SidebarMenu>
							<SidebarMenuItem>
								<SidebarMenuButton
									render={
										<button
											onClick={async () => {
												try {
													await logout()
													router.replace('/login')
												} catch {
													toast.error('Не удалось выйти')
												}
											}}
										/>
									}
									tooltip='Выйти'
								>
									<LogOut />
									<span>Выйти</span>
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarFooter>
					<SidebarRail />
				</Sidebar>
				<SidebarInset>
					<header className='flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12'>
						<div className='flex items-center gap-2 px-4'>
							<SidebarTrigger className='-ml-1' />
							<Separator
								orientation='vertical'
								className='mr-2 data-vertical:h-4 data-vertical:self-auto'
							/>
							<Breadcrumb>
								<BreadcrumbList>
									<BreadcrumbItem className='hidden md:block'>
										<BreadcrumbLink render={<Link href='/moderator' />}>
											Модерация
										</BreadcrumbLink>
									</BreadcrumbItem>
									<BreadcrumbSeparator className='hidden md:block' />
									<BreadcrumbItem>
										<BreadcrumbPage>
											{items.find(([, , url]) => active(url))?.[1] ??
												'Вакансия'}
										</BreadcrumbPage>
									</BreadcrumbItem>
								</BreadcrumbList>
							</Breadcrumb>
						</div>
					</header>
					<div className='flex flex-1 flex-col gap-4 p-4 pt-0'>{children}</div>
				</SidebarInset>
			</SidebarProvider>
		</Workspace.Provider>
	)
}
