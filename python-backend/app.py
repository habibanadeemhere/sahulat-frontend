"""Streamlit UI for the Sahulat Provider Queue Manager."""

from __future__ import annotations

import pandas as pd
import streamlit as st

from queue_manager import (
    DEFAULT_AVAILABILITY_CSV,
    DEFAULT_PROVIDERS_CSV,
    DEFAULT_QUEUE_JSON,
    DEFAULT_SERVICES_CSV,
    VALID_PRIORITIES,
    VALID_STATUSES,
    add_to_queue,
    export_queue_csv,
    find_matching_providers,
    get_all_areas,
    get_queue_summary,
    load_availability,
    load_providers,
    load_queue,
    load_services,
    remove_from_queue,
    save_queue,
    serve_next_in_queue,
    update_queue_status,
)

st.set_page_config(
    page_title="Sahulat Provider Queue Manager",
    page_icon="🛠️",
    layout="wide",
)


@st.cache_data
def load_catalog_data() -> tuple[dict, list, dict]:
    """Load Sahulat services, providers, and availability from CSV files."""
    services = load_services(DEFAULT_SERVICES_CSV)
    providers = load_providers(DEFAULT_PROVIDERS_CSV, services=services)
    availability = load_availability(DEFAULT_AVAILABILITY_CSV)
    return services, providers, availability


def format_provider_label(provider: dict) -> str:
    """Build a readable dropdown label for a service provider."""
    badge = "Verified" if provider["verified"] else "Unverified"
    return (
        f"{provider['provider_name']} ({provider['provider_id']}) | "
        f"Rating {provider['rating_avg']:.2f} | {provider['years_experience']} yrs | {badge}"
    )


