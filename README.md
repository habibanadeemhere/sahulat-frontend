# SAHULAT — editable design source

This is the actual React 19 + TypeScript frontend shown in the preview, using TanStack Start, Vite, Tailwind CSS v4 and Radix UI components. It is not a Streamlit theme and it does not execute Python.

## What currently works, and what is not connected

- Seven views: Overview, Add Request, Provider Directory, Queue Management, Completed Requests, Reports and System Information.
- Real uploaded service, provider and availability data are included in `src/lib/initial-*.json`. Historical booking totals are aggregate data in `src/lib/booking-summary.json`, not live queue records.
- Queue actions currently use `src/lib/sahulat.ts` and the React session state in `src/components/sahulat/store.tsx`. They do **not** call `queue_manager.py` or update its queue file.
- The live queue starts empty. Queue edits and imported catalogs last only during the current browser session; use System Information to export queue JSON and import it next time.
- There are no fabricated queue records, no connected Python API, no shared persistent queue, and no authentication or payment integration.
- Your original Python application is independent. The downloadable source bundle includes unchanged copies in `python-backend/`; nothing is overwritten in your existing Python project.

## Main source locations

```text
src/
  routes/__root.tsx           Shared page shell and navigation context
  routes/index.tsx            Main overview page
  routes/add-request.tsx      Add request page
  routes/providers.tsx        Provider directory page
  routes/queue.tsx            Queue management page
  routes/completed.tsx        Completed requests page
  routes/reports.tsx          Reports page
  routes/system.tsx           Import/export and system information page
  components/sahulat/
    layout.tsx               Shared navigation and page metadata
    dashboard.tsx            Overview and reporting displays
    workflows.tsx            Request, directory and queue controls
    store.tsx                Current browser-session data
  components/ui/             Editable shared UI components
  lib/sahulat.ts             Browser queue logic and data types
  lib/initial-catalog.json   Uploaded services and providers
  lib/initial-availability.json
  lib/booking-summary.json   Aggregate historical statistics
  assets/                   Image asset pointer
  styles.css                Design tokens, fonts and styles
  test/                     Queue rule and rendering tests
  router.tsx                TanStack Router setup
  start.ts                  TanStack Start configuration
  server.ts                 Rendering error wrapper, not a Python backend
public/                     Static assets
package.json                All JavaScript dependencies and commands
bun.lock                    Locked dependency versions
vite.config.ts              Development configuration
tsconfig.json               TypeScript configuration
vitest.config.ts            Test configuration
```

The exported bundle also contains `PROJECT_STRUCTURE.txt`, listing **every** included file, `EXPORT_MANIFEST.json` with file hashes, and `python-backend/` with the original Python files and the three catalog CSV files in their expected `Sahulat_Data_Pack/clean/` location. Individual customer, booking and payment uploads are not copied into the source export; this is a code bundle, not a private-data backup.

## Run the React design locally

1. Extract the source ZIP into a **new** folder, separate from your existing Python application.
2. Install Node.js 22.12+ (or a supported newer LTS) and Bun 1.3+.
3. Open a terminal in the extracted project root:

```sh
bun install --frozen-lockfile
bun run dev
```

Open the localhost address printed in the terminal (normally `http://localhost:8080`). No Python process or secret key is required for the current frontend. Do not copy Lovable environment variables to your computer.

If you prefer npm:

```sh
npm install
npm run dev
```

The included Bun lockfile is the reproducible option; npm will create its own lockfile. Edit the files under `src/` to change the design. The exported `public/` includes the real sculpture image at the existing asset URL path so the design does not depend on Lovable image delivery when run locally. The Google Fonts stylesheet still needs internet access; CSS fallback fonts remain available offline.

Tests:

```sh
bun run test --maxWorkers=2
```

`bun run build` creates production output; `bun run preview` previews it locally. The existing production configuration defaults to a Cloudflare deployment target. Local development does not require Cloudflare credentials. Choose an appropriate deployment target before hosting the production output elsewhere; this is not a plain HTML-only website.

## Run your original Streamlit application separately

The export preserves `app.py`, `main.py`, `queue_manager.py`, `README.md` and `requirements.txt` byte-for-byte under `python-backend/`. It also supplies the original service, provider and availability CSV files at the paths used by your Python logic.

If your existing Python environment already works, keep using it. To use the exported copy:

```sh
cd python-backend
python -m venv .venv
```

Activate the environment:

```sh
# macOS/Linux
source .venv/bin/activate
# Windows PowerShell (use instead of the line above)
.venv\Scripts\Activate.ps1
```

Then:

```sh
python -m pip install streamlit pandas
python -m streamlit run app.py
```

