'use client'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useFavoriteVacancies, useFavoriteVacancyRemove, useVacancyHistory, useVacancyHistoryMutations } from '../hooks'

function VacancyRows({ items, onRemove }: { items: any[]; onRemove?: (id: string) => void }) {
 if (!items.length) return <p className='text-sm text-muted-foreground'>Пока здесь нет вакансий.</p>
 return <div className='grid gap-3'>{items.map(item => { const vacancy = item.vacancy; return <Card key={item.id} className='p-4'><div className='flex items-start justify-between gap-3'><div><Link href={`/vacancies/${vacancy.id}`} className='font-semibold hover:text-primary'>{vacancy.title}</Link><p className='mt-1 text-sm text-muted-foreground'>{vacancy.employer?.shortName || vacancy.employer?.legalName}</p></div>{onRemove ? <Button type='button' variant='ghost' size='sm' onClick={() => onRemove(vacancy.id)}>Удалить</Button> : null}</div></Card> })}</div>
}
export function FavoriteVacanciesPage() { const query = useFavoriteVacancies(); const remove = useFavoriteVacancyRemove(); return <main className='mx-auto w-full max-w-4xl flex-1 px-4 py-8'><h1 className='text-3xl font-semibold'>Избранные вакансии</h1><div className='mt-6'><VacancyRows items={query.data ?? []} onRemove={id => remove.mutate(id)} /></div></main> }
export function VacancyHistoryPage() { const query = useVacancyHistory(); const mutations = useVacancyHistoryMutations(); return <main className='mx-auto w-full max-w-4xl flex-1 px-4 py-8'><div className='flex items-center justify-between gap-3'><h1 className='text-3xl font-semibold'>История просмотров</h1>{(query.data?.length ?? 0) > 0 ? <Button type='button' variant='outline' onClick={() => mutations.clear.mutate()}>Очистить</Button> : null}</div><div className='mt-6'><VacancyRows items={query.data ?? []} onRemove={id => mutations.remove.mutate(id)} /></div></main> }
