import { ownValue } from '../objects.js';
export const FAMILY_LABELS = { weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly', lifetime: 'Lifetime', special: 'Special', streaks: 'Streaks' };
const definitions = [];
function add(id, title, family, rule, recipe, value = null, extra = {}) {
  definitions.push({ id, title, family, rule, recipe, value, version: 1, priority: definitions.length, ...extra });
}
add('week-3', 'Find Your Rhythm', 'weekly', '3 active days in a Monday–Sunday week.', 'pulse', 3);
add('week-5', 'Strong Week', 'weekly', '5 active days in a Monday–Sunday week.', 'pulse', 5);
add('week-6', 'Six-Day Drive', 'weekly', '6 active days in a Monday–Sunday week.', 'pulse', 6);
add('week-7', 'Perfect Week', 'weekly', 'A workout on all 7 days of a Monday–Sunday week.', 'pulse', 7);
add('week-explore', 'Mix It Up', 'weekly', '3 different sports in one Monday–Sunday week.', 'prism', 3);
add('month-12', 'Monthly Momentum', 'monthly', '12 active days in a calendar month.', 'orbit', 12);
add('month-16', 'Month in Motion', 'monthly', '16 active days in a calendar month.', 'orbit', 16);
add('month-20', 'Relentless Month', 'monthly', '20 active days in a calendar month.', 'orbit', 20);
add('month-perfect', 'Perfect Month', 'monthly', 'A workout on every day of a calendar month.', 'orbit', 31, { perfect: true });
add('month-explore', 'Explore More', 'monthly', '4 different sports in a calendar month.', 'prism', 4);
add('year-25', 'Year Starter', 'yearly', '25 active days in a calendar year.', 'sun', 25);
add('year-50', 'Steady Year', 'yearly', '50 active days in a calendar year.', 'sun', 50);
add('year-100', 'Century Year', 'yearly', '100 active days in a calendar year.', 'sun', 100);
add('year-200', 'Year in Motion', 'yearly', '200 active days in a calendar year.', 'sun', 200);
// The top yearly level has its own design: a double sunburst set with a ring of stones.
add('year-300', 'Year of Legends', 'yearly', '300 active days in a calendar year.', 'sun', 300, { legendary: true });
add('year-months', 'All Seasons', 'yearly', 'At least one workout in every month of a calendar year.', 'sun', 12);
for (const value of [1, 10, 25, 50, 100, 250, 500, 1000]) {
  add(`active-${value}`, value === 1 ? 'First Step' : value >= 250 ? 'The Long Game' : 'Building Momentum', 'lifetime', value === 1 ? 'Your first recorded workout.' : `${value.toLocaleString()} lifetime active days.`, value >= 250 ? 'infinity' : 'pulse', value);
}
for (const value of [3, 5, 8]) add(`explore-${value}`, 'Sport Explorer', 'lifetime', `Try ${value} different sports.`, 'prism', value);
export const DISTANCE_TIERS = { Running: [25, 100, 500, 1000, 2000], Walking: [25, 100, 500, 1000, 2000], Cycling: [100, 500, 1000, 5000, 10000], Swimming: [5, 25, 100, 250, 500] };
// Every other sport (Football, custom sports…) uses one general distance ladder.
// Each ladder runs Bronze → Diamond; Diamond is double the Platinum distance.
export const GENERIC_DISTANCE_TIERS = [10, 50, 100, 500, 1000];
export const distanceTiersFor = sport => ownValue(DISTANCE_TIERS, sport) || GENERIC_DISTANCE_TIERS;
for (const value of [...new Set([...Object.values(DISTANCE_TIERS), GENERIC_DISTANCE_TIERS].flat())].sort((a, b) => a - b)) add(`distance-${value}`, 'Going the Distance', 'lifetime', `${value.toLocaleString()} cumulative kilometres in this sport.`, 'distance', value);
// Football has its own collection: matches played, and a hat-trick of matches in one week.
export const FOOTBALL = 'Football';
export const FOOTBALL_MATCH_TIERS = [10, 25, 50, 100];
const footballTitles = { 10: 'Kick-Off', 25: 'Regular Starter', 50: 'First Team', 100: 'Club Legend' };
for (const value of FOOTBALL_MATCH_TIERS) add(`football-${value}`, footballTitles[value], 'special', `Play ${value} football sessions.`, 'football', value, { sport: FOOTBALL });
add('football-hattrick-days', 'Hat-Trick', 'special', 'Football on 3 days in a row.', 'football', 3, { sport: FOOTBALL, badge: '3 in 3' });
add('football-hattrick', 'Hat-Trick Week', 'special', '3 football sessions in one Monday–Sunday week.', 'football', 3, { sport: FOOTBALL });
// Several sessions of one sport on one day: a ladder of 2, 3 and 5 sessions.
export const SAME_DAY_SESSION_TIERS = { 2: 'double-session', 3: 'triple-session', 5: 'five-session' };
add('double-session', 'Double Session', 'special', '2 or more sessions of the same sport on one day.', 'double', 2);
add('triple-session', 'Triple Session', 'special', '3 or more sessions of the same sport on one day.', 'double', 3);
add('five-session', 'Five-Session Day', 'special', '5 or more sessions of the same sport on one day.', 'double', 5);
add('multi-sport-day', 'Multi-Sport Day', 'special', '2 or more different sports on one day.', 'multisport', 2);
add('fresh-start', 'Fresh Start', 'special', 'Log a workout on January 1.', 'sunrise');
add('earth-day', 'Earth Day', 'special', 'Log a workout on April 22.', 'leaf');
add('first-year', 'Your First Year', 'special', 'Log a workout in the seven days starting on your first workout anniversary.', 'anniversary', 1);
add('return', 'Back in Motion', 'special', 'Return after at least 14 complete days without a workout.', 'return');

// A threshold is earned once per uninterrupted run, and can be earned again after a gap.
export const STREAK_TIERS = { daily: [3, 7, 14, 30], weekly: [4, 8, 12, 26, 52], monthly: [3, 6, 12, 18, 24] };
for (const [cadence, tiers] of Object.entries(STREAK_TIERS)) tiers.forEach((value, index) => {
  const unit = cadence === 'daily' ? 'day' : cadence === 'weekly' ? 'week' : 'month';
  const rule = cadence === 'daily' ? `${value} consecutive days with a workout.` : `${value} consecutive ${unit}s with at least one workout in each ${unit}${cadence === 'weekly' ? ' (Monday–Sunday)' : ' (calendar month)'}.`;
  add(`streak-${cadence}-${value}`, `${value}-${unit[0].toUpperCase() + unit.slice(1)} Streak`, 'streaks', rule, 'streak', value, { cadence, metal: ['bronze', 'silver', 'gold', 'platinum', 'diamond'][Math.min(index, 4)] });
});

export const METAL_LABELS = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', platinum: 'Platinum', diamond: 'Diamond' };
const metals = Object.keys(METAL_LABELS);
const difficulty = {
  'week-3': 'bronze', 'week-5': 'silver', 'week-6': 'gold', 'week-7': 'platinum', 'week-explore': 'silver',
  'month-12': 'bronze', 'month-16': 'silver', 'month-20': 'gold', 'month-perfect': 'platinum', 'month-explore': 'silver',
  'year-25': 'bronze', 'year-50': 'silver', 'year-100': 'gold', 'year-200': 'platinum', 'year-300': 'diamond', 'year-months': 'gold',
  'active-25': 'silver', 'active-50': 'silver', 'active-100': 'gold',
  'active-250': 'gold', 'active-500': 'platinum', 'active-1000': 'diamond',
  'explore-5': 'silver', 'explore-8': 'gold', 'first-year': 'silver',
  'football-10': 'bronze', 'football-25': 'silver', 'football-50': 'gold', 'football-100': 'platinum',
  'football-hattrick-days': 'silver', 'football-hattrick': 'gold', 'double-session': 'gold', 'triple-session': 'platinum', 'five-session': 'diamond', 'multi-sport-day': 'silver',
};
export const MEDAL_CATALOG = Object.freeze(definitions.map(definition => Object.freeze({ ...definition, metal: definition.metal || difficulty[definition.id] || 'bronze' })));
// Distance difficulty follows each sport's own progression, not raw kilometres.
export function medalAppearance(definition, scope) {
  const tiers = scope?.startsWith('sport:') ? distanceTiersFor(scope.slice(6)) : null;
  const index = definition.recipe === 'distance' ? tiers?.indexOf(definition.value) : -1;
  return index >= 0 ? { ...definition, metal: metals[index] } : definition;
}
export const MEDAL_RENDER_VARIANTS = [...new Map(MEDAL_CATALOG.flatMap(definition => definition.recipe === 'distance'
  ? [...Object.keys(DISTANCE_TIERS), ''].filter(sport => distanceTiersFor(sport).includes(definition.value)).map(sport => medalAppearance(definition, `sport:${sport}`))
  : [definition]).map(definition => [`${definition.id}-${definition.metal}`, definition])).values()];
export const MEDAL_BY_ID = new Map(MEDAL_CATALOG.map(definition => [definition.id, definition]));
export const scopeForSport = sport => `sport:${sport}`;
export const scopeLabel = scope => scope === 'all' ? 'All sports together' : scope.slice(6);
export const medalTitle = definition => `${definition.title}${definition.value && definition.value !== 1 && definition.family === 'lifetime' ? ` · ${definition.value.toLocaleString()}${definition.recipe === 'distance' ? ' km' : definition.recipe === 'prism' ? ' sports' : ' days'}` : ''}`;
export const posterPath = definition => `/medals/${definition.id}-${definition.metal}.webp`;

// Medals that are levels of one another, easiest first. Distance levels depend on the sport.
const LEVEL_SERIES = [
  ['week-3', 'week-5', 'week-6', 'week-7'],
  ['month-12', 'month-16', 'month-20', 'month-perfect'],
  ['year-25', 'year-50', 'year-100', 'year-200', 'year-300'],
  [1, 10, 25, 50, 100, 250, 500, 1000].map(value => `active-${value}`),
  [3, 5, 8].map(value => `explore-${value}`),
  FOOTBALL_MATCH_TIERS.map(value => `football-${value}`),
  Object.values(SAME_DAY_SESSION_TIERS),
  ...Object.entries(STREAK_TIERS).map(([cadence, tiers]) => tiers.map(value => `streak-${cadence}-${value}`)),
];

/** Every level of the medal `definitionId` in `scope` (with each level's metal), easiest first. */
export function medalLevels(definitionId, scope) {
  const definition = MEDAL_BY_ID.get(definitionId);
  if (!definition) return [];
  const sportTiers = scope?.startsWith('sport:') ? distanceTiersFor(scope.slice(6)) : null;
  const ids = definition.recipe === 'distance'
    ? (sportTiers ? sportTiers.map(value => `distance-${value}`) : [definition.id])
    : LEVEL_SERIES.find(series => series.includes(definition.id)) || [definition.id];
  return ids.map(id => medalAppearance(MEDAL_BY_ID.get(id), scope));
}
