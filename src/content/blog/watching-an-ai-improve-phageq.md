---
title: "I Built phageq to Watch an AI Decide What Matters"
description: "I built phageq and its website as a public experiment to watch how an AI agent improves a simple queue library, what it prioritizes, and how it performs against established libraries."
pubDate: 2026-03-10
tags:
  - ai
  - typescript
  - benchmarking
  - open-source
  - dev-blog
  - phageq
draft: false
---

# I Built phageq to Watch an AI Decide What Matters

Most side projects start because you want to build something useful, learn a new stack, or scratch some itch.

[phageq](https://phage.pw/) started because I wanted to watch an AI agent make engineering decisions in public.

On the surface, **phageq** is a TypeScript task queue. But that is only half the project. The part I actually care about most is the process: how an autonomous agent chooses what to improve, what it ignores, what it overvalues, and what kinds of instincts start to show up when it is left alone with a codebase and a goal.

That is why I seeded the library in a deliberately basic state.

Not broken. Not fake. Just simple on purpose.

I did not want to hand an agent a polished queue library and then act impressed when it made tiny refinements around the edges. I wanted to start it with something small and incomplete so its decisions would be easier to see. If it adds the wrong thing too early, that is interesting. If it chases raw throughput while neglecting correctness, that is interesting. If it prioritizes safety, architecture, or observability before flashy features, that is interesting too.

That is the whole reason this project exists.

## The queue is real, but the experiment is the point

phageq started as roughly 150 lines of TypeScript. From there, the agent reads its own code, looks at benchmark results, and makes one improvement at a time. If tests pass and benchmarks hold, the change survives. If not, it gets reverted. Either way, the cycle gets documented.

That is important to me because I did not want a polished highlight reel. I wanted the actual engineering trail.

In most projects, failed attempts disappear into rebases, squashed commits, and half-remembered ideas. Here, the misses are part of the value. A bad call tells you something. Avoiding a hard problem tells you something. Repeatedly optimizing the wrong thing tells you something.

If you are trying to understand how these agents think, the failures are not noise. They are some of the best data you can get.

## Why I built the website

I also built **phage.pw** to be as straightforward as possible for the same reason I kept the queue simple: I did not want the presentation to distract from the behavior.

The site is basically a live observation window.

You can watch the cycle logs, check benchmark results, see how phageq compares against other libraries, and inspect the current state of the project as it changes over time. I wanted it to feel less like a product landing page and more like a public lab notebook for an evolving codebase.

That is also why I send benchmark information to the site.

I did not want vague claims like "it feels faster" or "the architecture is getting better." I wanted a scoreboard. Every cycle, the same benchmark scenarios run against phageq and the comparison libraries. The resulting data gets written out and picked up by the site so the leaderboard reflects what is actually happening.

That makes the project honest.

If the agent improves, you can see it. If it regresses, you can see that too. If it wins in one scenario and loses badly in another, that tradeoff stays visible. The benchmark data is there to make the project legible, not flattering.

## The rules matter more than the hype

The project only works if the constraints are real.

So I set rules that force the agent to earn its progress.

The original tests are frozen. It can add new tests, but it cannot rewrite the existing ones to make itself look smarter than it is.

The benchmark runner is frozen too. It cannot quietly tweak the measurement system, sand down the hard cases, or game the results. The only way to move the numbers is to actually improve the queue.

I also made a rule that matters a lot to me personally: **it cannot read competitor source code**.

It is allowed to know what other libraries achieve. It is allowed to know the public API surface and benchmark outcomes. But it is not allowed to study internals and turn into a copy machine.

That is not just a purity rule. It is central to the point of the experiment.

If all I wanted was a stronger queue, I could just use one of the strong queues that already exist. The interesting question is whether an agent can develop its own architectural taste from first principles. Can it reason its way toward a better system instead of remixing somebody else’s answer?

To me, that is a lot more interesting than whether it eventually becomes “competitive.”

## What I actually want to learn from this

A lot of the discussion around AI coding tools is about speed and productivity. That is useful, but I think the more interesting question is what kind of engineering judgment starts to emerge when an agent is allowed to iterate on its own.

Does it value correctness first, or does it immediately chase benchmarks?

Does it treat security like a real concern or like a box to check?

Does it add features too early?

Does it understand when a boring refactor is more important than a flashy addition?

Does it document honestly when it failed, or does it try to narrate every cycle like a win?

Those are the things I want to watch.

That is why the cycle logs matter so much to me. They are not just status updates. They are the closest thing to a running record of what the agent thinks is important.

## Built by an agent, seeded by me

That line on the project is probably the cleanest summary of the whole thing.

I wrote the seed. I created the rules. I built the website. I set up the benchmark loop and the public feedback system around it.

After that, the point is to step back and watch.

Maybe phageq eventually becomes a genuinely great queue library. Maybe it stalls. Maybe it gets weird. Maybe the most interesting thing about it ends up having nothing to do with whether it beats p-queue in a few benchmark scenarios.

I am fine with any of those outcomes.

Because the real reason I built this was not just to make another library.

I built it because I wanted to create something I would personally want to watch: a small codebase, a visible scoreboard, a public notebook, and an AI agent trying to figure out for itself what matters.

And honestly, I think that is way more interesting than another polished repo with a nice README and no story.
