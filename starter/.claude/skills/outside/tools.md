# Tools reference

Read this file for the tool you are working with. It tells you how to find the link and its title. The helper reads what is behind the link. Never copy it into the add.

The tools are the hosts the engine knows. A link on any other host is not read.

| Tool     | Host                  | Key on the home server |
| -------- | --------------------- | ---------------------- |
| Figma    | `figma.com`           | `FIGMA_TOKEN`          |
| Slack    | `slack.com`           | `SLACK_TOKEN`          |
| Meet     | `meet.google.com`     | `GOOGLE_TOKEN`         |
| Calendar | `calendar.google.com` | `GOOGLE_TOKEN`         |

## Figma

Use the link the owner gave. For a pick, use the file's link and its file name as the title: `[Figma: Title](url)`.

## Slack

Use the thread's permalink as the link and the first words of the thread as the title: `[Slack: Title](url)`. If the tool did not return a permalink, ask the owner for it.

## Meet

Use the call's link and its title: `[Meet: Title](url)`.

## Calendar

Use the event's `htmlLink` and its title: `[Calendar: Title](url)`. For "from my calendar", take at most 5 events and add each as its own line.
