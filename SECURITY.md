# Security

Report a suspected vulnerability through [GitHub private vulnerability reporting](https://github.com/itsfinidi/opencode-waypoints/security/advisories/new).
Do not post exploit details, credentials or the text of conversations in public issues.
If the form is unavailable, ask the maintainer to enable private reporting in
Discussions without disclosing details.

Include the Waypoints and OpenCode Desktop versions, operating system, impact
and a minimal reproduction with a sample session. The current release is the
supported line. Fixes are distributed through GitHub and npm.

## How a version is published

From 0.10.0 on, the npm package is built and packed by
[a workflow](.github/workflows/publish.yml) from the version's tag, with no npm
token, and it is public only after the maintainer approves it on npm with
two-factor authentication. npm shows the commit it was built from ("provenance");
`npm audit signatures` checks it. A version without provenance after 0.10.0 is
worth reporting. OpenCode Waypoints has no dependencies of its own.

## Privacy boundary

Waypoints reads the messages of the session on screen from the OpenCode server
that session belongs to. It shows the start of them in a preview and in the list
of **Waypoints: find a message…**. When you ask for it, it also puts messages in
the box where you type: the whole text with **Use again**, and up to 2,000
characters of each message with **Waypoints: remind the agent of what is
marked**. It never sends that text. It makes no other network request
and never changes a session.

Marks are stored on your computer, with OpenCode Desktop's own settings and, for
the terminal, with the terminal's: message ids, a colour and, if you give a mark
a name, the name you typed. Never the text of a message.

Message text is only ever written into the page as text, and only ids that
match a strict pattern reach a stylesheet or a link. Control
characters, zero-width spaces and the characters that turn the direction of the
text around are taken out of previews, names and reminders; **Use again** gives
back the text as you wrote it. A message that makes the
plugin run markup or change the page's styles, a write to a session, or a
request to any other host is worth reporting privately.
