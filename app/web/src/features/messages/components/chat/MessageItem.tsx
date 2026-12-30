import type { ConversationMessage } from '@/types/messages.interface'
import {
	formatFileSize,
	formatMessageDate,
	formatMessageDay,
	getSenderName,
} from '@features/messages/helpers'
import { Check, CheckCheck, Download, FileText, Reply } from 'lucide-react'
import Image from 'next/image'

interface MessageItemProps {
	message: ConversationMessage
	ownMessage: boolean
	showDate: boolean
	onReply: (message: ConversationMessage) => void
}
export function MessageItem({
	message,
	ownMessage,
	showDate,
	onReply,
}: MessageItemProps) {
	return (
		<>
			{showDate ? (
				<div className='flex justify-center py-1'>
					<time
						dateTime={message.createdAt}
						className='rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground'
					>
						{formatMessageDay(message.createdAt)}
					</time>
				</div>
			) : null}
			<div className={`flex ${ownMessage ? 'justify-end' : 'justify-start'}`}>
				<article
					id={`message-${message.id}`}
					className={`relative min-w-20 max-w-[85%] rounded-2xl px-4 pb-7 pt-3 sm:max-w-[70%] ${
						ownMessage
							? 'rounded-br-md bg-primary text-primary-foreground'
							: 'rounded-bl-md border bg-card text-card-foreground shadow-xs'
					}`}
				>
					{!ownMessage && getSenderName(message) ? (
						<p className='mb-1 text-xs font-medium opacity-75'>
							{getSenderName(message)}
						</p>
					) : null}
					<p className='whitespace-pre-wrap wrap-break-word text-sm'>
						{message.body}
					</p>
					{message.replyTo ? (
						<button
							type='button'
							className='mb-2 block w-full rounded border border-current/20 px-2 py-1 text-left text-xs opacity-75'
							onClick={() =>
								document
									.getElementById(`message-${message.replyTo?.id}`)
									?.scrollIntoView({
										behavior: 'smooth',
										block: 'center',
									})
							}
						>
							<span className='font-medium'>
								{getSenderName(message.replyTo) || 'Сообщение'}
							</span>
							<span className='mt-0.5 block truncate'>
								{message.replyTo.body}
							</span>
						</button>
					) : null}
					{message.attachments?.length ? (
						<div className='mt-2 space-y-2'>
							{message.attachments.map(attachment =>
								attachment.mimeType.startsWith('image/') ||
								/\.(png|jpe?g|webp)$/i.test(attachment.originalName) ? (
									<div key={attachment.id} className='relative w-80 max-w-full'>
										<Image
											src={attachment.fileUrl}
											alt={attachment.originalName}
											width={400}
											height={300}
											className='block h-auto w-full rounded-lg'
											loading='eager'
											unoptimized
										/>
										<a
											href={attachment.downloadUrl}
											download={attachment.originalName}
											aria-label={`Скачать ${attachment.originalName}`}
											title={`Скачать ${attachment.originalName}`}
											className='absolute bottom-2 right-2 inline-flex size-8 items-center justify-center rounded-full bg-background/95 text-foreground text-[0px] shadow-md transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
										>
											<Download className='size-3' aria-hidden='true' />
										</a>
									</div>
								) : (
									<a
										key={attachment.id}
										href={attachment.downloadUrl}
										download={attachment.originalName}
										className='flex items-center gap-2 rounded-lg border border-current/20 px-3 py-2 text-left underline-offset-2 hover:bg-black/5 hover:underline'
									>
										<FileText className='size-5 shrink-0' aria-hidden='true' />
										<div className='min-w-0'>
											<div className='block truncate text-xs font-medium'>
												{attachment.originalName}
											</div>
											<span className='block text-[10px] opacity-70'>
												{formatFileSize(attachment.sizeBytes)}
											</span>
										</div>
									</a>
								),
							)}
						</div>
					) : null}
					<button
						type='button'
						className='absolute right-2 top-2 rounded p-1 opacity-0 transition-opacity hover:bg-black/10 focus-visible:opacity-100 group-hover:opacity-100'
						aria-label='Ответить на сообщение'
						onClick={() => onReply(message)}
					>
						<Reply className='size-3.5' />
					</button>
					<div className='absolute bottom-2 right-4 flex items-center gap-1 text-[10px] opacity-70'>
						<time dateTime={message.createdAt}>
							{formatMessageDate(message.createdAt)}
						</time>
						{ownMessage ? (
							message.readAt ? (
								<CheckCheck className='w-4' />
							) : (
								<Check className='w-4' />
							)
						) : null}
					</div>
				</article>
			</div>
		</>
	)
}
