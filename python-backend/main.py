"""Optional text-menu CLI for the Sahulat Provider Queue Manager."""

from __future__ import annotations

from queue_manager import (
    DEFAULT_AVAILABILITY_CSV,
    DEFAULT_PROVIDERS_CSV,
    DEFAULT_QUEUE_JSON,
    DEFAULT_SERVICES_CSV,
    add_to_queue,
    find_matching_providers,
    load_availability,
    load_providers,
    load_queue,
    load_services,
    save_queue,
    serve_next_in_queue,
)


def run_cli() -> None:
    """Run a simple text menu using the shared queue_manager functions."""
    try:
        services = load_services(DEFAULT_SERVICES_CSV)
        providers = load_providers(DEFAULT_PROVIDERS_CSV, services=services)
        availability = load_availability(DEFAULT_AVAILABILITY_CSV)
        queue = load_queue(DEFAULT_QUEUE_JSON)
    except (FileNotFoundError, ValueError, OSError) as exc:
        print(f"Startup error: {exc}")
        return

    while True:
        print("\n=== Sahulat Provider Queue Manager (CLI) ===")
        print("1. Add request to queue")
        print("2. View queue")
        print("3. Dispatch next request")
        print("4. Exit")
        choice = input("Choose an option (1-4): ").strip()

        if choice == "1":
            area = input("Area (e.g. DHA, Clifton, PECHS): ").strip()
            service_id = input("Service ID (e.g. S001 for AC Repair, S004 for Deep Cleaning): ").strip()
            matches = find_matching_providers(providers, area=area, service_id=service_id)
            if not matches:
                print("No matching providers found for that area and service.")
                continue

            top = matches[0]
            slots = availability.get(top["provider_id"], [])
            default_date = slots[0]["date"] if slots else "2026-12-06"
            default_slot = slots[0]["slot"] if slots else "11:00"
            print(f"Top match: {top['provider_name']} ({top['provider_id']}, rating {top['rating_avg']})")
            customer_name = input("Customer name: ").strip()
            date_val = input(f"Date YYYY-MM-DD [{default_date}]: ").strip() or default_date
            slot_val = input(f"Time slot [{default_slot}]: ").strip() or default_slot
            priority = input("Priority (Normal/Urgent) [Normal]: ").strip() or "Normal"
            try:
                entry = add_to_queue(
                    queue,
                    customer_name=customer_name,
                    area=area,
                    service_id=service_id,
                    provider_id=top["provider_id"],
                    date=date_val,
                    slot=slot_val,
                    priority=priority,
                    providers=providers,
                    services=services,
                )
                save_queue(queue, DEFAULT_QUEUE_JSON)
                print(f"Added {entry['queue_id']} for {entry['customer_name']}.")
            except (ValueError, OSError) as exc:
                print(f"Input error: {exc}")

        elif choice == "2":
            if not queue:
                print("Queue is currently empty.")
            for item in queue:
                print(
                    f"[{item['queue_id']}] {item['priority']} | {item['status']} | "
                    f"{item['customer_name']} ({item['area']}) -> {item['provider_name']} "
                    f"on {item['date']} {item['slot']}"
                )

        elif choice == "3":
            try:
                dispatched = serve_next_in_queue(queue)
                save_queue(queue, DEFAULT_QUEUE_JSON)
                print(f"Dispatched {dispatched['queue_id']} ({dispatched['customer_name']}).")
            except (ValueError, OSError) as exc:
                print(f"Dispatch error: {exc}")

        elif choice == "4":
            print("Goodbye!")
            break
        else:
            print("Invalid choice. Please enter 1, 2, 3, or 4.")


if __name__ == "__main__":
    run_cli()
