# Deploy Pixel Agents

## Run locally (development)

```bash
npm install
cd webview-ui && npm install && cd ..
npm run dev
```

Open http://localhost:5173

## Run locally (production build)

```bash
npm run build
npm start
```

Open http://localhost:3456

## Deploy with Docker

Build the image:
```bash
docker build -t pixel-agents .
```

Run it:
```bash
docker run -d \
  --name pixel-agents \
  -p 3456:3456 \
  -v pixel-agents-data:/root/.pixel-agents \
  pixel-agents
```

## Deploy to Railway

1. Push the repo to GitHub
2. Go to https://railway.app
3. Click "New Project" → "Deploy from GitHub"
4. Select this repo
5. Railway auto-detects the Dockerfile and deploys
6. Set the exposed port to **3456** in Railway settings
7. Add a persistent volume mounted at `/root/.pixel-agents`

Railway provides a public URL. Point a custom domain at it if you want.

## Deploy to Fly.io

```bash
# One-time setup
fly launch --dockerfile Dockerfile

# Deploy
fly deploy
```

Fly will auto-detect the Dockerfile. Set `VOLUMES=[{ source = "data", destination = "/root/.pixel-agents" }]` in `fly.toml`.

## Environment variables

- `PORT` — server port (default `3456`)
- `DATA_DIR` — where SQLite + JWT secret are stored (default `~/.pixel-agents`)

## Data

All data is stored in `~/.pixel-agents/`:
- `data.db` — SQLite database (users, workspaces, skills, layouts)
- `.jwt-secret` — auto-generated JWT signing key
- Claude CLI sessions live in `~/.claude/projects/` (outside this app)

## Important notes

### Claude CLI required
The server spawns the `claude` CLI for each agent task. Claude Code must be installed in the container or host running the server:

```bash
npm install -g @anthropic-ai/claude-code
```

For cloud deployment, you'll need to build Claude CLI into your Docker image or use `--dangerously-skip-permissions` with an API key-only setup (future work).

### Multi-user isolation
Each user has their own workspace. Agents and layouts are scoped to workspaces.
