# Adam Hussein - Portfolio Website

**Live site: [adamhussein.me](https://adamhussein.me)**

A responsive, single-page portfolio for Adam Hussein, a software engineering student at UTS. It covers experience, projects, skills and contact details, with light and dark themes.

## Features

- Responsive layout for desktop and mobile screens
- Sticky navigation with a mobile menu toggle
- Smooth scrolling between page sections
- Light / dark theme toggle (follows system setting by default)
- Once-per-session intro: the first name rolls through "hello" in five languages like a departures board, then lands on the name. It plays in place, so the page is usable straight away
- The hero name waves hello (variable font weight) and reacts to the mouse
- Project illustrations animate what each project does, only while on screen
- Live GitHub info on project cards: main language, plus the latest commit on active projects (`data-activity`, hidden after 5 months without a commit)
- Live Sydney clock and copy-email button
- Coffee chat calendar: visitors pick a Thursday (today is ringed), a coffee cup fills, steams and gets the date written on it, and the button opens a booking window with Calendly's booking page for that day, where they pick a time and book (with no Calendly link set, it opens an email asking for that day instead). The chat day, how far ahead people can book and blocked dates are in `COFFEE` in `js/main.js`; the Calendly link is on the Calendly square in `index.html`
- Link squares for GitHub, LinkedIn and Calendly under the email, each with its logo; a square stays hidden until its link is filled in
- Respects reduced-motion settings: no intro and no animation
- Active-section highlighting in the nav
- Sections for About, Experience, Projects, Skills, and Contact
- Downloadable resume link
- Automatic copyright year in the footer
- No build step or framework: the files are served exactly as they are

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript
- Google Fonts: Bricolage Grotesque and Geist

## Project Structure

![Architecture diagram of the portfolio website](assets/architecture-diagram.png)

```text
PortfolioWebsite/
├── index.html          # Main portfolio page and content
├── assets/
│   ├── adam-hussein-resume.pdf
│   ├── architecture-diagram.png
│   ├── favicon.svg
│   └── logos/          # Company and university logos for Experience
├── css/
│   └── style.css       # Layout, responsive styles, and visual design
├── js/
│   └── main.js         # Intro, live animations, navigation, GitHub activity
├── CNAME               # Custom domain for GitHub Pages
├── package.json        # Local dev server only
└── README.md
```

## Run Locally

```bash
npm install
npm run dev
```

Then visit [http://localhost:3001](http://localhost:3001).

## Deployment

GitHub Pages serves the `main` branch at [adamhussein.me](https://adamhussein.me), so every push to `main` goes live. Browsers cache `style.css` and `main.js`, so bump the `?v=` number on their links in `index.html` whenever you change either file.
