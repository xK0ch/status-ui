# status-ui

Frontend for [status.fynn-koch.de](https://status.fynn-koch.de). It shows the live status of the homelab game servers in the style of [fynn-koch.de](https://fynn-koch.de). The backend is [status-service](https://github.com/xK0ch/status-service).

## Requirements

| Tool    | Version |
| ------- | ------- |
| Node.js | 26      |
| npm     | 11      |

## Structure

```
src/
├── api.ts       Server-Sent Events connection to status-service
├── main.ts      Renders the server cards and the connection indicator
└── style.css
public/
├── icons.svg    Icon sprite (Font Awesome Free, CC BY 4.0)
└── favicon*.ico Green and red tab icons
nginx.conf       Serves the page and proxies the API and Swagger to status-service
```

## Run locally

| Command           | Effect                                         |
| ----------------- | ---------------------------------------------- |
| `npm ci`          | Install the dependencies                       |
| `npm run dev`     | Start the dev server at http://localhost:5173  |
| `npm run build`   | Type-check and build to `dist/`                |
| `npm run preview` | Serve the production build locally             |

In dev mode the page connects to the backend at `http://localhost:8080`. Start [status-service](https://github.com/xK0ch/status-service) with `STATUS_CORS_ALLOWED_ORIGINS=http://localhost:5173 ./gradlew bootRun`. The Swagger proxy works only in the nginx container.

## Deployment

The page runs as an nginx container behind the [reverse-proxy](https://github.com/xK0ch/reverse-proxy). The container publishes no ports. The Traefik labels in `docker-compose-status-ui.yml` route `status.fynn-koch.de` to it. nginx reaches status-service over the Docker network `status-net`.

1. Deploy status-service first. Its compose file creates `status-net`.
2. Run the Jenkins pipeline. It builds the image and starts the container with `docker compose -f docker-compose-status-ui.yml up --build -d`.

## Decisions

**Server-Sent Events, no polling.** The backend pushes a snapshot on connect and after every poll. The browser reconnects on network errors by itself. After an HTTP error, such as a 502 during a backend restart, the page opens a new connection after 5 seconds. nginx forwards `/api/` without buffering, so each event reaches the browser at once.

**Down versus offline.** A server that should run and does not is "down" and turns the favicon red. A server that is off on purpose is "offline" and stays grey.

**Icon sprite instead of Font Awesome.** The page needs five icons. One static SVG sprite replaces three npm packages and about 90 KB of JavaScript.
