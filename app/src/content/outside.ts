const TOOLS: Record<string, string> = {
  figma: "Figma",
  slack: "Slack",
  meet: "Meet",
  calendar: "Calendar",
};

export const outside = {
  tool: (tool: string) => TOOLS[tool] ?? tool,
  links: "Outside links",
  from: (tool: string) => `From ${tool}`,
  fromNoKey: (tool: string) => `From ${tool} · Needs a ${tool} key to read`,
  open: (tool: string) => `Open in ${tool}`,
  refresh: (date: string) => `Refresh · ${date}`,
  refreshing: (title: string) => `Refreshing “${title}”`,
  read: (tool: string, date: string) => `${tool} · ${date}`,
  noKey: (tool: string) => `${tool} · Needs a key`,
};
