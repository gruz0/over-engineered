# Over-Engineered?

Pick the tech in your stack and a deadpan algorithm scores how over-engineered you are, from 0 to 100. You get a verdict tier, one roast, an itemised receipt of how the score was reached, and a short "what you actually need" list.

[Open Over-Engineered?](https://gruz0.github.io/over-engineered/) · [Connect with Alexander Kadyrov](https://www.linkedin.com/in/alexanderkadyrov/) · [View the source](https://github.com/gruz0/over-engineered)

![Over-Engineered? showing a score of 79 out of 100 and the verdict "You are cosplaying as Google" in a terminal window](public/og-image.png)

## Why it exists

Engineers and founders often reach for infrastructure built for problems they do not have: the todo app on Kubernetes, the two-user MVP split into nine services. Résumé-Driven Development is a familiar joke, and this is the small mirror that reflects it back. It is for fun, not advice. The algorithm has never met your constraints.

## How it works

- Tick the tools you use, load one of the presets, or describe your stack in your own words. Free text is matched against the same tools on word boundaries, so "iac" never fires inside "maniac".
- Every tool carries points (Kubernetes +25, a service mesh +22, and so on). Signs of restraint subtract points (just Postgres, one server, real users).
- The total is clamped to 0–100 and mapped to one of five verdict tiers, from "Reasonable adult" to "NASA called. They're concerned."
- The score is deterministic: the same stack always scores the same. Only the roast within a tier is picked at random.
- "Copy ascii" puts a plain-text report on the clipboard, ready to paste into Slack or Discord. "Share on X" and "Share on Threads" open the platform's own compose window; nothing is posted for you.
- There is a hidden shell under the form. Type `man over-engineered` into it.

## Data and privacy

Everything runs in the browser. There is no backend, no account and no database, and nothing you type is sent anywhere or stored on your device.

The app uses cookie-free Umami analytics on its production host for page visits and four fixed events (stack judged, result shared, stack edited, consultation link clicked). The events carry no stack, score or roast.

## Adding or changing tools

The weights, presets and copy are in `src/lib/data.ts`; the palette and verdict tiers are in `src/lib/theme.ts`. `src/lib/engine.test.ts` checks the scoring rules, the clamping and the free-text matching. Run `bun run test` after changing a weight.

## Run locally

```bash
bun install
bun run dev
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for project scripts, checks and deployment notes. The original product spec is in [docs/PRD.md](docs/PRD.md).

## About the author

I'm [Alexander Kadyrov](https://alexkadyrov.com/), a founding engineer based in Dubai with 20+ years of shipping software. I take a product from the first user conversation to production, without a manager. Over-Engineered? is one of the small experiments I build for fun.

**I'm open to founding engineer roles.** I'm looking for an early startup with a problem worth solving, where I own a part of the product end to end. If that's you, [email me](mailto:hi@alexkadyrov.com?subject=Founding%20engineer%20role) or message me on [LinkedIn](https://www.linkedin.com/in/alexanderkadyrov/). In the meantime I take on short projects: if your stack really is a monument and you want the version that just ships, I do [technical due diligence](https://alexkadyrov.com/services/technical-due-diligence) and right-sized builds.

I'm also building [Say42](https://say42.com/?utm_source=over-engineered&utm_medium=readme), which helps you post on social media every day, even when your week gets busy.
