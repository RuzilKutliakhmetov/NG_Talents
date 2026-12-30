export const COMPANY_ID_EVENT = 'ng-talents:company-id'

export function employerStorageKey(userId: string) {
	return `ng-talents:employer-id:${userId}`
}

function notifyCompanyIdChange() {
	window.dispatchEvent(new Event(COMPANY_ID_EVENT))
}

export function saveEmployerId(userId: string, employerId: string) {
	window.localStorage.setItem(employerStorageKey(userId), employerId)
	notifyCompanyIdChange()
}

export function clearEmployerId(userId: string) {
	window.localStorage.removeItem(employerStorageKey(userId))
	notifyCompanyIdChange()
}
