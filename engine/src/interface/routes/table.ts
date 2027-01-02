import { HttpError } from "../server-auth.ts";
import type { Ctx } from "../server-context.ts";
import { addFile, addPerson, addSubject, doneRoute, dropRoute, editNote, inboxDrop, moveRoute, reopenRoute, setBirthday, skipRoute, stopRepeatRoute, undoRoute } from "../server-writes.ts";
import { cardRoute, changesRoute, intakeNext, intakeSave, intakeSkip, intakeStatusRoute, intakeTrack, listRoute, notesSince, oneNote, report, todayRoute } from "../server-reads.ts";
import { newAgentToken, revokeAgent } from "./agent.ts";
import { addRoute, appAddRoute, sortRoute, unsortedRoute } from "./capture.ts";
import { editTodoRoute } from "./edit-todo.ts";
import { decisionRoute, editGoalRoute, goalOrderRoute, goalRoute, goalsRoute, goalTiesRoute, noteGoalsRoute } from "./goals.ts";
import { crossOffRoute, targetsRoute } from "./goal-targets.ts";
import { fileNamesRoute } from "./file-names.ts";
import { addJournal } from "./journal.ts";
import { addNoteEntryRoute } from "./note-entry.ts";
import { addWinRoute } from "./wins.ts";
import { dropDraft, listDrafts, oneDraft, saveDraft } from "./drafts.ts";
import { addRelation, deleteNote, makeNote, relationsRoute } from "./notes.ts";
import { closeQuestionRoute, deleteLineRoute, moveLineRoute, sortedRoute } from "./sorted.ts";
import { tagListRoute, tagsRoute } from "./tags.ts";
import { forcePushRoute } from "./force-push.ts";
import { answersRoute, findRoute, logRoute, referencesRoute, todosRoute } from "./reads.ts";
import { askRoute } from "./ask.ts";
import { readAnswer, startAnswer } from "./ask-answer.ts";
import { startChangesAnswer } from "./changes-answer.ts";
import { jobsRoute, retryJobRoute, startJob, stopJobRoute, warmHelper } from "./jobs.ts";
import { groupsRoute, keepGroupRoute, queueGroupsRoute } from "./groups.ts";
import { declineIdeaRoute, goalIdeasRoute } from "./ideas.ts";

import { getLook, putLook } from "./look.ts";
import { calendarRoute, getPlugins, putPlugin } from "./plugins.ts";
import { connectRoute } from "./plugin-sign-in.ts";
import { voiceRoute, voiceStatusRoute } from "./voice.ts";
import { checkUpdateRoute, startAppRoute, startUpdateRoute, updateRoute } from "./update.ts";
import { readAudioRoute, saveAudioRoute } from "./journal-audio.ts";
import { linkAgentRoute, modelsRoute } from "./models.ts";
import { claudeFileRoute, linkedAgentRoute } from "./linked-agent.ts";
import { restartRoute, storageRoute } from "./home-server.ts";
import { getPrivacy, putPrivacy } from "./privacy.ts";
import { getIntakePrivacy, putIntakePrivacy } from "./intake-privacy.ts";
import { onlineRoute, signInRoute } from "./online.ts";
import { approveClaimRoute, deleteDeviceRoute, devicesRoute, pairClaimsRoute, pairCodeRoute, refuseClaimRoute, renameDeviceRoute } from "./devices.ts";
import { getSetup, putSetup } from "./setup.ts";
import { toolCheckRoute } from "./tool-check.ts";
export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type Handler = (c: Ctx, rest: string) => unknown;

export interface Route {
  method: Method;
  path: string;
  prefix?: boolean;
  tool: string;
  summary: string;
  use?: string;
  handler: Handler;
  owner?: boolean;
  mcp?: false;
  raw?: true;
  local?: true;
}

const HIDDEN = { mcp: false } as const;

const r = (method: Method, path: string, tool: string, summary: string, use: string, handler: Handler, extra: Partial<Route> = {}): Route => ({ method, path, tool, summary, ...(use && { use }), handler, ...extra });

