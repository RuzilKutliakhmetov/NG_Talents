import { AuthGuard } from '@/features/auth/components/auth-guard'
import { VacancyHistoryPage } from '@/features/candidate/components/vacancy-personal-lists'
export default function CandidateHistoryRoute() { return <AuthGuard requiredRole='CANDIDATE'><VacancyHistoryPage /></AuthGuard> }
