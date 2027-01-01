"""The sample records. We invented them, and every date counts from the day that Accountable creates them."""

import re
from datetime import UTC, date, datetime, time, timedelta
from itertools import pairwise
from typing import NamedTuple

from backend.rules import STAGES

ORGANIZATIONS = [
    ("Copper Kettle Cafes", "Food and drink", "Four cafes. Invoices go to the head office."),
    ("Larkspur School", "Education", "Work on site happens in the school holidays."),
    ("Amber Valley Farm", "Farming", None),
    ("Lantern Theatre", "Arts and events", "The box office closes on Mondays."),
    ("Maple Street Pharmacy", "Health care", None),
    ("Thistle & Rye Hotel", "Hospitality", "42 rooms and a restaurant."),
    ("Brightwater Pools", "Leisure", None),
    ("Stonebridge Estates", "Property", "Manages 30 office buildings."),
    ("Hollis Print Works", "Manufacturing", None),
    ("Juniper Veterinary", "Health care", None),
    ("Meridian Freight", "Transport", "Two warehouses. Deliveries go to the south gate."),
    ("Redwood Cycles", "Retail", None),
    ("Willow Lane Clinic", "Health care", "The clinic needs all work done after 6 PM."),
    ("Fenwick Textiles", "Manufacturing", None),
    ("Kestrel Logistics", "Transport", "Plans to add 20 vans this year."),
    ("Harbor Dental", "Health care", "Moves to a new building soon."),
    ("Marlow & Finch Law", "Legal", "Every contract needs two signatures."),
    ("Granite Peak Surveying", "Construction", None),
    ("Bluebird Travel", "Travel", None),
    ("Saffron Kitchen Co", "Food and drink", "Renews its support contract each year."),
    ("Pinecrest Builders", "Construction", "Three sites, and a fourth opens next year."),
    ("Cobalt Engineering", "Engineering", None),
    ("Oakhill Garden Center", "Retail", "Busy from March to June."),
    ("Tidewater Marine", "Engineering", None),
    ("Northside Bakery", "Food and drink", "The owner answers the phone before 8 AM."),
]
PLACE = {name: index for index, (name, _, _) in enumerate(ORGANIZATIONS)}

# One list goes through the organizations in order, again and again.
CONTACTS = [
    ("Amara Cole", "Operations manager"), ("Jonah Reyes", "Business manager"), ("Greta Lindqvist", "Owner"),
    ("Omar Haddad", "Theatre manager"), ("Ruth Okafor", "Pharmacist"), ("Callum Frost", "General manager"),
    ("Nadia Petrov", "Site manager"), ("Mei Tanaka", "Head of property"), ("Victor Hollis", "Owner"),
    ("Ines Duarte", "Practice manager"), ("Samuel Boateng", "Warehouse director"), ("Freya Nolan", "Owner"),
    ("Leila Rahimi", "Clinic manager"), ("Desmond Clarke", "Production manager"), ("Hana Kovac", "Fleet manager"),
    ("Theo Marchetti", "Practice manager"), ("Priya Shah", "Office manager"), ("Gordon Pike", "Partner"),
    ("Elena Vasquez", "Branch manager"), ("Ravi Menon", "Owner"), ("Bridget Dolan", "Project director"),
    ("Anton Weiss", "IT manager"), ("Lucy Ashworth", "Store manager"), ("Marcus Tide", "Yard manager"),
    ("Nora Whitlock", "Owner"),
    ("Felix Arden", "Cafe manager"), ("Sofia Lindgren", "Head teacher"), ("Ben Tully", "Farm manager"),
    ("Clara Voss", "Technical manager"), ("Isaac Mbeki", "Store manager"), ("Yara Nasser", "Front desk manager"),
    ("Owen Prescott", "Training lead"), ("Julia Brandt", "Facilities manager"), ("Kofi Mensah", "Press operator"),
    ("Paula Ortiz", "Head nurse"), ("Dmitri Volkov", "IT lead"), ("Wren Harlow", "Buyer"),
    ("Aisha Karim", "Reception lead"), ("Martin Eklund", "Finance manager"), ("Grace Liang", "Dispatch manager"),
    ("Peter Lowell", "Reception lead"), ("Simone Archer", "Partner"), ("Tomas Herrera", "Survey lead"),
    ("Joan Merriweather", "Travel advisor"), ("Dev Kapoor", "Head chef"), ("Kirsten Falk", "Site manager"),
    ("Adrian Stone", "Design engineer"), ("Maya Fielding", "Finance manager"), ("Hugo Lambert", "Workshop lead"),
    ("Tess Calloway", "Shop manager"),
    ("Rafael Costa", "Finance manager"), ("Ivy Chambers", "IT teacher"), ("Noel Barker", "Bookkeeper"),
    ("Zara Quinn", "Events manager"), ("Edwin Foley", "Delivery manager"), ("Lena Fischer", "Events manager"),
    ("Caleb Norris", "Pool manager"), ("Miriam Katz", "Lettings manager"), ("Arlo Jensen", "Consultant"),
    ("Petra Novak", "Consultant"),
]  # fmt: skip

