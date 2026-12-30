import { Avatar, AvatarFallback } from '@/components/ui/Avatar'

export function CompanyAvatar({ name }: { name: string }) {
	return (
		<Avatar className='size-9 bg-violet-100 text-violet-700' aria-hidden>
			<AvatarFallback className='bg-violet-100 text-sm font-semibold text-violet-700'>
				{name
					.trim()
					.split(/\s+/)
					.slice(0, 2)
					.map(s => s[0])
					.join('')
					.toUpperCase()}
			</AvatarFallback>
		</Avatar>
	)
}
