import { api } from './config';

// Turnuva uç noktaları — sözleşme: MatcBuddy/docs/tournaments-api.md

export const TOURNAMENT_FORMAT = { LEAGUE: 1, KNOCKOUT: 2 };
export const TOURNAMENT_STATUS = { REGISTRATION: 0, ONGOING: 1, FINISHED: 2 };
export const FIXTURE_STATUS = { SCHEDULED: 0, PLAYED: 1, BYE: 2 };
// Halısaha sahibinin onayı (sahibi olmayan sahada NOT_REQUIRED)
export const STADIUM_APPROVAL = { NOT_REQUIRED: 0, PENDING: 1, APPROVED: 2, REJECTED: 3 };
export const isStadiumCleared = (tour) =>
  tour?.stadiumApproval == null ||
  tour.stadiumApproval === STADIUM_APPROVAL.NOT_REQUIRED ||
  tour.stadiumApproval === STADIUM_APPROVAL.APPROVED;

const data = (r) => r.data;

export const tournamentsApi = {
  list: (status) => api.get('/api/Tournaments/List', { params: { status } }).then(data),
  detail: (tournamentId) => api.get('/api/Tournaments/Detail', { params: { tournamentId } }).then(data),
  create: (payload) => api.post('/api/Tournaments/Create', payload).then(data),
  registerTeam: (tournamentId, teamId) => api.post('/api/Tournaments/RegisterTeam', { tournamentId, teamId }).then(data),
  withdrawTeam: (tournamentId, teamId) => api.post('/api/Tournaments/WithdrawTeam', { tournamentId, teamId }).then(data),
  start: (tournamentId) => api.post('/api/Tournaments/Start', { tournamentId }).then(data),
  submitResult: (payload) => api.post('/api/Tournaments/SubmitResult', payload).then(data),
  updateFixtureDate: (fixtureId, matchDate) => api.post('/api/Tournaments/UpdateFixtureDate', { fixtureId, matchDate }).then(data),
  remove: (tournamentId) => api.post('/api/Tournaments/Delete', { tournamentId }).then(data),
  respondTeam: (tournamentId, teamId, approve) =>
    api.post('/api/Tournaments/RespondTeam', { tournamentId, teamId, approve }).then(data),
  changeStadium: (tournamentId, stadiumId) =>
    api.post('/api/Tournaments/ChangeStadium', { tournamentId, stadiumId: stadiumId ?? null }).then(data),
  // Halısaha sahibi
  stadiumRequests: (approval) => api.get('/api/Tournaments/StadiumRequests', { params: { approval } }).then(data),
  respondStadium: (tournamentId, approve, reason) =>
    api.post('/api/Tournaments/RespondStadium', { tournamentId, approve, reason: reason || null }).then(data),
};