# The name, the organization, the value, and the days from today to the expected close date.
# The last number is a probability that the salesperson set by hand.
OPEN = {
    "New": [
        ("Phone system upgrade", "Copper Kettle Cafes", 12500, 57),
        ("Laptop rollout", "Larkspur School", 24000, 78),
        ("Backup service", "Amber Valley Farm", 5200, 43),
        ("Website rebuild", "Lantern Theatre", 18000, 75),
        ("Security review", "Maple Street Pharmacy", 6900, 50),
        ("Booking system setup", "Thistle & Rye Hotel", 9600, 64),
        ("Staff training", "Brightwater Pools", 8400, 36),
    ],
    "Qualified": [
        ("Office network refresh", "Stonebridge Estates", 31500, 55),
        ("Backup service", "Hollis Print Works", 7500, -8),
        ("Annual support contract", "Juniper Veterinary", 16800, 41),
        ("Warehouse wireless", "Meridian Freight", 22000, 69),
        ("Stock tracking setup", "Redwood Cycles", 13200, 48),
        ("Phone system upgrade", "Willow Lane Clinic", 11400, 29),
    ],
    "Proposal": [
        ("Order system link", "Fenwick Textiles", 23400, 42),
        ("Fleet tablets", "Kestrel Logistics", 42000, 35),
        ("Clinic move", "Harbor Dental", 19500, -6),
        ("Annual support contract", "Marlow & Finch Law", 27800, 15),
        ("Site office setup", "Granite Peak Surveying", 14600, 26),
        ("Security review", "Bluebird Travel", 9900, 21),
    ],
    "Negotiation": [
        ("Support contract renewal", "Saffron Kitchen Co", 18700, 8, 90),
        ("Three-site network", "Pinecrest Builders", 52000, 22),
        ("Server replacement", "Cobalt Engineering", 36000, -3, 80),
        ("Shop tills and network", "Oakhill Garden Center", 21300, 13),
        ("Workshop wireless", "Tidewater Marine", 15800, 19),
    ],
}

# The name, the organization, the value, how many months ago the deal closed, and the day of that month.
# For a deal that closed this month, the last number is how many days ago it closed.
WON = [
    ("Phone system upgrade", "Fenwick Textiles", 19500, 0, 2),
    ("Security review", "Stonebridge Estates", 9100, 0, 8),
    ("Guest wireless", "Thistle & Rye Hotel", 26700, 1, 17),
    ("Laptop rollout", "Bluebird Travel", 14600, 1, 3),
    ("Laptop rollout", "Cobalt Engineering", 29500, 2, 20),
    ("Annual support contract", "Copper Kettle Cafes", 18000, 2, 5),
    ("Yard network", "Tidewater Marine", 34200, 3, 14),
    ("Phone system upgrade", "Meridian Freight", 24300, 4, 25),
    ("Annual support contract", "Saffron Kitchen Co", 14400, 4, 9),
    ("Server replacement", "Hollis Print Works", 19600, 5, 19),
    ("Security review", "Willow Lane Clinic", 12900, 6, 22),
    ("Document system", "Marlow & Finch Law", 17600, 7, 24),
    ("Website rebuild", "Oakhill Garden Center", 8800, 7, 10),
    ("Laptop rollout", "Juniper Veterinary", 11200, 8, 27),
    ("Site office setup", "Pinecrest Builders", 19800, 8, 8),
    ("Route planning setup", "Kestrel Logistics", 18500, 9, 15),
    ("Office network refresh", "Harbor Dental", 22800, 10, 24),
    ("Website rebuild", "Northside Bakery", 14200, 11, 17),
]

