"""The commands `npm run seed` and `npm run empty`."""

import sys

from sqlalchemy import func, select

from backend import db, sample

PURPOSE = {
    "seed": "This replaces all data with the sample data.",
    "empty": "This removes every record.",
}


def main(arguments: list[str]) -> None:
    command = arguments[0]
    with db.transaction() as connection:
        kinds = (db.organizations, db.contacts, db.deals, db.activities)
        if db.has_tables(connection):
            counts = [
                connection.scalar(select(func.count()).select_from(table)) or 0 for table in kinds
            ]
        else:
            counts = [0, 0, 0, 0]
    organizations, contacts, deals, activities = counts
    print(PURPOSE[command])
    print(
        f"It deletes {sum(counts)} records: {organizations} organizations, {contacts} contacts, {deals} deals and {activities} activities."
    )
    print("Accountable keeps no copy of them.")
    try:
        answer = input("Type yes to continue: ")
    except (EOFError, KeyboardInterrupt):
        answer = ""
        print()
    if answer != "yes":
        print("Nothing changed.")
        return
    with db.transaction() as connection:
        db.replace_all(connection, sample.build(db.today()) if command == "seed" else {})
    print("The sample data is ready." if command == "seed" else "Accountable has no records now.")


if __name__ == "__main__":
    main(sys.argv[1:])