def main() -> None:
    """Render the Sahulat Provider Queue Manager Streamlit application."""
    st.title("Sahulat Provider Queue Manager")
    st.caption(
        "Dispatch and track customer service requests across Karachi using Sahulat's provider catalog."
    )

    try:
        services, providers, availability = load_catalog_data()
    except (FileNotFoundError, ValueError, OSError) as exc:
        st.error(f"Failed to load Sahulat catalog files: {exc}")
        st.stop()

    try:
        queue = load_queue(DEFAULT_QUEUE_JSON)
    except ValueError as exc:
        st.error(f"Queue data error: {exc}")
        if st.button("Reset corrupted queue file"):
            queue = []
            save_queue(queue, DEFAULT_QUEUE_JSON)
            st.rerun()
        st.stop()

    if "flash_success" in st.session_state:
        st.success(st.session_state.pop("flash_success"))
    if "flash_info" in st.session_state:
        st.info(st.session_state.pop("flash_info"))

    summary = get_queue_summary(queue)
    col1, col2, col3, col4 = st.columns(4)
    col1.metric("Total Requests", summary["total"])
    col2.metric("Waiting", summary["waiting"], f"{summary['urgent_waiting']} Urgent")
    col3.metric("Dispatched", summary["dispatched"])
    col4.metric("Completed", summary["completed"])

    tab_add, tab_queue, tab_directory = st.tabs(
        ["1. Add Request to Queue", "2. View & Manage Queue", "3. Provider Directory"]
    )

    with tab_add:
        st.subheader("Add a Customer Request")
        areas = get_all_areas(providers)
        service_ids = sorted(services.keys(), key=lambda sid: services[sid]["service_name"])

        filter_col1, filter_col2, filter_col3 = st.columns([2, 2, 1])
        selected_area = filter_col1.selectbox("Karachi Area", options=areas)
        selected_service_id = filter_col2.selectbox(
            "Service",
            options=service_ids,
            format_func=lambda sid: (
                f"{services[sid]['service_name']} ({services[sid]['category']} - "
                f"PKR {services[sid]['min_price_pkr']:,}-{services[sid]['max_price_pkr']:,})"
            ),
        )
        verified_only = filter_col3.checkbox("Verified only", value=False)

        matching_providers = find_matching_providers(
            providers,
            area=selected_area,
            service_id=selected_service_id,
            verified_only=verified_only,
        )

        if not matching_providers:
            st.warning(
                "No providers match this area/service filter. Try unchecking 'Verified only' or choosing another area."
            )
        else:
            selected_provider = st.selectbox(
                "Select Provider (sorted by verification & rating)",
                options=matching_providers,
                format_func=format_provider_label,
            )

            provider_slots = availability.get(selected_provider["provider_id"], [])
            dates = sorted({item["date"] for item in provider_slots})

            if not dates:
                st.warning("This provider has no listed Dec 2026 slots in provider_availability.csv.")
                selected_date = st.date_input("Date").strftime("%Y-%m-%d")
                selected_slot = st.text_input("Time Slot (e.g. 11:00)", value="11:00")
            else:
                slot_col1, slot_col2 = st.columns(2)
                selected_date = slot_col1.selectbox("Available Date", options=dates)
                slots_for_date = sorted(
                    {item["slot"] for item in provider_slots if item["date"] == selected_date}
                )
                selected_slot = slot_col2.selectbox("Available Time Slot", options=slots_for_date)

            with st.form("add_queue_form", clear_on_submit=True):
                form_col1, form_col2 = st.columns(2)
                customer_name = form_col1.text_input("Customer Name", placeholder="e.g. Ayesha Khan")
                priority = form_col2.selectbox("Priority", options=VALID_PRIORITIES)
                notes = st.text_input("Notes (optional)", placeholder="e.g. Gate 2, call on arrival")
                submitted = st.form_submit_button("Add to Provider Queue", type="primary")

                if submitted:
                    try:
                        entry = add_to_queue(
                            queue=queue,
                            customer_name=customer_name,
                            area=selected_area,
                            service_id=selected_service_id,
                            provider_id=selected_provider["provider_id"],
                            date=selected_date,
                            slot=selected_slot,
                            priority=priority,
                            notes=notes,
                            providers=providers,
                            services=services,
                        )
                        save_queue(queue, DEFAULT_QUEUE_JSON)
                        st.session_state["flash_success"] = (
                            f"Added {entry['queue_id']} for {entry['customer_name']} with "
                            f"{entry['provider_name']} on {entry['date']} at {entry['slot']}."
                        )
                        st.rerun()
                    except (ValueError, OSError) as exc:
                        st.error(str(exc))

    with tab_queue:
        st.subheader("Live Provider Queue")

        action_col1, action_col2, action_col3 = st.columns([1.5, 1.5, 2])
        if action_col1.button("Dispatch Next Request (Urgent First)", type="primary"):
            try:
                dispatched = serve_next_in_queue(queue)
                save_queue(queue, DEFAULT_QUEUE_JSON)
                st.session_state["flash_success"] = (
                    f"Dispatched {dispatched['queue_id']}: {dispatched['customer_name']} -> {dispatched['provider_name']}"
                )
                st.rerun()
            except (ValueError, OSError) as exc:
                st.warning(str(exc))

        status_filter = action_col2.selectbox("Filter by Status", options=("All",) + VALID_STATUSES)
        search_text = action_col3.text_input("Search Customer or Provider", placeholder="Type a name...")

        filtered_queue = queue
        if status_filter != "All":
            filtered_queue = [item for item in filtered_queue if item.get("status") == status_filter]
        if search_text.strip():
            query = search_text.strip().lower()
            filtered_queue = [
                item
                for item in filtered_queue
                if query in item.get("customer_name", "").lower()
                or query in item.get("provider_name", "").lower()
                or query in item.get("queue_id", "").lower()
            ]

        if not filtered_queue:
            st.info("No queue entries match the current filter.")
        else:
            df = pd.DataFrame(filtered_queue)
            display_cols = [
                "queue_id",
                "priority",
                "status",
                "customer_name",
                "area",
                "service_name",
                "provider_name",
                "date",
                "slot",
                "notes",
                "created_at",
            ]
            available_cols = [c for c in display_cols if c in df.columns]
            st.dataframe(df[available_cols], width="stretch", hide_index=True)

            st.divider()
            st.markdown("#### Update or Remove a Queue Entry")
            manage_col1, manage_col2, manage_col3, manage_col4 = st.columns([2, 1.5, 1, 1])
            queue_ids = [item["queue_id"] for item in queue]
            target_id = manage_col1.selectbox("Queue ID", options=queue_ids)
            new_status = manage_col2.selectbox("New Status", options=VALID_STATUSES)

            if manage_col3.button("Update Status"):
                try:
                    update_queue_status(queue, target_id, new_status)
                    save_queue(queue, DEFAULT_QUEUE_JSON)
                    st.session_state["flash_success"] = f"Updated {target_id} to {new_status}."
                    st.rerun()
                except (ValueError, OSError) as exc:
                    st.error(str(exc))

            if manage_col4.button("Remove"):
                try:
                    removed = remove_from_queue(queue, target_id)
                    save_queue(queue, DEFAULT_QUEUE_JSON)
                    st.session_state["flash_info"] = (
                        f"Removed {removed['queue_id']} ({removed['customer_name']})."
                    )
                    st.rerun()
                except (ValueError, OSError) as exc:
                    st.error(str(exc))

        csv_data = export_queue_csv(queue)
        st.download_button(
            label="Export Queue Summary to CSV",
            data=csv_data,
            file_name="sahulat_provider_queue.csv",
            mime="text/csv",
        )

    with tab_directory:
        st.subheader("Sahulat Provider Directory")
        dir_df = pd.DataFrame(providers)
        dir_df["areas_served"] = dir_df["areas_served"].apply(lambda items: ", ".join(items))
        st.dataframe(
            dir_df[
                [
                    "provider_id",
                    "provider_name",
                    "service_name",
                    "category",
                    "areas_served",
                    "rating_avg",
                    "years_experience",
                    "verified",
                ]
            ],
            width="stretch",
            hide_index=True,
        )


if __name__ == "__main__":
    main()
