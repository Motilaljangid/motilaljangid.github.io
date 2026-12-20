-- SQLite practice queries for analytics_practice.sqlite. Synthetic data.
-- Sales by region
SELECT region, SUM(revenue) AS revenue, COUNT(*) AS orders FROM sales GROUP BY region ORDER BY revenue DESC;
-- Top product categories
SELECT p.category, SUM(s.revenue) AS revenue FROM sales s JOIN products p ON s.product_id=p.product_id GROUP BY p.category ORDER BY revenue DESC;
-- Occupancy by route
SELECT route, ROUND(100.0*SUM(booked_seats)/NULLIF(SUM(capacity),0),2) AS occupancy_pct FROM trips GROUP BY route;
-- Average resolved ticket time, by category
SELECT category, ROUND(AVG(resolution_minutes),1) AS avg_minutes FROM support WHERE status='Resolved' GROUP BY category;
-- Reorder candidates
SELECT sku, warehouse, on_hand, reorder_point FROM inventory WHERE on_hand<reorder_point;
-- Attendance ratio
SELECT department, 100.0*SUM(hours_worked)/NULLIF(SUM(scheduled_hours),0) AS attendance_pct FROM hr_attendance GROUP BY department;
-- Budget variance (positive = over budget)
SELECT month, department, SUM(actual_amount-budget_amount) AS variance FROM budget GROUP BY month,department ORDER BY month;
-- Top three orders within each region
WITH ranked AS (SELECT *, ROW_NUMBER() OVER(PARTITION BY region ORDER BY revenue DESC,order_id) AS rn FROM sales)
SELECT * FROM ranked WHERE rn<=3;
