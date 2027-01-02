# Intent: Search

**Intent:** get any fact, to-do or note back in seconds, by words or by a plain question, anywhere.

## Problem

- Facts like a birthday, a med name or a party date are buried in notes.
- A list of file matches does not answer a plain question.

## Aims

1. The Search tab is quick first. A word search shows matching notes and to-dos in under a second. The results do not move when an answer comes.
2. Search also finds entries that mean the same thing in other words. Words and meaning work together in one list.
3. A plain question ("when is Sam's party?") gets a short answer in large type, right under the results, then the notes it came from. A query that ends in "?" starts the answer by itself.
   When the search names a subject, such as a person, that subject's card comes first.
4. An Ask page, reached from Search and Brain, takes any question and gives the same answer.
5. A subject's timeline lists every dated line about it, newest first. It opens from a person's page and from Search.
6. To-do results can be ticked from the result list.
7. Search works anywhere, offline too, even when the home server cannot be reached.
8. Before and while the owner types, Search offers smart suggestions: recent items, likely subjects, likely kinds.
9. With no model, a question shows what the notes say: the subject card first, then the dated lines that match, newest first.

## User

The owner, when they need one fact fast, often on a small screen and away from home.

## Constraints

- The Search tab is the only place that searches the whole brain.
- No filter chips. Smart suggestions narrow the results.
- Results show names, never raw Markdown or link syntax.
- Word search reads the SQLite FTS5 index on the home server. It ignores accents and finds part words.
- Meaning search uses a small local embedding model, about 23 MB, run inside brain. The same model runs on the server and on the device, so results match.
- Meaning search covers English. Other languages, such as Japanese and Spanish, are found by word search only.
- Offline, the device searches its own read-only copy: a light word index plus stored meaning vectors.
- The device loads the model on its first search. Until it loads, word search still works.
- The app installs to the home screen of a device. It asks the browser for lasting storage, so the browser does not clear it.
- No AI service is needed for search.
- A plain question always gets the lines it matched, each linked to its note and line. The local model add-on, when on, adds one short answer when the owner taps "Get an answer", asks on the Ask page, or types a query that ends in "?". Each claim links to a line it used. A plain word search never calls the model. With it off, a Claude chat the owner starts can answer the same question.
- An agent that asks gets lines, never a ready answer. The reply is plain text. It says which words of the question no line holds, and it sets apart the lines from notes the question does not name. An agent's search says why each note matched: by name, by words or by meaning. Reason: an agent that gets lines near the topic, with no sign that they miss the question, makes an answer up.

## Not built yet

This file is the intent. The app does not do these parts yet. The step IDs are in [roadmap.md](../roadmap.md).

- The short answer in large type, and the answer that starts on "?" (aim 3). Steps Q4 and Q9.
- The Ask page (aim 4). Step Q12.
- The subject timeline (aim 5). Step Q6.
- Suggestions for likely subjects and likely kinds (aim 8). Search shows recent searches today. No roadmap step.
- The dated lines under the subject card when there is no model (aim 9). Step Q4.
