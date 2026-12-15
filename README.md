# Rick de Graaf · Robotics portfolio

[Visit the live portfolio](https://rick-degraaf.github.io/) · [Explore the MSc thesis](https://rick-degraaf.github.io/#thesis)

My work in robotics, computer vision and machine learning, including a camera-only reconstruction pipeline developed with the Siemens Digital Twin & AI R&D team.

[![Portfolio preview showing the introduction and four animated skills cards](assets/images/portfolio-preview.webp)](https://rick-degraaf.github.io/)

## Interactive demos

- [Urban digital twins](https://rick-degraaf.github.io/demos/thesis.html) — Scrub through camera acquisition, Structure from Motion, Gaussian splatting, meshing and semantic segmentation. The final frames show the actual reconstruction results.
- [Robot arm](https://rick-degraaf.github.io/#about) — Move the pointer anywhere on the portfolio to guide the point-cloud arm in Skills.

## Run locally

Open `index.html` in a browser. The site uses plain HTML, CSS and JavaScript with no build step. To test over HTTP, run `python -m http.server 8000 --bind 127.0.0.1` from the repository root and open [localhost](http://127.0.0.1:8000/).

## Editing the site

| File or directory | Contents |
| --- | --- |
| `index.html` | Page sections, experience details, education and contact links |
| `css/styles.css` | Design variables, shared components and responsive layouts |
| `js/main.js` | Robot arm pointer tracking and experience dialogs |
| `js/navigation.js` | Scrolling and navigation pill animation |
| `js/projects.js` | Project entries, carousel, detail dialogs and video playback |
| `js/education.js` | Course lists, coursework dialogs and education diagram |
| `demos/` | Standalone HTML pages embedded in the portfolio |
| `js/robot-arm.js`, `js/thesis-scene.js` | Demo rendering and interaction logic |
| `css/robot-arm.css`, `css/thesis.css` | Demo styles |
| `assets/` | Animations, photographs, logos and thesis renders |

## GitHub Pages

Publish the repository root with GitHub Pages. Keep `index.html` at the root and include the CSS, scripts, demos and assets in the same deployment. Paths are relative to the HTML page that loads them. Use lowercase kebab-case for new files and match the exact case in references.

Before publishing, check the navigation, project carousel, dialogs and thesis timeline on desktop and mobile.
