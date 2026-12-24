# Security

Report a suspected vulnerability through [GitHub private vulnerability reporting](https://github.com/itsfinidi/opencode-waypoints/security/advisories/new).
Do not post exploit details, credentials or the text of conversations in public issues.
If the form is unavailable, ask the maintainer to enable private reporting in
Discussions without disclosing details.

Include the Waypoints and OpenCode Desktop versions, operating system, impact
and a minimal reproduction with a sample session. The current release is the
supported line. Fixes are distributed through GitHub.

## Privacy boundary

Waypoints reads the messages of the session on screen from the OpenCode server
that session belongs to, and shows the start of them in a preview. It makes no
other network request and never changes a session. Marks are stored with
OpenCode Desktop's own settings, on your computer: message ids, a colour and,
if you give a mark a name, the name you typed. Never the text of a message.

Message text is only ever written into the page as text, and only ids that
match a strict pattern reach a stylesheet or a link. A message that makes the
plugin run markup or change the page's styles, a write to a session, or a
request to any other host is worth reporting privately.
