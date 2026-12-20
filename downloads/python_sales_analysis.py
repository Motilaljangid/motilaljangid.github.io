"""Run: python python_sales_analysis.py (sales.csv in the same folder).
Standard-library example using synthetic sales data."""
from pathlib import Path
from collections import defaultdict
import csv
p = Path(__file__).with_name("sales.csv")
totals = defaultdict(int)
seen = set()
with p.open(encoding="utf-8", newline="") as f:
    for row in csv.DictReader(f):
        key = row["order_id"]
        if key in seen:
            raise ValueError(f"Duplicate order {key}")
        seen.add(key)
        calculated = int(row["quantity"]) * int(row["unit_price"])
        if calculated != int(row["revenue"]):
            raise ValueError(f"Revenue mismatch for {key}")
        totals[row["region"]] += calculated
print(f"Validated {len(seen)} orders; total revenue {sum(totals.values()):,}")
for region, amount in sorted(totals.items(), key=lambda x: -x[1]):
    print(f"{region}: {amount:,}")
