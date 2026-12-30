import { AuthGuard } from '@features/auth/components'
import { FavoriteVacanciesPage } from '@features/candidate/pages'
export default function CandidateFavoritesRoute() { return <AuthGuard requiredRole='CANDIDATE'><FavoriteVacanciesPage /></AuthGuard> }