export const ROUTES: Route[] = [
  r("POST", "/api/add", "add", "Add a thought. A person or subject files it; a tag only labels it; journal keeps it whole.", "Use for any new thought or to-do.", addRoute),
  r("POST", "/api/done", "done", "Tick a to-do, with an optional note and follow-up. A repeating one moves to its next date.", "Use when a to-do is finished.", doneRoute),
  r("POST", "/api/move", "move", "Give a to-do a new When.", "Use to put a to-do off, or on hold.", moveRoute),
  r("POST", "/api/drop", "delete_todo", "Delete a to-do. It stays on the timeline as dropped.", "Use when a to-do no longer matters.", dropRoute),
  r("POST", "/api/edit-todo", "edit_todo", "Change a to-do's words, priority, date, goal or home note in one write. What you leave out stays.", "Use to change a to-do.", editTodoRoute),
  r("POST", "/api/skip", "skip", "Move a repeating to-do to its next date without marking it done.", "Use when the owner skips one time.", skipRoute),
  r("POST", "/api/stop-repeat", "stop_repeat", "Make a repeating to-do a one-off. Its date stays.", "Use when the owner stops a repeat.", stopRepeatRoute, HIDDEN),
  r("POST", "/api/reopen","reopen", "Mark a done to-do not done. It goes back on the list.", "Use when a to-do was ticked by mistake.", reopenRoute, HIDDEN),
  r("POST", "/api/undo", "undo", "Undo one change: the one with this id, or else the newest. A whole sort is one change.", "Pass the undo_id the write gave back.", undoRoute),
  r("GET", "/api/look", "get_look", "Read the current look pack.", "", getLook, HIDDEN),
  r("PUT", "/api/look", "set_look", "Save a look pack. Writes me/look.json.", "", putLook, HIDDEN),
  r("GET", "/api/plugins", "list_plugins", "Every plugin with its state and setup fields, without secret values.", "Use to see all plugins.", getPlugins, HIDDEN),
  r("PUT", "/api/plugins", "set_plugin", "Turn a plugin on or off, or set its fields. Owner only.", "", putPlugin, { owner: true, ...HIDDEN }),
  r("POST", "/api/plugins/connect/", "connect_plugin", "Start the sign-in of a plugin in the browser of the home server. Home server only.", "", connectRoute, { prefix: true, owner: true, local: true, raw: true, ...HIDDEN }),
  r("GET", "/api/find", "find", "Find notes by words and meaning. Gives notes that match, not answers.", "Filter by type, tag, area or status. Read a note before you state a fact.", findRoute),
  r("GET", "/api/ask", "ask", "The note lines that may answer a plain question, each with its place.", "Use first for a question. Answer only from them, or say the brain lacks it.", askRoute),
  r("POST", "/api/ask/answer", "start_answer", "Start a home helper answer to a question from the lines it found. Owner only.", "", startAnswer, { owner: true, ...HIDDEN }),
  r("GET", "/api/ask/answer", "read_answer", "Read a home helper answer by id. Owner only.", "", readAnswer, { owner: true, ...HIDDEN }),
  r("POST", "/api/changes/answer", "start_changes_answer", "Start a home helper summary of how one subject changed. Owner only.", "", startChangesAnswer, { owner: true, ...HIDDEN }),
  r("GET", "/api/references", "find_references", "Every note that points at one note, by relation, link part, or inline link.", "Use to find all links to a note.", referencesRoute),
  r("GET", "/api/todos", "todos", "One to-do view: today, soon, no-date, on-hold, by-goal or all.", "Use to get to-do refs.", todosRoute),
  r("GET", "/api/today", "today", "Today: overdue and due to-dos and events.", "Use to plan the day.", todayRoute),
  r("GET", "/api/notes/", "read_note", "Read one note with its backlinks and card.", "Use after find, with the note path.", oneNote, { prefix: true }),
  r("GET", "/api/goals", "goals", "goals: active goals in order, each with its next to-do. stopped: paused, done and archived goals.", "Use to see goal progress.", goalsRoute),
  r("GET", "/api/goals/", "goal", "One goal: targets with rows, to-dos toward it, history, linked goals, people, notes and decisions.", "Use with a goal slug or path from goals.", goalRoute, { prefix: true }),
  r("GET", "/api/note-goals", "note_goals", "The goals one note links to or is linked from.", "Use to show a note's goals.", noteGoalsRoute, HIDDEN),
  r("POST", "/api/cross-off", "cross_off", "Tick a goal target, or one of its rows, dated today.", "Use when the owner hits a target or a row.", crossOffRoute, HIDDEN),
  r("POST", "/api/targets", "save_target", "Add, change or delete one goal target with its rows. Ticked rows stay when a target changes.", "Read the goal first.", targetsRoute, HIDDEN),
  r("POST", "/api/file-names", "fix_file_names", "Give each note the file name of its title and fix every link to it.", "Use in a clean-up. Dry run first.", fileNamesRoute),
  r("POST", "/api/goal-order", "order_goals", "Set the order of active goals. Goals left out come after the named ones.", "Use to sort goals.", goalOrderRoute, HIDDEN),
  r("POST", "/api/goal-ties", "link_goals", "Link two goals: related, blockedBy or blocking. none removes the link.", "Use when one goal waits on another.", goalTiesRoute, HIDDEN),
  r("POST", "/api/goal-fields", "edit_goal", "Change a goal's name, about, why, when, status, life areas or notes.", "Use to edit, pause, finish or archive a goal. A pause needs back, a date.", editGoalRoute, HIDDEN),
  r("GET", "/api/decisions/", "decision", "One decision: status, decide-by to-do, goals and what was decided.", "Use with a decision slug or path.", decisionRoute, { prefix: true }),
  r("POST", "/api/sort", "sort", "Sort a capture or journal note into subjects. A capture is deleted; a journal stays whole.", "Use on an item from unsorted.", sortRoute),
  r("GET", "/api/unsorted", "unsorted", "How many captures and journal notes wait, and which.", "Use before you sort.", unsortedRoute),
  r("GET", "/api/sorted", "sorted", "Lines the sorter filed, by subject, with kind and whether to check.", "Use to review or fix sorting.", sortedRoute),
  r("POST", "/api/move-line", "move_line", "Move a filed line to another subject. It clears the check mark.", "Use when a line sits in the wrong subject.", moveLineRoute),
  r("POST", "/api/delete-line", "delete_line", "Delete one filed fact or feeling line.", "Use when a filed line is wrong.", deleteLineRoute, HIDDEN),
  r("POST", "/api/close-question", "close_question", "Mark one open question done. The line stays.", "Use when a question needs no answer.", closeQuestionRoute, HIDDEN),
  r("POST", "/api/tags", "tag", "Add or remove #tags on one line, or on a note with no line. Nothing moves.", "Use to label a to-do, note, person, place or thing.", tagsRoute),
  r("GET", "/api/tags", "tags", "Every tag in use, with how many things name it.", "Read before you tag, to reuse a tag.", tagListRoute),
  r("POST", "/api/notes", "make_note", "Make a note from a type and a title.", "Use for a new goal, decision or project.", makeNote),
  r("DELETE", "/api/notes/", "delete_note", "Delete a note. It moves to the archive.", "Use only when asked.", deleteNote, { prefix: true, ...HIDDEN }),
  r("PUT", "/api/notes/", "edit_note", "Save an edited note: body, title, first related link or journal date. Needs the hash it was read at.", "Read the note first.", editNote, { prefix: true }),
  r("POST", "/api/force-push", "force_push", "Write a device's version of a note in. It replaces the note, or adds it again if it is gone.", "Use for a change the server refused.", forcePushRoute, HIDDEN),
  r("GET", "/api/relations", "relations", "The relations of one note, both ways.", "Use to see who or what a note links to.", relationsRoute),
  r("POST", "/api/relations", "add_relation", "Link two notes, with an optional role and time.", "Use when the owner names a tie between two notes.", addRelation),
  r("GET", "/api/log", "log", "The last changes, newest first, and which can be undone.", "Use before undo.", logRoute),
  r("GET", "/api/drafts", "drafts", "Saved adds, sorts and builders that were cut off.", "Use to pick a flow back up.", listDrafts, HIDDEN),
  r("POST", "/api/drafts", "save_draft", "Save a step of an add, sort or builder so it can resume.", "Use during a long flow.", saveDraft, HIDDEN),
  r("GET", "/api/drafts/", "read_draft", "One saved draft.", "Use with an id from drafts.", oneDraft, { prefix: true, ...HIDDEN }),
  r("DELETE", "/api/drafts/", "delete_draft", "Delete a saved draft.", "Use once a draft is not needed.", dropDraft, { prefix: true, ...HIDDEN }),
  r("POST", "/api/agent-token", "agent_token", "Make a new agent token. Owner only.", "", newAgentToken, { owner: true }),
  r("DELETE", "/api/agent-token", "revoke_agent_token", "Revoke the agent token. Owner only.", "", revokeAgent, { owner: true }),
  r("GET", "/api/notes", "notes_since", "Notes changed since a time, with their meaning vectors, for the app's copy.", "Prefer find.", notesSince, HIDDEN),
  r("GET", "/api/card", "card", "The subject card for some words.", "Use for all about one person or subject.", cardRoute, HIDDEN),
  r("GET", "/api/changes", "changes", "Every dated line about one subject, newest first, with where each came from.", "Use to see how a subject changed.", changesRoute),
  r("GET", "/api/list", "list", "List notes by type, tag, area or status.", "Use to browse.", listRoute, HIDDEN),
  r("GET", "/api/cal.ics", "calendar", "The calendar feed.", "Use for dated items as iCalendar text.", calendarRoute, HIDDEN),
  r("GET", "/api/reports/", "report", "A report: today, weekly or area/<slug>.", "Use for a Markdown summary.", report, { prefix: true, ...HIDDEN }),
  r("POST", "/api/inbox", "inbox", "The app's add. A to-do waits in the inbox to be sorted, unless it has a date and a reference.", "Prefer add.", appAddRoute, HIDDEN),
  r("POST", "/api/people", "add_person", "Make a Person note.", "Use when someone new comes up.", addPerson, HIDDEN),
  r("POST", "/api/journal", "add_journal", "Add a journal entry, whole, as its own note. It waits to be sorted.", "Use for a dated journal entry.", addJournal, HIDDEN),
  r("POST", "/api/note-entry", "add_note_entry", "Add a dated entry under the # Notes heading of one note.", "Use to add a note to a person or subject.", addNoteEntryRoute, HIDDEN),
  r("POST", "/api/wins", "add_win", "Add a win with no goal under # Wins in General.", "Use for a win the owner names.", addWinRoute, HIDDEN),
  r("POST", "/api/subjects", "add_subject", "Make a Place or Thing note.", "Use for a new place or thing.", addSubject, HIDDEN),
  r("POST", "/api/inbox-drop", "drop_capture", "Take a capture out of the inbox into the archive.", "Use for a capture not worth keeping.", inboxDrop, HIDDEN),
  r("POST", "/api/files", "add_file", "A text file becomes a note.", "Use to keep pasted text whole.", addFile, HIDDEN),
  r("POST", "/api/birthday", "set_birthday", "Set a person's birthday.", "Use with the Person note path.", setBirthday, HIDDEN),
  r("GET", "/api/intake/next", "intake_next", "Open intake questions.", "Use to start an intake.", intakeNext),
  r("GET", "/api/intake/answers", "intake_answers", "Each answer in Me with its older answers.", "", answersRoute, HIDDEN),
  r("GET", "/api/intake/status", "intake_status", "Where the intake stands: the track, each stage and the next one.", "Use before an intake to pick the next stage.", intakeStatusRoute),
  r("POST", "/api/intake/save", "intake_save", "Save an intake answer.", "Use after the owner answers.", intakeSave),
  r("POST", "/api/intake/skip", "intake_skip", "Park an intake question.", "Use when the owner passes.", intakeSkip),
  r("POST", "/api/intake/track", "intake_track", "Change the intake track to work or self. Stages already done stay done.", "Use when the owner picks where to start, or changes track.", intakeTrack),
  r("GET", "/api/jobs", "jobs", "Whether the home helper is on, and its jobs on file asks, newest first.", "Read before a file ask, so you skip one a job is doing.", jobsRoute),
  r("POST", "/api/jobs", "start_job", "Start a home helper job on a file ask. Owner only.", "", startJob, { owner: true }),
  r("POST", "/api/jobs/retry", "retry_job", "Try a failed job again. Owner only.", "", retryJobRoute, { owner: true }),
  r("POST", "/api/jobs/stop", "stop_job", "Stop a waiting or working job. Owner only.", "", stopJobRoute, { owner: true }),
  r("GET", "/api/groups", "groups", "Groups of items the home helper found in intake answers and splits, waiting for the owner's check.", "", groupsRoute, HIDDEN),
  r("POST", "/api/groups/keep", "keep_group", "File the kept items of one group in one change, then close it. Owner only.", "", keepGroupRoute, { owner: true, ...HIDDEN }),
  r("GET", "/api/goal-ideas", "goal_ideas", "Goal ideas the home helper kept, waiting for the owner.", "", goalIdeasRoute, HIDDEN),
  r("POST", "/api/goal-ideas/decline", "decline_goal_idea", "Remove one waiting goal idea. Owner only.", "", declineIdeaRoute, { owner: true, ...HIDDEN }),
  r("POST", "/api/groups/queue", "queue_groups", "Make a group for each saved intake answer that has none. Owner only.", "", queueGroupsRoute, { owner: true, ...HIDDEN }),
  r("POST", "/api/voice", "voice", "Turn a recording into text on the home server. Only the text is kept.", "", voiceRoute, { raw: true, ...HIDDEN }),
  r("GET", "/api/voice", "voice_ready", "Whether voice is set up on the home server.", "", voiceStatusRoute, HIDDEN),
  r("POST", "/api/journal/audio", "journal_audio", "Keep the recording of a spoken journal entry.", "", saveAudioRoute, { raw: true, ...HIDDEN }),
  r("GET", "/api/journal/audio", "journal_audio_read", "The recording of a spoken journal entry.", "", readAudioRoute, HIDDEN),
  r("GET", "/api/update", "update_status", "The version, the latest release and its notes. Reads a saved file.", "", updateRoute, HIDDEN),
  r("POST", "/api/update/check", "check_update", "Look for a new release once.", "", checkUpdateRoute, HIDDEN),
  r("POST", "/api/update", "start_update", "Start the update to the latest version. Owner only.", "", startUpdateRoute, { owner: true, ...HIDDEN }),
  r("POST", "/api/update/app", "start_app_update", "Put the new app on your devices again. Owner only.", "", startAppRoute, { owner: true, ...HIDDEN }),
  r("GET", "/api/privacy", "get_privacy", "Whether AI is on, and the private word list. Owner only.", "", getPrivacy, { owner: true, ...HIDDEN }),
  r("PUT", "/api/privacy", "set_privacy", "Turn AI on or off, or save the private word list. Owner only.", "", putPrivacy, { owner: true, ...HIDDEN }),
  r("POST", "/api/tool-check", "tool_check", "Say if a tool call in the notes folder may run. Owner only.", "", toolCheckRoute, { owner: true, raw: true, ...HIDDEN }),
  r("GET", "/api/intake/privacy", "get_intake_privacy", "How much of each intake part goes in the notes. Owner only.", "", getIntakePrivacy, { owner: true, ...HIDDEN }),
  r("PUT", "/api/intake/privacy", "set_intake_privacy", "Save how much of one intake part goes in the notes. Owner only.", "", putIntakePrivacy, { owner: true, ...HIDDEN }),
  r("GET", "/api/storage", "storage", "The space the notes folder uses, in bytes: recordings, files and notes.", "", storageRoute, HIDDEN),
  r("POST", "/api/restart", "restart_server", "Answer, then stop the server. launchd starts it again. Owner only.", "", restartRoute, { owner: true, ...HIDDEN }),
  r("GET", "/api/models", "models", "The local models that run on the home server. Home server only.", "", modelsRoute, { local: true, ...HIDDEN }),
  r("PUT", "/api/agent", "link_agent", "Link a local model after a short test chat. Home server only.", "", linkAgentRoute, { local: true, raw: true, ...HIDDEN }),
  r("GET", "/api/online", "online", "How far the setup that puts the brain online is. Home server only.", "", onlineRoute, { local: true, ...HIDDEN }),
  r("POST", "/api/online/sign-in", "online_sign_in", "Start the Cloudflare sign-in in the browser of the home server. Home server only.", "", signInRoute, { local: true, raw: true, ...HIDDEN }),
  r("GET", "/api/devices", "devices", "The paired devices, from the Worker. Home server only.", "", devicesRoute, { local: true, ...HIDDEN }),
  r("PATCH", "/api/devices/", "rename_device", "Rename a paired device. Home server only.", "", renameDeviceRoute, { prefix: true, local: true, raw: true, ...HIDDEN }),
  r("DELETE", "/api/devices/", "delete_device", "Delete a paired device. Its key stops at once. Home server only.", "", deleteDeviceRoute, { prefix: true, local: true, raw: true, ...HIDDEN }),
  r("POST", "/api/pair/code", "pair_code", "A new code that pairs one device, from the Worker. Home server only.", "", pairCodeRoute, { local: true, raw: true, ...HIDDEN }),
  r("GET", "/api/pair/claims", "pair_claims", "The devices that wait for an approval, from the Worker. Home server only.", "", pairClaimsRoute, { local: true, ...HIDDEN }),
  r("POST", "/api/pair/claims/", "approve_claim", "Approve one device that waits. Home server only.", "", approveClaimRoute, { prefix: true, local: true, raw: true, ...HIDDEN }),
  r("DELETE", "/api/pair/claims/", "refuse_claim", "Refuse one device that waits. Home server only.", "", refuseClaimRoute, { prefix: true, local: true, raw: true, ...HIDDEN }),
  r("GET", "/api/agent", "linked_agent", "Which agent is linked, whether there is an agent token, and the time of its last call.", "", linkedAgentRoute, HIDDEN),
  r("GET", "/api/agent/claude-file", "claude_file", "The file that links Claude's desktop app. It holds no token. Home server only.", "", claudeFileRoute, { local: true, ...HIDDEN }),
  r("GET", "/api/setup", "get_setup", "Whether the first setup is open, and the parts the owner skipped. Home server only.", "", getSetup, { local: true, ...HIDDEN }),
  r("PUT", "/api/setup", "set_setup", "Save the state of the first setup and the skipped parts. Home server only.", "", putSetup, { local: true, ...HIDDEN }),
  r("POST", "/api/helper/warm", "warm_helper", "Load the home helper's model. Owner only.", "", warmHelper, { owner: true }),
];

export function matchRoute(method: string, pathname: string): { route: Route; rest: string } {
  const exact = ROUTES.find((x) => !x.prefix && x.method === method && x.path === pathname);
  if (exact) return { route: exact, rest: "" };
  const pre = ROUTES.find((x) => x.prefix && x.method === method && pathname.startsWith(x.path));
  if (pre) return { route: pre, rest: pathname.slice(pre.path.length) };
  const known = ROUTES.some((x) => (x.prefix ? pathname.startsWith(x.path) : x.path === pathname));
  throw new HttpError(known ? 405 : 404, known ? "Method not allowed." : "Not found.");
}
