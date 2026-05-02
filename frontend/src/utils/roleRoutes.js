const ROLE_HOME = {
  claimant_advocate: '/ca/dashboard',
  respondent_advocate: '/ra/dashboard',
  insurer: '/ins/dashboard',
  insurer_advocate: '/ia/dashboard',
  investigator: '/inv/dashboard',
}

export const getHomeRoute = (role) => ROLE_HOME[role] || '/login'

export const ROLES = {
  CLAIMANT_ADVOCATE: 'claimant_advocate',
  RESPONDENT_ADVOCATE: 'respondent_advocate',
  INSURER: 'insurer',
  INSURER_ADVOCATE: 'insurer_advocate',
  INVESTIGATOR: 'investigator',
}