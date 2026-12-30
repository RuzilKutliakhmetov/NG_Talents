import type { outcomes } from '@/constants/moderation.constants'
import type { groups } from '@features/moderation/helpers'

export interface Warning {
	type: string
	severity: string
	message: string
	field: string
}

export interface Entry {
	warnings?: Warning[] | null
	id: string
	title: string
	status: string
	group: keyof typeof groups
	employer: { shortName: string | null; legalName: string; inn: string }
	locationRegion: string
	locationCity: string | null
	employmentType: string
	salaryMin: number | null
	salaryMax: number | null
	currency: string
	availableActions: string[]
	round: {
		number: number
		submittedAt: string
		assignedTo: { firstName: string | null; lastName: string | null } | null
		leaseUntil: string | null
	} | null
}

export interface QueueResult {
	items: Entry[]
	counts: Record<string, number>
	meta: { page: number; total: number; totalPages: number; limit: number }
}

export type Decision = keyof typeof outcomes

export interface Command {
	path: string
	payload?: Record<string, unknown>
	patch?: boolean
	final?: boolean
}
