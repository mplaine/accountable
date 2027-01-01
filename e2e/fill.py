"""Fill the test database with 1,000 organizations, 1,000 contacts and 1,000 deals.

With the word "one", every deal is in the first column of the board.
"""

import os
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path

from backend import db
from backend.rules import CLOSED, STAGES

COUNT = 1000


def records(one_column: bool) -> dict[str, list[dict]]:
    today, now = db.today(), datetime.now(UTC)
    numbers = range(1, COUNT + 1)
    stages = ["New"] if one_column else list(STAGES)
    deals = []
    for number in numbers:
        stage = stages[number % len(stages)]
        deals.append(
            {
                "id": number,
                "name": f"Deal {number:04}",
                "organization_id": number,
                "contact_id": number,
                "stage": stage,
                "value": number * 100,
                "probability": STAGES[stage],
                "expected_close_date": today + timedelta(days=number % 90 - 10),
                "closed_date": today - timedelta(days=number % 360) if stage in CLOSED else None,
                "position": number,
            }
        )
    return {
        "organizations": [
            {
                "id": number,
                "name": f"Organization {number:04}",
                "website": f"https://{number}.example.com",
                "industry": "Retail",
            }
            for number in numbers
        ],
        "contacts": [
            {
                "id": number,
                "name": f"Contact {number:04}",
                "email": f"contact{number}@example.com",
                "phone": "(303) 555-0100",
                "job_title": "Buyer",
                "organization_id": number,
                "status": ("Lead", "Qualified", "Customer")[number % 3],
            }
            for number in numbers
        ],
        "deals": deals,
        # Each deal has three activities, and every tenth activity has an open follow-up.
        "activities": [
            {
                "id": number,
                "type": "Call",
                "deal_id": number % COUNT + 1,
                "description": f"Activity {number:04}",
                "happened_at": now - timedelta(hours=number),
                "follow_up_date": today + timedelta(days=number % 40 - 10)
                if number % 10 == 0
                else None,
                "done": False,
            }
            for number in range(1, 3 * COUNT + 1)
        ],
        "stage_changes": [
            {
                "id": number,
                "deal_id": number,
                "from_stage": "New",
                "to_stage": "Qualified",
                "changed_at": now - timedelta(hours=number),
            }
            for number in numbers
        ],
    }


if __name__ == "__main__":
    # These records replace everything, so the file must belong to the tests.
    if "accountable-e2e-" not in str(Path(os.environ.get("ACCOUNTABLE_DB", ""))):
        sys.exit("This command fills only a test database.")
    with db.transaction() as connection:
        db.replace_all(connection, records("one" in sys.argv[1:]))
