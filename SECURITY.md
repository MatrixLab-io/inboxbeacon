# Security Policy

## Supported versions

InboxBeacon is pre-release. Only the `main` branch receives security fixes.

## Reporting a vulnerability

**Please do not open a public issue for a security problem.**

Use GitHub's private reporting: open the repository's **Security** tab and
choose **Report a vulnerability**. Include:

- What the issue is and where it is.
- Steps to reproduce, or a proof of concept.
- What an attacker could gain.

You should get an acknowledgement within 7 days. Please give maintainers a
reasonable time to release a fix before disclosing publicly.

## In scope

- Access to another installation's tracking data.
- Tracking token prediction, forgery or reuse after revocation.
- Exposure of email subjects, addresses or credentials through tracking URLs
  or API responses.
- Abuse of the tracking endpoint that bypasses rate limiting.
- Extension issues that expose mail content to third parties.

## Out of scope

- The inherent limits of open tracking (proxies, scanners, image blocking).
  These are documented behaviour, not vulnerabilities.
- Issues that require a compromised browser or device.
