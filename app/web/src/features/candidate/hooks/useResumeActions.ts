import { normalizeApiError } from '@/api/api-error'
import { candidateService } from '@/api/services/candidate.service'
import { useState } from 'react'
import { toast } from 'sonner'
import { useArchiveResume } from './useArchiveResume'
import { useCopyResume } from './useCopyResume'
import { useDeleteResume } from './useDeleteResume'
import { useMakePrimary } from './useMakePrimary'
import { usePublishResume } from './usePublishResume'
import { useUnpublishResume } from './useUnpublishResume'

export function useResumeActions() {
	const publish = usePublishResume()
	const unpublish = useUnpublishResume()
	const primary = useMakePrimary()
	const archive = useArchiveResume()
	const copy = useCopyResume()
	const remove = useDeleteResume()
	const [pdfId, setPdfId] = useState<string | null>(null)

	const runAction = async (
		action: (id: string) => Promise<unknown>,
		id: string,
		success: string,
	) => {
		try {
			await action(id)
			toast.success(success)
		} catch (error) {
			toast.error(normalizeApiError(error).message)
		}
	}

	const exportPdf = async (id: string, title: string) => {
		setPdfId(id)
		try {
			const blob = await candidateService.downloadResumePdf(id)
			const url = URL.createObjectURL(blob)
			const link = document.createElement('a')
			link.href = url
			link.download = `${title || 'resume'}.pdf`.replace(/[\\/:*?"<>|]/g, '_')
			link.click()
			URL.revokeObjectURL(url)
			toast.success('PDF резюме скачан.')
		} catch (error) {
			toast.error(normalizeApiError(error).message)
		} finally {
			setPdfId(null)
		}
	}

	return {
		publish,
		unpublish,
		primary,
		archive,
		copy,
		remove,
		pdfId,
		exportPdf,
		runAction,
	}
}
