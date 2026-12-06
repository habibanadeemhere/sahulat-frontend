"""Core logic and JSON/CSV persistence for the Sahulat Provider Queue Manager."""

from __future__ import annotations

import csv
import io
import json
from datetime import datetime
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).parent / "Sahulat_Data_Pack" / "clean"
DEFAULT_SERVICES_CSV = DATA_DIR / "services.csv"
DEFAULT_PROVIDERS_CSV = DATA_DIR / "providers.csv"
DEFAULT_AVAILABILITY_CSV = DATA_DIR / "provider_availability.csv"
DEFAULT_QUEUE_JSON = Path(__file__).parent / "data" / "provider_queue.json"

VALID_PRIORITIES = ("Normal", "Urgent")
VALID_STATUSES = ("Waiting", "Dispatched", "Completed", "Cancelled")
ACTIVE_QUEUE_STATUSES = ("Waiting", "Dispatched")


def _safe_int(value: Any, default: int = 0) -> int:
    """Convert a value to int without crashing on missing or invalid data."""
    try:
        return int(float(str(value).strip()))
    except (TypeError, ValueError):
        return default


def _safe_float(value: Any, default: float = 0.0) -> float:
    """Convert a value to float without crashing on missing or invalid data."""
    try:
        return float(str(value).strip())
    except (TypeError, ValueError):
        return default


def _parse_bool(value: Any) -> bool:
    """Parse boolean strings such as 'True', 'true', or '1'."""
    return str(value).strip().lower() in {"true", "1", "yes"}


def load_services(csv_path: Path | str = DEFAULT_SERVICES_CSV) -> dict[str, dict[str, Any]]:
    """Load the Sahulat service catalog keyed by service_id."""
    path = Path(csv_path)
    if not path.exists():
        raise FileNotFoundError(f"Services file not found: {path}")

    services: dict[str, dict[str, Any]] = {}
    with path.open("r", encoding="utf-8", newline="") as file:
        reader = csv.DictReader(file)
        for row in reader:
            service_id = (row.get("service_id") or "").strip()
            if not service_id:
                continue
            services[service_id] = {
                "service_id": service_id,
                "category": (row.get("category") or "Other").strip(),
                "service_name": (row.get("service_name") or service_id).strip(),
                "min_price_pkr": _safe_int(row.get("min_price_pkr")),
                "max_price_pkr": _safe_int(row.get("max_price_pkr")),
            }
    return services


def load_providers(
    csv_path: Path | str = DEFAULT_PROVIDERS_CSV,
    services: dict[str, dict[str, Any]] | None = None,
) -> list[dict[str, Any]]:
    """Load Sahulat providers from CSV and enrich them with service details."""
    path = Path(csv_path)
    if not path.exists():
        raise FileNotFoundError(f"Providers file not found: {path}")

    providers: list[dict[str, Any]] = []
    with path.open("r", encoding="utf-8", newline="") as file:
        reader = csv.DictReader(file)
        for row in reader:
            provider_id = (row.get("provider_id") or "").strip()
            provider_name = (row.get("provider_name") or "").strip()
            service_id = (row.get("service_id") or "").strip()
            if not provider_id or not provider_name:
                continue

            raw_areas = row.get("areas_served") or ""
            areas = [area.strip() for area in raw_areas.split(";") if area.strip()]
            service_info = (services or {}).get(service_id, {})

            providers.append(
                {
                    "provider_id": provider_id,
                    "provider_name": provider_name,
                    "service_id": service_id,
                    "service_name": service_info.get("service_name", service_id),
                    "category": (row.get("category") or service_info.get("category") or "Other").strip(),
                    "min_price_pkr": service_info.get("min_price_pkr", 0),
                    "max_price_pkr": service_info.get("max_price_pkr", 0),
                    "areas_served": areas,
                    "rating_avg": _safe_float(row.get("rating_avg")),
                    "years_experience": _safe_int(row.get("years_experience")),
                    "verified": _parse_bool(row.get("verified")),
                    "joined_date": (row.get("joined_date") or "").strip(),
                }
            )
    return providers


