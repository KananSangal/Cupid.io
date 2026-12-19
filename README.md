# 💘 Cupid 
<img width="1672" height="941" alt="Cupid io Gradient Heart Logo" src="https://github.com/user-attachments/assets/393c7a38-e227-4ee3-a516-fad22f992ef0" />

**Cupid** is a modern, swipe-first dating web experience built for the LGBTQ+ community. It recreates the polished feel of today's leading dating apps — animated hero, drag-to-swipe cards, "It's a Match!" moments — with queer-focused features like **Pride Mode**, **Wingmate**, **Community Nights** and **Traveler Alert**.

> 🌈 Love is love. Built with pride, for the whole community.

---

## ✨ Features

- **Tinder-style UI/UX** — fixed navbar with language dropdown, gradient brand system, pill buttons, smooth scroll-reveal animations
- **Interactive swipe deck** — drag physics with rotation, LIKE / NOPE / SUPER LIKE stamps, rewind & boost buttons
- **"It's a Match!" overlay** — animated match screen with profiles and pronouns
- **Pride Mode** — pronouns, orientation and pride flags displayed on profile cards
- **Wingmate** — double-date flow: bring your person, they bring theirs
- **Community Nights** — events, mixers and pride nights with RSVP
- **Traveler Alert & Incognito** — safety-first features for queer travelers
- **Auth modal** — Log in / Create account tabs, social sign-in buttons, phone input, "I am / Show me" identity selectors
- **Fully responsive** — mobile hamburger menu, adaptive grids, `prefers-reduced-motion` support
- **Extras** — FAQ accordion, cookie consent banner, scrolling marquee, parallax hero cards, dark theme

## 🛠 Tech Stack

| Layer      | Tech                                  |
|------------|---------------------------------------|
| Markup     | HTML5 (semantic, accessible)          |
| Styling    | CSS3 (custom properties, grid, flex, keyframe animations) |
| Logic      | Vanilla JavaScript (Pointer Events drag physics, IntersectionObserver) |
| Fonts      | Google Fonts — Montserrat + Fraunces  |
| Server     | Any static server (or just open the file) |

No frameworks, no build step — pure and fast.

## 🚀 Getting Started

```bash
git clone https://github.com/your-username/cupid.git
cd cupid
```

Option 1 — just open it:

```bash
open index.html        # macOS
xdg-open index.html    # Linux
```

Option 2 — serve it locally:

```bash
python3 -m http.server 4173
# then visit http://localhost:4173
```

or with Node:

```bash
npx serve .
```

## 🌍 Environments & Deployment

Cupid supports `development`, `staging` and `production` builds. Non-secret defaults live in `config/environments.json`; `PUBLIC_*` environment variables override them at build time. Secrets are stored in GitHub Environment secrets and never written into client files.

```bash
npm run dev               # development build + local server
npm run build:staging     # staging bundle in dist/
npm run build:production  # production bundle in dist/
npm test                  # config and secret-scanner tests
```

Merging to `main` deploys staging. Production is released by approving the **Promote to Production** workflow, which verifies the staging run, rebuilds the same commit with production config, and deploys it. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the full setup, secrets list and promotion flow.

## 📁 Project Structure

```
cupid/
├── index.html          # Single-page app — all sections & modals
├── css/
│   └── styles.css      # Design system, layout, animations
├── js/
│   └── app.js          # Swipe deck, modals, reveals, UI logic
└── images/             # Generated profile & feature imagery
    ├── hero.jpg
    ├── card1.jpg … card4.jpg
    ├── wingmate.jpg
    ├── events.jpg
    └── pride.png
```

## 🧭 Pages & Sections

1. Navbar (Product, Subscriptions, Safety, Support, Download, Gift Cards, Events, Language, Log in)
2. Hero — animated gradient orbs, floating hearts, floating profile cards
3. Feature cards — Pride Mode · Wingmate · Community Nights
4. Quote section
5. Interactive swipe demo
6. Feature deep-dives (alternating image/text rows)
7. Safety grid — Verification · Respect · Control · Traveler Alert
8. "Why Cupid?" + FAQ accordion
9. CTA with QR code + scrolling marquee
10. Footer with language selector + rainbow accents

## 📸 Screenshots

| Hero | Swipe Deck | Match |
|------|-----------|-------|
| ![hero](images/hero.jpg) | ![card](images/card1.jpg) | ![match](images/pride.png) |

## ⚠️ Disclaimer

This is a **demo / educational UI project**. It is not affiliated with, endorsed by, or connected to Tinder, Match Group, or any other dating service. All branding is fictional ("Cupid"), all copy is original, and all imagery is AI-generated. No real accounts, data, or messaging exist — buttons show demo toasts only.

## 📄 License

MIT — feel free to use it for learning, portfolios, or your own experiments.

---

Made with 🏳️‍🌈 and ♥
