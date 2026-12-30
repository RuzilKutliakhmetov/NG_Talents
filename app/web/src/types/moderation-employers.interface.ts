export interface Employer {
	id: string
	legalName: string
	shortName?: string | null
	visible: number
	inn: string
	verificationStatus: string
	active: number
	previouslyRejected: number
	verifiedAt: string | null
	address: string | null
	website: string | null
	description: string | null
	email: string | null
	phone: string | null
}