def load_availability(
    csv_path: Path | str = DEFAULT_AVAILABILITY_CSV,
) -> dict[str, list[dict[str, str]]]:
    """Load available Dec 2026 time slots grouped by provider_id."""
    path = Path(csv_path)
    if not path.exists():
        raise FileNotFoundError(f"Availability file not found: {path}")

    availability: dict[str, list[dict[str, str]]] = {}
    with path.open("r", encoding="utf-8", newline="") as file:
        reader = csv.DictReader(file)
        for row in reader:
            provider_id = (row.get("provider_id") or "").strip()
            date_str = (row.get("date") or "").strip()
            slot_str = (row.get("slot") or "").strip()
            if not provider_id or not date_str or not slot_str:
                continue
            availability.setdefault(provider_id, []).append(
                {"date": date_str, "slot": slot_str}
            )
    return availability


def load_queue(json_path: Path | str = DEFAULT_QUEUE_JSON) -> list[dict[str, Any]]:
    """Load saved provider queue entries from JSON, returning [] if not created yet."""
    path = Path(json_path)
    if not path.exists():
        return []

    try:
        content = path.read_text(encoding="utf-8").strip()
        if not content:
            return []
        data = json.loads(content)
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"Could not read queue file '{path.name}': {exc}") from exc

    if not isinstance(data, list):
        raise ValueError("Queue JSON file must contain a list of queue records.")
    return data


def save_queue(queue: list[dict[str, Any]], json_path: Path | str = DEFAULT_QUEUE_JSON) -> Path:
    """Save the provider queue list to JSON safely."""
    path = Path(json_path)
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(queue, indent=2), encoding="utf-8")
    except OSError as exc:
        raise OSError(f"Could not save queue file '{path}': {exc}") from exc
    return path


def get_all_areas(providers: list[dict[str, Any]]) -> list[str]:
    """Return a sorted list of unique Karachi areas served across providers."""
    areas = {area for provider in providers for area in provider.get("areas_served", [])}
    return sorted(areas)


def find_matching_providers(
    providers: list[dict[str, Any]],
    area: str = "",
    service_id: str = "",
    verified_only: bool = False,
) -> list[dict[str, Any]]:
    """Filter providers by area, service_id, and verification, sorted by rating."""
    area_clean = area.strip().lower()
    service_clean = service_id.strip()

    matches: list[dict[str, Any]] = []
    for provider in providers:
        if service_clean and provider.get("service_id") != service_clean:
            continue
        if verified_only and not provider.get("verified", False):
            continue
        if area_clean:
            served = [a.lower() for a in provider.get("areas_served", [])]
            if area_clean not in served:
                continue
        matches.append(provider)

    return sorted(
        matches,
        key=lambda p: (p.get("verified", False), p.get("rating_avg", 0.0)),
        reverse=True,
    )


def _next_queue_id(queue: list[dict[str, Any]]) -> str:
    """Generate the next sequential queue ID like Q001, Q002."""
    highest = 0
    for item in queue:
        qid = str(item.get("queue_id", ""))
        if qid.startswith("Q") and qid[1:].isdigit():
            highest = max(highest, int(qid[1:]))
    return f"Q{highest + 1:03d}"


def _validate_date(date_str: str) -> str:
    """Ensure date_str uses valid YYYY-MM-DD format."""
    cleaned = date_str.strip()
    try:
        datetime.strptime(cleaned, "%Y-%m-%d")
    except ValueError as exc:
        raise ValueError("Date must be a valid YYYY-MM-DD value.") from exc
    return cleaned


