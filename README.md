# BeanOrbit landing page

A static site: upload the `site/` folder to any host. No build is needed to run it.

- `site/index.html`, `site/css/style.css`: markup and styles
- `site/js/app.js`: bundled script (Three.js included)
- `src/data.js`: all copy for services, industries, testimonials and tech
- `src/scene.js`: the 3D energy core, the six service sculptures, voice ring and particle shapes
- `src/space.js`: the services flight: camera path, nebula, stars, planets and service stations
- `src/astronaut.js`: loads the astronaut (`site/assets/astronaut/`, CC0, see CREDITS.md there) and drives its skeleton
- `src/main.js`: scrolling, interactions and the enquiry form

Preview: `npm start`, then open http://localhost:8000
After editing anything in `src/`: `npm install`, then `npm run build`

Client logos in `site/assets/logos/` were captured from beanorbit.com. Replace them with the original files, keeping the same names.
The services flight is driven by one number, `s` (0 = first service, 5 = last). Change the route in `fly()` and the length of the section with `.services{height}` in the CSS.
Add `#no3d` to the address to see the version shown on devices without WebGL.

Live site: https://mydhilisan1999.github.io/beanorbit-landing/
Every push to `main` republishes the `site/` folder.
