import type { Field } from '@/types/moderation.interface'

export interface Snapshot {
	[field: string]: unknown
}

export interface Round {
	number: number
	submittedAt: string | null
	submittedBy: {
		firstName: string | null
		lastName: string | null
		id: string
	} | null
	employerReply: string | null
	snapshot: Snapshot | null
	issues: {
		id: string
		quote: string
		comment: string
		visibleToEmployer: boolean
		resolved: boolean | null
	}[]
}

export interface Pair {
	base: Round | null
	target: Round | null
	changedFields: string[] | null
}

export interface Version {
	number: number
	submittedAt: string
	submittedBy: { firstName: string; lastName: string } | null
}

export interface History extends Pair {
	items: Version[]
	meta: { totalPages: number }
	target: Pair['target'] &
		({
			number: number
			snapshot: Partial<Record<Field, string>> | null
		} | null)
	changedFields: string[] | null
}

export interface Position {
	position: number
	total: number
	previousId: string | null
	nextId: string | null
}
