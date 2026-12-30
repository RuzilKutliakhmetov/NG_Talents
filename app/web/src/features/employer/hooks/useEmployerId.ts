import {
	COMPANY_ID_EVENT,
	employerStorageKey,
} from '@features/employer/helpers'
import { useSyncExternalStore } from 'react'

function skipSubscription() {
	return () => undefined
}

function subscribe(callback: () => void) {
	window.addEventListener(COMPANY_ID_EVENT, callback)
	window.addEventListener('storage', callback)
	return () => {
		window.removeEventListener(COMPANY_ID_EVENT, callback)
		window.removeEventListener('storage', callback)
	}
}

export function useEmployerId(userId: string | undefined) {
	const getSnapshot = () =>
		userId ? window.localStorage.getItem(employerStorageKey(userId)) : null

	return useSyncExternalStore(
		userId ? subscribe : skipSubscription,
		getSnapshot,
		() => null,
	)
}
