import type { IdRouteProps } from "@/types/routes.interface";
import { ModerationEmployerDetailsPage } from '@features/moderation/pages'

export default async function Page({ params }: IdRouteProps) {
	const { id } = await params

	return <ModerationEmployerDetailsPage id={id} />
}
