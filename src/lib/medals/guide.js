import { DISTANCE_TIERS, FOOTBALL, GENERIC_DISTANCE_TIERS, medalLevels, scopeForSport } from './catalog.js';
import { groupMedals } from './evaluateMedals.js';

const isSport = scope => scope.startsWith('sport:');
const anySport = scope => isSport(scope);
const onlyScope = key => scope => scope === key;
const allSports = onlyScope('all');
const listedDistanceScopes = new Set(Object.keys(DISTANCE_TIERS).map(scopeForSport));

// `first` is any medal in the series (or a list of one-off medals shown together);
// `scope` picks its levels and metals; `counts` decides which earned scopes count towards it.
const series = (first, { label, scope = 'all', counts = allSports } = {}) => ({ first, label, scope, counts });

/** Every medal that can be unlocked, grouped the way the guide shows them. */
export const GUIDE_SECTIONS = [
  { id: 'weekly', title: 'Weekly', note: 'Monday–Sunday weeks, all sports together.', series: [series('week-3', { label: 'Active days' }), series('week-explore')] },
  { id: 'monthly', title: 'Monthly', note: 'Calendar months, all sports together.', series: [series('month-12', { label: 'Active days' }), series('month-explore')] },
  { id: 'yearly', title: 'Yearly', note: 'Calendar years, all sports together.', series: [series('year-100', { label: 'Active days' }), series('year-months')] },
  { id: 'lifetime', title: 'Lifetime', series: [series('active-1', { label: 'Active days' }), series('explore-3', { label: 'Sports tried' })] },
  { id: 'streaks', title: 'Streaks', note: 'Consecutive periods with at least one workout.', series: [series('streak-daily-3', { label: 'Daily' }), series('streak-weekly-4', { label: 'Weekly' }), series('streak-monthly-3', { label: 'Monthly' })] },
  {
    id: 'distance', title: 'Distance', note: 'Cumulative kilometres in one sport.',
    series: [
      ...Object.keys(DISTANCE_TIERS).map(sport => series(`distance-${DISTANCE_TIERS[sport][0]}`, { label: sport, scope: scopeForSport(sport), counts: onlyScope(scopeForSport(sport)) })),
      series(`distance-${GENERIC_DISTANCE_TIERS[0]}`, { label: 'Every other sport', scope: 'sport:', counts: scope => isSport(scope) && !listedDistanceScopes.has(scope) }),
    ],
  },
  { id: 'football', title: 'Football', series: [series('football-10', { label: 'Sessions played', scope: scopeForSport(FOOTBALL), counts: onlyScope(scopeForSport(FOOTBALL)) }), series(['football-hattrick-days', 'football-hattrick'], { label: 'Hat-tricks', scope: scopeForSport(FOOTBALL), counts: onlyScope(scopeForSport(FOOTBALL)) })] },
  {
    id: 'special', title: 'Special',
    series: [series('double-session', { label: 'Same sport, one day', counts: anySport }), series(['multi-sport-day', 'fresh-start', 'earth-day', 'first-year', 'return'], { label: 'One-off medals' })],
  },
];

/**
 * The medal guide: every section, series and level, each with how many times it has
 * been earned (summed over the scopes that count for it), plus unlocked / total.
 */
export function medalGuide(awards) {
  const groups = groupMedals(awards);
  let unlocked = 0, total = 0;
  const sections = GUIDE_SECTIONS.map(section => ({
    ...section,
    series: section.series.map(entry => {
      const levels = [entry.first].flat().flatMap(id => medalLevels(id, entry.scope)).map(definition => {
        const count = groups.filter(group => group.definition.id === definition.id && entry.counts(group.scopeKey)).reduce((sum, group) => sum + group.count, 0);
        total++;if (count) unlocked++;
        return { definition, count };
      });
      return { label: entry.label, levels };
    }),
  }));
  return { sections, unlocked, total };
}
