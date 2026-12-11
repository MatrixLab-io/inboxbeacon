import { serverAddresses } from './api'
import { ZOHO_MAIL_HOSTS } from './zoho'

/** Every id selfOpenRules can use, so all of them can be replaced together. */
export const SELF_OPEN_RULE_IDS = [1, 2]

/**
 * Rules that stop this browser from requesting tracking images while the user
 * is in Zoho Mail, so composing a message or reading their own sent copy is
 * not recorded as an open. One rule per address of the server. Requests made
 * from any other site are untouched.
 */
export function selfOpenRules(serverUrl: string): chrome.declarativeNetRequest.Rule[] {
  return serverAddresses(serverUrl).map((address, i) => ({
    id: SELF_OPEN_RULE_IDS[i],
    priority: 1,
    action: { type: 'block' },
    condition: {
      // "|" anchors the match to the start of the address.
      urlFilter: `|${address}/o/`,
      resourceTypes: ['image'],
      initiatorDomains: [...ZOHO_MAIL_HOSTS],
    },
  }))
}
