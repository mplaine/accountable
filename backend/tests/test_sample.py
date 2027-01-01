from collections import Counter
from datetime import UTC, date, datetime, time, timedelta

import pytest

from backend import rules, sample


def month(day, back=0):
    index = day.year * 12 + day.month - 1 - back
    return index // 12, index % 12 + 1


DAYS = [date(2027, 1, 1) + timedelta(days=number) for number in range(731)]


def test_the_days_cover_two_years_and_a_leap_day():
    assert DAYS[-1] == date(2028, 12, 31)
    assert date(2028, 2, 29) in DAYS


@pytest.mark.parametrize("first", [(2027, 1), (2027, 7), (2028, 1), (2028, 7)])
def test_the_sample_fits_every_day(first):
    for today in DAYS:
        if (today.year, 1 if today.month < 7 else 7) == first:
            check(today)


def check(today):
    records = sample.build(today)
    organizations, contacts = records["organizations"], records["contacts"]
    deals, activities, changes = records["deals"], records["activities"], records["stage_changes"]

    assert 22 <= len(organizations) <= 26
    assert len({organization["industry"] for organization in organizations}) >= 8
    assert (len(contacts), len(deals), len(activities)) == (60, 50, 150)
    assert {contact["status"] for contact in contacts} == {"Lead", "Qualified", "Customer"}
    assert {deal["stage"] for deal in deals} == set(rules.STAGES)
    assert {activity["type"] for activity in activities} == {"Note", "Call", "Email"}

    won = Counter(month(deal["closed_date"]) for deal in deals if deal["stage"] == "Won")
    assert set(won) == {month(today, back) for back in range(12)}
    lost = {month(deal["closed_date"]) for deal in deals if deal["stage"] == "Lost"}
    assert len(lost) >= 6 and lost <= set(won)
    for deal in deals:
        assert (deal["closed_date"] is None) == (deal["stage"] not in ("Won", "Lost"))
        assert deal["closed_date"] is None or deal["closed_date"] <= today

    expected = [deal["expected_close_date"] for deal in deals if deal["closed_date"] is None]
    assert sum(day < today for day in expected) >= 3
    assert len({month(day) for day in expected if day > today}) >= 2

    follow_ups = [
        one["follow_up_date"] for one in activities if one["follow_up_date"] and not one["done"]
    ]
    assert sum(day < today for day in follow_ups) >= 3
    assert sum(today <= day <= today + timedelta(days=7) for day in follow_ups) >= 3

    # Nothing in the sample is in the future, even at the first moment of the day.
    start = datetime.combine(today, time()).astimezone(UTC)
    assert all(activity["happened_at"] <= start for activity in activities)
    assert all(change["changed_at"] <= start for change in changes)
    check_histories(deals, contacts, changes)


def check_histories(deals, contacts, changes):
    customers = {contact["id"] for contact in contacts if contact["status"] == "Customer"}
    for deal in deals:
        history = [change for change in changes if change["deal_id"] == deal["id"]]
        assert history == sorted(history, key=lambda change: change["changed_at"])
        stages = ["New", *(change["to_stage"] for change in history)]
        assert [change["from_stage"] for change in history] == stages[:-1]
        assert stages[-1] == deal["stage"]
        if deal["closed_date"]:
            assert history[-1]["changed_at"].astimezone().date() == deal["closed_date"]
        if deal["stage"] == "Won":
            assert deal["contact_id"] in customers


def test_every_address_uses_a_reserved_name():
    records = sample.build(date(2027, 1, 14))
    assert all(one["website"].endswith(".example.com") for one in records["organizations"])
    assert all(one["email"].endswith(".example.com") for one in records["contacts"])
    assert all("555-01" in one["phone"] for one in records["contacts"])


def test_the_sample_is_the_same_each_time():
    assert sample.build(date(2027, 1, 14)) == sample.build(date(2027, 1, 14))
