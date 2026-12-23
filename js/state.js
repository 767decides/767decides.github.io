/* Shared state. Static data comes from the JSON files in data/. */
export const S = {
  parties: {}, seats: [], demo: {}, geo: {}, electionDay: '',
  DATA: [], MODE: 'start', UPDATED: 'Awaiting results', sel: 'RCE', VIEW: 'winner', sheetErr: ''
};

const get = async f => { const r = await fetch(`data/${f}`, {cache: 'no-cache'}); if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); };

export async function loadData() {
  const [election, parties, seats, demo, geo] = await Promise.all(['election.json', 'parties.json', 'constituencies.json', 'demo.json', 'map.json'].map(get));
  Object.assign(S, {parties, seats, demo, geo, electionDay: election.electionDay, REG: election.registered || null, polls: election.polls || null, history: election.history || [], byelections: election.byelections || [], cabinet: election.cabinet || null, opposition: election.opposition || null});
  { const st = await get('stations.json').catch(() => ({})); S.stations = st.seats || {}; S.stPts = st.pts || {}; }
  { const s9 = await get('stations19.json').catch(() => ({})); S.st19 = s9.seats || {}; } // 2019 by polling station, matched by village // per polling station results
  S.villages = await get('villages.json').catch(() => ({})); // optional: lets the search find a seat by village
}
