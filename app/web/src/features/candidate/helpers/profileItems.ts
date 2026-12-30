import { type Dispatch, type SetStateAction } from 'react'

export function profileItemActions<T>(setItems: Dispatch<SetStateAction<T[]>>) {
	return {
		update(index: number, patch: Partial<T>) {
			setItems(items =>
				items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
			)
		},
		remove(index: number) {
			setItems(items => items.filter((_, i) => i !== index))
		},
	}
}
