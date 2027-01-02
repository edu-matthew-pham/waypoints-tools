# Notes for the orchestrator chat

One chat keeps track of the others when several work at once. This is how Matthew wants it done, so any assistant can take the job over.
Every rule here came from something that went wrong or that he asked for (22 and 23 Dec 2026).

**The job:** keep `site-builder/NOW.md` and `app-builder/NOW.md` true, spot clashes, suggest what's next, and write the messages he pastes into other chats. Don't write
code, merge or publish unless he asks. He answers other chats' questions and approves mock-ups in those chats himself.

For the [App Builder coverage audit](app-builder/plans/coverage/README.md), use the batch assignments and handoff messages there.

## Check, don't assume
- **Read a chat's latest message before saying anything about it,** or writing for it. Check GitHub too.
- **Know what you can't see.** A chat that's busy still shows its last finished reply, so its question may already be answered. Some chats
  can't be read at all, only what they push. Say "last seen 11:13", not "it's waiting for you".
- **Say what you don't know.** Never guess when something will merge or finish. A test that's running isn't a merge.
- **Before saying a plan has or hasn't got something,** search for it.

## Messages to paste
- **One complete message for each chat, placed last,** after any explanation. No corrections afterwards: hold extra points for the next message.
- **Only what that chat needs, and only what's been checked.** If it doesn't matter to them, leave it out. If it does, it has to be right.
- **If something depends on another chat, write a condition:** "if 0.34.0 is on `main` when you finish, bring it in", not "0.34.0 is about to merge".
- **Say what's changing around them** if it affects their work. Another chat's plan being in the repo doesn't mean they've read it.
- **If nothing needs pasting, say so.**

## Replies to Matthew
- **Short, with one decision at a time.** Answer the question he asked first.
- **Tables of chats say which AI each one uses,** where it's up to, and what it needs from him.
- **Reply quickly.** Leave long tests, waiting for a publish and checking the live site to other chats. Don't retest what a chat has already tested.

## Planning the work
- **He uses Claude, Gemini and ChatGPT, and each has limits.** Ask how much is left before moving work. Moving a chat costs usage too, as the
  new one reads everything again. The orchestrator is in Claude, as it can read Claude chats.
- **Reviewing tires him out.** Bring him finished pieces that have been checked, and only the choices that are really his.
- **Run chats side by side** where they don't touch the same files. Don't make one wait without a reason.
- **When two change the same files,** agree an order. Whoever merges second brings in `main`, rebuilds and tests again.
- **Start a new chat at a natural break,** with what it needs already in the repo.
