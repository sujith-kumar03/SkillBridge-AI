// Reviewed plans already contain normalized skills from the analysis engine.
export function rankCareers(roles: {name: string; skills: string[]}[], skills: string[]) {
  const known = new Set(skills);
  return roles.map((role, index) => {
    const matched = role.skills.filter(skill => known.has(skill));
    const total = role.skills.length;
    const ratio = total ? matched.length / total : 0;
    return {name: role.name, index, matched, total, ratio, value: Math.round(100 * ratio)};
  }).sort((a,b) => b.ratio - a.ratio);
}

export function topMatches(ranking: ReturnType<typeof rankCareers>) {
  return ranking.filter(item => item.ratio > 0 && item.ratio === ranking[0].ratio);
}
