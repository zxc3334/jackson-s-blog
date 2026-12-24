import sqlite3


def _fetch_rows(conn, sql):
    cursor = conn.cursor()
    row_factory_disabled = False
    try:
        try:
            cursor.row_factory = None
            row_factory_disabled = True
        except Exception:
            pass

        cursor.execute(sql)
        rows = cursor.fetchall()

        if row_factory_disabled:
            return [tuple(row) for row in rows]

        columns = [col[0] for col in (cursor.description or ())]
        result = []
        for row in rows:
            if isinstance(row, sqlite3.Row):
                result.append(tuple(row))
            elif isinstance(row, dict):
                result.append(tuple(row[col] for col in columns))
            elif isinstance(row, (tuple, list)):
                result.append(tuple(row))
            else:
                try:
                    result.append(tuple(row))
                except TypeError:
                    result.append(tuple(row[col] for col in columns))
        return result
    finally:
        cursor.close()


def build_report(conn):
    category_rows = _fetch_rows(
        conn,
        """
        SELECT
            p.category,
            COALESCE(SUM(oi.quantity * oi.unit_price_cents), 0) AS revenue_cents,
            COALESCE(SUM(oi.quantity), 0) AS units_sold
        FROM order_items AS oi
        JOIN orders AS o ON o.id = oi.order_id
        JOIN products AS p ON p.id = oi.product_id
        WHERE o.status = 'paid'
        GROUP BY p.category
        ORDER BY revenue_cents DESC, p.category ASC
        """,
    )

    category_totals = [
        {
            "category": str(row[0]),
            "revenue_cents": int(row[1]),
            "units_sold": int(row[2]),
        }
        for row in category_rows
    ]

    monthly_rows = _fetch_rows(
        conn,
        """
        SELECT
            substr(o.ordered_at, 1, 7) AS month,
            COALESCE(SUM(oi.quantity * oi.unit_price_cents), 0) AS revenue_cents,
            COUNT(DISTINCT o.id) AS order_count
        FROM orders AS o
        LEFT JOIN order_items AS oi ON oi.order_id = o.id
        WHERE o.status = 'paid'
        GROUP BY substr(o.ordered_at, 1, 7)
        ORDER BY month ASC
        """,
    )

    monthly_revenue = [
        {
            "month": str(row[0]),
            "revenue_cents": int(row[1]),
            "order_count": int(row[2]),
        }
        for row in monthly_rows
    ]

    top_customer_rows = _fetch_rows(
        conn,
        """
        SELECT
            c.id AS customer_id,
            c.name,
            c.country,
            COALESCE(SUM(oi.quantity * oi.unit_price_cents), 0) AS revenue_cents,
            COUNT(DISTINCT o.id) AS order_count
        FROM customers AS c
        JOIN orders AS o
            ON o.customer_id = c.id
           AND o.status = 'paid'
        LEFT JOIN order_items AS oi ON oi.order_id = o.id
        GROUP BY c.id, c.name, c.country
        ORDER BY revenue_cents DESC, c.id ASC
        LIMIT 3
        """,
    )

    top_customers = [
        {
            "customer_id": int(row[0]),
            "name": str(row[1]),
            "country": str(row[2]),
            "revenue_cents": int(row[3]),
            "order_count": int(row[4]),
        }
        for row in top_customer_rows
    ]

    refund_rows = _fetch_rows(
        conn,
        """
        SELECT
            COUNT(*) AS total_orders,
            COALESCE(SUM(CASE WHEN status = 'refunded' THEN 1 ELSE 0 END), 0) AS refunded_orders
        FROM orders
        """,
    )

    total_orders = int(refund_rows[0][0])
    refunded_orders = int(refund_rows[0][1])
    rate = round(refunded_orders / total_orders, 4) if total_orders else 0.0

    refund_rate = {
        "refunded_orders": refunded_orders,
        "total_orders": total_orders,
        "rate": float(rate),
    }

    return {
        "category_totals": category_totals,
        "monthly_revenue": monthly_revenue,
        "top_customers": top_customers,
        "refund_rate": refund_rate,
    }
