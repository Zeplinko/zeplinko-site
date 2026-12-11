Other software, and the people who run it, depend on Zeplinko projects, so we treat security reports as our highest priority. This policy covers every repository in the [Zeplinko GitHub organization](https://github.com/Zeplinko), every package Zeplinko publishes, and the websites under zeplinko.org.

## Report a vulnerability privately

Please don't open a public issue, pull request or discussion about a vulnerability.

1. Open the affected project's repository on GitHub.
2. Go to **Security › Report a vulnerability** and fill in the form. This uses GitHub's private vulnerability reporting, so only the project's maintainers and the Zeplinko stewards can see it.

If you can't use GitHub, or the repository shows no **Report a vulnerability** button, email **security@zeplinko.org** instead.

A useful report includes:

- the project and the versions you tested
- what the vulnerability is and what an attacker could do with it
- the steps or a small program that reproduces it
- any fix or workaround you have in mind

## What happens next

1. The maintainers acknowledge your report within 5 business days.
2. They confirm the problem, assess its impact and agree a disclosure date with you. We aim to release a fix within 90 days of the report.
3. The fix ships as a patch release, together with a GitHub security advisory. We request a CVE where one applies.
4. We credit you in the advisory, unless you'd rather stay anonymous.

Please give us a reasonable chance to release a fix before you disclose the problem publicly.

## Supported versions

| Project status | Security fixes                                                      |
| -------------- | ------------------------------------------------------------------- |
| Active         | The latest minor version                                            |
| Incubating     | The latest release, on a best-effort basis                          |
| Attic          | None. Code and past releases stay available, but nothing new ships. |

Each project's status is listed on the [Projects](/projects/) page.

## Out of scope

Vulnerabilities in third-party dependencies should be reported to that dependency's maintainers. Please tell us too if a Zeplinko project ships an affected version, so we can update it.

## Machine-readable contact

This policy is also published as [security.txt](/.well-known/security.txt), following RFC 9116.
