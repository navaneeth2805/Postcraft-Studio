# Postcraft Studio

Create a campaign from one brief, review its variations, and send approved posts to the selected channels on schedule.

## Run on Windows

Use Node.js 24 LTS or later. Extract the entire ZIP and open the SocialStudio folder. Double-click Start-Studio.cmd, then open http://127.0.0.1:4174. Alternatively, open PowerShell in that folder and run:

~~~powershell
npm.cmd start
~~~

The application uses Node’s built-in SQLite and has no packages to install. Closing the browser leaves the worker running. Keep the PC awake and the server running for scheduled delivery. After a restart, the worker picks up unfinished generation and overdue approved posts. Your local records live in .data/studio.sqlite. To use a different port, set PORT in .env.

## First campaign

1. Open **Brand profiles** and create your brand. Add a voice, audience, website, forbidden phrases, hashtags, and any required disclaimer.
2. Open **Content generator** or choose a quick start. Enter the brief, select channels, set a date, and choose up to five variations. A 7-, 14-, or 30-day plan creates one generation job per channel per day.
3. Open **Approvals** to edit the caption, CTA or hashtags. Review flags and approve the post. The highest-scoring eligible variation is routed first. Alternatives stay in the library.
4. Enable **Publish when due** on each post you want delivered. Use **Calendar** to check its date. The library records the returned publication link.

## Enable AI and unattended operation

Copy .env.example to .env once. Fill only the connections you need, then restart the server.

| Writing mode | Setup | Behavior |
| --- | --- | --- |
| Starter templates | Default | English drafts for exploring the workflow. Human review is always required. |
| Local Ollama | Run Ollama, download an instruction model suitable for your PC, and set OLLAMA_MODEL to its exact installed tag | Local generation and quality review. Select English, Malayalam or another available language in the form. Output quality depends on the model. |
| Claude | Set ANTHROPIC_API_KEY and a CLAUDE_MODEL available to your account | Claude writes and independently reviews each set of variations. Takes precedence when both providers are configured. |

To automate a campaign, select a configured brand and AI provider, clear **Require review**, and enable **Publish approved posts when due**. The worker can automatically approve an eligible primary variation with a score of 80 or higher. Missing brand profiles and suspicious input require human review. Failed checks can trigger one rewrite. Blocked drafts require correction.

The local scheduler checks every three seconds. An empty queue stays idle. Each worker cycle handles up to one delivery and one generation job. Larger campaigns and slow models need lead time. Set calendar times in the browser’s local timezone.

## Connect publishing accounts

Use provider-issued posting credentials for the account that should receive your content. Keep tokens in .env or your hosting provider’s secret settings. Configure one destination account per channel.

| Channel | Server configuration | Format |
| --- | --- | --- |
| Instagram professional account | META_PAGE_TOKEN, INSTAGRAM_ACCOUNT_ID, META_GRAPH_VERSION | Single public HTTPS image and caption |
| Facebook Page | META_PAGE_TOKEN, FACEBOOK_PAGE_ID, META_GRAPH_VERSION | Page text post |
| LinkedIn | LINKEDIN_TOKEN, LINKEDIN_AUTHOR_URN, LINKEDIN_VERSION | Text post. Use your approved author URN and a supported YYYYMM version. |
| X | X_USER_TOKEN | Text post with user-context write access |
| Pinterest | PINTEREST_TOKEN, PINTEREST_BOARD_ID | Image pin with a public HTTPS image URL |
| Threads, YouTube Community, TikTok | Manual posting | Open the post, copy its text, and publish through the platform. |

The generator produces a visual direction. Provide the finished image URL for image-dependent platforms. Direct account connections take precedence over an optional n8n publisher. When a delivery result is uncertain, check the destination and use the **Verify delivery** action before retrying. Publishing requires platform permissions and live credentials.

### Optional n8n connections

PUBLISH_WEBHOOK_URL receives JSON with content_id, platform, brand, text, image_url and scheduled_date. The Idempotency-Key header contains the content ID. Have the downstream workflow deduplicate that ID and return an HTTPS published_url after the platform confirms publication. PUBLISH_WEBHOOK_TOKEN adds a bearer header.

REVIEW_WEBHOOK_URL receives a review_requested event with the platform, brief ID and topic. Connect it to an n8n email or Slack notification. The notification directs your reviewer to the website. Configure REVIEW_WEBHOOK_TOKEN if your webhook requires authentication.

### External intake and Google Sheets

Set INTAKE_API_KEY for authenticated external requests. Submit one JSON brief to POST /webhook/wf04-social-content with the X-API-Key header. The templates folder contains the original example requests and three CSV templates from your ZIP. A successful response includes the brief ID and job count. Repeating the same brand, topic, objective and channels within 24 hours returns 409 unless force_regenerate is true.

For Google Sheets, create tabs named **Brand Config**, **Content Queue**, and **Content Library** using the supplied CSVs. Paste integrations/GoogleSheets.gs into the spreadsheet’s Apps Script project. Set the STUDIO_URL and INTAKE_API_KEY script properties. For a private hosted Site, configure its supported service access in SITES_SERVICE_TOKEN as well. Google Apps Script needs a reachable HTTPS deployment. The local loopback address is accessible only on the PC running the studio.

Run installPostcraftSync once to authorize and install its five-minute trigger. The sync imports brand rows, submits QUEUED requests, advances the queue, and mirrors posts back into Content Library. Make approval and caption changes in the website.

## Build and verify

~~~powershell
npm.cmd test
npm.cmd run build
~~~

The build produces a server-side ES module at dist/server/index.js. Hosted use needs the D1 binding DB and the schema under drizzle/. Keep the hosted workspace owner-private. The website can process jobs during use. For browser-closed hosting, configure a recurring invocation of the worker’s scheduled handler or authenticated POST /webhook/run-due. The local Node server includes its own scheduler.

The test suite exercises the real SQLite workflow. External provider and publication tests use fixtures. Live integration status depends on the credentials, scopes and destinations you configure.
