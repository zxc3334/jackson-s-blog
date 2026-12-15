def build_report(conn):
    cur = conn.cursor()

    cat_rows = cur.execute(
        """
        SELECT p.category AS category,
               SUM(oi.quantity * oi.unit_price_cents) AS revenue_cents,
               SUM(oi.quantity) AS units_sold
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        JOIN products p ON p.id = oi.product_id
        WHERE o.status = 'paid'
        GROUP BY p.category
        """
    ).fetchall()
    category_totals = [
        {
            "category": str(row[0]),
            "revenue_cents": int(row[1] or 0),
            "units_sold": int(row[2] or 0),
        }
        for row in cat_rows
    ]
    category_totals.sort(key=lambda item: (-item["revenue_cents"], item["category"]))

    month_rows = cur.execute(
        """
        SELECT substr(o.ordered_at, 1, 7) AS month,
               COUNT(DISTINCT o.id) AS order_count,
               COALESCE(SUM(oi.quantity * oi.unit_price_cents), 0) AS revenue_cents
        FROM orders o
        LEFT JOIN order_items oi ON oi.order_id = o.id
        WHERE o.status = 'paid'
        GROUP BY substr(o.ordered_at, 1, 7)
        ORDER BY month ASC
        """
    ).fetchall()
    monthly_revenue = [
        {
            "month": str(row[0]),
            "revenue_cents": int(row[2] or 0),
            "order_count": int(row[1] or 0),
        }
        for row in month_rows
    ]
    monthly_revenue.sort(key=lambda item: item["month"])

    customer_rows = cur.execute(
        """
        SELECT c.id AS customer_id,
               c.name AS name,
               c.country AS country,
               COUNT(DISTINCT o.id) AS order_count,
               COALESCE(SUM(oi.quantity * oi.unit_price_cents), 0) AS revenue_cents
        FROM customers c
        JOIN orders o ON o.customer_id = c.id AND o.status = 'paid'
        LEFT JOIN order_items oi ON oi.order_id = o.id
        GROUP BY c.id, c.name, c.country
        """
    ).fetchall()
    customers = [
        {
            "customer_id": int(row[0]),
            "name": str(row[1]),
            "country": str(row[2]),
            "revenue_cents": int(row[4] or 0),
            "order_count": int(row[3] or 0),
        }
        for row in customer_rows
    ]
    customers.sort(key=lambda item: (-item["revenue_cents"], item["customer_id"]))
    top_customers = customers[:3]

    total_row = cur.execute(
        """
        SELECT COUNT(*) AS total_orders,
               COALESCE(SUM(CASE WHEN status = 'refunded' THEN 1 ELSE 0 END), 0) AS refunded_orders
        FROM orders
        """
    ).fetchone()
    total_orders = int(total_row[0] or 0)
    refunded_orders = int(total_row[1] or 0)
    rate = round(refunded_orders / total_orders, 4) if total_orders else 0.0

    return {
        "category_totals": category_totals,
        "monthly_revenue": monthly_revenue,
        "top_customers": top_customers,
        "refund_rate": {
            "refunded_orders": refunded_orders,
            "total_orders": total_orders,
            "rate": float(rate),
        },
    }
