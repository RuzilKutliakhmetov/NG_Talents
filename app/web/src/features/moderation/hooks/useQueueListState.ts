import { useSearchParams } from 'next/navigation'
import { useModeratorPreferences } from './useModeratorPreferences'
import { root } from '@features/moderation/helpers'

export function useQueueListState() {
	const search = useSearchParams()
	const { prefs } = useModeratorPreferences()
	const params = new URLSearchParams({
		limit: String(prefs.limit),
		scope: search.get('scope') === 'queue' ? 'queue' : 'all',
	})
	for (const k of [
		'search',
		'group',
		'status',
		'locationRegion',
		'employmentType',
		'from',
		'to',
		'direction',
		'employerId',
		'page',
		'limit',
	]) {
		const value = search.get(k)
		if (value) params.set(k, value)
	}
	function href(change: Record<string, string> = {}, id?: string) {
		const next = new URLSearchParams(params)
		for (const [k, v] of Object.entries(change)) {
			if (v) next.set(k, v)
			else next.delete(k)
		}
		return root + (id ? '/' + encodeURIComponent(id) : '') + '?' + next
	}
	return {
		params,
		href,
		focus: search.get('focus'),
		complete: search.has('complete'),
		linked: search.has('scope'),
	}
}
