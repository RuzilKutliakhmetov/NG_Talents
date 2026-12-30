import type * as React from 'react'
export type ChartTheme = 'light' | 'dark'

export type TooltipNameType = number | string

export interface ChartConfig {
	[key: string]: {
		label?: React.ReactNode
		icon?: React.ComponentType
	} & (
		| { color?: string; theme?: never }
		| { color?: never; theme: Record<ChartTheme, string> }
	)
}

export interface ChartContextProps {
	config: ChartConfig
}
