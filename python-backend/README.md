# Sahulat Provider Queue Manager

**FemHack 2026 · Saylani IT · Task Paper AIDS-B (Python Tool Track)**

## 1. Problem Framing for Sahulat
Sahulat is a Pakistani super app where households book everyday services (home repairs, health visits, bills, and tutoring) across Karachi areas such as DHA, Clifton, PECHS, Gulshan-e-Iqbal, North Nazimabad, and Korangi.

When multiple households request high-demand services (e.g., AC Repair or Deep Cleaning), dispatchers need a reliable way to:
- Match customers to **ID-verified, top-rated providers** serving their Karachi area.
- Check real **provider availability slots** (`provider_availability.csv`) without double-booking the same slot.
- Prioritize **Urgent** requests ahead of **Normal** FIFO requests when dispatching.
- Persist queue state across sessions in JSON (`data/provider_queue.json`) and export a CSV summary report.

## 2. Project Structure
- [app.py](app.py) — Streamlit web interface (stretch goal: Streamlit UI + CSV export).
- [queue_manager.py](queue_manager.py) — Core Python logic (CSV/JSON file I/O, validation, priority dispatch, status updates, CSV export).
- [main.py](main.py) — Optional text-menu CLI wrapper reusing `queue_manager.py`.
- [tests/test_queue_manager.py](tests/test_queue_manager.py) — Automated unit tests (normal, invalid, and edge cases).
- `Sahulat_Data_Pack/clean/` — Synthetic Sahulat datasets (`services.csv`, `providers.csv`, `provider_availability.csv`).
- `data/provider_queue.json` — Saved queue file created automatically when requests are added.

## 3. How to Run

### Streamlit App (Primary Interface)
```powershell
.venv\Scripts\python.exe -m streamlit run app.py
```

### Optional Text Menu CLI
```powershell
.venv\Scripts\python.exe main.py
```

### Run Automated Tests
```powershell
.venv\Scripts\python.exe -m unittest discover -s tests -v
```

## 4. Flowchart

```mermaid
flowchart TD
    A["Start App (app.py)"] --> B["Load Sahulat CSVs (services, providers, availability)"]
    B --> C{"Catalog files valid?"}
    C -- No --> D["Show friendly error & stop safely"]
    C -- Yes --> E["Load data/provider_queue.json"]
    E --> F{"Queue JSON valid?"}
    F -- No --> G["Show error & offer safe reset"]
    F -- Yes --> H["Display KPIs & Tabs"]

    H --> I["1. Add Request"]
    I --> I1["Filter providers by Area, Service & Verified status"]
    I1 --> I2["Pick Date & Slot from availability"]
    I2 --> I3["Validate Name, Date, Priority & Double-Booking"]
    I3 -- Invalid --> I4["Show st.error without crashing"]
    I3 -- Valid --> I5["Append to queue & Save JSON"]

    H --> J["2. View & Manage Queue"]
    J --> J1["Dispatch Next (Urgent first, then FIFO)"]
    J --> J2["Update Status / Remove Entry & Save JSON"]
    J --> J3["Export Queue Summary to CSV"]
```

## 5. Test Case Table

| # | Category | Test Case | Input / Action | Expected Result | Actual Result |
|---|---|---|---|---|---|
| 1 | **Normal** | Add, save, and reload valid request | `customer_name="Ayesha Khan"`, `area="DHA"`, `service_id="S004"`, `provider_id="P0001"`, `date="2026-12-06"`, `slot="11:00"`, `priority="Normal"` | Request assigned `Q001`, status `Waiting`, saved to JSON and reloaded with exact fields | **Pass** (`test_normal_add_save_and_load_queue`) |
| 2 | **Invalid** | Reject blank name, bad date, invalid priority, and corrupt JSON | `customer_name="   "`, `date="06-12-2026"`, `priority="VIP"`, and malformed JSON `"{not valid json"` | Raises `ValueError` cleanly; UI catches and shows error message without crashing | **Pass** (`test_invalid_inputs_and_corrupt_json_raise_value_error`) |
| 3 | **Edge** | Prevent double-booking active slot & dispatch Urgent before Normal | Book `P0001` on `2026-12-06 11:00` twice while `Waiting`; add `Urgent` on `2026-12-07 09:00` and dispatch next; cancel first and re-book freed slot | Second active booking rejected (`ValueError`); `Urgent` dispatches ahead of `Normal`; freed slot can be re-booked | **Pass** (`test_edge_duplicate_slot_and_urgent_priority_dispatch`) |
| 4 | **Edge** | Empty queue dispatch & empty CSV export | Call `serve_next_in_queue([])` and `export_queue_csv([])` | Dispatch raises `ValueError` safely; CSV export returns header row | **Pass** (`test_edge_empty_queue_dispatch_and_csv_export`) |
| 5 | **Normal** | Filter verified providers by area and service | `find_matching_providers(providers, area="DHA", service_id="S004", verified_only=True)` | Returns non-empty list where every provider is verified and serves `DHA` | **Pass** (`test_find_matching_providers_verified_filter`) |

## 6. 5-Slide + 2-Minute Demo Outline
1. **Slide 1 — Sahulat Problem**: Households across Karachi need reliable dispatch for verified providers without double-booked slots or delayed urgent jobs.
2. **Slide 2 — Solution & Data**: Provider Queue Manager backed by Sahulat's `services.csv` (17 services), `providers.csv` (180 providers), and `provider_availability.csv` (3,166 slots), persisted in `data/provider_queue.json`.
3. **Slide 3 — Architecture & Flowchart**: Clean separation between pure Python logic (`queue_manager.py`) and Streamlit UI (`app.py`), with input validation and safe file error handling.
4. **Slide 4 — Live 2-Minute Demo**: Filter verified Deep Cleaning providers in DHA -> add a Normal and an Urgent request -> dispatch next (Urgent jumps ahead) -> update status / export CSV.
5. **Slide 5 — Testing & Next Steps**: 5 automated `unittest` cases passing (normal, invalid, edge); future step: connect directly to `bookings.csv` and customer notifications.

## 7. AI Tools Declaration
- **Antigravity AI Coding Assistant** was used during the hackathon to scaffold `queue_manager.py`, `app.py`, `main.py`, unit tests, and documentation. All logic, file I/O, validation rules, and tests were reviewed and verified locally.
