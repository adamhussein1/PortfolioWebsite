# Adam Hussein - Portfolio Website

A responsive, single-page portfolio website for Adam Hussein, a software engineering student and aspiring software engineer. The site presents personal information, technical skills, selected projects, experience, and contact links in a clean, modern layout with light and dark themes.

## Features

- Responsive layout for desktop and mobile screens
- Sticky navigation with a mobile menu toggle
- Smooth scrolling between page sections
- Light / dark theme toggle (follows system setting by default)
- Once-per-session intro: "hello" in ten languages rolls past and lands on the name, then the page is revealed around it
- The hero name waves hello (variable font weight) and reacts to the mouse
- Project illustrations animate what each project does, only while on screen
- Live GitHub activity on project cards (latest commit and main language)
- Live Sydney clock and copy-email button
- Respects reduced-motion settings: no intro and no animation
- Active-section highlighting in the nav
- Sections for About, Experience, Projects, Skills, and Contact
- Downloadable resume link
- Automatic copyright year in the footer
- No build tools, frameworks, or package installation required

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript
- Google Fonts: Bricolage Grotesque and Geist

## Project Structure

[![Architecture diagram of adamhussein1/portfoliowebsite](https://gitdiagram.com/adamhussein1/portfoliowebsite/diagram.png)](https://gitdiagram.com/adamhussein1/portfoliowebsite?utm_source=readme&utm_medium=picture)

```text
PortfolioWebsite/
├── index.html          # Main portfolio page and content
├── assets/
│   ├── adam-hussein-resume.pdf
│   ├── favicon.svg
│   └── logos/          # Company and university logos for Experience
├── css/
│   └── style.css       # Layout, responsive styles, and visual design
├── js/
│   └── main.js         # Intro, live animations, navigation, GitHub activity
└── README.md
```

## Run Locally

npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev


Then visit [http://localhost:3001](http://localhost:3001).
