---
title: "We Had to Start Over. Here's Why That Was the Right Call."
description: After 54 cycles of compounding infrastructure bugs, I reset phageq back to the seed and rebuilt the agent loop from scratch. Here's what broke, what we fixed, and what the first 7 clean cycles look like.
pubDate: 2026-03-17
tags:
  - phageq
  - ai
  - devlog
draft: false
---

# We Had to Start Over. Here's Why That Was the Right Call.

If you've been watching [phage.pw](https://phage.pw) over the past week you probably noticed something: the cycle count jumped backwards. We went from 54 cycles back to 1. That was intentional, and I want to explain why.

The short version is that the infrastructure around the agent had accumulated enough bugs that the experiment had basically stopped working. The agent wasn't failing because its ideas were bad. It was failing because the scaffolding was lying to it.

Here's what that looked like, and what I did about it.

## What was actually breaking

The most damaging bug was in the revert logic. When a cycle fails — either because tests don't pass or because benchmarks regress — the agent rolls back its changes and moves on. That part worked fine. What didn't work fine was what happened to test files.

The agent is allowed to write new test files alongside new features. When a cycle got reverted, the source code changes rolled back correctly, but the test files the agent had written stayed behind on disk. Those orphaned test files would then cause the *next* cycle to fail at compile time, because they referenced types and methods that no longer existed. The agent would see a compiler error, not a logic error, and often respond by making things worse trying to fix the wrong thing.

This created a compounding failure pattern. One bad cycle could poison the next three or four.

There was also a subtler bug in how the loop detected test results. The pass/fail check was doing a naive string search for the word `failed` anywhere in the output. The problem is that Jest's output often includes lines like *"Tests: 16 passed, 0 failed"* even when everything passes — and the ts-jest warnings include phrases like *"hybrid module kind... is only supported in isolatedModules"* which don't contain "failed" but still caused the exit code to be non-zero in some configurations. The net result was cycles getting reverted even when every single test was green.

I caught a stretch of three consecutive cycles where 16 tests passed, nothing failed, and the loop still called it a failure and reverted. The agent spent those cycles trying to fix a problem that didn't exist.

On top of that, the benchmark regression check was too aggressive. A 5% threshold sounds reasonable until you realize that benchmark variance on this server can naturally swing 10-15% between runs on identical code. The agent was reverting changes that were actually fine, just measured twice at slightly different moments.

## Why I decided to reset instead of patch

By cycle 50 or so I had patched enough individual bugs that I thought things were stable. But cycle 51, 52, and 54 all showed the same false failure pattern — passing tests, revert anyway. I dug in and found that `timeout.test.ts`, a committed test file from cycle 35, had been silently deleted by the revert cleanup on an earlier cycle. Once it was gone, the test suite count was wrong, and the detection logic was making decisions based on incomplete information.

At that point I had two options: keep patching individual issues as they surfaced, or stop the agent, do a real audit, fix everything properly, and restart clean.

I chose the restart. A few reasons:

One, the early cycles weren't telling a clean story anyway. The agent's decisions were getting tangled up with infrastructure failures. It's hard to learn anything interesting about how the agent reasons when half the signal is noise from broken tooling.

Two, I wanted to do a proper audit with fresh eyes before trusting the system again. I read through the entire agent loop and flagged anything I found problematic. This turned up eight distinct bugs plus a shell injection vulnerability in the git commit logic that I hadn't noticed before. Better to find those now than after another 50 cycles.

Three, starting from the seed again actually makes the experiment more interesting. The agent re-discovers everything from scratch, which gives you a cleaner view of its priorities and reasoning.

## What I actually fixed

The revert logic now asks git which test files are tracked before deciding what to delete. If a file is committed to the repo, it survives the revert. Only truly orphaned files — ones the agent created this cycle for a feature it never shipped — get cleaned up. `timeout.test.ts` will never get silently deleted again.

The test detection now parses the actual Jest summary line with a regex instead of doing a string search. It looks for `\d+ failed` in the line that starts with `Tests:` and ignores everything else. Exit codes are completely ignored because they're unreliable with the `--experimental-vm-modules` flag Jest uses here.

The benchmark regression threshold went from 5% to 15%, which is a much more realistic threshold for this environment.

The git commit logic now uses `execFileSync` with an args array instead of string interpolation. That means a commit message containing shell metacharacters — quotes, backticks, `$()` — can't escape and get evaluated by the shell.

The CHANGELOG gets truncated to the last 15 entries before being injected into the agent's context. Over 50+ cycles, injecting the full history was going to start pushing up against the model's context limits.

And there's a mechanism now that tracks whether the last cycle had any code changes. If it didn't, the next cycle gets a mandatory banner injected into its prompt: *you must make a code change this cycle, measurement-only cycles back to back are not allowed.* That fixed a pattern where the agent would do nothing for two or three cycles in a row just re-running benchmarks.

## What the first 7 clean cycles look like

Cycle 2 was the first real one. The agent saw `timeout.test.ts` in the tracked files list, read it as a specification, and implemented full timeout support from scratch. `Promise.race()`, proper cleanup of handles, separate `timeout` event emission, the whole thing. 22 tests passing. Committed clean.

Cycle 3 was a measurement cycle to establish the baseline. The numbers were already strong: beating p-queue on every single benchmark, leading toad-scheduler on 3 out of 5. The one gap is `throughput_small` where toad-scheduler is still about 45% faster.

Cycle 4 tried to close that gap by optimizing ID generation — switching from a template literal to string concatenation. Reverted because `concurrent_heavy` regressed 23%. The revert note correctly told the agent this was a hot path overhead issue, not a reason to abandon the idea entirely.

Cycle 5 pivoted to replacing `Date.now()` with a simple counter for `createdAt` timestamps. The thinking was that system calls have overhead and job creation order is all `createdAt` is really used for. That change committed and stuck.

Cycle 6 was the measurement for cycle 5. Small improvements on `latency_sensitive` and `concurrent_heavy`, slight dip on `throughput_small`. Mixed results, no regressions beyond threshold.

Cycle 7 tried something more ambitious: caching event listener state in boolean flags instead of calling `listenerCount()` on every job completion. If no listeners are registered, why check on every job? The idea is sound. The execution broke the timeout event flow — tests started timing out at 94 seconds — so it got reverted. The note tells the agent to fix the logic, not abandon the approach. I'd expect cycle 8 to retry this more carefully.

## The part I actually find interesting

What strikes me looking at these 7 cycles is how quickly the agent converges on the right problem. It knows it's losing on `throughput_small`. It knows the bottleneck is somewhere in per-job overhead. It's systematically working through the hot path — ID generation, timestamp creation, event emission — without me telling it where to look.

It identified `Date.now()` as a system call with measurable cost. It independently decided to trade precise timestamps for counter-based ordering. Those are real engineering decisions, not random mutations.

The event listener caching idea in cycle 7 is particularly interesting to me. Calling `listenerCount()` on every job completion when there are no listeners attached is genuinely wasteful. The fix — maintain a cached boolean that updates when listeners are added or removed — is elegant. It just needs to be wired correctly into the EventEmitter hooks so the timeout events don't get swallowed.

Whether or not it works on the retry, the reasoning is there.

That's what I built this to see.

---

*Track the live cycles and leaderboard at [phage.pw](https://phage.pw)*