# As above, with the last stage before Lost.
LOST = [
    ("Annual support contract", "Granite Peak Surveying", 12000, 1, 10, "Negotiation"),
    ("Phone system upgrade", "Lantern Theatre", 17500, 2, 18, "Proposal"),
    ("Backup service", "Larkspur School", 15400, 3, 21, "Qualified"),
    ("Security review", "Amber Valley Farm", 8900, 4, 16, "Proposal"),
    ("Website rebuild", "Brightwater Pools", 6500, 5, 12, "New"),
    ("Office network refresh", "Maple Street Pharmacy", 28000, 6, 15, "Negotiation"),
    ("Laptop rollout", "Redwood Cycles", 21000, 7, 17, "Proposal"),
    ("Staff training", "Northside Bakery", 9800, 8, 20, "Qualified"),
]

# The open follow-ups: the type, the text, the deal or the contact, its organization, and the days from today.
FOLLOW_UPS = [
    ("Email", "Send the revised clinic move quote", "Clinic move", "Harbor Dental", -6),
    ("Call", "Call about the server delivery date", "Server replacement", "Cobalt Engineering", -3),
    (
        "Call",
        "Ask whether the backup quote is approved",
        "Backup service",
        "Hollis Print Works",
        -2,
    ),
    ("Email", "Email the references", "Jonah Reyes", "Larkspur School", -1),
    (
        "Call",
        "Call to agree the renewal price",
        "Support contract renewal",
        "Saffron Kitchen Co",
        0,
    ),
    ("Note", "Confirm the time of the site visit", "Three-site network", "Pinecrest Builders", 0),
    (
        "Email",
        "Send the contract to Priya Shah",
        "Annual support contract",
        "Marlow & Finch Law",
        1,
    ),
    ("Note", "Check the till count", "Shop tills and network", "Oakhill Garden Center", 4),
    ("Call", "Call about the tablet trial", "Fleet tablets", "Kestrel Logistics", 6),
    ("Email", "Share two training dates", "Staff training", "Brightwater Pools", 12),
    ("Call", "Ask about the budget decision", "Mei Tanaka", "Stonebridge Estates", 19),
]

EARLY = [
    ("Call", "Talked through what they need"),
    ("Email", "Sent a summary of our first call"),
    ("Note", "The current supplier's contract ends soon"),
    ("Call", "Checked who signs off the budget"),
    ("Email", "Sent two examples of similar work"),
    ("Note", "Two other suppliers are quoting"),
    ("Call", "Agreed what the quote should cover"),
    ("Note", "Wants the work done outside opening hours"),
]
LATER = [
    ("Email", "Sent the quote"),
    ("Call", "Went through the quote line by line"),
    ("Note", "The budget is signed off"),
    ("Email", "Shared the draft timeline"),
    ("Call", "Answered questions about the price"),
    ("Email", "Asked for the delivery address"),
    ("Note", "Visited the site and measured the rooms"),
    ("Call", "Agreed a date for the site visit"),
    ("Email", "Sent the updated floor plan"),
]
GENERAL = [
    ("Call", "Introduced ourselves and agreed to speak again"),
    ("Note", "Prefers calls before 10 AM"),
    ("Email", "Sent our price list"),
    ("Note", "Met at the spring trade fair"),
    ("Call", "Caught up on their plans for the year"),
    ("Email", "Thanked them for the introduction"),
    ("Note", "Is away on Fridays"),
]

PATH = ["New", "Qualified", "Proposal", "Negotiation", "Won"]
TIMES = [
    time(9, 40),
    time(16, 20),
    time(11, 5),
    time(14, 0),
    time(10, 15),
    time(15, 30),
    time(8, 55),
    time(13, 45),
]


class Plan(NamedTuple):
    """A deal before it gets its id, its main contact and its history."""

    stage: str
    name: str
    organization: str
    value: int
    expected: date
    closed: date | None
    probability: int
    path: list[str]


