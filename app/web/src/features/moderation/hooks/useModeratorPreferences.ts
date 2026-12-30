import { authStore } from '@features/auth/store'
import { useSyncExternalStore } from 'react'

const defaults = { limit: 10, compact: false, advance: true }

export function useModeratorPreferences() {
	const id = authStore(s => s.user?.id)
	const key = 'moderation.preferences.' + id
	const raw = useSyncExternalStore(
		cb => {
			window.addEventListener('storage', cb)
			window.addEventListener('moderation-preferences', cb)
			return () => {
				window.removeEventListener('storage', cb)
				window.removeEventListener('moderation-preferences', cb)
			}
		},
		() => {
			try {
				return localStorage.getItem(key) || ''
			} catch {
				return ''
			}
		},
		() => '',
	)
	let prefs = defaults
	try {
		const p = JSON.parse(raw)
		prefs = {
			limit: [10, 20, 50].includes(p.limit) ? p.limit : defaults.limit,
			compact: p.compact === true,
			advance: p.advance !== false,
		}
	} catch {}
	return {
		prefs,
		update: (value: Partial<typeof defaults>) => {
			try {
				localStorage.setItem(key, JSON.stringify({ ...prefs, ...value }))
				window.dispatchEvent(new Event('moderation-preferences'))
			} catch {}
		},
	}
}
