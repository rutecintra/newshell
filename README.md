# News, explained

A static Portuguese edition of short news explanations. Brazil opens the site, Alagoas carries state and city news, and World keeps up to three highlights, then the latest stories. Search and filters live in the page address. Readers can show only unread stories: a story counts as read when its explanation is opened, or when its post stays at least 60% on screen, with the tab visible, for its reading time (about 200 ms a word, 1.5 to 8 seconds). Read state and saved stories stay in the browser's localStorage. English stays off while the Groq free plan is in use.

## Publication flow

A headline becomes a public story automatically: the draft workflow validates it and pushes it to `main`. No one approves each story.

```mermaid
flowchart TD
  sources["config/sources.json"] --> collect["collect workflow"]
  collect --> queue["queue branch: queue/pending.json"]
  queue --> draft["draft workflow"]
  draft --> extract["Trafilatura reads the article"]
  extract --> groq["Groq writes the Portuguese draft"]
  groq --> validate["npm run validate:content"]
  validate --> push["One commit pushed to main"]
  push --> vercel["Vercel deploys main"]
  vercel --> site["Public edition"]
```

1. **Collect.** The `collect` workflow runs at minutes 17 and 47, or from the Actions tab. It reads the feeds in `config/sources.json` (national, world and Alagoas outlets; gzip feeds are decoded) and, when a headline is new, commits title, date, and link to `queue/pending.json` on the `queue` branch. The article text stays out of the repository. This branch does not deploy.
2. **Draft.** The `draft` workflow runs daily at 12:20 UTC, or from the Actions tab. It takes up to 30 queued headlines that are not drafted yet that day, alternating Brasil, Alagoas and Mundo so no section crowds out the others, extracts each article with Trafilatura, and asks Groq for the Portuguese explanation. Calls wait when the free per-minute token limit is full. Stories are written with `status: "published"`.
3. **Validate and push.** The workflow runs `npm run validate:content`, makes one commit with all new stories, and pushes it to `main`. A story that fails validation never lands.
4. **Publish.** Vercel deploys `main`. The story appears on [newshell-eight.vercel.app](https://newshell-eight.vercel.app). A later correction stays at the same address.

`GROQ_API_KEY` must exist as an Actions secret before the draft workflow can call Groq.

## Local check

```bash
npm ci
npm test
npm run validate:content
npm run build
npm start
```

Open `http://localhost:8080/pt-br/brasil/` and reload a story.

`SITE_URL` is the public `https` origin used in shared links and social previews. Local builds fall back to `http://localhost:8080`. On Vercel, `SITE_URL` wins when it is set; otherwise the build uses `VERCEL_PROJECT_PRODUCTION_URL`.

## Deploy

The Vercel project should track `main` on the Hobby plan.

- Framework preset: Other
- Install command: `npm ci`
- Build command: `npm run validate:content && npm run build`
- Output directory: `out`
- Node.js: 24

`vercel.json` already carries those commands. Builds for branches other than `main`, including `queue`, are ignored. Pull requests are checked by the `ci` workflow; the draft push is validated by the draft workflow itself.

## Edition files

Stories live in `content/stories/<id>/` with `meta.json` and `pt-br.md`. `locales["pt-br"].short` in `meta.json` is the news in one plain post of at most 280 characters; `pt-br.md` is plain paragraphs with no headings, and each one is shown as its own reply. Older stories still carry four `##` sections; their paragraphs are read in order the same way. Interface copy is in `locales/pt-br.json`. Feed registration is `config/sources.json`; a source's `coverage` lists `brazil`, `alagoas` and/or `world`. A source that covers both `brazil` and `world` (BBC News Brasil, DW Brasil) files each story by the countries the model finds.

`python3 scripts/collect.py` stores headlines, dates, and links in `queue/`. It does not store full articles. The scheduled workflow commits that queue on the `queue` branch only when the metadata changes.

`python3 scripts/draft.py` reads the `queue` branch, extracts the article with Trafilatura, and asks Groq for a Portuguese draft. The article text is not committed. New stories are saved with `status: "published"`. The `draft` workflow validates them and pushes to `main`, which publishes them.

Create a free key at [console.groq.com](https://console.groq.com/) and save it as the Actions secret `GROQ_API_KEY`. `GROQ_MODEL` defaults to `openai/gpt-oss-20b`. The workflow drafts up to 30 stories per São Paulo day.

## Fonts

Newsreader and Source Sans 3 are stored in `app/fonts/` with their OFL licenses.
