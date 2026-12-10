import { ZOHO_MAIL_HOSTS } from './zoho'

export const SELF_OPEN_RULE_ID = 1

/**
 * A rule that stops this browser from requesting tracking images while the
 * user is in Zoho Mail, so composing a message or reading their own sent copy
 * is not recorded as an open. Requests made from any other site are untouched.
 */
export function selfOpenRule(serverUrl: string): chrome.declarativeNetRequest.Rule {
  return {
    id: SELF_OPEN_RULE_ID,
    priority: 1,
    action: { type: 'block' },
    condition: {
      // "|" anchors the match to the start of the address.
      urlFilter: `|${serverUrl}/o/`,
      resourceTypes: ['image'],
      initiatorDomains: [...ZOHO_MAIL_HOSTS],
    },
  }
}
