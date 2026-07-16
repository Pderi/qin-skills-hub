/** Workflow state machine constants — single source of truth for scripts and skill */

export const STATES = [
  'FRAMEWORK_CHOOSE',
  'DOC_INPUT',
  'PAGE_MAP_CONFIRM',
  'DOC_CONFIRM',
  'BATCH_INTEGRATE',
  'VERIFY_CHOOSE',
  'VERIFY_DONE',
  'NEXT_PAGE',
  'API_CHANGE',
  'ALL_DONE',
]

export const FRAMEWORKS = ['vue3', 'react']

export const INTEGRATION_MODES = [
  'full_page', // types + api + store + page + router
  'api_layer', // types + api only
  'single_endpoint', // one endpoint incremental
  'change_impact', // API_CHANGE: only affected files
]

export const VERIFY_MODES = [
  'static', // tsc/eslint/schema check (default)
  'mock', // mock + MSW handlers
  'manual_live', // real backend checklist
  'skip',
]

/** Allowed transitions: from -> [to, ...] */
export const TRANSITIONS = {
  FRAMEWORK_CHOOSE: ['DOC_INPUT', 'API_CHANGE'],
  DOC_INPUT: ['PAGE_MAP_CONFIRM', 'FRAMEWORK_CHOOSE', 'API_CHANGE'],
  PAGE_MAP_CONFIRM: ['DOC_CONFIRM', 'DOC_INPUT', 'API_CHANGE'],
  DOC_CONFIRM: ['BATCH_INTEGRATE', 'PAGE_MAP_CONFIRM', 'API_CHANGE'],
  BATCH_INTEGRATE: ['VERIFY_CHOOSE', 'API_CHANGE'],
  VERIFY_CHOOSE: ['VERIFY_DONE', 'API_CHANGE'],
  VERIFY_DONE: ['NEXT_PAGE', 'BATCH_INTEGRATE', 'API_CHANGE'],
  NEXT_PAGE: ['BATCH_INTEGRATE', 'ALL_DONE', 'API_CHANGE'],
  API_CHANGE: ['BATCH_INTEGRATE', 'DOC_CONFIRM', 'DOC_INPUT', 'FRAMEWORK_CHOOSE'],
  ALL_DONE: ['FRAMEWORK_CHOOSE', 'DOC_INPUT', 'API_CHANGE'],
}

export const DEFAULT_WORKFLOW_STATE = {
  currentState: 'FRAMEWORK_CHOOSE',
  currentBatch: 0,
  totalBatches: 0,
  completedPages: [],
  activePage: null,
  integrationMode: 'full_page',
  framework: null,
  apiChangePhase: null,
  lastUpdated: null,
}
