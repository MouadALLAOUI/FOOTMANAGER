import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../../api/client'
import { useApi } from '../../hooks/useApi'
import { toLiveMatchCard, toTeamCard, toLeaderboardRow } from '../../lib/adapters'
import MatchRequestModal from '../../components/public/MatchRequestModal'
import MatchWizard from '../../components/public/MatchWizard'
import { usePublicActions } from '../../components/public/usePublicActions'
import MatchesHero from './hero'
import LiveMatches from './liveMatches'
import TournamentMatches from './tournamentMatches'
import OpponentTeams from './opponentTeams'
import Leaderboard from './leaderboard'
import CommunityStats from './stats'
import CreateMatchCta from './createMatchCta'
import LoadingState from './loadingState'
import SEO from '../../components/system/SEO'

export default function Matches() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [challenge, setChallenge] = useState(null)
  const [wizardOpen, setWizardOpen] = useState(false)
  const live = useApi(() => api.get('/v1/live-matches').then((r) => r.data))
  const teams = useApi(() => api.get('/v1/matches', { params: { per_page: 8 } }).then((r) => r.data))
  const board = useApi(() => api.get('/v1/leaderboard', { params: { per_page: 10 } }).then((r) => r.data))

  const { openChallenge } = usePublicActions({ onChallenge: setChallenge })

  useEffect(() => {
    if (window.location.hash) {
      const targetId = window.location.hash.replace('#', '')
      setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 120)
    } else {
      window.scrollTo(0, 0)
    }
  }, [])

  const challengeParam = searchParams.get('challenge')
  const teamNameParam = searchParams.get('teamName')

  useEffect(() => {
    if (challengeParam) {
      openChallenge({ teamId: challengeParam, teamName: teamNameParam || '' })
      const next = new URLSearchParams(searchParams)
      next.delete('challenge')
      next.delete('teamName')
      setSearchParams(next, { replace: true })
    }
  }, [challengeParam, teamNameParam, searchParams, setSearchParams, openChallenge])

  const liveMatches = (live.data?.data || []).map(toLiveMatchCard)
  const opponentTeams = (teams.data?.data || []).map(toTeamCard)
  const leaderboard = (board.data?.data || []).map(toLeaderboardRow)

  const loading = live.loading || teams.loading || board.loading

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <SEO
        title="المباريات والتحديات الودية وترتيب الفرق | أجي نقصرو"
        description="تصفح المباريات الودية المتاحة، نظّم وتحدى فرق كرة القدم في مدينتك، وتابع جدول ترتيب الفرق والهدافين على منصة أجي نقصرو."
        canonical="https://ajin9essro.com/matches"
        keywords="مباريات ودية, ماتش كورة, تحدي فرق كرة القدم, جدول ترتيب الفرق, دوري الهواة, ملاعب المغرب, أجي نقصرو"
      />
      <MatchesHero />
    <main id="main-content">
      {loading ? (
        <LoadingState />
        ) : (
          <>
            <LiveMatches matches={liveMatches} onEmptyAction={() => setWizardOpen(true)} />
            <TournamentMatches />
            <OpponentTeams
              teams={opponentTeams}
              onEmptyAction={() => setWizardOpen(true)}
              onChallenge={openChallenge}
            />
            <Leaderboard rows={leaderboard} />
            <CommunityStats />
            <CreateMatchCta
              onCreate={() => setWizardOpen(true)}
              onExplore={() => scrollTo('opponent-teams')}
            />
          </>
        )}
      </main>

      <MatchRequestModal open={Boolean(challenge)} onClose={() => setChallenge(null)} team={challenge} />
      <MatchWizard open={wizardOpen} onClose={() => setWizardOpen(false)} teams={opponentTeams} />
    </>
  )
}
