# bot — CLI spec

The spec of `bot`, Bottega's command line: the model of jj Lanes and every command that reads or writes it. This is pass 1 of Bottega. The decisions that cover the whole project are in [`../SPEC.md`](../SPEC.md); the app that shows and drives `bot` is specified in [`app.md`](app.md).

**Status: in discussion.** This file records what the person has decided and what is open. The design is written as the discussion settles it, not before.

The input is orca-jj SPEC Part 1 (§1 to §9) and the log's "Version control" and "Agent orchestration" strands, in the local-only folder `../docs/orca-jj/` (not in git; see [`../AGENTS.md`](../AGENTS.md)). They are cited as `orca-jj SPEC §n` and `Cautions n`. Quoted text is the person's own words; a reading in square brackets is the agent's.

## Said by the person (2026-12-03)

- **The setup verb is an outstanding to-do.** "we have as a sort of an outstanding to-do is the setup verb. Slash the init verb for bot." Its inputs: orca-jj SPEC §3.1 (the hidden worktree, and point 5: `ojj init` prepares nothing for the project's tools), §9.13 (`init` as a setup wizard), Cautions 18 and 27.
- **Where the worktree lives is open, for later.** "One part of me thinks that the sort of linked work tree should not be within the same folder structure but should be somewhere else, a special folder somewhere, but maybe that's not required. But that's a decision we can make later."
- **Root tools walking into `.jj-lanes/` is accepted for now.** "on the root tools, walk into JJ lanes, it's fine for now". Found on 2026-12-03 in this repository: run from the main checkout, Prettier checks every file under `.jj-lanes/` and ESLint does not ignore it; `tsc -b` and Vitest do not walk in.

## The command surface (the person, 2026-12-03, after reading Part 1)

Dictated, so some words are the transcriber's; a reading in square brackets is the agent's. These are directions, not yet a settled command list.

- **It needs better organisation.** "there's a review system, there's an attribution system, there's a branch system, person view, landsync and close. The settling a new branch, and then agents. and setting up structure in their hooks. I feel like some of this stuff needs to be better organized."
- **Review is the model to follow.** "the review system I like because it's sort of like, you can almost imagine it as a kind of extension that you have bought to review and then a series of subterms that make a lot of sense."
- **The noun comes first.** "OJJ branch clothes [close] would make more sense than close branch, and same thing with agent. Should be agent close."
- **Branch verbs move under `branch`.** "I'm not a fan of depend. Remove re [rename], also definitely not depend or rename, or maybe land close, and sync. Like I, well, sync is fine, but land should be, should be branch land." And: "plausibly, also like branch hide and branch unhide."
- **`sync` stays at the top level.** "sync is fine".
- **`agents seen` is fine as it is.** "Agent Scene [seen] is fine".
- **Hooks and skills are not top-level features.** "I'm not entirely sold about the skills and hooks being some top level feature. I feel like they should probably be a kind of part of setup, or in, or rather in it [init], I think." And: "I don't see a user manually doing any of this, however, maybe occasionally, like, say there is an update, you, you may need to reinstall. The point is, I never really want those as like as visible to the agent to really see those, etc. Oh, may maybe you do."
- **Unsure about `switch`.** "I don't quite know how our switch mechanism works, I have to look into that." And: "I'm not certain about what branch, like, should be branch switch".
- **Unsure about intents, leaning to remove.** "I feel Like might get rid of the intense [intent] system as it's slightly overcomplicates things."

## The command groups (agreed by the person, 2026-12-03)

Proposed by the agent from the directions above; the person: "I think this is correct. The only one that I think needs maybe a bit of discussion is depend".

| Group | Commands | Change from `ojj` |
| --- | --- | --- |
| Workspace | `bot`, `bot graph`, `bot sync`, `bot init` | `init` takes in hooks and skills |
| Branch | `bot branch new`, `close`, `land`, `depend`, `rename`, `hide`, `unhide`, `diff` | all but `new` were top-level |
| Agent | `bot agent new`, `close`, `wait`, `seen`, `switch` | `agent` and `agents` become one noun; `switch` moves here because it changes which lane a session is on and moves no files |
| Review | `bot review …` | unchanged |
| Attribution | `bot hunks`, `bot commit`, `bot absorb` | unchanged, top-level |

- **`init` has two parts, chosen by flag.** "when we get to what bot init does, part of it is to do with the work tree, and part of it is to do with setting up the agent. And I would say we should do something like bot init — all, which is the default — agents, which is hooks and skills, and then — work tree or something like that. Or maybe workspace." So: `bot init` (all, the default), `bot init --agents` (hooks and skills), and `bot init --worktree` or `--workspace` (name not chosen).
- **Intents stay for now, to be replaced by notes.** "Maybe the better approach is to use some kind of note system instead of an intense [intent]. So maybe leave intents in and say that it will, it should be phased out for notes soon as a to do." What a note is has not been discussed.
- **`depend` takes one branch and names its parents, its children, or both.** First: "You should be able to do like branch, bot branch, depend, and then it should be A depends on B, i.e., A is a parent of B, and that should be so parent branch, child branch." Then, settling the direction: "you do depend and then it's a node, and then you can either do — Children and then a list of children, and then — Parents and then a list of parents, and those are both optional, but you have to have at least one." Then, replacing that with add and remove: "it's bot branch depend, and then either add or remove, and in both cases, you've then put the branch and then a set of parents and children. It does a, it adds the sets in the add case and it subtracts the sets in the remove case, and if they weren't didn't exist in at the start when you remove them, I think it should say that you, it should error and say you, these don't exist, and there should be an optional force as well."
  - So: `bot branch depend add <branch> [--parents <branch>…] [--children <branch>…]` and `bot branch depend remove <branch> [--parents <branch>…] [--children <branch>…] [--force]`, with at least one of the two lists.
  - Why not replace: "you don't want to accident like if you basically need to add a new parent, you don't want to accidentally Drop old parents."
  - The command says what it did: "the CLI should communicate exactly that behavior."
  - What must be refused: "the contract should reject anything that would somehow break attribution, i.e., there would now be contestation on a line that it cannot be resolved through the dependency tree."
  - What it is for: "If I'm orchestrating something new, I will presumably want to add like here is like the start task, and here then the follow up task, etc. We got to just think of the most ergonomic way of doing this, of specifying the DAG".
  - Agreed on 2026-12-03 ("Yep, I'm happy with that"), as the agent proposed them:
    - `--force` only skips the error for a dependency that was not there. It never allows a change that would conflict (orca-jj SPEC §4.5.1).
    - Adding a dependency that is already there is an error too, naming it, with nothing changed.
    - Removing a branch's last parent puts it on trunk, and a dependency that would make a cycle is refused, as in `ojj`.
- **`bot branch new` takes `--parents` and `--children`, and is `new` then `depend add`.** "I think you can do branch new parents but also children as well. So it's just like a short, it basically should correspond to doing branch new followed, and it should literally almost be implemented as branch new the branch and then branch depend add". So `bot branch new <branch> [--parents <branch>…] [--children <branch>…]`, in place of `ojj branch new --on`.
- **`init`'s second flag is `--workspace`.** "Dash workspaces [`--workspace`] for the init-second flag."

## Commit, attribution and propagation (the person, 2026-12-03)

To be discussed before the on-disk format. Nothing here is designed yet: these are the person's working model and the questions it raises, in their words (dictated).

- **It comes first, and it is the hardest part.** "before I think we get to the on-disk format, and by the way, it's like a total mess. I think we need to go through the basically how commit works, i.e., propagation, because I think that will inform the lock reading, branch-based megabird [megamerge] merge idea." And: "to me that seems like the most complex out of all our ideas."
- **The unit of attribution is the line, and the notion is not yet precise.** "what is the unit of attribution? And I'm so far feeling it's the idea of lines that are there then attributed to multiple branches, one or more branches." But: "there's obviously a line on main, and then that line transforms across the branches and then across the final workspace. I don't think we've quite got the notion of this branch cares about this line yet. The notion of line is a little bit hazy."
- **Once a line is identified, attributing it is the easy part.** "it involves an automatic inspection of what was edited. And in most cases where you call edit file, it gets automatically attributed, and the cases where there are like more complex shell commands that do like a replace all in repository, then the agent is asked to manually attribute a line to them based on hunks that are uncommitted."
- **Changes happen in the workspace and gather attributions until committed.** "changes always happen in the workspace, and while the change is not yet committed, it is accumulating attributions to other branches."
- **Commit takes the hunks attributed to a branch.** "when you get to the phase where you would like to commit a branch that corresponds to getting all hunks that are attributed to it and seeing if you can commit them. And you can trivially commit them if there are no, if it's the only branch that it is attributed to."
- **Attribution is about the uncommitted change, not the line's history.** With B depending on A, and B changing a line A once touched: "B cares about that line because it's a hunk relative to what is committed across all of the branches. Before B starts editing the line, there are no differences. Then B starts to edit, and you're basically saying oh, B would like this change to happen. I think it's fine for it to just be associated with beer [B]. You don't have to worry that A may have originally touched an, a historical version of that." And as a definition: "attribution almost is the idea that. This branch cares about this uncommitted change within the workspace."
- **The hard case: a change for A on a line B later changed.** "everything is committed, so there's nothing in the workspace. A then makes a change to a line that B later changes. You can't just save the diff on top of A because B had transformed it, and so if you just were to save the line as is as a diff, then you're including stuff that happened in B." And: "A change may be associated with B, it may be associated with A; if it's associated with A, it's more complicated if B had touched that line."
- **Asked for:** the old solution explained, and the scenarios in the person's Obsidian note (`Biosphere/Seed/Version Control Scenarios.md`) checked against it. "maybe this will help me understand what our current solution is because I haven't, haven't quite got that yet, an intuition or explanation for it".

Second round, the same day, after reading the old solution (dictated):

- **What is attributed: uncommitted hunks in the workspace.** "one is what are we attributing? And at present, the best answer is uncommitted hunks in workspace. And we haven't quite said how those are derived, but like intuitively, it is the changes that are made in the workspace, which is a mega merge of all the other branches that has not yet been committed."
- **Attribution is always to a branch; the agent is how it gets there.** "the idea that an attribution is to an agent, not a branch, like that does not matter. It's always to a branch, but the point is that because agents are associated with branch, that is how the attribution propagates back to a branch".
- **The person's own edits need a current branch.** "should a user do some editing of a file that actually, you need to have a get butler [GitButler] style set where you're actually, what branch you're currently working on to push it back."
- **Being attributed to one branch is necessary to commit, not sufficient.** "you can commit stuff if attribution is only attributed to XYZ ... I think it's just like to one. That seems like a necessary, but not enough."
- **Attribution must survive hunks changing.** "hunks change and we want attribution to still work, to still be preserved after composition ... You've got to answer the carry over of attribution question."
- **Leaning to split a hunk by who touched which lines.** One agent changes line one, then another changes lines one and two: "You kind of almost want the second hunk to be split into 2 where the first one is attributed to 2 and the second one is only attributed to one? Potentially." (`ojj` does not split here: a change that overlaps an existing region becomes one region covering both, owned by both, so the whole of it is contested.)
- **A hunk attributed to several branches is blocked from commit.** "if a hunk is attributed to multiple, what does this block committing? Answer I think should be, if I'm not mistaken, yes." How it is unblocked comes later: "we need to think about dependencies, we need to think about order, and then the like this plan to commit. We've got to think about like the concurrency, and we've got to see how that relates to Jujitsu."
- **Two separate problems.** On the notes' "dissect" and "articulate": "That's kind of two points actually. The multiple, one is multiple attribution, and then the other is like overlapping hunks."
- **Append-only is not a requirement.** "this append-only idea was like an old idea that is more in the design space of how you may implement some of these."
- **A way to see the graph** ("a bit philosophical and it just may not be correct"): "I really wanted to interpret a repository as version control as a sequence of code evolution, where each step transforms the code in a consistent way, i.e., it still passes static analysis, whatever. And each branch in PR is supposed to represent one logical change." And: "the dependencies or the transitions represent a change, and the nodes represent a particular state of the code".
- **Not sure of their own notes, or of jj.** "There are parts of my notes that I'm not quite sure are correct, and we need to think about. I think the first thing is I don't really know how jujitsu [Jujutsu] works, and so maybe the idea of propagation is already addressed."

Third round, the same day (dictated): attribution is a record, and whether a change can be committed is a separate question.

- **Attribution and committability are two things.** "I think you almost have to separate the notion of attributing chunks [hunks] from the idea of is this committable? Let's say that an Agent A touches that line and it touches that hunk, you still want to record the idea that A had made this change to the workspace. And then you need to use that information and the whole graph information to know if it can actually claim that work in the end, which is when it goes to commit."
- **The definition of attribution.** "the simplest definition of attribution is basically an assignment of hunks To the agents and therefore the branches that had made those changes. Any agent in the branch is free to make changes. Okay? The idea of conflicts can come later."
- **Attribution is never a conflict.** "attribution should not, by default, create, in my opinion, create a conflict. It is not itself a conflict because whatever if you can perfectly attribute a change, a delta in the hunks to a branch or agent, and that attribution is correct. And there's no, you're not contesting who owns it because the contribution is just I had made this change, that is what has happened, I record it."
- **Contestation happens at commit.** "It's really contestation happens at the commit phase when you have to say this change that was made needs to now get saved, not in the workspace, but needs to kind of be projected back to a particular branch. And then we have our case analysis of conflicts".
- **The workspace's hunks change one step at a time, and each step has one author.** "Ideally, what you have is that all edits, like the set of hunks in the workspace, transitions step by step, and we would hope this happens in a threat-safe [thread-safe] manner or like one step at a time serially, and then on each of these steps, you it is possible to know which agent had made the change. Okay? Strictly which agent had made the change and then strictly what the changes were".
- **A change nobody is recorded as making is unowned.** "when a change is basically detected in the repo ... And you realize that it's not associated With any, it's not attributed to anything. It becomes unowned."
- **The carry-over rule is still missing.** "as you're editing this, the hunks change. So that's a real mind scratch, and you need to have a rule for how attribution goes across those hunk changes." And: "We still haven't got the carryover principle, but I hope that my step by step transformation of the set of hunks is a good direction."
- **Defer the complication.** "We're again trying to defer as much as possible, like the complication."

Proposed by the agent in reply, not decided:

- Keep the steps themselves as the record: an ordered list of changes to the workspace, each with its author and exactly what it changed. Who a current hunk is attributed to is then derived from the steps that wrote its lines, in order, so no rule has to carry attribution from one hunk to the next. A line one agent wrote and another then changed reads as two steps, in that order. This is the "micro commits" idea the person parked in their Logit note.
- "Contested" stops being a state of the record. It becomes a result of asking, at commit, whether one branch's steps on some lines can be expressed against that branch's head.
- The order of steps on a line is information for that question: a later step was built on the earlier one.

Fourth round, the same day (dictated): how the steps are captured.

- **Every mutation of the workspace is a transaction.** "I almost want to do something where every single mutation to the workspace is serialized as a transaction. And it basically takes the form of like setting the lock on the pre-tool call on the post-tool call; you do like effectively a git status ... You can then use this to determine. What is unattributed? Okay, and then assign it to that agent and then release the lock."
- **Skip the check for calls that change nothing.** "you can almost have like a slightly even cheaper roll [rule], which can skip that check when it thinks that there wasn't actually an edit of any kind. Like it was just a pure query."
- **Each step is a micro commit.** "allow you to determine how the diffs change per step, and that basically represents a micro commit."
- **Commit shows the final diff, not the history.** "you don't want to see, oh, here's how all the hunks trans transformed. You want to say here is the final diff. Please commit what is relevant to me".
- **The carry-over algorithm, in outline.** "you maintain what the current hunks are. When there is a transition because there was a change and you calculate with what the def [diff] changes, and you see how that differs from the hunks that you are currently maintaining. You therefore see where the changes are, where you need to Add attribution and where you need to split hunks." And: "I have to think about this algorithm. This is the core."
- **An undone hunk goes.** "There could be a case where some hunks disappear because the step was undone ... as long as there was a way to coordinate and ensure that the second agent that undid the changes is not acting against the interests of the first one. If we assume that that is the case, then We basically need to get rid of the hunk".
- **Asked:** "do we have a good system with the hooks and with Git to actually do that transitions over time? Does that make sense performance-wise? And do we have to think of another approach?"

Measured in this repository on 2026-12-03 (2,104 tracked files): `git status --porcelain` takes about 0.02 s, a diff of the working tree against the megamerge about 0.02 s, starting Node about 0.02 s. `ojj hunks`, which also takes a jj snapshot, takes about 1.8 s. The old hook handler measured 0.16 to 0.18 s per matched call, nearly all process start (orca-jj SPEC §5.5). Claude Code and Codex both offer a hook before and after a tool call.

Proposed by the agent in reply, not decided:

- An edit tool call needs no scan: its input already says exactly what changed. Only shell calls need the disk compared before and after.
- Do not hold one lock from before a call to after it. A shell call can run for minutes (a test run, a build), and every other agent's edits would wait. Record a marker before the call and compare after it. A shell call's change to a file is the caller's when the other agents' recorded steps on that file in between account for the rest of the difference, and unowned when two shell calls overlapped on that file.
- What no hook brackets stays unowned: the person's editor, a background process, a formatter that runs on save.

Fifth round, the same day (dictated): why the lock, and the carry-over in more detail.

- **The invariant.** "you basically want to do a perfectly serialized transition between sets of hunks with attributions. And you may call this the transition between attributed hunks, where the most recent set of attributed hunks is equal to the diff of the working tree at all times."
- **Why two tools must not run at once.** "you just need to make sure that two tools are not running at the same time, that it could be modifying the system, because then I don't think you know which did which." The race: "A edits, then B edits, then A finishes, then A starts doing its. Starts to do its like diff attributes also B's changes to itself, and then B does a diff and attributes nothing to itself. That's a problem."
- **Which calls are bracketed.** "Maybe you narrow down the checks, basically to edit tool calls and shell calls."
- **Micro commits may be stored later.** "The solution may be in the future that you actually store these kind of micro commits. These micro commits are basically the different hunks and their attributions per step."
- **Carry-over, step by step.** "you're going from ... hunks plus attributions to a new set of hunks plus attributions. You can generate the new set of hunks simply by using like the get defs [git diffs] ... you go through the old set of hunks plus attributions and you try to figure out how each of the hunks maps onto where the new old hunks go to. If an old hunk stays, still exists, then you just transfer it over ... with the attribution. Great, that should cover most cases, so that's very fast."
  - A hunk that is gone: "the hunk does not exist in the new one. It's removed."
  - A new hunk: "what you start off doing, is attributing that new hunk to the agent that had made the change. And then you may notice that this hunk overlaps with some old hunks, and at that stage, you then do the splitting up process".
  - Splitting: "take this hunk, split it into two hunks with the same attribution, and then you may have to add an additional". How exactly is not worked out: "I don't quite know how you do that".

Noted caution (the person: "I've made a note of it. You should make a note as well"): when one agent undoes another agent's uncommitted change, the hunk disappears and the first agent's work leaves the record with nothing said. The rule above assumes the two were coordinated; nothing enforces it.

Measured from the last 33 Claude sessions in the two lanes workspaces (2026-12-03), from the time a tool call was issued to its result: 2,044 shell calls, median 1.1 s, 90% under 6.8 s, 99% under 46 s, 17 over a minute, the longest 10 minutes; 459 edit calls, median 0.3 s, none over 1 s.

Proposed by the agent in reply, not decided:

- Take the lock as the person describes it, for edit calls and shell calls alike, since it makes the invariant simple and true. Its cost is only in the long shell calls: about 7% run over 10 seconds, and while one does, other agents' edits and shell calls wait.
- What the lock must handle: a call that never finishes (the lock needs an owner that can be seen to be gone), several calls of one agent at once (the lock is held per agent, not per call), and a command left running in the background, which writes after its bracket has closed.
- Carry-over by line, not by matching hunks: the step's own diff of a file (its text before against after) says which lines the step wrote and which it left alone. A line left alone keeps its attribution. A line the step wrote gets the step's agent, plus the attributions of the uncommitted lines it replaced. Hunks are then the runs of neighbouring lines with the same attribution, so the split falls out and no hunk has to be matched to another.

Sixth round, the same day (dictated): which shell calls take the lock, and doubts about carrying attribution by line.

- **Shell calls: a veto list, grown over time.** "for shell, we should just figure out what would be basically edits, would constitute edits. I think what for now, we just take a bit of an approximation and we slowly build up the detection of so-called mutating changes. You kind of want to predict in advance if there will be a mutation."
- **What goes on it.** "there should be some shell tools that more or less are like doing a replace to files ... Is it awk? Is it sed? Basically, whatever the common ones are should be in kind of the this is editable. LSP commands as well that are edits we can also put into the veto list, and we just kind of have a pretty conservative veto list."
- **Check it against real sessions.** "set up the veto list, redo your check, and see if that actually gets rid of a lot of the media [median] 90%, 99% cases actually in both Claude and Codex."
- **Deletes.** "I just don't know how we attribute. Things like deletes?"
- **Splitting a replace.** "it's a delete and an addition patch, and you want to split that. What does that even mean to split it ... it doesn't even make sense to split a delete an ad [add] because they kind of need to be in the same place. It's not like you can do, say, oh, I delete an ad is just a delete ad plus a delete ad, right? That are consecutive. I don't think that's true."
- **Contestation is the hard part.** "really where things get very hard is Contestation there. We don't think we have an answer yet."
- **By line: which lines, and what does commit do?** "You're saying you do it at the line level, but which lines, deleted or the added lines, and then ... when you go to commits, what are you actually doing? Like in Git and Jujitsu, can you stage at the line level? I don't think that makes sense. Or, but maybe your idea works. Maybe you just need to convince me more."

Measured (2026-12-03): every shell call since 1 October in 163 Claude session files (the Franklin and orca project folders, subagents included) and 248 Codex session files, 13,128 calls, each classed by a first, approximate list.

| Shell calls | Calls | Median | 90% under | 99% under | Over 10 s | Over 60 s |
| --- | --- | --- | --- | --- | --- | --- |
| All | 13,128 | 0.8 s | 4.3 s | 37 s | 638 | 92 |
| Known to read only | 8,964 | 0.7 s | 1.8 s | 13 s | 114 | 11 |
| Builds, tests, linters without a fix flag | 538 | 6.7 s | 42 s | 604 s | 221 | 39 |
| Not recognised (a script file, an unknown program) | 1,642 | 1.1 s | 7.1 s | 75 s | 105 | 21 |
| On the veto list | 1,984 | 1.3 s | 10 s | 67 s | 198 | 21 |

- Claude alone: 7,712 calls, 1,259 on the list (median 1.7 s, 90% under 12 s, 99% under 85 s). Codex alone: 5,416 calls, 725 on the list (median 0.9 s, 90% under 7 s, 99% under 58 s).
- Locking only the listed calls takes 85% of shell calls out of the lock, and cuts the holds over 10 seconds from 638 to 198 and those over a minute from 92 to 21. Locking the unrecognised calls as well gives 303 and 42.
- The listed calls are not shorter than the rest. Of the 198 over 10 seconds, 117 run an edit and a build, test or lint in one command line.
- Claude's 1,121 edit calls: median 0.3 s, 99% under 1.9 s, two over 10 s.
- The list misses things. One seen: a file moved out of the workspace into a temporary folder was classed as read only.

Checked (2026-12-03):

- Claude Code's LSP tool only looks things up (definitions, references, symbols, call hierarchy). It has no rename and no edit.
- The old code's unit is not a line. A region is the lines removed from the megamerge, the lines put in their place, and the owners (`src/owners/model.ts` in orca-jj; orca-jj SPEC §6.2). Either side can be empty. It is never divided; a later change that reaches into it joins it and adds an owner.
- Eight cases run through that code:

| Steps | Hunks recorded |
| --- | --- |
| Agent 1 replaces line b; agent 2 replaces the next line c | Two: b by agent 1, c by agent 2. Git shows one hunk. |
| Agent 1 replaces b; agent 2 rewrites that line and the next | One, contested |
| Agent 1 deletes b and c; agent 2 deletes the next line d | One, contested |
| Agent 1 adds three lines; agent 2 changes the middle one | One, contested, all three lines |
| Agent 1 replaces b; agent 2 puts b back | None |
| Agent 1 adds two lines; agent 2 adds two right after them | Two |
| Agent 1 replaces b; agent 2 deletes the next line c | Two |
| Agent 1 replaces b and c; agent 2 puts c back | One, contested, though what is left is agent 1's text |

- On scratch repositories with jj 0.47.1 and git: with a working copy whose diff is one hunk (`-b -c +B +C`), jj committed `-b +B` alone through `jj squash --tool` and left `-c +C` uncommitted, the file on disk unchanged; git staged the same half with `git apply --cached`. Two lanes that do not depend on each other, one changing b and one the next line c, conflict when merged; with one unchanged line between the two changes they merge clean (orca-jj SPEC §6.2, item 7).

Proposed by the agent in reply, not decided:

- A first veto list: in-place editors (`sed -i`, `perl -i`, `awk -i inplace`); output sent to a file outside temporary folders (`>`, `>>`, `tee`); file commands (`mv`, `cp`, `rm`, `mkdir`, `touch`, `ln`, `chmod`, `patch`, `rsync`, unpacking an archive, a download to a file, `find` with `-delete` or `-exec`); formatters and fixers (`prettier --write`, `eslint --fix`, package scripts named format, fix, generate); package installs; every `git` subcommand that is not on a read list, and plain `jj` without `--ignore-working-copy`; an inline script whose text writes a file or starts a process. Never locked: known read-only commands, and builds, tests and linters without a fix flag.
- Lock the unrecognised commands too ("pretty conservative"), and any tool that is neither an edit tool nor known to read only.
- A check for what the list misses: each locked call first compares the record with the disk, and a difference no call accounts for is recorded as unowned before the tool runs. A miss then shows as unowned lines, except when it lands inside another agent's locked shell call, where it is counted as that agent's.
- Tell agents, in the skill, to run a change and its check as two commands; that removes most of the long holds.
- The agent withdraws "per line". The unit is the change block: the lines removed and the lines put in their place, with one list of authors. Lines alone cannot carry a deletion, and the lines of a replace cannot be told apart.
- Blocks come from steps: a step's own diff of the file (before against after) gives its blocks, each run of changed lines between unchanged ones.
- Blocks join and are never divided. A step block that reaches into recorded blocks joins them into one, with all their authors and its own. A step block that reaches into none is a new block, even right beside another. A block equal to the megamerge's text is gone.
- "Splitting a hunk" then only ever means: one hunk of the diff is shown as the several blocks it is made of. Each is a whole change.
- At commit, the branch's commit gets the megamerge's file with the chosen blocks applied, as text; jj and git take any text.
- Two blocks side by side, of branches that do not depend on each other, are recorded apart but cannot both be committed: jj conflicts on neighbouring lines.
- The rule over-contests in two of the eight cases (two deletions side by side; a partial undo). That is the safe side: a contested block waits, a wrongly attributed one goes unnoticed.
- How a contested block gets out is the next question. With only the final diff, one branch takes it whole or it is rewritten. Stored steps would allow more: commit the earlier author's version first, then the later change on a branch that depends on it.

Seventh round, the same day (dictated): what a "change block" is, the neighbouring-lines conflict, and what others do.

- **Is a change block a hunk?** "by change block, do you just literally mean a ... hunk?" Answered: yes, with one difference. Its borders come from the steps, so two changes side by side that two steps made are two hunks where git's diff shows one. From here on this spec says hunk.
- **The rule is not settled.** "I still don't know yet what our rule is."
- **The neighbouring-lines conflict is a false positive, and a dependency is an acceptable way out.** "This slight annoying case where conflicts are actually a bit of a false positive. That just seemed like a false positive, and it's okay to try to resolve that through a dependency. Like it doesn't really matter because the dependency is just saying what the merge order has to be".
- **Asked, whether that adds a commit:** "I actually think it would introduce like a commit per se, would it? A conflict commit? Conflict resolution."
- **Asked, what others do:** "Can you just maybe do some research online into this design? Does anyone else do something like this for the carryover technique".

Tested (2026-12-03, jj 0.47.1, scratch repositories), on whether a dependency adds a commit:

- The dependency is set before the second lane commits: no conflict, and no commit beyond the two lanes' own.
- Both lanes commit while independent, and the second is then made to depend on the first: the second lane's commit is rebased and comes out conflicted. jj keeps the conflict inside that commit, and resolving it rewrites that commit; no commit of its own is needed, but someone has to resolve it.
- Both stay independent: their merge is conflicted, so a resolution would have to live in the megamerge and be made again when the second lane lands.

What others do (read 2026-12-03):

- **Zed, the editor's record of agent edits** (`crates/action_log/src/action_log.rs` in zed-industries/zed). Two authors, agent and user. It keeps a base text and the agent's edits as row ranges, old against new. A user edit that does not overlap an agent edit is folded into the base; one that overlaps joins the agent's edit. Edits are never divided. A comment in the source: "Not sure how to disentangle edits made by the user from edits made by the AI at this point."
- **git-ai** (usegitai.com/docs/cli/how-git-ai-works; `specs/git_ai_standard_v3.0.0.md` in git-ai-project/git-ai). Hooks before and after agent tool calls take a checkpoint after each Edit, Write or Bash call. Checkpoints "are diffs between the current state and the previous checkpoint, each marked AI- or human-authored", kept until commit. Where sessions changed the same lines, the last one wins. Only lines present in the commit are attributed; deleted lines are counted. It reports who wrote what; it does not decide which branch a change goes to.
- **GitButler** (blog.gitbutler.com/parallel-claude-code; docs.gitbutler.com). A hook before a file is edited "gives us a session id", another runs when the edit is done and another when the chat ends. It makes "a new branch for every session we see" and "one commit per chat round". The unit is the hunk, assigned to a branch by hunk id. The post does not say what happens when two sessions change the same lines. An issue in its tracker (2513) argues that one hunk divided between branches always conflicts when the branches' trees are written.
- **Darcs** (darcs.net/Using/Model, darcs.net/Internals/Commuting). A hunk patch depends on another "if it overlaps or is adjacent to it". Neighbouring hunks are a dependency by design there, not an error. (Corrected in the eighth round from Darcs's source: two replacements side by side do commute.)
- **Mercurial's linelog**, behind `hg absorb` (`mercurial/help/internals/linelog.txt`). One structure holding every revision of a file's lines, each with the revision that introduced it; it needs a linear history. The lock gives the steps exactly that.
- **Pijul** (pijul.org/manual/theory). Each line has an identity from the change that introduced it; a deleted line stays as a marked line; a change depends on the changes whose lines it touches.

- **jj's own `absorb`** (tested 2026-12-03, jj 0.47.1). With two earlier commits each changing one of two neighbouring lines: a working-copy change that deletes both lines is divided, one deletion into each commit (and the two commits then conflict, the neighbouring-lines rule again). A change that replaces both lines is left where it is; the help text: "If the destination revision cannot be determined unambiguously, the change will be left in the source revision." So in jj a delete is divided by line and a replace is not.

A panel was asked the same question (2026-12-03, skill `consult-experts`; each answered alone, from one neutral brief):

| Adviser | Answer |
| --- | --- |
| Codex (codex-cli 0.172.0, 47 web searches) | Record each edit as a splice with its author; divide runs at an edit's borders so untouched lines keep their author; keep a replace's deletion and insertion linked and divide it only where observed edits show the border; keep the step log; tell "both wrote it" apart from "cannot tell which"; try the real jj merge before every commit. |
| DeepSeek Flash (`deepseek/deepseek-v4.1-flash` through OpenRouter, from memory, no sources) | Separate delete and insert operations against the megamerge, each with one author, plus a list of the authors whose uncommitted text it replaced; blocked when built on another's uncommitted work; keep a journal of steps. |
| Gemini Neon (`google/gemini-4-neon` through OpenRouter, given a compact brief of four options) | Hunks that join and are never divided, now, because it fails toward blocking and is already tested; store every step from the start, unused; measure how often it blocks before building more. |

- All three: store the steps. All three: never divide a replace by guessing. None counts neighbours as shared authorship.
- They differ on one thing: whether the untouched lines of a large added hunk keep their one author now (Codex, DeepSeek) or the whole hunk is shared until the stored steps show the need (Neon).
- Claude Opus, the optional fourth, was not asked. The hosting provider behind OpenRouter was not verified.

Ideas from the reading and the panel, not decided:

- Store every step from the first day: author, file, text before, text after. About as cheap as the status scan.
- Keep "who wrote it" apart from "what it was built on". A hunk has its writer; it is blocked because it was built on another branch's uncommitted text. That reads as a dependency, as the neighbouring-lines case does.
- Deletes and pure additions can be divided by line; a replace cannot.
- Treat neighbours as a dependency by design, as Darcs does: commit answers "needs branch X first".
- Try the real jj merge before every commit, in place of predicting conflicts by rule.
- With stored steps, commit in order: the earlier author's version first, then the later change on a branch that depends on it.

Eighth round, the same day (typed): patches that commute.

- **The idea.** "We store the sequence of patches taht represent a change by a single branch in the workspace (alla theory of patches), then when we do a commit, contestation is not a terrible issue because you commute and apply the single branches changes, which leaves all the pending patches in the right form."
- **Conflict is the problem, not contestation.** "The issue is conflict (not so much contestation) in the branches after the one you commit on, and that is a seperate problem. I.e. Im trying to argue that potentially contestation is not as problematic of a case... just conflict."

Tested (2026-12-03, jj 0.47.1, scratch repositories). Each step was stored as a small commit in a chain on the megamerge. Committing a branch's steps moved them out of the chain into the branch (`jj rebase -r <steps> --insert-after <branch>`), and jj rebased the rest:

| Case | Result |
| --- | --- |
| Steps on separate lines in the order A, B, A; A commits its two, then B commits | Clean both times. The files on disk do not change, and B's step stays pending in the right form. |
| B rewrites A's uncommitted line; A commits first | Clean. A's commit holds A's text, which is no longer on disk. B's step stays pending as "A's text to B's text". |
| The same, then B commits while independent of A | B's commit is conflicted. |
| The same, then B commits after being made to depend on A | Clean, and no extra commit. |
| B rewrites A's uncommitted line; B commits first | B's commit and the megamerge are conflicted. The files on disk still do not change. |
| A adds five lines, B changes the third; A commits | Clean. A's commit has all five lines, with A's own third line. |
| A, then B on A's line, then A on B's line; A commits | Both of A's steps: conflicted. Only its first: clean. |
| One step by A changes a free line and B's uncommitted line; A commits | Conflicted as a whole, because the step is one commit. |
| Neighbouring lines, or two deletions side by side; one branch commits, then the other | The first is clean. The second is conflicted unless its branch depends on the first. |
| B undoes A's uncommitted change; either commits | No conflict, and the file on disk changes back to A's text: B's undo has become an empty commit. |
| Three branches: A changes a line, B undoes it, C makes the change again; B commits | No conflict, the files on disk do not change, and B's and C's steps have both become empty. |
| The last two with jj's setting `merge.same-change = "keep"` | Both come out as conflicts. Steps on separate lines stay clean. |

- jj by default treats "both sides made the same change" as resolved. Its documentation says this is "not what Darcs does". `same-change = "keep"` turns that off.
- Cost on a copy of this repository's tree (2,104 files): storing one step as a commit took about 0.08 s (the status scan alone takes 0.02 s). Moving 100 of 200 pending steps into a branch took 1.6 s. The 200 steps added about 400 entries to jj's operation log.
- Darcs's rule, read in its source (`commuteHunkLines` in `Darcs.Patch.Prim.V1.Commute`, darcs 2.18.5): two hunks with an unchanged line between them commute. Two replacements side by side commute too. Side by side fails only when one of the two is a pure insertion or a pure deletion. So the conflict between two neighbouring replacements is jj's, not the theory's: the person's "false positive".

What the tests say about the idea (agent's reading, proposed, not decided):

- The claim holds. A region two branches touched is no longer blocked for both. The branch that wrote first commits. The branch that wrote on top needs the first one committed and its own branch to depend on it, or its commit conflicts.
- With an ordered log there is no carry-over rule to find. The log is the record; whose a hunk is follows from it.
- One test covers three things this spec had kept apart: a contested hunk, neighbouring lines, and a change built on lines another branch committed. Each is "this patch does not commute past that one", and each has the same way out, a dependency.
- The order between branches has to be kept: one log, each patch with its branch, and not one sequence per branch.
- A, then B on A's work, then A on B's work, asks for A to depend on B and B on A. A's last patch cannot go to branch A; it has to go to B, or to a branch above both.
- It changes two things the person said earlier, and needs their word:
  - "At commit show the final diff, not the history": the branch that wrote first commits its own text, though another branch has since rewritten it on disk.
  - "An undone hunk disappears": when another branch undoes a change, both patches stay, and the undo is a pending change of that branch. This also answers the caution noted in the fifth round, that one agent's undo silently erases another's work.
- A step that touches several places is better stored as one patch per hunk, kept together as one step, so that its free hunks are not held back by the one that depends on another branch.
- jj can do the commuting, but its merge is not patch commutation. Proposed: run it with `same-change = "keep"`, and accept a commit only when no commit is conflicted, the working-copy tree is the same, and every moved and every remaining step still makes the change it made before. Otherwise undo, and say which branch's change is needed first. jj's `--no-integrate-operation` allows the attempt without touching the files.
- Where the log lives (commits in the repository between commits, or Bottega's own files with jj used only at commit) belongs with the on-disk format.

The panel on this idea (2026-12-03, skill `consult-experts`; each answered alone):

| Adviser | Answer |
| --- | --- |
| Codex (codex-cli 0.172.0, 18 web searches) | Adopt the ordered log, with changes. jj may propose the rewrite, but each swap has to be verified independently: the three-branch case above passes "no conflict" and "same tree" while two edits are lost. Show the branch's net diff and flag text since overwritten on disk. An undo by another author should be an explicit joint discard. Store a step as ordered hunks kept together. |
| DeepSeek Flash (`deepseek/deepseek-v4.1-flash` through OpenRouter, from memory, no sources) | Adopt the ordered log; reject "jj's rebase is the commute engine" as stated. Use a line-patch commute check as the source of truth, or wrap jj with a check that each moved patch is unchanged. The earlier author can still be blocked by an uncommitted prerequisite. |
| Gemini Neon (`google/gemini-4-neon` through OpenRouter, given a compact brief of four options and the test results) | Stay with hunks that join and are never divided, and store the steps, because that alone keeps "final diff" and "undone disappears". Replay the stored steps to measure how often it blocks. If the person relaxes those two statements, move to a commute check of Bottega's own; never per-step commits in the repository. |

- All three: keep the ordered log. All three: jj's rebase alone is not a sound commute test.
- They differ on whether to commit by commuting now (Codex, DeepSeek) or only after the two earlier statements are relaxed and the log shows the need (Neon).
- Claude Opus, the optional fourth, was not asked. The hosting provider behind OpenRouter was not verified. The full answers are in `docs/commute-panel-reading.md`, local only.

Ninth round, the same day (dictated): what the log settles, re-expressing a contribution, and what comes next.

- **The log settles attribution.** "we've basically solved the attribution problem with this log."
- **An undone change: nothing happens.** "we said that the mechanism for this was that nothing should happen ... Yeah, nothing should happen, is what we decided." And: "Aren't we saying that if B undoes A, Then effectively it's as if the change never happened? I'm okay for another branch's undo to stay pending."
- **A concern, churn on one line.** "you get a lot of churn on the same line, like it's added, it's removed, it's added back again, and it's A, B, and then A. Like that, now seems wrong, a little bit wrong, and I'm not quite sure how we resolve it."
- **Commuting will not always work; then the contribution is re-expressed.** "We don't want commutation to work all the time. Like there will be times when it will conflict, and what you have to do is, I sort of, I had a term for this. I don't know if it's good at all, but I think I called it something like rearticulation." The vault notes say "articulate".
- **The order made is not the order committed.** "say A does something, then B does something, but in fact, it makes sense from a like what the branches do to do them in the opposite order, for example, one is a refactor and one is an addition. You kind of want to do in general refactors first. In that case, you may need to re-express the diffs that A is supposed to commit on those conflicting lines in a way that looks like none of the patches or even the commutations of patches."
- **Within one line it needs more than line patches.** "if it's on a contested line and it's like I append it to the end of the line or I insert it like midway through, you need something a little smarter, in my opinion."
- **Not followed, and explained in reply:** "the first writer commits its own text"; "the order across branches" ("That doesn't make any sense to me"); "adopt the log" ("Do you mean the log of, diff of, patches?"); the jj rebase problem ("interesting. I don't quite follow exactly that issue").
- **What comes next.** "as we move to the question of propagation and specifically commit. How do you translate the log into a commit with notions of resolving conflicts, the possibility of contestation, if we haven't, if we actually haven't resolved that, following dependencies, et cetera, and also making it like thread safe, potentially, where conflicts get resolved somehow. Conflicts get resolved along the branch, presumably. That's what I want to discuss next."

Tested (2026-12-03): re-expressing a contribution by words, on the example in the vault note (`Version Control Scenarios.md`, "Contested hunk, both uncommitted"). The megamerge has `text-[var(--x)]`. A appends a class first, R replaces the token second, and the disk has `text-destructive font-bold`.

- R's patch as logged does not commute past A's: the same line. A plain three-way merge by words refuses it too, because the two edits are neighbours.
- A rule of about thirty lines, which maps R's edit back through the words A left alone, gives R's contribution on the megamerge: `text-[var(--x)]` to `text-destructive`.
- In jj: R commits that. What is left pending is recomputed as `text-destructive` to `text-destructive font-bold`, for A. Nothing is conflicted and the file on disk does not change. A then commits what is left once A depends on R, cleanly.
- The same rule on other lines: A inserts a word midway and R replaces the last word, answered. Both change the same word, or R edits the word A added: no answer, so the agent has to write the contribution.

Agent's proposals from this round (not decided):

- **Undo.** When a step exactly undoes an earlier pending patch, both leave the log, and neither branch has anything to commit. This also settles A adds, B removes, A adds back: the first two cancel and one patch by A is left. The branch whose patch was undone should be told.
- **Churn that is not an exact undo** (A writes X, B changes it to Y, A changes it to Z) cancels nothing, and each patch is built on the one before. It needs re-expressing.
- **The order patches were made in is evidence. The order they are committed in comes from the branch graph.**
- **Three rungs for a contribution to a contested region:** the patch commutes by lines as it is; or it is re-expressed by words mechanically; or the agent writes it. In every case the check is the same: the megamerge plus the contribution plus what is left equals the files on disk, and what is left goes to the other branch. (Rejected in the tenth round.)

Tenth round, the same day (dictated): from the log to a commit on the branch.

- **The three rungs are out.** "I don't follow the three wrong approach. That feels just sort of made up."
- **The word rule is set aside; patches are by line.** "if the word rule you're suggesting is like a textual replacement, for now, let's not consider that. That seems like an optimization that we haven't quite proved yet. For now, let's just say that they conflict because they touch the same line. It is like a replacement of a line."
- **Commuting pulls a branch's patches to the start of the log.** "you like take all the patches for X ... There could be some other Y's that are interleaved. Commute past every other branch's pending patch. In other words, you're pulling it back to the start of the log."
- **Which branch goes first is left aside for now.** "let's ignore, for example, for now, which should happen first based on the dependencies between the two."
- **Where two patches conflict, the agent states the swap.** "what you should do is force the agent to specify what the commutation of these two would be. In doing so, you allow the agent to provide a correct split between the 2, it then allows an automatic commutation between the 2 to happen now and for the future as well, in case you want to swap back again."
- **Then onto the branch.** "we bring them all back, all the patches back, we then apply it to the end of X's branch and rebase. Maybe that works."
- **A worry.** "I'm worried one about the cost of all these like swaps."
- **One mega patch.** "what rearticulation kind of means is once you pull all the patches back to the start, you can merge them into kind of one mega patch".
- **Getting it from the megamerge to the branch's head is the hard part.** "You then try to commute it back to A. It's complex. You can't quite commute it back because it's from A, it may diverge and then converge again." (Read here as the head of the branch being committed to.)
- **Parallel branches.** "two branches, if they're parallel to one another, they don't touch the same lines."
- **A patch may go back through several children.** "a patch may get like go down a couple branches to get back. Like you apply half of the patch down one child half of the patch down the other, commuting, and that's the correct thing to do".
- **That trip may be the rebase.** "the commutation you do down the child, like from the children back up to X, X's head, is that not actually doing, answering the question like how you would apply This".
- **The rule, offered as a question.** "I wonder if that rule is correct: that you've got to kind of split up the patch By the child that touches it, defaulting to just one if it's neither, and then the rebase becomes potentially trivial."

Tested (2026-12-03, jj 0.47.1, a scratch repository). Branch X has two children, C1 and C2, which depend on it; P is parallel to X; the megamerge joins C1, C2 and P. C1 committed a change to line b, C2 to line f, P to line i. X's pending patches change line d (no branch touched it), C1's line and C2's line.

| Step | Result |
| --- | --- |
| X's patches are merged into one and moved into X | X's commit is conflicted on C1's and C2's lines. C1 and C2 are each conflicted on the other's line. The megamerge is clean and the files on disk do not change. |
| The agent states X's side of the two lines on X's own head | X's commit is clean. C1, C2 and the megamerge are conflicted. |
| Each child's conflict is given its one answer: the megamerge-plus-patch text where that child wrote, X's side elsewhere | Everything is clean and the files on disk are as before. C1's commit now reads "X's side to the final text" for its line, and C2's the same for its line. |
| The change to line d | Came through by itself along both children. |
| A patch of X on P's line, with X's side stated | The megamerge is conflicted: X and P are parallel and now both change that line. One has to depend on the other. |

What the test says (agent's reading, proposed, not decided):

- The rule holds. Taking the patch back up through a child is the rebase of that child. The agent states one thing, X's side on X's own head. The child's side is then fixed, because the end text is known: the megamerge plus the patch.
- No default path is needed for a part no child touched: it passes along every path unchanged.
- The same holds between two pending patches in the log: once the agent states one side of the swap, the other side is fixed by the text they reach together.
- A part that touches a parallel branch's committed line cannot be settled by stating a side. It needs a dependency between the two branches, in one direction or the other. That is where the question set aside (which goes first) returns.
- On the cost of swaps: swaps that need no agent are cheap (jj moved 100 of 200 pending patches in 1.6 s). To keep down the ones an agent must state, merge neighbouring patches of one branch before swapping as well as after, so the agent is asked once for each contested run of lines.
- Open: a child with several commits on the contested line. Only the child's tip has a known answer; its commits in between would stay conflicted after a rebase. The notes' older idea, a merge at the child's tip, leaves them untouched.
- Open: nothing in the text says that the side the agent stated is correct, or that X builds with it alone.

Eleventh round, the same day (dictated): how changes get back onto a branch today.

- **Merging at the heads, and jj's rebasing, are not settled.** "If we now mix the old idea of, oh, you just think about the heads. You think about marching at the heads, and I'm not quite sure we fall into using a jujitsu-esque model with rebasing, and I'm not entirely certain this pushback idea makes sense. It does kind of intuitively for me."
- **What is being explored.** "what happens when there are. Patches that, if you want to assign back to the branch, attribute those intentions, they would cause conflicts in the children branches and potentially the log. The question is, is the log even the right model for things?"
- **Agreed as techniques.** "as a technique or optimization, coalescing patches makes sense and keeping track of like conflicting line changes and how they're resolved using agents ... to allow for commutation, ambiguous commutations to become less ambiguous in the future, makes sense to me."
- **Not yet understood.** "The question of how you push the changes back did not yet make sense to me."
- **Asked.** "I'm pretty sure we're already doing this at the moment ... aren't we pushing the changes back? We're obviously attributing the changes correctly in the old OJJ ... it does definitely commit stuff back, like how?"

How `ojj` commits back today (read 2026-12-03 in `/Users/afv/git/orca-jj`: `src/owners/commit.ts`, and `commitHeld` in `src/jj/workspace.ts`):

1. It builds one text per file: the megamerge's file with only the chosen hunks applied. A hunk two agents touched is never chosen.
2. `jj new --no-edit --insert-after <the branch's head>` puts an empty commit directly after the branch's head, under every branch that depends on it and under the megamerge.
3. `jj squash --from @ --into <that commit>` moves the difference between the megamerge and that text out of the working copy into the new commit. jj applies the difference to the branch's head with a three-way merge, and rebases everything above it: the child branches, the megamerge, the working copy. What was not chosen stays in the working copy, so the files on disk do not change.
4. If the new commit comes out conflicted, the difference did not apply to the branch's head alone, because it sits on or beside lines that a child or a parallel branch committed. `ojj` then undoes the whole operation and says which branch's lines the change builds on.

So `ojj` does push changes back, in one jj operation, and it is jj's rebasing model: every commit rewrites the commits of every branch above. It merges nothing at the heads. It handles one case only, a difference that applies cleanly to the branch's head; the other cases are refused.

Withdrawn by the agent: the tenth round's open point about merging at a child's tip, and using per-step commits moved one by one as the way to commit. Neither is needed to describe what exists.

Agent's reading (proposed, not decided):

- Commit has two parts. Choosing the text "megamerge plus this branch's part" is attribution's work, and the log serves it. Pushing that text back is what `ojj` does today and needs nothing from the log.
- The design space is the two refusals. A hunk two branches touched: one side has to be stated. A difference that conflicts on the branch's head: today undone. The tenth round's test is this second case carried on in place of undone, for a child branch: the agent resolves the new commit (its own side), and each child's conflict takes the known text. It is the notes' "orthogonal refactor" scenario.

### The direction (the person, 2026-12-03)

"I think this is our design. Honestly, this seems quite good. I want to record this as like, I think the direction we're going in." It replaces the earlier rounds where they differ.

- **Priorities.** "What's important is correctness, concurrent safety; the throughput can come later."
- **The log.** Uncommitted work is the megamerge plus an ordered log of patches, each with its branch. Patches are by line; two that touch the same line do not commute. "we've basically solved the attribution problem with this log."
- **Not the whole history.** "I don't think you need to store the whole history." "Patches can just get coalesced until you get one big attribution." Order has to survive only where two branches touched the same lines.
- **Invariant 1.** "when you commit attribute hunks, attributed hunks to a branch, the resulting state. Of the mega merge plus the resulting log should be exactly the same as prior to the commit. This is an invariant that must always hold in whatever form the log takes".
- **Invariant 2.** "if the patch in the log goes from like C to C prime, then when you commit that patch and you propagate the very start context of the log, no longer has that patch, and the context is C prime." It "is a check that is always done at the end of" `bot commit`.
- **One commit at a time.** "only one branch can commit at a time ... committing is a little like doing a rebase in the sense that it is this online multi-step process that blocks others from continuing"; the branch "takes up, in a sense, a kind of commit lock".
- **Edits are not blocked by a commit.** "the nice part of our log rule is that it actually allows for patches to keep on being added so it doesn't block writes that are happening on desk."
- **A fixed set of patches.** "all of the patches on that branch, as viewed as a snapshot at the time of commit, i.e., you have like Patch IDs or patch timestamps".
- **To the start of the log.** "doing as much automatic progress as possible in the form of coalescing patches, Commuting, and where a commutation is automatic, good. Where it's not automatic, asking the agent to resolve it." How an agent resolved a conflicting line is kept, "to allow for ... ambiguous commutations to become less ambiguous in the future".
- **Sending back.** "It does feel kind of like a good idea to do this sort of theory of passing back along the children." Found by the agent and taken into the direction: passing the patch back along the children gives the same result as jj putting it on the branch's head and rebasing the children, so sending back is jj's rebase, with each conflict resolved on the commit where jj records it.
- **If the check fails.** "if it fails this in some way, there should be a way to do a second pass to Fix it, and it may even make sense to be doing this in a, like a sub agent should run this or something."

Added the same day, on the open questions:

- **Automatic swaps follow the theory of patches.** "if we are going to be using patches, we should use the theory of patches, okay, which just means that it should just be possible that automatically swapping can be done using something like darks, no?" (Darcs.)
- **A conflict in the log needs no dependency.** "if patches conflict, that is okay in the log, and you can just figure out what the swap should be, that's fine." "We're in the land of the log, not the land of the branches." "these have not yet existed on the branches, and so the branches are not in a sense yet conflicting."
- **Invariant 3, the graph's.** "the invariant for the graph is that no branches conflict and that conflicts where there would have been a conflict, there's a dependency that is established, and the resolution of the conflict between those two branches is basically resolved by saying first one of the branches happens, then the other one, and the resolution of how the second branch should respond to the changes in the first are recorded through at some point a rebase and then the conflicts being manually resolved. So that's the invariant: there are no conflicts in our graph".
- **Missing dependencies are set during the commit.** "If this were to establish some form of conflict, then the agent would be asked ... here is where the conflicts would happen on these branches". Shown as "the parent-most branch that the conflict would arise on", or "a graph of all the ones that there would be a conflict on". Then: "where would you like your branch to be, how would you like it to the dependencies to change?"
- **The heuristic for dependencies is the next real question.** "we've got to then figure out a heuristic for establishing the dependencies, which, again, that's maybe our next real question to get down. And that should kind of be based on like the intents of each of these branches and what an agent would think would be the best order that these should get merged ... prioritizing kind of refactors Earlier and then changes later."
- **Commit is a REPL run by the agent that called it.** "It's a REPL, I think, is that the right term? The agent then goes through the automatic rebase and then adjusts everything." "it should basically be the agent that calls commit." "maybe we need to figure out how this is implemented in the CLI to make it more ergonomic for the agents".
- **Fixing a failed check is unresolved.** "if it fails in variant two, then that is flagged as like you don't quite match the final state and the difference in the match, it then asks the agent to figure out the best place to resolve it. So that's the bit I'm struggling with. If it doesn't quite match, and I'm sure the agent will just be a little bit off each time, it needs to have a really good way of fixing that ... I don't quite know yet how to do that."
- **An add and then a remove commute to nothing.** "one of the automatic commutations you can have, is like an add and then remove when you commute it, should come out to nothing. Like the two empty patches. I think that's a fair automatic commutation, although we can maybe put it as a setting".
- **Sync has no invariant yet, and is not the mirror of commit.** "I think the rule should just be like, well, the whole branch, all the branches, I presume, they just get rebased naturally. The question is, given that rebase, where does the log go? It almost feels like you need to use an agent to do a similar process of correcting the patches to make it work, and I don't quite know how we do that. So that is a serious question we've got to answer". "We originally, way back in the day, called propagate this like a pretty symmetric thing between sync and commit, but I don't think it is. I think sync is really about changing the values of one of the branches."
- **Not written by hand.** "ideally, want to use another library for that. I don't want to have to write it myself."
- **Patches with no branch are put aside.** "the question of patches of no branch is just a different category of problem we're solving. We're putting that to the side. We're really focusing on just the core algorithm of attribution and commit."

The steps of `bot commit` under this direction:

1. Take the commit lock. Edits keep appending to the log.
2. Fix the set of the branch's patches by id.
3. Coalesce and swap them to the start of the log, asking the agent where a swap is not automatic. Each swap keeps invariant 1. No dependency between branches is needed for this.
4. Try writing the patch back. If it would conflict with a branch that does not depend on this one, show the agent where, and have it set the missing dependencies. This keeps invariant 3.
5. Hand the patch at the start to jj: a commit after the branch's head, everything above rebased.
6. The agent that called commit resolves the conflicts jj records, commit by commit.
7. Check invariant 2: the megamerge equals C′. Only then does the patch leave the log and the lock is released.

What is Bottega's and what is jj's:

- Bottega's: the log, coalescing, the swaps, the commit lock, the check.
- jj's: applying the patch to the branch's head and rebasing every path above it in one operation; keeping each conflict in the commit where it arises and not in the files on disk; undoing the whole operation; recomputing the megamerge.

Agent's proposals on a failed check (not decided):

- The patch leaves the log only after the check passes. Until then the whole commit can be undone in one jj operation and nothing is lost.
- The check names the exact lines where the megamerge differs from C′. Where a branch above the committing branch holds such a line, its head must read as C′ does there; a tool can set that with no agent, then check again.
- Where no branch above holds the line (a parallel branch), no second pass can fix it. It needs a dependency.
- The check fixes the sum, not the split. A branch's own side can still be wrong on that branch alone; only building or reviewing that branch shows it.
- A subagent fits the resolving: the inputs are the conflicted commits and C′, the result passes or fails exactly, and it writes no files on disk. The two answers that need intent, a swap that is not automatic and the branch's own side of a line, should come from the committing agent.

Outstanding on the core of attribution and commit (2026-12-03, after the person's answers above):

1. How a failed final check is fixed. The person: unresolved.
2. The heuristic for setting dependencies during a commit. The person: "our next real question".
3. Sync: where the log goes when the branches are rebased, and what the invariant is. The person: "a serious question".
4. Which existing library or tool does the swaps and re-expresses patches.
5. How a REPL-style commit looks in the CLI so that agents can drive it.

Agent's proposals on these (not decided):

- On 1: arrange the commit so the agent is never asked to match the final state. Going up from the branch's head, every answer the agent gives is free: its own branch's side, then any commit in between. On each line the last commit before the megamerge that conflicts has exactly one right text, C′'s, and the tool writes that one. The check then fails only on a missing dependency or a fault in the tool.
- On 3: treat the incoming change as one more change from the old megamerge, beside the log. A pending patch whose lines the incoming change did not touch keeps the same removed and added lines; one whose lines it did touch is restated by the agent of that patch's branch; the disk ends as the new megamerge plus the restated log. This is what jj does when it rebases a chain of commits onto a new parent.
- On 4: the candidates are Darcs itself, Pijul's library, jj (already a dependency; its merge is not patch commutation, and `merge.same-change = "keep"` narrows the gap), or a small implementation of the hunk rule alone, with every conflict sent to the agent in place of Darcs's own conflict handling.

The panel on these (2026-12-03, asked for by the person: "use the experts to explore approaches to the outstanding questions' design space"; skill `consult-experts`). Codex (172 web searches over three briefs) and DeepSeek Flash (mostly from memory) each explored the engine and sync, the commit procedure, and dependencies. Gemini Neon and Claude Opus then each judged five forks alone. The full answers are in `docs/open-questions-panel-reading.md`, local only.

| Question | Codex | DeepSeek Flash | Gemini Neon | Claude Opus |
| --- | --- | --- | --- | --- |
| The engine for swaps | Darcs's own `commute` and `coalesce` through a small Haskell helper; jj keeps the graph | A narrow hunk rule of Bottega's own, with jj applying and rebasing | Own narrow rule, tested against Darcs | Own narrow rule, with Darcs as the oracle in tests |
| Reaching C′ | Rebase, resolve, then repair: the tool reports the exact residual and supplies the target text | One resolution written by the tool at each dependent's head, fixed by C′; stop on failure, never "repair and hope" | Commute the patch downward past each commit, each swap checked | Resolve freely, compare, the tool writes the residual at the dependent's head, check again, stop if unequal |
| Direction of a missing dependency | Provenance proposes, intent chooses, a simulation of both directions prices it | The committing branch goes above the existing one; an agent may invert it for a refactor | The committing branch goes above, with a way out | The committing branch goes above; moving the hunk is an explicit request |
| Staging | To the side, published once, with a lease | The same | The same | The same |
| Sync | Edits stopped; the log carried across to the side; the owner of an overlapping patch restates it | The same | The same | The same |

- All four: do the commit's jj rewrites to the side and publish them once (`--at-op`, `--no-integrate-operation`, `jj op integrate`), under a lease with a generation number so a stalled committer can be replaced. `jj op restore` on the live repository would also undo what others did meanwhile.
- All four: a sync stops edits, carries the log across out of sight, and switches megamerge, log and disk together, so no conflict markers reach the disk. Invariant offered by Codex: the new megamerge plus the carried log equals the old disk with the incoming change carried across it; a patch on lines the incoming change did not touch keeps exactly its change.
- Three of four: write the narrow hunk rule and test it against Darcs, because the log, composition and the replay checks are Bottega's code either way. Codex prefers calling Darcs itself and would switch if tests agreed and packaging proved costly. None found a ready library for this; patchutils' `flipdiff` swaps two patches but its manual calls it lightly tested; Pijul's library is beta and has its own model.
- Three of four: the text that makes the megamerge equal C′ is written by the tool at the dependent's head, then checked exactly. Neon alone prefers commuting downward. All: the sum can be checked, the split between branches cannot.
- Three of four: by default the committing branch goes above the existing one. It never rewrites a branch already committed or under review, and it cannot make a cycle. Putting a refactor below is an explicit choice. Codex: let intent choose, and ask the person when a branch under review would be rewritten.
- On dependencies, both researchers: check every proposed dependency for a cycle by reachability; for a one-line overlap, first try moving the hunk to the branch that needs it or to a small branch below both; several changes to the graph need one transaction. DeepSeek: "fewest net dependencies" hardly distinguishes, since either direction adds one.
- On the REPL, both researchers: `start`, `status`, `next`, `answer`, `finish`, `abort` with a transaction id; the state kept between calls; `next` returns the same question again if asked twice; a conflict is shown as base, the sides and C′'s text; stale answers are refused.
- Dissent from what the person decided: DeepSeek would have the owner of a child branch, not the committing agent, answer where the child's own change is at stake.
- Stored patch, both researchers: an id, its branch, ordered hunks with the exact old and new lines, and the before and after texts kept for checking. A stated swap is kept by content, not by patch id, and replayed before it is used again. Codex: when A adds a line and B removes it the disk shows nothing, but A still has something it could commit.

Tested by the agent alongside (2026-12-03, jj 0.47.1, scratch repositories):

- The scheme "the agent answers freely, the tool writes the last conflicting commit" reached C′ on a branch, a child with two commits on one line and a grandchild with a third.
- Codex's counter-example holds with jj's default: a child changes a line 0 to 1 to 2, the patch asks 2 to 1, the branch's own side is 0 to 1. The child's last commit replays cleanly to 2 and the megamerge is 2. With `merge.same-change = "keep"` that commit stays conflicted. So the tool's text has to go on the head that holds the line, found by comparing with C′, not on the last conflict.
- Sync on a chain of three pending patches: the patch on untouched lines kept its change; the two on the line trunk changed were conflicted and restated lowest first; until then the file on disk held conflict markers.
- Staging works: two chained operations stayed out of sight and `jj op integrate` published them. But an edit recorded in jj in between left the working copy stale and one commit divergent, and refreshing the working copy took that edit off the disk. Staged work must not rewrite the commits the live working copy sits on. Not yet solved.

Agent's recommendation from the panel and the tests (proposed, not decided):

1. Swaps: the narrow hunk rule, tested against Darcs. It goes against "I don't want to have to write it myself", so the alternative stays open: a one-day trial of a Darcs helper.
2. Reaching C′: resolve freely, compare with C′, the tool writes the residual at the dependent's head, check again, stop if unequal; run jj with `same-change = "keep"`; log every residual.
3. Dependencies: the committing branch goes above by default; inverting it is explicit and shown with its cost; the person is asked when a pushed branch would be rewritten; every new dependency is checked for a cycle.
4. Staging and sync as all four say, with the working-copy problem above to be solved in a prototype first.
5. The REPL as the six commands above.

The person, after reading the panel (2026-12-03, dictated):

- **The panel's view is accepted, and sync is staged like commit.** "I think what the panel said made sense. As far as like, even when you do a sync basically everything should be staged, sync and commit, and that only like on completion does it do this atomic replace to like the log, etc."
- **Maintaining hunk patches ourselves is acceptable** (the agent's reading of this): "The swaps are fine, but we now have to maintain basically a patch system for file patches, which are hunks. That's straightforward. But then also like File rename deletes and creates."
- **Worry, formatters and linters.** "if you call the linter or the formatter, like surely that agent that calls it first is going to, that's going to affect a lot. And a lot of stuff that is on other branches, potentially, and you don't really want to push back unformatted code, unfortunately. So that feels uncomfortable."
- **Worry, getting stuck.** "we haven't quite figured out how to block on sync. I just don't want to get in this deadlock situation, which like everything stops because like one of the things that's supposed to be going through the process can't get through it fast enough because it keeps on being killed by the lease or just drops for some reason."

Agent's proposals on the three worries (not decided):

- **A formatting step is attributed by who wrote the lines, not by who ran the command.** Without this, a formatter run by one branch sits on top of every other branch's pending lines, those branches push back unformatted text, and the formatting forces dependencies between unrelated branches. Proposed: where a formatting hunk lies on a pending patch, it is coalesced into that patch, whatever its branch. Where it lies on committed lines, it goes to the branch whose commit last changed them, as `ojj absorb` does today. A hunk that spans two branches' lines stays as its own patch and needs a stated swap. A codemod is not a formatting step: it is an authored change of the branch that ran it. Which commands count as formatting has to be declared or recognised.
- **File operations, kept coarse.** Patches on different paths always swap. On one path, only two text hunks in a file that exists throughout swap by the hunk rule. Anything else on the same path (create, delete, a binary file, a mode change) is never automatic and goes to the agent. A rename is a delete and a create, as it is in git and jj trees. Cost: a rename of a file another branch is editing asks the agent.
- **Not getting stuck.** Nothing is visible until the publish, so an abort is always possible and costs nothing. The lease is the only thing held for long, and it holds back other commits and syncs, never edits. It lapses on inactivity, not on duration. Every answer given is kept by content, so a commit that is taken over or started again continues where it stopped and never asks the same question twice. The agent that called commit or sync answers every question itself, so no agent waits on another. A sync need not stop edits while agents restate patches: edits made meanwhile are carried across in the short publish, and only an edit on a line the incoming change touched needs one more round.

The person's answers to those proposals (2026-12-03, dictated):

- **Formatting is attributed by last touched.** "we have two options. One is that format is query based and does not actually amend the file and asks agent to fix its own issues, or you do as you said, a different auto attribution model based on last touched. I think that's fine." "the idea that you would attribute the format to the last touched line to me makes a lot of sense."
- **Formatting matters at the pull request.** "It doesn't actually matter too much if you're missing ... formatting issues on your branch. Just matters if when you do your PR you've got formatting issues."
- **File operations, accepted.** "your file operations are delete and create file patches that are unrelated and can be swapped automatically. Line patches that are ... on different files can be swapped automatically within the same file, they can be commuted if they don't conflict, and if they do conflict, it goes to the agent."
- **The rule for a conflict between two line patches is still to settle.** "I don't quite know our rule yet for conflict. We have to kind of iron that out."
- **Not getting stuck, agreed.** "Nothing is visible until the publish. Agreed with the sort of atomicity, and agree with the least, but we got to kind of be smart about this." "Inactivity is good."
- **When C′ is not reached, the difference is one more patch, pushed again.** "you've now got a mega patch, effectively mega patch from C prime prime to C prime, and now you've got to repeat the process again, which may land that patch somewhere else. You basically keep on reducing the patch that you have to apply until it basically gets applied perfectly. Maybe that's the trick."
- **It is not committed until then, and the next pass is in the REPL.** "I think it says like you're at C prime, you need to do another pass. That pass is still done within the REPL. We've got to get the right verbs in the REPL to say yes, let's push again."

Tested (2026-12-03, jj 0.47.1): pushing the difference again.

- A branch, a child with two commits on one line and a grandchild with a third. The agent's last answer was wrong and it had also damaged an unrelated line in the branch's own commit. The first pass ended at C″. The difference from C″ to C′ was made a patch on the megamerge and given to `jj absorb`, which moves each hunk into the commit that last changed those lines. The wrong answer was corrected in the grandchild's commit, the damaged line in the branch's own commit, and the megamerge equalled C′ after that one pass.
- Codex's case (a child changes a line 0 to 1 to 2, the patch asks 2 to 1): the first pass ended on a wrong text; the difference was absorbed and the megamerge equalled C′.

Agent's proposals from this (not decided):

- The leftover patch goes, by default, to the commit that last changed its lines; there it applies without a conflict, so one more pass is exact. Pushed back onto the committing branch's head it would only raise the same conflicts again.
- `jj absorb` already does that routing and leaves alone any hunk with no single such commit. Those are the ones the agent must place in the REPL. The agent may also go back and change an earlier answer in place of pushing again.
- The conflict rule for two line patches in one file, proposed: they conflict when their line ranges overlap or touch with no unchanged line between them, otherwise they swap with their line numbers shifted. This is the rule jj applies when it merges, so the log and the graph never disagree. Darcs is more lenient on one case, two replacements side by side; that can be allowed later.
- No panel was asked on pushing again: three of the four advisers had already recommended that the tool place the leftover at the head holding the line, and the test above shows it working.

The person, on pushing again and the conflict rule (2026-12-03, dictated):

- **The conflict rule is the pessimistic one.** "let's just do the sort of pessimistic: is a conflict whenever the lines overlap. That makes sense." The agent reads this as including lines that touch, since jj treats those as a conflict too; to be confirmed.
- **Pushing again is not concrete enough.** "The question is like if you push back again, where do you start Pushing from?" "I can't think of an example yet where the agent just gets it wrong ... Are we observing it getting it wrong?" "could the resolution bring you to a different state? ... I don't know how much you could diverge away from your target of C prime as you commit, and ... our push again idea is not quite concrete enough."

Tested for those questions (2026-12-03, jj 0.47.1). Random cases: a branch X, one or two branches that depend on it with one to three commits each, and a patch for X, often on lines a dependent changed and sometimes undoing a dependent's change.

- **No agent has been seen to get it wrong.** Every wrong answer so far was made on purpose.
- **How far a wrong answer can take it.** An agent that answered every conflict with random text (60 cases, 135 answers) missed C′ in 49 of the 50 cases that had a conflict. All 62 leftover hunks lay on a hunk of the patch; no other line of the file moved. This holds when the tool, not the agent, writes the answer into the conflicting lines.
- **Where the leftover goes.** `jj absorb` alone then reached C′ in 39 of the 50. With what it left put as a new commit on the head of a dependent, 50 of 50. Pushed onto X's head again it meets the same commits again.
- **Missing C′ with no mistake** happens in one situation: the patch is on a line a dependent of X changed. Either the dependent's later commit replays cleanly over the answer (Codex's case, above), or the patch undoes the dependent's change: X's head already holds that text, jj's default calls it the same change, the patch becomes empty and the megamerge stays at C (4 of 79 cases). With `merge.same-change = "keep"` it is a conflict.
- **A rule with no agent in it** (79 cases): each part of the patch goes on X's head when it applies there with no conflict, otherwise as a new commit on the head of the dependent that holds those lines. The megamerge equalled C′ with no conflicted commit in 79 of 79. X's head was then given random other text on 99 lines that dependents had rewritten, each dependent keeping its own text in the conflicting lines: still C′ and no conflicted commit, 74 of 74. The test split the patch by half of the file, not by hunk.
- **`jj absorb` in place of the new commit** rewrites the dependent's older commit, which reads better, but 4 of 79 cases did not come out clean; in the two looked at, the megamerge was right and an older commit of the dependent was left conflicted. jj's own `:theirs` keeps a side for the whole file, not for the conflicting lines, so the tool writes those lines itself.

Agent's proposal from this (not decided): a commit with no second pass.

1. A hunk of the patch that applies on X's head with no conflict goes there.
2. A hunk on lines a dependent of X changed goes, by the tool, as a commit on the head of the dependent that holds those lines. It applies there with no conflict, because the megamerge has those lines from that head. This is where `ojj commit` refuses today ("The change builds on lines another branch committed").
3. The megamerge now equals C′ and no conflict was ever made. The check stays, as a guard: if it fails nothing is published.
4. The agent is asked one thing for each hunk of step 2: what X itself should hold on those lines, "leave X as it is" included. The dependents keep their own text there, so no answer can move the megamerge.

This would replace steps 5 and 6 of the seven and the push-again verb. Its cost: the dependent's branch gets a commit that X's agent wrote.

The person's answer (2026-12-03, typed):

- **Rebase stays, and a failed check fails the commit.** "are you suggesting we do not rebase? I agree that if this problematic case of "resolve conflicts up somehow doesn't get C' then we need to thuink harder but actually because this rarely happens we just say failed and try again"."
- **An aborted commit keeps its reordering of the log.** "I also think that aborted commits can keep the reordering in the patch log".

So steps 5 and 6 of the seven stand: jj puts the patch on the branch's head and rebases, and the agent resolves each conflict. The agent's "commit with no second pass" and the push-again verb are not taken. Outstanding item 1 is answered: a failed check ends the commit with nothing published to the graph, and the agent tries again.

Agent's notes on that (proposed, not decided):

- Keeping the reordering is safe by invariant 1. A commit then publishes twice: the reordered log once the swaps are done, and the graph at the end or not at all.
- The case that misses C′ with no mistake fails the same way on every try. So the failure should name the lines that differ from C′ and the branch whose commit holds them; the way out is to commit that hunk to that branch, as `ojj commit` says today.
- Answers kept from the failed try are asked again where they touch the lines that differ; the others are reused.

The person, picking up the next day (2026-12-04, dictated):

- **The model and the invariants are agreed.** "Yes, I agree with our model design. The invariance, and I think actually the graph holds no conflicts, is like a really nice design." Why: "at some point you want to commit everything and to integrate everything into a final main branch. And so the idea of there just being changes which you've not yet reconciled, not just globally or remotely, but locally, doesn't really make sense." It is one of the "tenets of continuous integration. It happens really early."
- **The commit logic is agreed.** "I think the commit logic is basically right. It's under a commit lock, involves firstly a reordering and coalescing of the patch queue and patch log, then a desire to push back the coalesced patch, checking for any dependency that would introduce a conflict, then put up the head and rebase, and then in a REPL style, the agent resolves everything."
- **An aborted commit keeps the log's order and the stated swaps.** "this is a very important thing. If you do a partial reorder and then you abort the commit, it actually should leave, I think, the order changed within the log, and it should save how the commutations ... have been addressed". After that "either you do it again and you kind of continue where you left off, or if another one chooses to commit", it is no problem: "the log sort of cleans itself by coalescing and compacting over time to the point where it should almost become just one large patch for each of the branches that are currently doing a work in progress."
- **Dependencies: the tool shows the conflicting branches, the agent orders them by intent.** "Dependencies are chosen during a commit; we haven't yet got an answer for that." "what you should be doing is saying this branch here would conflict with these branches, and it shows which branches it would conflict with, the relationship between those branches." "if it's like a conflict with B and B is the parent of C, then presumably it would also conflict with D [read: C], and therefore the correct thing to do would be to only show B, and then ... you sort of leave it up to the agent to decide based on the intent about how it orders all of the branches that it depends on relative to one another." "it should be able to call a graph to see the graph and do its inspections. I'm not quite sure if it should do this within the commit REPL."
- **Sync needs an empty log.** "you cannot sync until everything which is a work in progress, which is in the patch log, has been committed. You can, of course, view the new branch like in a Git style". Then a sync "takes out the lock, you don't have to worry about the log being screwed up or like needing to be addressed. You just have to think about how you like rebase everything, and that can be a REPL style, or you can get an agent to do the REPL style resolution." This replaces the panel's sync, which carried the log across.
- **The swap rule is ours, tested against Darcs.** "I think we're going to write this swap rule. We're going to test it against darks."
- **Lines that touch conflict, for now.** "the overlap rule, if it's just like, just touches, for now, that's fine. But we should probably make a note that we can address later."
- **Formatting is deferred, and attribution by last touched is in doubt.** "Formatting, we kind of defer." Of attributing a formatting hunk in the hook as absorb would: "which is not a straightforward thing to do, I don't think. I'm not even sure it's the right thing to do." For now it is a rule in the skill: "formatting should use the non autofix rules and flag all the issues and then have the agents solve only their own branches' format issues." This replaces "formatting is attributed by last touched" above.
- **A test harness for version control code.** "We need some kind of test harness for version control code, which means for both like the patch system and then like JJ plus graph system, and then yeah, plus log system." It should allow "very small tests that are mocks that use the same logic as JJ"; or "the test harness sets up like some empty folder somewhere with JJ installed, and then ... you do drive it as you would expect, and that there is commands within the test harness for adding files and setting everything up." "we basically want to have like every single one of the scenarios that we're discussing that I've noted be expressed as test cases with specific behavior within this."
- **Later: a subsystem that runs a branch in isolation.** "have a way to extend the CLI to have new support for new paths, and then I would make a submodule, which is a subsystem, to do with basically isolating and running branches in isolation. And this is usually what will happen before a branch is ready to merge: the agent would inspect it in isolation, run the tests locally." "tests, and formatting always happens after commits, and they happen on the isolation branch." One other workspace for now, which "could be a Jujitsu workspace, in which you again have to claim a lock". The order: "linting is first, and type checking is first before it gets into the isolated environment. In the isolated environment, you run basically everything again. So first type checking, then the formatter, then the linter, and then the relevant tests." The lock is there so that "you serialize tests so that one computer isn't just ... has 7 tests that are running at the same time. The tests are not being screwed over by someone else making a change. So that's a key idea I have."
- **Later: a statistics subsystem.** "maybe we make a statistics submodule subsystem for a CLI that's automatically calculating like the conflicts and getting a bit of a sense for ... the back of the envelope numbers", to show whether related work causes "too much thrashing or churning".
- **Deferred:** the REPL's verbs ("the verbs are not committed ... We're going to defer those a little bit"); how a conflict or a failed check is shown to the agent ("what the renderer should look like, but that can come later"); how a command is known to be a formatter ("for now, we don't need to think about this").
- **Next: a plan of lanes.** "the next thing to discuss is how we take all these different ideas and we start to organize them into a plan to orchestrate this into lanes. There's work on the CLI, work on a test harness, work on the actual core graph and patch system with the like the darks logic, etc., different parts of the CLI. And just sort of building out each of the verbs."

Of the five outstanding items above: 1 (a failed check), 3 (sync) and 4 (the swap rule) are answered; 2 (dependencies) is answered in outline, with where the agent does it left open; 5 (the REPL's verbs) is deferred.

Agent's notes on these (proposed, not decided):

- Which branches to show for a dependency: those whose own commits hold the conflicting lines. A branch that only inherits the conflict through a parent is left out, so C appears beside B only when C's own commits conflict as well.
- With sync needing an empty log, a patch with no branch blocks every sync. The put-aside question comes back there.
- The log is state that `ojj`'s on-disk format does not have (SPEC.md, decision 7). To settle before `bot` runs on a live workspace.

Put aside or deferred by the person: patches with no branch; the on-disk format; throughput; how skills and hooks are updated; notes in place of intents; what `bot init` does in full. Still to settle later: undoing an abandoned commit, and the commit lock when its holder dies.

The person's own notes on this are in their Obsidian vault and are inputs alongside the old spec. They are read there and not copied here:

- `~/Obsidian/Biosphere/Seed/Logit Design Questions SP.md`: the model, attribution, propagation, landing, concurrency and consistency. Its first line says Logit was "Renamed to [[Bottega]]".
- `~/Obsidian/Biosphere/Seed/Version Control Scenarios.md`: the dry runs.
- `~/Obsidian/Biosphere/Scratchpads/Solo Coordination with Agents SP.md` and `Version Control Theory SP.md`: the aims, and patch theory.

Where those notes and `ojj` disagree, neither is decided for `bot` yet:

- The notes: "No commit ever contains a conflict", with a conflicted node held on its old head and nothing propagating past it. `ojj` refuses a conflict in the branch being committed to but can leave a branch above conflicted (Cautions 19).
- The notes: append-only, merging at the tip, never rebasing. `ojj` rebases the branches above on every commit. The person has since said append-only is not a requirement (above).
- The notes: a hunk no single branch can own is dissected, and a contested contribution must be articulated. `ojj` moves a contested hunk whole.
- The notes ask whether both contested cases are one problem, "an edit observed against the workspace's version of a line has to be expressed against the branch's own version", with three outcomes: disjoint, dependent, entangled. `ojj` commits the first and refuses the other two without telling them apart.

What `ojj` does today, for reference (orca-jj SPEC §4.5, §6.2, §9.1; Cautions 19 to 22, 55, 69): an uncommitted change is the difference between the disk and the megamerge, owned by the agent that wrote it; commit applies that difference to the branch's head; the hard case is refused, naming the branch whose lines it builds on; the proposed fix, propagation by copies, was tested on scratch repositories and not built.

Open, for this discussion:

1. **What a line is.** Today there is no lasting identity: only uncommitted regions against the megamerge. Is that enough, or does a branch need to "care about" committed lines too?
2. **Settled: attribution is to a branch, through the agent** (above). Left open by it: what happens to an agent's uncommitted hunks when the agent switches branch (in `ojj` they follow the agent), and how the person sets the branch their own edits go to.
3. **The hard case: refuse, or split.** Keep the refusal, build propagation by copies, or something simpler. And who does the split: the agent that hit it, another agent, or the person.
4. **A commit that applies but breaks a branch above** (Cautions 19): refuse it, or commit and mark the branch above as needing work.
5. **A hunk two branches both changed while uncommitted.** Today it is contested and goes whole to one branch. The Obsidian note asks for the CLI to make each side say what its contribution is.
6. **Textual neighbours.** jj conflicts on adjacent lines, so two unrelated branches are forced into a dependency or an edit is moved (Cautions 69). Accept, or work around.
7. **What each answer means for the on-disk format,** the lock and the megamerge.
8. **How finely a changed hunk is split.** Per line touched, as the person leans, or one region per overlapping change, as `ojj` has it.
9. **What else must hold before a hunk can be committed,** beyond being attributed to one branch.
10. **Nothing checks a branch on its own.** A hunk committed to the wrong branch is not noticed while the workspace builds (the person's worry in their notes; Cautions 39).

## Unowned lines and rules for shell calls (the person, 2026-12-04)

Dictated after the incident recorded under open question 12, where one lane's commit took another lane's unowned lines.

- **Commit takes no unowned line.** "Okay, commit should not take unowned lines."
- **Claiming unowned lines comes later.** "There probably needs to be a process later on in which anything which is unowned can be claimed during a commit process." How has not been discussed.
- **Edit calls are the easy case; shell calls are not.** "The attribution rules to do with the hooks: we said that there is like definite, like easy cases of edit file, but anything that it uses shell, it may get a bit more complicated."
- **A plain text file of rules in each repository.** "I almost think that you want to have a kind of plain text file that is on a per-repo basis that can be amended by agents or by the user that basically gives cases for when." A rule matches a command and names who owns what it changed: "if you see, I don't know, like an awk file, for example, so like it'll be a particular regex string, then you assign it to this category, which is either the agent owns it or it's the last line owner wins, or it's unowned."
  - So three outcomes: the agent that ran the command owns the change, the line's last owner keeps it, or it is unowned.
  - The syntax is not chosen: "we kind of figure out the syntax later."
  - Why a file: "that basically allows for like cases which are not, we don't discover and are upfront, and are maybe language specific or project specific, or you even potentially user specific, to get have rules associated with it".
- **`bot init` sets it up.** "one of the steps in our bot init wizard will be to have the user's agents basically set that up if it's not already, it doesn't already exist."
- **To raise again when those lanes start.** The person: "make sure that when we actually go onto it, it's kind of mentioned again."
  - `bot-commit`: commit takes no unowned line; a way to claim unowned lines during commit.
  - `bot-attribution`: the rules file, its syntax, where it lives and how the hooks read it.
  - `bot-init`: the step in which the user's agents write the file when there is none.

Proposed by the agent, not decided:

- The veto list (sixth round, above) could live in the same file. It also matches command lines by pattern, and it decides which shell calls are checked, where a rule decides who owns what they changed.
- "The line's last owner keeps it" is the rule the person first gave for formatting and then put in doubt ("Formatting is deferred", above). A rule file lets a repository choose it per command instead of for all formatting.

## Building this pass: the lanes (2026-12-04)

Said by the person (2026-12-04, dictated), on a first plan of lanes the agent proposed:

- **Scratch repositories only.** "I totally agree for one. It's just Scratch repositories"; when testing, "just set up a really simple configuration of what this really simple repository would look like, and then you write it all to temp".
- **`ojj` keeps running meanwhile.** "the expectation is that while we're working on this, OJJ should continue to run, and only until we're kind of done with everything, will we start to look to transition from OJJ to bot".
- **The lane `bottega` holds the spec only.** "Let's just keep Bottega for now as just the folder with the lane with the sort of spec." To change the spec from another lane, "the agent has to just switch to the Bottega branch, make the change there, and switch back." (Also in `AGENTS.md`.)
- **`bot-scaffold`.** It "should focus firstly on how we organize this CLI package. One, that's responsibility one, and support like potentially these subsystems."
- **Patch and log.** "that does make sense."
- **The harness is its own lane, and this is its first pass.** "it's fair to have bot harnesses separate to it, where the idea is that you make actual changes, and then those should be picked up for real. It'll be like sort of the first harness pass because ... the test harness presumably wants to make some assertions that are very specific to this design. For example what is the end state".
- **What the harness asserts.** "You'd, you would want basically to test a lot of the invariance that we have. Like one invariant is No conflicts. Another invariant is that applying everything in the log to the mega merge gives you the current working directory state minus any ignores, and then also the commit role [rule], but we have to do that later."
- **Missing from the first plan.** "There's obviously a lot to do with in each of these, like the representation, like file format, which we haven't discussed. We haven't discussed really creating agents from all these and attributing to agents, and then the init place that should presumably be a lane."
- **Not clear yet.** "I'm not quite sure what bot graph does. I know bot commit is sort of a big step for us, so is bot sync. We haven't done really bot agents or the whole attribution system."

The lanes as the agent now proposes them (not decided). Each depends on the lanes named, so each one's agent sees their code.

| Lane | Depends on | What it is for |
| --- | --- | --- |
| `bottega` | `main` | The spec and nothing else |
| `bot-scaffold` | `bottega` | How the CLI package is organised; the `bot` command; groups of commands that a subsystem adds |
| `bot-patch` | `bot-scaffold` | A patch and what is done to it with no jj: apply, coalesce, swap. Compared with Darcs in tests |
| `bot-log` | `bot-patch` | The ordered log of patches, each with its branch: append, coalesce, bring a branch's patches to the start, keep stated swaps |
| `bot-harness` | `bot-scaffold` | A repository in a temp folder with a simple configuration; real edits; assertions of the invariants |
| `bot-jj` (first proposed as `bot-graph`) | `bot-harness` | The only code that runs jj: reads the branches, their dependencies and the megamerge; puts a patch on a head and rebases; lists the conflicted commits and the branches that hold those lines; changes a dependency; publishes or undoes |
| `bot-init` | `bot-jj` | `bot init` for the workspace. Hooks and skills wait for their own discussion |
| `bot-attribution` | `bot-log`, `bot-init` | Which agent is on which branch; turning a real edit into a patch for that branch, which is what the hook calls; finding edits no one recorded |
| `bot-commit` | `bot-attribution` | The commit procedure |
| `bot-sync` | `bot-commit` | Sync on an empty log |

Agent's proposals on what was missing (not decided):

- **Representation.** What a patch and a log entry are in memory belongs to `bot-patch` and `bot-log`. The agent writes a short brief for each lane on `bottega` (what it is for, its representation, its operations, its invariants, its scenarios, what is open), and the person reads it before that lane starts.
- **The file format** (first proposed by the agent: it can wait for the move from `ojj`; replaced by the person's answer below).
- **Agents.** Here an agent is an id on a branch. Starting an agent in a terminal is the agent-management pass that follows this one (SPEC.md, decision 6).
- **The harness grows with the lanes.** Its first pass asserts what needs only jj: no conflicted commit. The lane that builds the log adds the assertion on the log, and the commit lane adds the commit rule.

The person's answer (2026-12-04, typed): "I think that makes sense. I think in partifcular for the lanes that need to determine file format we discuss the particular format there (taking inspiration from the old design)".

- So the ten lanes stand, and each lane has a brief in `spec/cli/` that the person reads before the lane starts. Written so far: [`cli/scaffold.md`](cli/scaffold.md) and [`cli/patch.md`](cli/patch.md).
- A lane that stores something has its file format discussed in its own brief, with the old format as the starting point (orca-jj SPEC; the files under `.jj/orca-jj/`). As the agent reads the plan, those lanes are `bot-log` (the log and the stated swaps), `bot-jj` (the marks on the base and megamerge commits), `bot-init` (the workspace's own record), `bot-attribution` (agents and sessions, and what the hooks record) and `bot-commit` (the lock and the kept answers). `bot-scaffold` and `bot-patch` store nothing.

The person, after the first two briefs (2026-12-04, typed): "Go ahead and setup orchestrattion and then hand off to the lanes so I can discuss there the proposals".

- Done the same day from `bottega`: the nine lanes were created with the dependencies in the table above. An agent was started on `bot-scaffold` and one on `bot-patch`, each told to put its brief's open points to the person first, record the answers in its brief, and build only when the person says the lane is ready.
- The agent on `bottega` orchestrates: it waits on those agents and starts the next lanes in the order of their dependencies. Proposed, not decided: each later lane's agent drafts its own brief first and discusses it with the person there.
- The scripts of the trials of 2026-12-03 are kept in `docs/trials/`, local only, for the lanes that build the harness, the jj side and commit.
- **Carried into later briefs** (2026-12-04). The briefs of `bot-attribution`, `bot-commit` and `bot-init` must raise what "Unowned lines and rules for shell calls" (above) lists for each: the rules file for shell calls, commit taking no unowned line and how one is claimed, and the `bot init` step that writes the rules file.

Decided since in the lanes' own terminals (2026-12-04) and recorded in their briefs. Where they differ from "The direction" above, the briefs hold:

- In [`cli/patch.md`](cli/patch.md):
  - **Neighbouring lines follow Darcs**, which replaces the pessimistic rule: "I think the dark's rule is fine for now."
  - **An add and then a remove are both kept**, which replaces "come out to nothing": "A adds, then B removes it in the commit log. Yes, it's a bit messier, but you then don't have to check it forward in time".
  - **Joining patches waits:** "we maybe don't need to think so much about the complications of coalescing adjacent patches for now".
  - **Hunks come from the `diff` package and only the swap is written here**, with `fast-check` for the random tests.
- In [`cli/scaffold.md`](cli/scaffold.md): the package is `@franklin/bottega-cli` at `apps/bottega/cli`; options are read by commander; commands are composed in code, with no `@franklin/extensibility`; plain text output and nothing imported from Franklin for now.

Agent's notes for the lanes that follow (proposed, not decided):

- jj treats neighbouring lines as a conflict (open point 6 of "Open, for this discussion"). So two patches that swap in the log by Darcs's rule can still conflict when one of them is put on a branch's head. The briefs of `bot-jj` and `bot-commit` have to say what happens then.
- With joining put off, the brief of `bot-log` starts from a log that only appends and reorders.
- **A case for the brief of `bot-commit`: clean tips can hide conflicted ancestors.** Reported by another agent in this workspace (2026-12-04, a handoff message; not said by the person). It is a live instance of Cautions 19 and of steps 5 to 7 of "The steps of `bot commit` under this direction" above.
  - What happened here: a commit on the layout provider's lane rebased the lanes `compact-chat-prompt` and `inbox-composer-density`, which already depended on it. Later repair commits gave both tips and the megamerge the expected files, but the older commits `wrqxnpqp` and `vowqmpuo` stayed conflicted. Checked by this lane's agent the same day, read only: both are conflicted, both are under the megamerge, and the megamerge is clean.
  - Its trial, as reported (scratch, real jj 0.47.1, the two files from history; not re-run here): repair commits on top left two conflicted ancestors; resolving in the original commits gave the same files and no conflicted ancestor.
  - A second form it reports, with no repair commit at all: the parent changes A to D while the child changes A to B and back to A. The tip is clean and the commit in the middle is conflicted.
  - The trial of 2026-12-03 above saw the same thing from the other side: with `jj absorb` as the rule, 4 of 79 cases did not come out clean, and in the two looked at the megamerge was right and an older commit was left conflicted.
  - What it asks of `bot commit` (proposed): before a candidate is published, check both that the megamerge equals C′ and that every commit on the managed lanes' histories is free of conflicts, not only the tips. So invariant 2 alone does not show invariant 3. Add a test of the failing case which shows that the graph published before is still intact.

## To do, named by the person (2026-12-03)

- **How skills and hooks are updated.** "another to do for us to discuss is, again, the open question about how we can update skills and hooks, etc." Earlier the same day: "I don't see a user manually doing any of this, however, maybe occasionally, like, say there is an update, you, you may need to reinstall."
- **Notes in place of intents** (above).
- **What `bot init` does in full** (above, and "Said by the person").
- **Pre-commit hooks, for the roadmap.** "Make a note that if you had some kind of pre-commit hooks, then our whole system may be a little awkward. You've got to think about that as like a to-do for the roadmap. That can come later. We're making this just for myself for now."
- **A subsystem that runs a branch in isolation, and one for statistics** (2026-12-04, above). Both need the CLI to take new groups of commands from a subsystem.
- **Whether lines that only touch should conflict** (2026-12-04, above): they do for now.

## Open questions

0. **Left open in the command list:**
   - the name of the settling step, `ojj setup done`, which collides with setup meaning `init`;
   - whether the hook handler, which the harness calls on every tool call, is left out of help so agents do not see it.
1. **Keep, drop, decide.** For each of orca-jj SPEC §1 to §9 and each Caution that touches the model: what `bot` keeps, what it drops, and what is still to decide. This is the sift itself.
2. **What "the same format" covers.** The files under `.jj/orca-jj/`, the lock, the `[orca-jj] base` and megamerge commit markers, the `.jj-lanes/` worktree, environment variables such as `JJ_LANES_BRANCH`, and the hooks' records. Which of these are format, and so fixed, and which are free to rename.
3. **`bot` and `ojj` in one workspace.** Both will run against the same files, with the Orca plugin still open. Do they share the lock as it is? What is the exit test for this pass: this repository, or orca-jj, worked on with `bot` alone?
4. **Tests as the definition of done.** Proposed: carry the old tests over, not the old code, since they hold the edge cases the Cautions found. Not confirmed.
5. **Dependencies.** `bot` and its hooks run in any repository, on every tool call. Proposed: the model and CLI import nothing from Franklin, or `@franklin/lib` at most. Not confirmed.
6. **Build and install.** `ojj` has no build step; this repository builds with `tsc -b`. How `bot` gets onto PATH, and how a change to `bot` is tried without breaking the agents that are using it.
7. **Where the code sits in `apps/bottega`.** The model and CLI must not import from the app's UI, so they can move to `packages/` later. The folder and package layout are open.
8. **The dispatch seam.** `bot agent` has to start an agent. Proposed: this pass defines the interface and pass 2 implements it. What `bot agent` does in the meantime (through Orca, as `ojj agent` does today, or nothing) is open.
9. **Hooks, skills and the preamble.** Whether the harness hooks belong to this pass (proposed: yes, they are how the registry learns of sessions); who owns the installed hooks and skills while both tools exist; and whether the skill and preamble, which name `ojj`, are rewritten now.
10. **One code path per verb.** The verb audit is open in the old spec (orca-jj SPEC §9.10): commit, depend, new branch, agent and sync differ between `ojj` and the panel, and GitHub is split between `ojj land` and the panel's Sync and Merge. Proposed: settle each verb once here.
11. **The "decided or proposed, not built" list** (orca-jj SPEC §9, fifteen items, among them propagation by copies, a stacked-PR flow for graphs, review's two scopes, several agents on one lane and `ojj init` as a setup wizard). Which of them enter this pass, and which wait.
12. **Unowned lines.** Most uncommitted lines are unowned because agents edit through the shell (Cautions 67). Whether the rewrite changes how attribution is recorded, within the same format.
    - **Seen in this repository (2026-12-04).** The agent on `bot-scaffold` added the new package to the root `package.json`, `tsconfig.json` and `vitest.config.ts` with a Python script and then ran `npm install`, so `ojj` recorded those lines as unowned. Before that agent committed them, the agent on `bot-patch` committed its brief to the lane `bottega` with `ojj commit`. The jj operation log shows that commit (`omqytooy`, 11:56:38) squashing the four root files, `package-lock.json` included, with its `patch.md`. Whether that agent named those paths or `ojj` chose them was not seen. The lane that holds only the spec then pointed at a package that exists only on `bot-scaffold`. Fixed the same day by the agent on `bot-scaffold`: it absorbed a removal of those lines into `omqytooy` and committed them to its own lane (`rrtxkskv`).
    - The person (2026-12-04, typed): "This is an error on OJJ side." Their expectation of `bot`: "My theory is that the answer is yes because attribution is more sophisticated in the new version with certain hooks. Certain hooks check certain commands that were put on the CLI beyond just edit tools, but also a shell command that doesn't edit is also detected and attributed correctly."
    - Proposed by the agent, not decided: the hooks before and after a shell call (fourth to sixth rounds above) would have given these lines to the agent on `bot-scaffold`, since a package install and an inline script that writes a file are both on the first veto list. Two gaps remain for `bot-attribution` and `bot-commit`. A write that no hook brackets is still unowned: the person's editor, a formatter on save, a command left running in the background. And `ojj commit` with a path takes unowned lines in that path, which is how these lines moved. The person then decided that commit takes no unowned line, and that claiming one is a later process ("Unowned lines and rules for shell calls", above).
13. **The log's own open questions on the model**: hunk ids in commit, a jj workspace per agent for builds, and intents in the base commit's description.
