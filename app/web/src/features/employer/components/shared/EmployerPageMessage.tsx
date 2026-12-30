import { Card } from '@/components/ui/Card'
import { EmployerPageContainer } from './EmployerPageContainer'

export function EmployerPageMessage({ message }: { message: string }) {
	return (
		<EmployerPageContainer title='Кабинет'>
			<Card className='p-6 text-sm text-muted-foreground'>{message}</Card>
		</EmployerPageContainer>
	)
}
