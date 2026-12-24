def _cell(row, index, name):
    try:
        return row[index]
    except (KeyError, IndexError, TypeError):
        return row[name]


def _text(value):
    if isinstance(value, (bytes, bytearray)):
        return value.decode("utf-8")
    return value


def _rounded_rate_half_up(refunded_orders, total_orders):
    if total_orders == 0:
        return 0.0
    scaled = (refunded_orders * 20000 + total_orders) // (2 * total_orders)
    return scaled / 10000.0


def build_report(conn) -> dict:
    cur = conn.cursor()
    try:
        try:
            cur.row_factory = None
        except (AttributeError, TypeError):
            pass

        paid_orders = {}
        monthly = {}
        customers = {}

        for row in cur.execute(
            """
            SELECT id AS id,
                   customer_id AS customer_id,
                   ordered_at AS ordered_at
            FROM "orders"
            WHERE status = ?
            """,
            ("paid",),
        ):
            order_id = int(_cell(row, 0, "id"))
            customer_id = int(_cell(row, 1, "customer_id"))
            month = _text(_cell(row, 2, "ordered_at"))[:7]

            paid_orders[order_id] = (month, customer_id)

            monthly_entry = monthly.get(month)
            if monthly_entry is None:
                monthly[month] = [0, 1]
            else:
                monthly_entry[1] += 1

            customer_entry = customers.get(customer_id)
            if customer_entry is None:
                customers[customer_id] = [1, 0]
            else:
                customer_entry[0] += 1

        categories = {}

        for row in cur.execute(
            """
            SELECT oi.order_id AS order_id,
                   p.category AS category,
                   oi.quantity AS quantity,
                   oi.unit_price_cents AS unit_price_cents
            FROM "order_items" AS oi
            JOIN "orders" AS o ON o.id = oi.order_id
            LEFT JOIN "products" AS p ON p.id = oi.product_id
            WHERE o.status = ?
            """,
            ("paid",),
        ):
            order_id = int(_cell(row, 0, "order_id"))
            category = _text(_cell(row, 1, "category"))
            quantity = int(_cell(row, 2, "quantity"))
            unit_price_cents = int(_cell(row, 3, "unit_price_cents"))
            revenue = quantity * unit_price_cents

            paid = paid_orders.get(order_id)
            if paid is not None:
                month, customer_id = paid
                monthly[month][0] += revenue
                customers[customer_id][1] += revenue

            if category is not None:
                category_entry = categories.get(category)
                if category_entry is None:
                    categories[category] = [revenue, quantity]
                else:
                    category_entry[0] += revenue
                    category_entry[1] += quantity

        category_totals = [
            {
                "category": category,
                "revenue_cents": values[0],
                "units_sold": values[1],
            }
            for category, values in categories.items()
        ]
        category_totals.sort(key=lambda item: (-item["revenue_cents"], item["category"]))

        monthly_revenue = [
            {
                "month": month,
                "revenue_cents": values[0],
                "order_count": values[1],
            }
            for month, values in monthly.items()
        ]
        monthly_revenue.sort(key=lambda item: item["month"])

        top_ids = sorted(
            customers.keys(),
            key=lambda customer_id: (-customers[customer_id][1], customer_id),
        )[:3]

        name_by_id = {}
        if top_ids:
            placeholders = ",".join("?" for _ in top_ids)
            for row in cur.execute(
                f"""
                SELECT c.id AS id,
                       c.name AS name,
                       c.country AS country
                FROM "customers" AS c
                WHERE c.id IN ({placeholders})
                """,
                top_ids,
            ):
                cid = int(_cell(row, 0, "id"))
                name_by_id[cid] = (
                    _text(_cell(row, 1, "name")),
                    _text(_cell(row, 2, "country")),
                )

        top_customers = []
        for customer_id in top_ids:
            name, country = name_by_id.get(customer_id, ("", ""))
            order_count, revenue_cents = customers[customer_id]
            top_customers.append(
                {
                    "customer_id": customer_id,
                    "name": name,
                    "country": country,
                    "revenue_cents": revenue_cents,
                    "order_count": order_count,
                }
            )

        row = cur.execute(
            """
            SELECT COUNT(*) AS total_orders,
                   COALESCE(SUM(CASE WHEN status = ? THEN 1 ELSE 0 END), 0) AS refunded_orders
            FROM "orders"
            """,
            ("refunded",),
        ).fetchone()

        total_orders = int(_cell(row, 0, "total_orders"))
        refunded_orders = int(_cell(row, 1, "refunded_orders"))

        return {
            "category_totals": category_totals,
            "monthly_revenue": monthly_revenue,
            "top_customers": top_customers,
            "refund_rate": {
                "refunded_orders": refunded_orders,
                "total_orders": total_orders,
                "rate": _rounded_rate_half_up(refunded_orders, total_orders),
            },
        }
    finally:
        cur.close()