The original `requirements.txt` is preserved as uploaded: it is a UTF-16 environment freeze with many unrelated packages, including Windows-specific packages. The minimal install command above covers the imports in the supplied Streamlit interface; it is not a replacement or a tested reproduction of every package in your original environment. You may use your existing working environment instead. Streamlit normally opens on port 8501. An existing `data/provider_queue.json` was not uploaded; this export does not fabricate one or include your local saved queue. To use an existing queue, copy your own file into the exported copy's `python-backend/data/` after backing it up.

## How React can communicate with your Python backend

**It is not connected today.** React cannot directly import or run `queue_manager.py`. Streamlit's interface is not a REST API for this React app. An HTTP API wrapper must be added beside your Python files (for example FastAPI or Flask), and the React store must then be changed to call it. Your current Python files can stay unchanged.

```text
React browser interface
      | HTTP requests / JSON responses
      v
New Python API wrapper (not included or implemented)
      | normal Python function calls
      v
Existing queue_manager.py
      | load_queue / save_queue
      v
Existing data/provider_queue.json and catalog CSV files

Existing app.py -> queue_manager.py remains a separate Streamlit UI.
```

### Proposed API contract — not existing endpoints

| Proposed endpoint | Existing Python functions it would wrap |
| --- | --- |
| `GET /api/catalog` | `load_services`, `load_providers`, `load_availability` |
| `GET /api/queue` | `load_queue` |
| `POST /api/queue` | `load_queue`, `add_to_queue`, `save_queue` |
| `POST /api/queue/dispatch` | `load_queue`, `serve_next_in_queue`, `save_queue` |
| `PATCH /api/queue/{queue_id}` | `load_queue`, `update_queue_status`, `save_queue` |
| `DELETE /api/queue/{queue_id}` | `load_queue`, `remove_from_queue`, `save_queue` |
| `GET /api/queue/export` | `load_queue`, `export_queue_csv` |

The request body for `POST /api/queue` should preserve your function's fields: `customer_name`, `area`, `service_id`, `provider_id`, `date`, `slot`, `priority` and `notes`. The API must resolve `providers` and `services` itself, call the Python validation, and return the saved queue entry. Preserve the returned `queue_id`, `service_name`, `provider_name`, `status` and `created_at` fields. Keep the priorities `Normal`/`Urgent` and statuses `Waiting`/`Dispatched`/`Completed`/`Cancelled`.

To connect it, replace the session mutations in `store.tsx` with HTTP calls to those endpoints, await errors before showing success, and read the authoritative queue back from Python after each change. Configure the API's CORS allowlist for the exact frontend origin (locally, the printed localhost address). A public deployment needs a reachable HTTPS Python host and appropriate access protection; Lovable cannot run your Streamlit process or Python module inside this frontend's deployment.

The API must serialize queue read-modify-write operations. A process-local lock alone is insufficient across multiple API workers or when Streamlit writes the same JSON simultaneously. Until a shared locking/storage strategy exists, do not let both interfaces concurrently modify the file. Historical reports also need a separate server-side aggregate source if they are to stay current; the frontend's bundled booking summary is a snapshot of uploaded data, not a live feed.

**No wrapper or React HTTP integration is claimed in this delivery.** The source is editable and exportable; connecting it safely is a separate implementation task.

## Export and GitHub options

### Download now

Download the attached `sahulat-source_v1.zip` and extract it. It includes all frontend source, UI components, styles, configuration, dependencies manifest, lockfile, image assets, tests, instructions, and preserved original Python source. Dependencies (`node_modules`), build output, caches, secrets, and repository metadata are excluded deliberately; dependency installation restores packages.

### Export directly from Lovable later

On paid plans, open **Project settings → Git → Download codebase**, or use **Download codebase** at the bottom of the Code editor's file tree. This exports the current Lovable repository; the additional preserved Python copies and local image copy are supplied in this delivery's ZIP, not added to the hosted frontend repository.

### Two-way GitHub sync

Open **Project settings → Git** in Lovable and connect GitHub. You select and authorize the account there; I cannot connect it from chat or inspect its sync status. Lovable creates a **new private repository**: it cannot attach this project to an already existing GitHub repository. Once connected, changes sync on the selected branch.

### Keep your existing Python repository

If you already have a repository for Streamlit, extract this export separately and copy only the frontend files into a new `frontend/` directory in that repository. Keep your existing Python files and data in place. Commit those changes using your normal GitHub workflow; this manual arrangement does not automatically establish Lovable two-way sync. Do not copy the exported Python folder over your working backend. Do not commit customer data, queue JSON or secrets.