def build(today: date) -> dict[str, list[dict]]:
    """Return the rows of each table. The ids count from 1, and the links use them."""
    plans = [*open_plans(today), *closed_plans(today)]
    activities = [*past_activities(plans, today), *open_follow_ups(plans, today)]
    return {
        "organizations": organization_rows(),
        "contacts": contact_rows(plans),
        "deals": deal_rows(plans),
        "activities": [{"id": number + 1, **row} for number, row in enumerate(activities)],
        "stage_changes": stage_change_rows(plans, today),
    }


def open_plans(today: date) -> list[Plan]:
    return [
        Plan(
            stage=stage,
            name=name,
            organization=organization,
            value=value,
            expected=today + timedelta(days=days),
            closed=None,
            probability=by_hand[0] if by_hand else STAGES[stage],
            path=path_to(stage),
        )
        for stage, rows in OPEN.items()
        for name, organization, value, days, *by_hand in rows
    ]


def closed_plans(today: date) -> list[Plan]:
    plans = []
    for stage, rows in (("Won", WON), ("Lost", LOST)):
        for number, (name, organization, value, months, day, *last) in enumerate(rows):
            closed = closed_on(today, months, day)
            plans.append(
                Plan(
                    stage=stage,
                    name=name,
                    organization=organization,
                    value=value,
                    expected=closed + timedelta(days=number * 7 % 15 - 5),
                    closed=closed,
                    probability=STAGES[stage],
                    path=[*path_to(last[0]), "Lost"] if last else PATH,
                )
            )
    return plans


def path_to(stage: str) -> list[str]:
    return PATH[: PATH.index(stage) + 1]


