import { normalizeApiError } from '@/api/api-error'
import { Button } from '@/components/ui/Button'
import { useRealtimeSocket } from '@/lib/RealtimeProvider'
import type {
	ConversationDetail,
	ConversationMessage,
	SendMessageInput,
} from '@/types/messages.interface'
import { formatFileSize, getSenderName } from '@features/messages/helpers'
import {
	useCurrentUserId,
	useMessageTemplates,
	useSendMessage,
} from '@features/messages/hooks'
import { cn } from 'cn'
import { FileText, Paperclip, Send } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { MessageTemplateMenu } from './MessageTemplateMenu'

function resizeMessageDraft(textarea: HTMLTextAreaElement): void {
	textarea.style.height = 'auto'
	const maxHeight = Number.parseFloat(getComputedStyle(textarea).maxHeight)
	const nextHeight = Math.min(textarea.scrollHeight, maxHeight)
	textarea.style.height = `${nextHeight}px`
	textarea.style.overflowY =
		textarea.scrollHeight > maxHeight ? 'auto' : 'hidden'
}

interface MessageComposerProps {
	conversationId: string
	detail: ConversationDetail | undefined
	showTemplates: boolean
	replyTo: ConversationMessage | null
	onClearReply: () => void
}

export function MessageComposer({
	conversationId,
	detail,
	showTemplates,
	replyTo,
	onClearReply,
}: MessageComposerProps) {
	const currentUserId = useCurrentUserId()
	const [attachments, setAttachments] = useState<File[]>([])
	const [templatesOpen, setTemplatesOpen] = useState(false)
	const attachmentInputRef = useRef<HTMLInputElement>(null)
	const draftTextareaRef = useRef<HTMLTextAreaElement>(null)
	const [retry, setRetry] = useState<{
		input: SendMessageInput
		files: File[]
	} | null>(null)
	const retryRequest =
		retry &&
		retry.files === attachments &&
		retry.input.replyToId === replyTo?.id
			? retry.input
			: null
	const sendMessage = useSendMessage(conversationId)
	const realtimeSocket = useRealtimeSocket()
	const templatesQuery = useMessageTemplates(showTemplates)
	const draftStorageKey = currentUserId
		? `ng-talents:messages:draft:${currentUserId}:${conversationId}`
		: null
	const [draft, setDraft] = useState(() => {
		try {
			return draftStorageKey
				? (window.localStorage.getItem(draftStorageKey) ?? '')
				: ''
		} catch {
			return ''
		}
	})
	useEffect(() => {
		if (!draftStorageKey) return
		try {
			if (draft.trim()) {
				window.localStorage.setItem(draftStorageKey, draft)
			} else {
				window.localStorage.removeItem(draftStorageKey)
			}
		} catch {
			// Draft persistence is optional when browser storage is unavailable.
		}
	}, [draft, draftStorageKey])
	useEffect(() => {
		if (!realtimeSocket || !detail) return
		const isTyping = Boolean(draft.trim())
		realtimeSocket.emit('messages:typing', { conversationId, isTyping })
		if (!isTyping) return
		const timer = window.setTimeout(() => {
			realtimeSocket.emit('messages:typing', {
				conversationId,
				isTyping: false,
			})
		}, 3000)
		return () => window.clearTimeout(timer)
	}, [conversationId, draft, realtimeSocket, detail])
	useLayoutEffect(() => {
		if (draftTextareaRef.current) {
			resizeMessageDraft(draftTextareaRef.current)
		}
	}, [draft])

	useEffect(() => {
		const resizeOnWindowChange = () => {
			if (draftTextareaRef.current) {
				resizeMessageDraft(draftTextareaRef.current)
			}
		}
		window.addEventListener('resize', resizeOnWindowChange)
		return () => window.removeEventListener('resize', resizeOnWindowChange)
	}, [])
	const handleSend = async () => {
		const body = draft.trim()
		if (!body || sendMessage.isPending) return

		const request =
			retryRequest?.body === body
				? retryRequest
				: {
						body,
						clientMessageId: crypto.randomUUID(),
						...(replyTo ? { replyToId: replyTo.id } : {}),
					}
		setRetry({ input: request, files: attachments })
		try {
			await sendMessage.mutateAsync({ input: request, files: attachments })
			setDraft('')
			onClearReply()
			setAttachments([])
			setRetry(null)
		} catch (error) {
			toast.error(normalizeApiError(error).message)
		}
	}
	return (
		<form
			className={cn(
				'relative shrink-0 border-t sm:p-4',
				showTemplates ? 'p-1!' : 'p-3',
			)}
			onSubmit={event => {
				event.preventDefault()
				void handleSend()
			}}
		>
			{showTemplates && templatesOpen ? (
				<MessageTemplateMenu
					draft={draft}
					templatesQuery={templatesQuery}
					onClose={() => setTemplatesOpen(false)}
					onSelect={body => {
						setDraft(
							body.replaceAll('{{vacancyTitle}}', detail?.vacancyTitle ?? ''),
						)
						setTemplatesOpen(false)
						draftTextareaRef.current?.focus()
					}}
				/>
			) : null}
			{attachments.length > 0 ? (
				<div className='mb-2 flex flex-wrap gap-2 text-xs'>
					{attachments.map(file => (
						<span
							key={`${file.name}-${file.size}-${file.lastModified}`}
							className='flex max-w-full items-center gap-1 rounded border px-2 py-1'
						>
							<span className='max-w-48 truncate'>{file.name}</span>
							<span className='text-muted-foreground'>
								{formatFileSize(file.size)}
							</span>
							<button
								type='button'
								className='ml-1 rounded p-0.5 hover:bg-muted'
								aria-label={`Удалить файл ${file.name}`}
								onClick={() =>
									setAttachments(current =>
										current.filter(item => item !== file),
									)
								}
							>
								×
							</button>
						</span>
					))}
				</div>
			) : null}
			{replyTo ? (
				<div className='mb-2 flex items-center justify-between rounded-md border bg-muted/50 px-3 py-2 text-xs'>
					<span className='min-w-0 truncate'>
						Ответ на: {getSenderName(replyTo) || 'сообщение'} — {replyTo.body}
					</span>
					<Button
						type='button'
						variant='ghost'
						size='icon-sm'
						onClick={() => onClearReply()}
						aria-label='Отменить ответ'
					>
						×
					</Button>
				</div>
			) : null}
			<div className='flex items-center gap-2'>
				<input
					ref={attachmentInputRef}
					type='file'
					multiple
					accept='.pdf,.docx,image/jpeg,image/png,image/webp'
					className='hidden'
					onChange={event => {
						const selected = Array.from(event.target.files ?? [])
						setAttachments(current => {
							const files = new Map<string, File>()
							for (const file of [...current, ...selected]) {
								const key = JSON.stringify([
									file.name,
									file.size,
									file.lastModified,
								])
								if (!files.has(key)) files.set(key, file)
								if (files.size === 5) break
							}
							return Array.from(files.values())
						})
						event.currentTarget.value = ''
					}}
				/>
				<div className='flex flex-col gap-0.5'>
					<Button
						type='button'
						variant='ghost'
						size='icon'
						aria-label='Прикрепить файл'
						onClick={() => attachmentInputRef.current?.click()}
						disabled={sendMessage.isPending || !detail}
					>
						<Paperclip aria-hidden='true' />
					</Button>
					{showTemplates ? (
						<Button
							type='button'
							variant='ghost'
							size='icon'
							aria-label='Шаблоны сообщений'
							title='Шаблоны сообщений'
							aria-expanded={templatesOpen}
							onClick={() => setTemplatesOpen(value => !value)}
						>
							<FileText aria-hidden='true' />
						</Button>
					) : null}
				</div>
				<label className='sr-only' htmlFor='message-draft'>
					Текст сообщения
				</label>
				<textarea
					ref={draftTextareaRef}
					id='message-draft'
					className='min-h-11 max-h-36 min-w-0 flex-1 resize-none rounded-xl border bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50'
					placeholder='Напишите сообщение…'
					maxLength={5000}
					rows={1}
					value={draft}
					disabled={sendMessage.isPending || !detail}
					onChange={event => setDraft(event.currentTarget.value)}
					onKeyDown={event => {
						if (event.key === 'Enter' && !event.shiftKey) {
							event.preventDefault()
							void handleSend()
						}
					}}
				/>
				<Button
					type='submit'
					aria-label={
						retryRequest?.body === draft.trim()
							? 'Повторить отправку сообщения'
							: 'Отправить сообщение'
					}
					disabled={!draft.trim() || sendMessage.isPending || !detail}
				>
					<Send aria-hidden='true' />
					{showTemplates && <div>Отправить</div>}
				</Button>
			</div>
		</form>
	)
}
