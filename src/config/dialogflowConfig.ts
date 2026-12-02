/**
 * Official Google Dialogflow ES Messenger Configuration for PlaceMate
 * -------------------------------------------------------------------
 * Configured with the official Dialogflow Messenger embed details generated
 * from Google Dialogflow ES Console -> Integrations -> Dialogflow Messenger.
 *
 * SECURITY NOTE:
 * - Only public Dialogflow Messenger attributes are stored here.
 * - No API keys, service account credentials, or private secrets are exposed.
 * - Frontend communicates only through Google's official Dialogflow Messenger;
 *   Google Apps Script webhook calls happen strictly server-side inside Dialogflow ES.
 */

export interface DialogflowConfig {
  /** Official Dialogflow Messenger agent-id */
  agentId: string;
  /** Language code matching the Dialogflow ES agent */
  languageCode: string;
  /** Title displayed on the official Dialogflow Messenger widget header */
  chatTitle: string;
  /** Welcome intent triggered when Dialogflow Messenger opens */
  intent: string;
  /** Same-origin API URI forwarded transparently to Google Dialogflow Messenger */
  apiUri?: string;
}

export const DIALOGFLOW_CONFIG: DialogflowConfig = {
  agentId: '8fe0237d-0fd9-412f-98f2-11a91c01052e',
  languageCode: 'en',
  chatTitle: 'PlaceMate',
  intent: 'WELCOME',
  apiUri: '/api/dialogflow-messenger',
};

export const DIALOGFLOW_MESSENGER_SCRIPT_URL =
  'https://www.gstatic.com/dialogflow-console/fast/messenger/bootstrap.js?v=1';

/**
 * Checks whether a real Dialogflow Messenger agent-id is configured.
 */
export function isDialogflowConfigured(config: DialogflowConfig = DIALOGFLOW_CONFIG): boolean {
  const trimmed = config.agentId.trim();
  if (!trimmed) return false;
  if (trimmed === 'YOUR_DIALOGFLOW_AGENT_ID') return false;
  if (trimmed.includes('PLACEHOLDER') || trimmed.includes('YOUR_')) return false;
  return /^[a-zA-Z0-9_-]{8,}$/.test(trimmed);
}

/**
 * Existing Dialogflow ES intents and linked Google Sheets documented for reference.
 * PlaceMate connects to your existing agent without modifying any intents,
 * Apps Script webhook logic, or Google Sheets tabs.
 */
export const EXISTING_DIALOGFLOW_INTENTS = [
  {
    name: 'Company_Search',
    sheet: 'Companies',
    description: 'Lists hiring companies, open drives, packages, and locations.',
  },
  {
    name: 'Role_Search',
    sheet: 'Companies',
    description: 'Finds specific job roles and internships available on campus.',
  },
  {
    name: 'Eligibility_Check',
    sheet: 'Companies',
    description: 'Checks student CGPA against company minimum criteria.',
  },
  {
    name: 'Schedule_Search',
    sheet: 'Recruitment_Schedule',
    description: 'Retrieves upcoming test dates, talks, and interview schedules.',
  },
  {
    name: 'Policy_FAQ',
    sheet: 'Placement_FAQs',
    description: 'Answers campus placement rules, registration, and policy FAQs.',
  },
  {
    name: 'Document_Requirements',
    sheet: 'Placement_FAQs',
    description: 'Lists mandatory documents and resume formats for interviews.',
  },
  {
    name: 'Interview_Preperation',
    sheet: 'Placement_FAQs',
    description: 'Shares role-specific interview preparation guidance and tips.',
  },
] as const;
