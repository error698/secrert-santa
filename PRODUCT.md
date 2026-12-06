# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Families. One family member (the organiser) sets up a Secret Santa gift exchange for relatives of mixed ages, from kids to grandparents. The other participants are not in the same place when the draw happens: each one receives their own result on their own phone.

## Product Purpose

Run a fair, secret Secret Santa draw for a family and get each person their match privately, with no accounts and no app to install. Success: every relative opens their own link, sees only who they are buying for, and nobody (including the organiser, unless they choose to look) learns the other pairings by accident.

## Positioning

A single page with no sign-up and no server: the organiser types names, draws once, and sends each person a private link. The draw is one closed loop (each person gives to the next), so nobody draws themselves and no two people simply swap.

## Operating Context

- The organiser runs the draw, usually on a phone, sometimes a laptop.
- Results are distributed by sending each person their own link through whatever the family already uses (WhatsApp, SMS, email).
- Recipients open the link on their own phone, often days before the exchange; some are older or less technical, so the result must be readable without instructions.
- The earlier pass-one-phone-around mode was dropped: the user chose private links on each person's own device.

## Capabilities and Constraints

- Single static `index.html` (HTML/CSS/JS, no build step, no backend). Names are saved in the organiser's browser (localStorage).
- Add names one at a time or paste a list; duplicates rejected case-insensitively; minimum 3 people.
- Draw: crypto-random Fisher-Yates shuffle into one cycle.
- New capability (confirmed): per-person private links. With no server, each link must carry its own result (e.g. encoded in the URL), so it is private by obscurity, not encryption: a determined organiser could decode links. Acceptable for a family game; do not claim stronger security.
- Links only work for others once the page is hosted at a public URL. Hosting/deploy target: undecided.
- Organiser can view or copy the full list only behind an explicit confirmation.

## Brand Commitments

- Name: "Secret Santa".
- Falling snow animation must be kept (user requirement).
- Opening animation must be kept (user requirement): Santa's cottage on a snowy night with Santa sitting outside sipping hot chocolate, then the view zooms into the gate, and only then is the visitor offered the option to come in.

## Evidence on Hand

None. No testimonials, user counts or press exist; do not invent any.

## Product Principles

1. Secrecy by default: nothing reveals a pairing unless the person it belongs to, or the organiser on purpose, asks for it.
2. Grandparent-proof: a recipient understands their result in one glance with no instructions.
3. One organiser, no accounts: everything works from a single page and a list of names.
4. Festive, not fussy: the occasion is warm and family-sized; the tool should feel like part of it, not like admin.

## Accessibility & Inclusion

Mixed-age family audience: large readable text and tap targets, strong contrast, plain wording, respect reduced-motion settings.

## Direction change (decided by the user)

- The product is design-first, not code-first. The backend is too heavy for what the app needs.
- Target: a static site (no server, no database, no Neon, no Vercel function, no WhatsApp automation). The page keeps the intro, workshop, name chits, tin and reveal design.
- The draw runs in the browser. Each person receives their match through a personal link that carries the match inside the link.
- Known trade-offs, accepted by the user: anyone who reads a link can decode it, and the organiser's browser sees every pairing. Real privacy would need a server.
- Still to decide: whether the organiser keeps events across devices (localStorage only, or nothing saved).
