'use client'

import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/Card'
import { useGuestRedirect } from '@features/auth/hooks'
import Link from 'next/link'
import type { ReactNode } from 'react'

interface AuthShellProps {
	title: string
	description: string
	children: ReactNode
}

export function AuthShell({ title, description, children }: AuthShellProps) {
	const status = useGuestRedirect()
	if (status === 'loading')
		return (
			<main className='flex min-h-screen items-center justify-center text-muted-foreground'>
				Проверка сессии...
			</main>
		)
	if (status === 'authenticated') return null

	return (
		<main
			data-workspace='candidate'
			className='grid flex-1 bg-canvas lg:grid-cols-2'
		>
			<section className='flex flex-col justify-between gap-6 bg-linear-to-br from-[#092c24] to-[#095e43] p-6 text-white sm:p-10 lg:p-16'>
				<Link
					href='/'
					className='flex w-fit items-center gap-3 text-2xl font-bold'
				>
					<span aria-hidden className='rounded-xl bg-primary p-2 text-base'>
						NG
					</span>
					NG Talents
				</Link>
				<div className='hidden max-w-xl lg:block'>
					<p className='text-sm font-bold tracking-wider text-emerald-200 uppercase'>
						Для карьеры и найма
					</p>
					<p className='mt-5 text-6xl font-bold tracking-tight'>
						Работа, в которой есть будущее
					</p>
				</div>
				<Link href='/vacancies' className='w-fit text-sm hover:underline'>
					Смотреть вакансии →
				</Link>
			</section>
			<div className='flex items-center justify-center px-4 py-8'>
				<Card className='w-full max-w-lg rounded-2xl border py-8 shadow-none'>
					<CardHeader className='space-y-2'>
						<CardTitle className='text-3xl font-bold tracking-tight'>
							{title}
						</CardTitle>
						<CardDescription>{description}</CardDescription>
					</CardHeader>
					<CardContent>{children}</CardContent>
				</Card>
			</div>
		</main>
	)
}
