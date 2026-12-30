import { useEffect } from 'react'

export function useProtectDraft(dirty: boolean) {
	useEffect(() => {
		if (!dirty) return
		function unload(e: BeforeUnloadEvent) {
			e.preventDefault()
			e.returnValue = true
		}
		function leave(e: Event) {
			if (
				e.target instanceof Element &&
				e.target.closest(
					'a[href], [data-leave-review], button[aria-label="Выйти"], form[role="search"]',
				) &&
				!window.confirm('Остались несохранённые изменения. Покинуть карточку?')
			) {
				e.preventDefault()
				e.stopPropagation()
			}
		}
		function click(e: MouseEvent) {
			if (
				e.target instanceof Element &&
				!e.target.closest('form[role="search"]')
			)
				leave(e)
		}
		window.addEventListener('beforeunload', unload)
		const navigation = (window as Window & { navigation?: EventTarget })
			.navigation
		function traverse(event: Event) {
			if (
				(event as Event & { navigationType: string }).navigationType ===
					'traverse' &&
				event.cancelable &&
				!window.confirm('Остались несохранённые изменения. Покинуть карточку?')
			)
				event.preventDefault()
		}
		navigation?.addEventListener('navigate', traverse)
		document.addEventListener('click', click, true)
		document.addEventListener('submit', leave, true)
		return () => {
			window.removeEventListener('beforeunload', unload)
			navigation?.removeEventListener('navigate', traverse)
			document.removeEventListener('click', click, true)
			document.removeEventListener('submit', leave, true)
		}
	}, [dirty])
}
