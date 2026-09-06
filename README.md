# Adam Hussein - Portfolio Website

A responsive, single-page portfolio website for Adam Hussein, a software engineering student and aspiring software engineer. The site presents personal information, technical skills, selected projects, experience, and contact links in a dark, developer-focused interface.

## Features

- Responsive layout for desktop and mobile screens
- Sticky navigation with a mobile menu toggle
- Smooth scrolling between page sections
- Scroll-triggered reveal animations
- Sections for About, Skills, Projects, Experience, and Contact
- Downloadable resume link
- Automatic copyright year in the footer
- No build tools, frameworks, or package installation required

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript
- Google Fonts: Space Grotesk and JetBrains Mono

## Project Structure

```text
PortfolioWebsite/
├── index.html          # Main portfolio page and content
├── assets/
│   └── resume-placeholder.pdf
├── css/
│   └── style.css       # Layout, responsive styles, and visual design
├── js/
│   └── main.js         # Navigation, reveal animations, and footer year
└── README.md
```

## Run Locally

Because this is a static website, it can be opened directly in a browser by opening `index.html`.

For a local development server, run one of these commands from the project directory:

```bash
# Python 3
python3 -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000).

If Node.js is installed, this also works:

```bash
npx serve .
```


