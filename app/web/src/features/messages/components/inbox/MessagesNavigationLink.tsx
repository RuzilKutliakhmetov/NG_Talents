'use client'

import { buttonVariants } from '@/components/ui/Button'
import { formatUnreadCount } from '@features/messages/helpers'
import { useMessageUnreadCount } from '@features/messages/hooks'
import { MessageSquare } from 'lucide-react'
import Link from 'next/link'

interface MessagesNavigationLinkProps {
	href: string
}

export function MessagesNavigationLink({ href }: MessagesNavigationLinkProps) {
	const { data: count = 0 } = useMessageUnreadCount()

	return (
		<Link
			href={href}
			aria-label={count > 0 ? `Сообщения, непрочитанных: ${count}` : 'Чаты'}
			className={buttonVariants({
				variant: 'ghost',
				size: 'icon',
				className: 'relative',
			})}
		>
			<MessageSquare aria-hidden='true' />

			{count > 0 ? (
				<span className='absolute -top-1 -right-1 min-w-5 rounded-full bg-destructive px-1 text-center text-[10px] leading-5 text-destructive-foreground'>
					{formatUnreadCount(count)}
				</span>
			) : null}
		</Link>
	)
}
