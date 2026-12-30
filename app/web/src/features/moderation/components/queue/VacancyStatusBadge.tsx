import { Badge } from '@/components/ui/Badge'
import { type Entry } from '@/types/moderation-queue.interface'
import {
	Archive,
	CircleCheck,
	CircleX,
	Clock,
	Pause,
	Repeat2,
	Undo2,
} from 'lucide-react'

const styles = {
	FIRST: [Clock, 1, 'На проверке'],
	REPEAT: [Repeat2, 2, 'Повторная проверка'],
	REVISION: [Undo2, 3, 'На доработке'],
	PUBLISHED: [CircleCheck, 4, 'Опубликована'],
	REJECTED: [CircleX, 5, 'Отклонена'],
	UNPUBLISHED: [Archive, 6, 'Снята с публикации'],
	ARCHIVED: [Archive, 6, 'В архиве'],
	CLOSED: [Archive, 6, 'Закрыта'],
	PAUSED: [Pause, 6, 'Приостановлена'],
} as const

const statusColors: Record<number, string> = {
	1: 'border-sky-200 bg-sky-50 text-sky-800',
	2: 'border-violet-200 bg-violet-50 text-violet-800',
	3: 'border-orange-200 bg-orange-50 text-orange-900',
	4: 'border-green-200 bg-green-50 text-green-800',
	5: 'border-red-200 bg-red-50 text-red-800',
	6: 'border-slate-200 bg-slate-100 text-slate-700',
}

export function VacancyStatusBadge({ group }: { group: Entry['group'] }) {
	const [Icon, color, text] = styles[group]
	return (
		<Badge
			variant='outline'
			className={
				'h-auto gap-1 rounded-md px-2 py-1 text-xs font-semibold ' +
				statusColors[color]
			}
		>
			<Icon />
			{text}
		</Badge>
	)
}
