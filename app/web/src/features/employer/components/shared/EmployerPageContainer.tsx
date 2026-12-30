import { buttonVariants } from '@/components/ui/Button'
import Link from 'next/link'

export function EmployerPageContainer({
	title,
	children,
}: {
	title: string
	children: React.ReactNode
}) {
	return (
		<main className='mx-auto w-full max-w-340 flex-1 px-4 py-8 sm:px-6 sm:py-10'>
			<header className='mb-7 flex flex-wrap items-end justify-between gap-4'>
				<div>
					<p className='text-xs font-bold tracking-wider text-primary uppercase'>
						Кабинет работодателя
					</p>
					<h1 className='mt-2 text-3xl font-bold tracking-tight sm:text-4xl'>
						{title}
					</h1>
				</div>
				<Link
					href='/'
					className={buttonVariants({ variant: 'ghost', size: 'sm' })}
				>
					На главную
				</Link>
			</header>
			{children}
		</main>
	)
}