def closed_on(today: date, months: int, number: int) -> date:
    """Turn the last two numbers of a row in WON or LOST into a date."""
    first = today.replace(day=1)
    if months == 0:
        return max(first, today - timedelta(days=number))
    index = first.year * 12 + first.month - 1 - months
    return date(index // 12, index % 12 + 1, number)


def moment(today: date, day: date, number: int) -> datetime:
    # Something from today gets the first moment of the day, so it is never in the future.
    clock = time() if day >= today else TIMES[number % len(TIMES)]
    return datetime.combine(min(day, today), clock).astimezone(UTC)


def main_contact(number: int, plan: Plan) -> int:
    # Each organization has at least two contacts. The first one makes the larger decisions.
    first = PLACE[plan.organization] + 1
    if plan.stage in ("Won", "Negotiation", "Lost") or number % 2:
        return first
    return first + len(ORGANIZATIONS)


def deal_rows(plans: list[Plan]) -> list[dict]:
    rows = []
    positions = dict.fromkeys(STAGES, 0)
    for number, plan in enumerate(plans):
        rows.append(
            {
                "id": number + 1,
                "name": plan.name,
                "organization_id": PLACE[plan.organization] + 1,
                "contact_id": main_contact(number, plan),
                "stage": plan.stage,
                "value": plan.value,
                "probability": plan.probability,
                "expected_close_date": plan.expected,
                "closed_date": plan.closed,
                "position": positions[plan.stage],
            }
        )
        positions[plan.stage] += 1
    return rows


def history(number: int, plan: Plan, today: date) -> tuple[date, list[tuple[date, str, str]]]:
    """Return the day when the deal starts, and then the day and the two stages of each change."""
    day = plan.closed or today - timedelta(days=1 + number * 5 % 16)
    changes = []
    # The days go backward from the last change.
    for before, after in reversed(list(pairwise(plan.path))):
        changes.append((day, before, after))
        day -= timedelta(days=6 + (number + len(changes)) * 5 % 11)
    return day, changes[::-1]


def stage_change_rows(plans: list[Plan], today: date) -> list[dict]:
    rows = []
    for number, plan in enumerate(plans):
        _, changes = history(number, plan, today)
        for step, (day, before, after) in enumerate(changes):
            rows.append(
                {
                    "id": len(rows) + 1,
                    "deal_id": number + 1,
                    "from_stage": before,
                    "to_stage": after,
                    "changed_at": moment(today, day, number + step),
                }
            )
    return rows


def activity_row(
    text: tuple[str, str],
    contact_id: int | None,
    deal_id: int | None,
    happened_at: datetime,
    follow_up: date | None,
    done: bool,
) -> dict:
    kind, description = text
    return {
        "type": kind,
        "description": description,
        "contact_id": contact_id,
        "deal_id": deal_id,
        "happened_at": happened_at,
        "follow_up_date": follow_up,
        "done": done,
    }


def past_activities(plans: list[Plan], today: date) -> list[dict]:
    """Return the activities of the deals, and then those of the contacts."""
    rows = []
    logged = [*deal_activities(plans, today), *contact_activities(today)]
    for number, (text, contact_id, deal_id, day, clock) in enumerate(logged):
        follow_up = day + timedelta(days=5)
        # An open follow-up comes only from FOLLOW_UPS, so these are in the past and done.
        done = number % 4 == 0 and follow_up < today
        happened_at = moment(today, day, clock)
        rows.append(
            activity_row(text, contact_id, deal_id, happened_at, follow_up if done else None, done)
        )
    return rows


def deal_activities(plans: list[Plan], today: date) -> list[tuple]:
    """Return an early and a later activity for each deal: the text, the owner, the day and the clock."""
    logged = []
    for number, plan in enumerate(plans):
        start, _ = history(number, plan, today)
        last = (plan.closed or today) - timedelta(days=1)
        for turn, (texts, share) in enumerate(((EARLY, 0), (LATER, 3))):
            day = start + (last - start) * share // 4
            logged.append((texts[number % len(texts)], None, number + 1, day, number + turn + 3))
    return logged


def contact_activities(today: date) -> list[tuple]:
    """Return activities that belong to no deal, in the same form as those of the deals."""
    return [
        (
            GENERAL[number % len(GENERAL)],
            number * 7 % len(CONTACTS) + 1,
            None,
            today - timedelta(days=3 + number * 13 % 170),
            number,
        )
        for number in range(39)
    ]


def open_follow_ups(plans: list[Plan], today: date) -> list[dict]:
    people = [name for name, _ in CONTACTS]
    open_deals = {
        (plan.name, plan.organization): number + 1
        for number, plan in enumerate(plans)
        if plan.closed is None
    }
    rows = []
    for number, (kind, text, owner, organization, days) in enumerate(FOLLOW_UPS):
        deal_id = open_deals.get((owner, organization))
        contact_id = None if deal_id else people.index(owner) + 1
        follow_up = today + timedelta(days=days)
        day = min(follow_up - timedelta(days=5), today - timedelta(days=1 + number % 4))
        happened_at = moment(today, day, number)
        rows.append(activity_row((kind, text), contact_id, deal_id, happened_at, follow_up, False))
    return rows


def contact_rows(plans: list[Plan]) -> list[dict]:
    rows = []
    statuses = contact_statuses(plans)
    for number, (name, job_title) in enumerate(CONTACTS):
        # The last two contacts belong to no organization.
        place = number % len(ORGANIZATIONS) if number < len(CONTACTS) - 2 else None
        host = "mail.example.com" if place is None else web_host(place)
        rows.append(
            {
                "id": number + 1,
                "name": name,
                "email": f"{name.lower().replace(' ', '.')}@{host}",
                "phone": f"(303) 555-{100 + number:04}",
                "job_title": job_title,
                "organization_id": None if place is None else place + 1,
                "status": statuses.get(number + 1, "Lead"),
            }
        )
    return rows


def contact_statuses(plans: list[Plan]) -> dict[int, str]:
    """Return the status of each contact whose deals take them further than Lead."""
    qualified, customers = {}, {}
    for number, plan in enumerate(plans):
        if plan.stage == "Won":
            customers[main_contact(number, plan)] = "Customer"
        elif plan.closed is None and plan.stage != "New":
            qualified[main_contact(number, plan)] = "Qualified"
    return qualified | customers


def organization_rows() -> list[dict]:
    return [
        {
            "id": number + 1,
            "name": name,
            "website": f"https://{web_host(number)}",
            "industry": industry,
            "notes": notes,
        }
        for number, (name, industry, notes) in enumerate(ORGANIZATIONS)
    ]


def web_host(place: int) -> str:
    name, _, _ = ORGANIZATIONS[place]
    return re.sub(r"[^a-z]+", "-", name.lower()) + ".example.com"
