# Bottega — Spec

Bottega is the person's own app for jj Lanes: several coding agents share one jj working copy, each on a lane of a dependency graph, with attribution, review and land. Its command is `bot`. It replaces the Orca plugin and the `ojj` command of the `orca-jj` repository, and is written from scratch in `apps/bottega`.

**Status: in discussion.** This file holds what covers the whole project: the decisions and what is open across passes. The spec itself is in two files, by the person's word (2026-12-03): "one is what I would probably define as the. Bot CLI spec, and the other one is like the Bottega App or client."

| Spec | Covers |
| --- | --- |
| [`spec/cli.md`](spec/cli.md) | `bot`: the model and its command line (pass 1). |
| [`spec/app.md`](spec/app.md) | The app: agent management, terminal emulation, the app and extensions (passes 2 to 5). |

## How to read this

- **Decided** entries carry the person's words, quoted as typed or dictated, and the date.
- **Proposed** entries came from an agent and were not confirmed. They are not decisions.
- The old design is in `docs/orca-jj/`, frozen and local only: it is not in git ([`AGENTS.md`](AGENTS.md) says where to get it). It is cited as `orca-jj SPEC §n` for `docs/orca-jj/SPEC.md` and `Cautions n` for the numbered Cautions in `docs/orca-jj/docs/jj-experiment.md`.
- The conversation behind the decisions below is Claude session `5545c303-73eb-4aa3-a688-860dfb9ca1a1` (2026-12-03). The log's own record is the section "Bottega: a client of our own, written from scratch" in `docs/orca-jj/docs/jj-experiment.md`. An earlier session, `749b68bb-fc31-47d1-81b5-9faef2d7b0c7` (2026-12-02), covers the Electron app and herdr-core.

## Decisions (the person, 2026-12-03)

1. **Name.** The project is Bottega: "we're building a software factory, so some kind of play on the name of factory to me makes sense"; "I like the name Bottega".
2. **Command.** `bot`: "we can rename also the CLI to BOT as well. I think that's kind of a nice idea. Kind of a plan Bottega, but also on short for robot CLI."
3. **Place.** `apps/bottega` in the Franklin monorepo: "I don't know if it needs to go into packages, right? I think it's good just to live under the apps package directory for now."
4. **Agents are terminals** running Claude Code and Codex, not Franklin agents: "Terminals not Franklin agents for now, yes tools could implement some of this behvaiour more cleanly, but the popular coding agents guarantee subscription compatability, maybe we add in the future, but not important".
5. **The UI is rewritten** on Franklin's shared UI: "I think we will rewrite the ui but we have shared UI".
6. **Written from scratch, in passes.** Each pass is sifted from the old spec and log, discussed with the person, then built by an orchestration in this repository.
   - "We will use a series of orchestrations in the franklin repo to do this".
   - "Roughly I would start to look at the spec and log and sift through ideas, in the first past focusing on just the CLI, then we would discuss implementing that from scratch. then again sift through the problems and discuss agent managmenet layer, then I think the extension based system."
   - The order stated earlier the same day: "we port the model layer first, then we discuss the agent management layer (to do with keeping terminals and therefore agents alive and managing their lifetime), then to discuss the terminal emulation component, then the ade we want to build and ideally the extension system."
   - The passes in this spec follow the longer order: the CLI, agent management, terminal emulation, the app, extensions.
7. **One on-disk format.** `bot` reads and writes the same on-disk format as today's `ojj` from the start: "It should be the same format when we move over immediately, and that if the format ever changes, that's kind of the point at which we get rid of the old design."
8. **The bar for moving into the app.** "The bar that we're trying to get to is basically to more or less reproduce this, the Orca plugin within a totally empty application." Plus switching between agents, which the plugin leaves to Orca: "how do you jump between different agents? Because at present we don't actually do that within our plugin. We click an agent and it opens up the Orcas agent. We need something akin to that."
9. **Until then, the work is reviewed in Orca.** "For a while this will take the form of we reviewing and jumping between chat in the orca panel for Franklikn, but then hopefully in the franlkin app at some point."
10. **GitButler's rules go.** "Franklin and global rules should get rid of, but. Wherever that instruction is, we have to get rid of that. That's step one." The global rules were removed on 2026-12-03 (Cautions 71); this repository's last one was removed with the commit that added this file.

Stated on 2026-12-02, before Bottega had a name, and still standing: "I want ideally a library I can depend on to do some of this work, but own the extension, app and UI layer."

## Open across passes

- **`bot` beside `but`.** GitButler's `but` stays installed, one letter away, in a repository both tools understand. The person has heard the caution and kept `bot`; whether anything guards against the typo is open.
- **Franklin's GitButler branches.** This repository is still a GitButler workspace with its own branches. Nothing has moved them, and no rule now mentions them.
- **Whether terminal emulation and the app are passes of their own.** The longer order names them; the shorter one goes from agent management to "the extension based system".
- **Where each pass's brief lives.** Proposed: the sift of each pass is written into this folder, so the old spec and log stay frozen inputs.