def add_to_queue(
    queue: list[dict[str, Any]],
    customer_name: str,
    area: str,
    service_id: str,
    provider_id: str,
    date: str,
    slot: str,
    priority: str = "Normal",
    notes: str = "",
    providers: list[dict[str, Any]] | None = None,
    services: dict[str, dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Validate inputs and append a new request to the provider queue."""
    clean_name = customer_name.strip()
    if len(clean_name) < 2:
        raise ValueError("Customer name must be at least 2 characters.")

    clean_area = area.strip()
    if not clean_area:
        raise ValueError("Please select or enter a Karachi area.")

    clean_service_id = service_id.strip()
    clean_provider_id = provider_id.strip()
    if not clean_service_id or not clean_provider_id:
        raise ValueError("Both service and provider must be selected.")

    clean_date = _validate_date(date)
    clean_slot = slot.strip()
    if not clean_slot:
        raise ValueError("Please select a time slot.")

    clean_priority = priority.strip().title()
    if clean_priority not in VALID_PRIORITIES:
        raise ValueError(f"Priority must be one of: {', '.join(VALID_PRIORITIES)}.")

    provider_lookup = {p["provider_id"]: p for p in (providers or [])}
    provider_info = provider_lookup.get(clean_provider_id)
    if providers is not None and provider_info is None:
        raise ValueError(f"Unknown provider ID: {clean_provider_id}.")

    if provider_info and provider_info.get("service_id") != clean_service_id:
        raise ValueError(
            f"Provider {provider_info['provider_name']} does not offer service {clean_service_id}."
        )

    service_info = (services or {}).get(clean_service_id, {})
    if services is not None and not service_info:
        raise ValueError(f"Unknown service ID: {clean_service_id}.")

    # Prevent double-booking the same provider, date, and slot for active requests.
    for existing in queue:
        if (
            existing.get("provider_id") == clean_provider_id
            and existing.get("date") == clean_date
            and existing.get("slot") == clean_slot
            and existing.get("status") in ACTIVE_QUEUE_STATUSES
        ):
            raise ValueError(
                f"Slot {clean_date} {clean_slot} is already queued for {existing.get('provider_name', clean_provider_id)}."
            )

    entry = {
        "queue_id": _next_queue_id(queue),
        "customer_name": clean_name,
        "area": clean_area,
        "service_id": clean_service_id,
        "service_name": service_info.get(
            "service_name",
            (provider_info or {}).get("service_name", clean_service_id),
        ),
        "provider_id": clean_provider_id,
        "provider_name": (provider_info or {}).get("provider_name", clean_provider_id),
        "date": clean_date,
        "slot": clean_slot,
        "priority": clean_priority,
        "status": "Waiting",
        "notes": notes.strip(),
        "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }
    queue.append(entry)
    return entry


def update_queue_status(
    queue: list[dict[str, Any]], queue_id: str, new_status: str
) -> dict[str, Any]:
    """Update the status of an existing queue entry."""
    clean_status = new_status.strip().title()
    if clean_status not in VALID_STATUSES:
        raise ValueError(f"Status must be one of: {', '.join(VALID_STATUSES)}.")

    for entry in queue:
        if entry.get("queue_id") == queue_id:
            entry["status"] = clean_status
            return entry
    raise ValueError(f"Queue ID '{queue_id}' not found.")


def serve_next_in_queue(
    queue: list[dict[str, Any]], provider_id: str | None = None
) -> dict[str, Any]:
    """Dispatch the next waiting request (Urgent requests first, then FIFO)."""
    waiting = [
        entry
        for entry in queue
        if entry.get("status") == "Waiting"
        and (not provider_id or entry.get("provider_id") == provider_id)
    ]
    if not waiting:
        raise ValueError("No waiting requests in the queue to dispatch.")

    waiting.sort(
        key=lambda e: (0 if e.get("priority") == "Urgent" else 1, e.get("created_at", ""))
    )
    next_entry = waiting[0]
    next_entry["status"] = "Dispatched"
    return next_entry


def remove_from_queue(queue: list[dict[str, Any]], queue_id: str) -> dict[str, Any]:
    """Delete a queue entry by queue_id and return the removed item."""
    for index, entry in enumerate(queue):
        if entry.get("queue_id") == queue_id:
            return queue.pop(index)
    raise ValueError(f"Queue ID '{queue_id}' not found.")


def get_queue_summary(queue: list[dict[str, Any]]) -> dict[str, int]:
    """Compute counts by queue status and urgent waiting requests."""
    counts = {status: 0 for status in VALID_STATUSES}
    urgent_waiting = 0
    for entry in queue:
        status = entry.get("status", "Waiting")
        if status in counts:
            counts[status] += 1
        if status == "Waiting" and entry.get("priority") == "Urgent":
            urgent_waiting += 1

    return {
        "total": len(queue),
        "waiting": counts["Waiting"],
        "dispatched": counts["Dispatched"],
        "completed": counts["Completed"],
        "cancelled": counts["Cancelled"],
        "urgent_waiting": urgent_waiting,
    }


def export_queue_csv(
    queue: list[dict[str, Any]], csv_path: Path | str | None = None
) -> str:
    """Convert the queue list to CSV text and optionally write it to disk."""
    fieldnames = [
        "queue_id",
        "customer_name",
        "area",
        "service_id",
        "service_name",
        "provider_id",
        "provider_name",
        "date",
        "slot",
        "priority",
        "status",
        "notes",
        "created_at",
    ]
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=fieldnames)
    writer.writeheader()
    for entry in queue:
        writer.writerow({key: entry.get(key, "") for key in fieldnames})

    csv_text = buffer.getvalue()
    if csv_path is not None:
        path = Path(csv_path)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(csv_text, encoding="utf-8")
    return csv_text
