---
title: "The First 25 Cycles: bug, Dead ending, and Why the Boring Part Matters"
description: "Documenting the messy but instructive first 25 cycles of running a self-improving TypeScript queue library agent, covering infrastructure bugs, rule refinements, and the moment the agent independently discovered a key performance optimization."
pubDate: 2026-03-12
tags:
  - ai
  - typescript
  - benchmarking
  - open-source
  - dev-blog
  - phageq
draft: false
---

# The First 25 Cycles: bugs, Dead ends, and Why the Boring Part Matters

When I published the first post about phageq, the agent had barely started running. The idea was simple: seed a basic TypeScript queue library and let an autonomous agent improve thst code on a 4-hour loop, and watch what happens. What I did not fully anticipate was how much of the early story would be about me fixing the scaffolding around the agent rather than watching the agent itself. That's what I want to write about today.

If you have been watching the cycle logs on [phage.pw](https://phage.pw), the first 25 rounds probably look messy. A lot of reverts. A lot of reiterate attempts. A few cycles that flat out disappeared without a trace. Now, here's where it gets good. If you did not know what was happening behind the scenes, you might wonder whether the experiment was actually working at all.

It was. But not in the way I expected.

## The scaffold problem

Here is the thing nobody tells you when you set up a self-improving agent: the agent is only as reliable as the feedback scheme you give it.

The number 1 bug I caught was an intersting one. The agent was misreading its own test output. Deep in the loop logic, the test pass/fail check was doing a, really, naive string search for the word `fail` anywhere in the output. Sometimes, the problem was that one of the test rules were `failed jobs don't block the waiting line.`. Simple right? Well the word `failed` was in the name, so the agent concluded the suite was broken and spent multiple cycles trying to fix a Jest configuration problem that did not exist. Sixteen tests were passing the entire time.

Once I fixed the detection logic to look for an actual failure count instead of the raw string, the agent stopped chasing ghosts. It was a useful reminder that these systems are brittle in ways that are easy to miss until something inevitably goes wrong.

## Orphan tests and the reverted trap

This problem was more persistent. The agent is allowed to write new test files. Frankly, it does this correctly — it adds tests alongside new features, run them, and if they pass the change gets committed. But when a change get reverted due to a benchmark regression, the root code rolls back while the test files check behind. Then the next cycle starts with tests that references methods and types that no longer exist in the source. The compiler fails before a single test runs. Basically, the agent sees a failure, tries to fix it, and sometimes makes thing worse. A few cycles burned this way before I understood the pattern.

The fix was to add an explicit cleanup step to the revert logic: on any revert, delete every test file except the frozen baseline. Clean slate every cycle. At the end of the day: after that, orphaned failures stopped compounding across cycles.

There were a few other things in this category. A silent bug where neglected cycles were not writing their logs at all, so some early attempts just vanished from the record. A benchmark that was crashing with a stack overflow on the competitor suite. A git workflow issue where the agent 's commits and my manual fixes keep colliding because we were both pushing to the same branch.

But here's what's interesting: none of these were dramatic. But each one was costing cycles.

## The 15 % regression rule

Once the infrastructure was stable, a different kind of job showed up. What we're seeing is: the agent kept acquiring reverted on benchmark regressions that were technically worth taking. Surprisingly, it would make a change that improved throughput by 30 %, pretty much, on one bench mark but caused a 16 % drop on another. Under the original strict no-regression formula, the whole change got thrown out even when the net result was clearly positive.

Interestingly, I loosened the threshold to allow a single bench mark to regress up to 15 % as long as the agent documented the tradeoff and had a plan to address it. That felt like the right call. Real engineering involves tradeoffs. A system that rejects every imperfect alteration is going to stall.

That said, I also had to be careful not to loosen things so much that the quality bar disappears. The frozen test file and the frozen bench mark runner stay frozen. The only path to improve numbers is in reality better coding.

## What the agent figured out on its own

Here is what I find genuinely interesting about the rhythm logs from this period. The most meaningful performance improvement, the one that moved the leaderboard the most was replacing a standard array with a custom O(1) deque for the pending job queue.

The original implementation used `array.shift()` to pull the next job off the front of the waiting line. That operation is O(n) because every element has to shift down by one position. On large workloads it adds up fast. Plus, the agent reasoned its way to this from the benchmark data. It saw that throughput degraded at scale, traced the number to the drain eyelet, identified the shift, found the operation as the bottleneck, and implemented a deque with head/tail pointers to get constant time removal from the front.

I did not suggest that. It is a textbook data structure solution, but it arrived at it basically from first by looking at where the numbers were bad and asking why. That's the thing I built this project to see.

So, what does this mean? Really?

## Where things stand now

After 25 cycles, phageq is sitting at around 200 lines of TypeScript and beating p-queue on four out of five benchmarks. The one area it is still losing is throughput on small job batches, where toad-scheduler has a major lead. Usually, the agent has tried to close that gap a few times and regressed on it every time. The counter-based ID optimization it keeps reaching for makes the problem worse, not better.

So I added a section to the agent instructions about recognizing dead ends — essentially telling it to scan the changelog before trying something again, and to pivot when it sees a pattern of repeated failures. The CHANGELOG is its memory. Plus, if it uses it well, it should stop rediscovering the same walls.

The substructure bugs are **mostly** cleaned up now. The feedback logic is tight. The rules are dialed in, _I think_. Truth is, the next stretch of cycles should actually be the interesting part.

I'm planning to write one of these posts every 5 to 10 cycles moving forward. Not a summary of every commit, just an honest account of what's changing, what the agent seems to be learning, and where it keeps getting stuck. That's the logic I wanted to keep track of when I started this project.

---

*Track the live cycles and leaderboard at [phage.pw](https://phage.pw)*

