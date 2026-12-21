import { AuthGuard } from '@/features/auth/components/auth-guard'
import { FavoriteVacanciesPage } from '@/features/candidate/components/vacancy-personal-lists'
export default function CandidateFavoritesRoute() { return <AuthGuard requiredRole='CANDIDATE'><FavoriteVacanciesPage /></AuthGuard> }
