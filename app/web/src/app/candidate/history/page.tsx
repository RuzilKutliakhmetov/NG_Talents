import { AuthGuard } from '@features/auth/components'
import { VacancyHistoryPage } from '@features/candidate/pages'
export default function CandidateHistoryRoute() { return <AuthGuard requiredRole='CANDIDATE'><VacancyHistoryPage /></AuthGuard> }
