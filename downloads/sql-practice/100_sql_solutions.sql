-- 100 SQL practice solutions | Motilal Jangid
-- SQLite 3.25+ (tested with SQLite 3.55.0).
-- Open sql_practice.sqlite or run setup_sqlite.sql in an empty database.

-- Q001 | Beginner | SELECT
-- List every customer ID, name and city, sorted by ID.
SELECT customer_id, name, city FROM customers ORDER BY customer_id;
-- Expected output: 64 rows. Select only the columns you need and use ORDER BY for a stable display.

-- Q002 | Beginner | SELECT
-- Show product names, categories and list prices.
SELECT name, category, list_price FROM products ORDER BY category, name;
-- Expected output: 24 rows. Projection produces a smaller, easier-to-read result.

-- Q003 | Beginner | DISTINCT
-- List the unique cities where customers live.
SELECT DISTINCT city FROM customers ORDER BY city;
-- Expected output: 8 rows. DISTINCT removes duplicate values in the selected column.

-- Q004 | Beginner | WHERE
-- Find customers from Ahmedabad.
SELECT customer_id, name, city FROM customers WHERE city = 'Ahmedabad' ORDER BY customer_id;
-- Expected output: 8 rows. The equality filter keeps only matching cities.

-- Q005 | Beginner | WHERE
-- Find products priced at 1,000 or more.
SELECT product_id, name, list_price FROM products WHERE list_price >= 1000 ORDER BY list_price DESC, product_id;
-- Expected output: 10 rows. The inclusive comparison includes products priced exactly 1,000.

-- Q006 | Beginner | BETWEEN
-- List orders placed in March 2025.
SELECT order_id, order_date, status FROM orders WHERE order_date >= '2025-03-01' AND order_date < '2025-04-01' ORDER BY order_date, order_id;
-- Expected output: 50 rows. A half-open date range is reliable for date and timestamp filtering.

-- Q007 | Beginner | IN
-- Show products belonging to Electronics or Home.
SELECT product_id, name, category FROM products WHERE category IN ('Electronics', 'Home') ORDER BY category, product_id;
-- Expected output: 12 rows. IN replaces a series of equality checks.

-- Q008 | Beginner | AND
-- Find completed orders in April 2025.
SELECT order_id, customer_id, order_date FROM orders WHERE status = 'Completed' AND order_date >= '2025-04-01' AND order_date < '2025-05-01' ORDER BY order_date, order_id;
-- Expected output: 26 rows. AND requires all conditions to be true.

-- Q009 | Beginner | OR
-- Find customers in Surat or Jaipur.
SELECT customer_id, name, city FROM customers WHERE city = 'Surat' OR city = 'Jaipur' ORDER BY city, customer_id;
-- Expected output: 16 rows. OR accepts either condition.

-- Q010 | Beginner | LIKE
-- Find products whose names contain the word Cable.
SELECT product_id, name FROM products WHERE name LIKE '%Cable%' ORDER BY product_id;
-- Expected output: 2 rows. Percent signs match any text before or after Cable.

-- Q011 | Beginner | NULL
-- List customers with a missing email address.
SELECT customer_id, name FROM customers WHERE email IS NULL ORDER BY customer_id;
-- Expected output: 9 rows. NULL is tested using IS NULL, not equals.

-- Q012 | Beginner | COALESCE
-- Show all customers with 'Not provided' for missing emails.
SELECT customer_id, name, COALESCE(email, 'Not provided') AS email_display FROM customers ORDER BY customer_id;
-- Expected output: 64 rows. COALESCE returns the first non-null value.

-- Q013 | Beginner | ORDER BY
-- Show the five most expensive products.
SELECT product_id, name, list_price FROM products ORDER BY list_price DESC, product_id LIMIT 5;
-- Expected output: 5 rows. Sort before taking a limit; use an ID to break ties.

-- Q014 | Beginner | ORDER BY
-- Show the ten newest orders.
SELECT order_id, order_date, status FROM orders ORDER BY order_date DESC, order_id DESC LIMIT 10;
-- Expected output: 10 rows. Descending dates return the most recent records first.

-- Q015 | Beginner | CALCULATED COLUMN
-- Calculate gross line amount for every order item.
SELECT item_id, order_id, quantity, unit_price, ROUND(quantity * unit_price, 2) AS line_amount FROM order_items ORDER BY item_id;
-- Expected output: 753 rows. Multiply the quantity by the sold unit price, not the catalog price.

-- Q016 | Beginner | COUNT
-- Count the total number of orders.
SELECT COUNT(*) AS total_orders FROM orders;
-- Expected output: 1 rows. COUNT(*) counts all rows regardless of null columns.

-- Q017 | Beginner | COUNT DISTINCT
-- Count how many distinct customers have placed an order.
SELECT COUNT(DISTINCT customer_id) AS ordering_customers FROM orders;
-- Expected output: 1 rows. Count only distinct customer IDs.

-- Q018 | Beginner | COUNT NULL
-- Count customers who have supplied an email address.
SELECT COUNT(email) AS customers_with_email FROM customers;
-- Expected output: 1 rows. COUNT(column) ignores NULL values.

-- Q019 | Beginner | SUM
-- Calculate the total quantity across all order lines, regardless of status.
SELECT SUM(quantity) AS total_units FROM order_items;
-- Expected output: 1 rows. The total includes all lines because there is no status filter.

-- Q020 | Beginner | AVG
-- Calculate the average product list price.
SELECT ROUND(AVG(list_price), 2) AS avg_list_price FROM products;
-- Expected output: 1 rows. ROUND changes the display precision after the aggregate.

-- Q021 | Beginner | MIN MAX
-- Find the cheapest and most expensive list prices.
SELECT MIN(list_price) AS min_price, MAX(list_price) AS max_price FROM products;
-- Expected output: 1 rows. MIN and MAX return the extremes.

-- Q022 | Beginner | GROUP BY
-- Count customers by city.
SELECT city, COUNT(*) AS customers FROM customers GROUP BY city ORDER BY customers DESC, city;
-- Expected output: 8 rows. Group rows by city before counting.

-- Q023 | Beginner | GROUP BY
-- Count orders by status.
SELECT status, COUNT(*) AS orders FROM orders GROUP BY status ORDER BY orders DESC, status;
-- Expected output: 3 rows. Each status produces one group.

-- Q024 | Beginner | GROUP BY
-- Count products in each category.
SELECT category, COUNT(*) AS products FROM products GROUP BY category ORDER BY category;
-- Expected output: 4 rows. Group by category to summarize the catalog.

-- Q025 | Beginner | GROUP BY
-- Find the average list price per category.
SELECT category, ROUND(AVG(list_price), 2) AS avg_price FROM products GROUP BY category ORDER BY avg_price DESC, category;
-- Expected output: 4 rows. AVG is calculated separately for each category.

-- Q026 | Beginner | HAVING
-- Show cities with at least 8 customers.
SELECT city, COUNT(*) AS customers FROM customers GROUP BY city HAVING COUNT(*) >= 8 ORDER BY customers DESC, city;
-- Expected output: 8 rows. HAVING filters aggregate groups.

-- Q027 | Beginner | HAVING
-- Find categories with an average list price above 500.
SELECT category, ROUND(AVG(list_price), 2) AS avg_price FROM products GROUP BY category HAVING AVG(list_price) > 500 ORDER BY avg_price DESC, category;
-- Expected output: 4 rows. Apply HAVING to the unrounded average.

-- Q028 | Beginner | CASE
-- Classify products as Budget (<500), Mid-range (500–1499.99) or Premium (1500+).
SELECT product_id, name, list_price, CASE WHEN list_price < 500 THEN 'Budget' WHEN list_price < 1500 THEN 'Mid-range' ELSE 'Premium' END AS price_band FROM products ORDER BY product_id;
-- Expected output: 24 rows. CASE checks conditions in order and assigns a band.

-- Q029 | Beginner | DATES
-- Extract the year-month of each order.
SELECT order_id, order_date, strftime('%Y-%m', order_date) AS order_month FROM orders ORDER BY order_id;
-- Expected output: 300 rows. SQLite strftime formats an ISO date as year-month.

-- Q030 | Beginner | DATES
-- Count orders by calendar month.
SELECT strftime('%Y-%m', order_date) AS month, COUNT(*) AS orders FROM orders GROUP BY month ORDER BY month;
-- Expected output: 6 rows. Group on a stable YYYY-MM date key.

-- Q031 | Beginner | TEXT
-- Display each customer name in uppercase.
SELECT customer_id, UPPER(name) AS uppercase_name FROM customers ORDER BY customer_id;
-- Expected output: 64 rows. UPPER standardizes the case of text for display.

-- Q032 | Beginner | TEXT
-- Find the length of every product name.
SELECT product_id, name, LENGTH(name) AS name_length FROM products ORDER BY name_length DESC, product_id;
-- Expected output: 24 rows. LENGTH counts characters in a text string.

-- Q033 | Beginner | NULL
-- Show payments with no payment date.
SELECT payment_id, order_id, status FROM payments WHERE payment_date IS NULL ORDER BY payment_id;
-- Expected output: 95 rows. Missing dates identify records that have no recorded payment date.

-- Q034 | Beginner | FILTER
-- List returned items where the reason is Damaged.
SELECT return_id, item_id, quantity, reason FROM returns WHERE reason = 'Damaged' ORDER BY return_id;
-- Expected output: 14 rows. Filter the returns table by its reason field.

-- Q035 | Beginner | CASE
-- Calculate a count of completed, cancelled and pending orders in one row.
SELECT SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed, SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled, SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending FROM orders;
-- Expected output: 1 rows. Conditional sums act like counts for specific conditions.

-- Q036 | Intermediate | INNER JOIN
-- List each order with its customer name and city.
SELECT o.order_id, o.order_date, c.name, c.city, o.status FROM orders o JOIN customers c ON c.customer_id = o.customer_id ORDER BY o.order_id;
-- Expected output: 300 rows. Join the customer key to the order foreign key.

-- Q037 | Intermediate | INNER JOIN
-- Show each order line with the corresponding product name and quantity.
SELECT i.item_id, i.order_id, p.name, i.quantity FROM order_items i JOIN products p ON p.product_id = i.product_id ORDER BY i.item_id;
-- Expected output: 753 rows. Join product attributes onto the line-item grain.

-- Q038 | Intermediate | LEFT JOIN
-- List all customers and their order counts, including customers with no orders.
SELECT c.customer_id, c.name, COUNT(o.order_id) AS orders FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id GROUP BY c.customer_id, c.name ORDER BY orders DESC, c.customer_id;
-- Expected output: 64 rows. COUNT(o.order_id) avoids counting unmatched LEFT JOIN rows.

-- Q039 | Intermediate | ANTI JOIN
-- Find customers who have never ordered.
SELECT c.customer_id, c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id WHERE o.order_id IS NULL ORDER BY c.customer_id;
-- Expected output: 7 rows. A missing right-hand key identifies an anti-join match.

-- Q040 | Intermediate | EXISTS
-- List customers with at least one completed order.
SELECT c.customer_id, c.name FROM customers c WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id AND o.status = 'Completed') ORDER BY c.customer_id;
-- Expected output: 57 rows. EXISTS tests whether a qualifying row is present.

-- Q041 | Intermediate | JOIN + SUM
-- Compute gross sales for completed orders only.
SELECT ROUND(SUM(i.quantity * i.unit_price), 2) AS gross_sales FROM orders o JOIN order_items i ON i.order_id = o.order_id WHERE o.status = 'Completed';
-- Expected output: 1 rows. Join and filter the order status before summing line revenue.

-- Q042 | Intermediate | JOIN + GROUP BY
-- Calculate gross sales by completed order.
SELECT o.order_id, ROUND(SUM(i.quantity * i.unit_price), 2) AS gross_sales FROM orders o JOIN order_items i ON i.order_id = o.order_id WHERE o.status = 'Completed' GROUP BY o.order_id ORDER BY gross_sales DESC, o.order_id;
-- Expected output: 241 rows. Aggregate line amounts at the order grain.

-- Q043 | Intermediate | JOIN + GROUP BY
-- Calculate completed gross sales by customer city.
SELECT c.city, ROUND(SUM(i.quantity * i.unit_price), 2) AS gross_sales FROM customers c JOIN orders o ON o.customer_id = c.customer_id JOIN order_items i ON i.order_id = o.order_id WHERE o.status = 'Completed' GROUP BY c.city ORDER BY gross_sales DESC, c.city;
-- Expected output: 8 rows. Each line contributes once when grouping through its order and customer.

-- Q044 | Intermediate | JOIN + GROUP BY
-- Calculate completed gross sales by product category.
SELECT p.category, ROUND(SUM(i.quantity * i.unit_price), 2) AS gross_sales FROM products p JOIN order_items i ON i.product_id = p.product_id JOIN orders o ON o.order_id = i.order_id WHERE o.status = 'Completed' GROUP BY p.category ORDER BY gross_sales DESC, p.category;
-- Expected output: 4 rows. Aggregate the completed order lines by category.

-- Q045 | Intermediate | TOP N
-- Find the top five products by completed units sold.
SELECT p.product_id, p.name, SUM(i.quantity) AS units FROM products p JOIN order_items i ON i.product_id=p.product_id JOIN orders o ON o.order_id=i.order_id WHERE o.status='Completed' GROUP BY p.product_id,p.name ORDER BY units DESC,p.product_id LIMIT 5;
-- Expected output: 5 rows. Rank products by summed quantities, not by line count.

-- Q046 | Intermediate | TOP N
-- Find the top five customers by completed gross sales.
SELECT c.customer_id,c.name,ROUND(SUM(i.quantity*i.unit_price),2) AS gross_sales FROM customers c JOIN orders o ON o.customer_id=c.customer_id JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY c.customer_id,c.name ORDER BY gross_sales DESC,c.customer_id LIMIT 5;
-- Expected output: 5 rows. Customer spending is calculated from completed order lines.

-- Q047 | Intermediate | MONTHLY SALES
-- Report completed gross sales and completed order counts by month.
SELECT strftime('%Y-%m',o.order_date) AS month,ROUND(SUM(i.quantity*i.unit_price),2) AS gross_sales,COUNT(DISTINCT o.order_id) AS orders FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY month ORDER BY month;
-- Expected output: 6 rows. Distinct order counts avoid inflation from multiple line items.

-- Q048 | Intermediate | RATIO
-- Calculate completed average order value.
SELECT ROUND(SUM(i.quantity*i.unit_price)*1.0/NULLIF(COUNT(DISTINCT o.order_id),0),2) AS avg_order_value FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed';
-- Expected output: 1 rows. Divide gross sales by the number of distinct completed orders.

-- Q049 | Intermediate | CONDITIONAL AGG
-- Calculate completion rate percent by city, including all customers' orders.
SELECT c.city,COUNT(*) AS total_orders,ROUND(100.0*SUM(CASE WHEN o.status='Completed' THEN 1 ELSE 0 END)/COUNT(*),2) AS completion_pct FROM orders o JOIN customers c ON c.customer_id=o.customer_id GROUP BY c.city ORDER BY completion_pct DESC,c.city;
-- Expected output: 8 rows. Use the full order count as the denominator.

-- Q050 | Intermediate | SUBQUERY
-- Find products with list price greater than the overall average.
SELECT product_id,name,list_price FROM products WHERE list_price>(SELECT AVG(list_price) FROM products) ORDER BY list_price DESC,product_id;
-- Expected output: 7 rows. The scalar subquery computes the comparison benchmark once.

-- Q051 | Intermediate | CORRELATED SUBQUERY
-- Find products priced above their own category average.
SELECT p.product_id,p.name,p.category,p.list_price FROM products p WHERE p.list_price>(SELECT AVG(p2.list_price) FROM products p2 WHERE p2.category=p.category) ORDER BY p.category,p.list_price DESC,p.product_id;
-- Expected output: 7 rows. The correlated subquery compares each product within its category.

-- Q052 | Intermediate | NOT EXISTS
-- Find products with no completed order lines.
SELECT p.product_id,p.name FROM products p WHERE NOT EXISTS (SELECT 1 FROM order_items i JOIN orders o ON o.order_id=i.order_id WHERE i.product_id=p.product_id AND o.status='Completed') ORDER BY p.product_id;
-- Expected output: 1 rows. NOT EXISTS avoids the null-related pitfalls of NOT IN.

-- Q053 | Intermediate | LEFT JOIN FILTER
-- Count completed orders per customer, preserving customers with zero completed orders.
SELECT c.customer_id,c.name,COUNT(o.order_id) AS completed_orders FROM customers c LEFT JOIN orders o ON o.customer_id=c.customer_id AND o.status='Completed' GROUP BY c.customer_id,c.name ORDER BY completed_orders DESC,c.customer_id;
-- Expected output: 64 rows. Place the right-hand status filter in ON to retain unmatched customers.

-- Q054 | Intermediate | SELF JOIN
-- List employees alongside their managers, including employees with no manager.
SELECT e.employee_id,e.name AS employee,COALESCE(m.name,'No manager') AS manager FROM employees e LEFT JOIN employees m ON m.employee_id=e.manager_id ORDER BY e.employee_id;
-- Expected output: 14 rows. A self-join links the same table at different roles.

-- Q055 | Intermediate | GROUP BY
-- Calculate average salary by employee department.
SELECT department,ROUND(AVG(salary),2) AS avg_salary FROM employees GROUP BY department ORDER BY avg_salary DESC,department;
-- Expected output: 4 rows. Average salary at department grain.

-- Q056 | Intermediate | SUBQUERY
-- Find employees earning more than their department average.
SELECT e.employee_id,e.name,e.department,e.salary FROM employees e WHERE e.salary>(SELECT AVG(salary) FROM employees d WHERE d.department=e.department) ORDER BY e.department,e.salary DESC,e.employee_id;
-- Expected output: 6 rows. Compare salary with the matching department average.

-- Q057 | Intermediate | HAVING
-- Identify customers with at least three completed orders.
SELECT c.customer_id,c.name,COUNT(*) AS completed_orders FROM orders o JOIN customers c ON c.customer_id=o.customer_id WHERE o.status='Completed' GROUP BY c.customer_id,c.name HAVING COUNT(*)>=3 ORDER BY completed_orders DESC,c.customer_id;
-- Expected output: 44 rows. Filter completed orders first, then apply a group threshold.

-- Q058 | Intermediate | PAYMENTS
-- Calculate total captured payment amount by payment method.
SELECT method,ROUND(SUM(amount),2) AS captured_amount FROM payments WHERE status='Captured' GROUP BY method ORDER BY captured_amount DESC,method;
-- Expected output: 4 rows. Only successful captures contribute to collected amount.

-- Q059 | Intermediate | PAYMENTS
-- List completed orders without a captured payment.
SELECT o.order_id,o.customer_id FROM orders o WHERE o.status='Completed' AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id=o.order_id AND p.status='Captured') ORDER BY o.order_id;
-- Expected output: 9 rows. An order can be complete while a captured payment is missing.

-- Q060 | Intermediate | DATA QUALITY
-- Find orders with multiple payment attempts.
SELECT order_id,COUNT(*) AS payment_attempts FROM payments GROUP BY order_id HAVING COUNT(*)>1 ORDER BY payment_attempts DESC,order_id;
-- Expected output: 27 rows. A count above one identifies multiple attempts, not necessarily duplicate money.

-- Q061 | Intermediate | RETURNS
-- Calculate returned units by reason.
SELECT reason,SUM(quantity) AS returned_units FROM returns GROUP BY reason ORDER BY returned_units DESC,reason;
-- Expected output: 3 rows. Summing return quantity measures units rather than return events.

-- Q062 | Intermediate | RETURNS
-- Calculate returned value for completed orders.
SELECT ROUND(SUM(r.quantity*i.unit_price),2) AS returned_value FROM returns r JOIN order_items i ON i.item_id=r.item_id JOIN orders o ON o.order_id=i.order_id WHERE o.status='Completed';
-- Expected output: 1 rows. Use the original sold unit price for the returned quantity.

-- Q063 | Intermediate | CTE
-- Calculate completed gross sales, returned value and net sales.
WITH gross AS (SELECT SUM(i.quantity*i.unit_price) AS amount FROM order_items i JOIN orders o ON o.order_id=i.order_id WHERE o.status='Completed'), refunded AS (SELECT SUM(r.quantity*i.unit_price) AS amount FROM returns r JOIN order_items i ON i.item_id=r.item_id JOIN orders o ON o.order_id=i.order_id WHERE o.status='Completed') SELECT ROUND(g.amount,2) AS gross_sales,ROUND(COALESCE(r.amount,0),2) AS returned_value,ROUND(g.amount-COALESCE(r.amount,0),2) AS net_sales FROM gross g CROSS JOIN refunded r;
-- Expected output: 1 rows. Aggregate sales and returns independently so joined return events cannot inflate gross sales.

-- Q064 | Intermediate | CTE
-- Find completed orders whose total is at least 5,000.
WITH totals AS (SELECT o.order_id,SUM(i.quantity*i.unit_price) AS amount FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY o.order_id) SELECT order_id,ROUND(amount,2) AS amount FROM totals WHERE amount>=5000 ORDER BY amount DESC,order_id;
-- Expected output: 142 rows. A CTE makes a reusable order-level aggregate.

-- Q065 | Intermediate | DATE DIFF
-- Calculate the average days between order date and captured payment date.
SELECT ROUND(AVG(julianday(p.payment_date)-julianday(o.order_date)),2) AS avg_payment_days FROM payments p JOIN orders o ON o.order_id=p.order_id WHERE p.status='Captured' AND p.payment_date IS NOT NULL;
-- Expected output: 1 rows. SQLite julianday subtraction measures elapsed days per capture.

-- Q066 | Intermediate | FIRST LAST
-- Find each ordering customer's first and last order dates.
SELECT customer_id,MIN(order_date) AS first_order,MAX(order_date) AS last_order FROM orders GROUP BY customer_id ORDER BY customer_id;
-- Expected output: 57 rows. MIN and MAX on ISO dates give first and last dates.

-- Q067 | Intermediate | SET OPERATIONS
-- List cities where either customers or employee offices are located.
SELECT city FROM customers UNION SELECT office_city AS city FROM employees ORDER BY city;
-- Expected output: 9 rows. UNION removes duplicates across both sets.

-- Q068 | Intermediate | INTERSECT
-- List cities found in both the customer and employee tables.
SELECT city FROM customers INTERSECT SELECT office_city FROM employees ORDER BY city;
-- Expected output: 5 rows. INTERSECT returns values shared by both queries.

-- Q069 | Intermediate | EXCEPT
-- List customer cities that do not have an employee office.
SELECT city FROM customers EXCEPT SELECT office_city FROM employees ORDER BY city;
-- Expected output: 3 rows. EXCEPT returns values from the first set absent from the second.

-- Q070 | Intermediate | DATA QUALITY
-- Find order lines where the sold unit price differs from the product list price.
SELECT i.item_id,p.name,i.unit_price,p.list_price FROM order_items i JOIN products p ON p.product_id=i.product_id WHERE ABS(i.unit_price-p.list_price)>0.005 ORDER BY i.item_id;
-- Expected output: 310 rows. A small tolerance handles floating-point comparison.

-- Q071 | Advanced | ROW_NUMBER
-- Return the most recent order per ordering customer, breaking date ties by order ID.
WITH ranked AS (SELECT o.*,ROW_NUMBER() OVER(PARTITION BY customer_id ORDER BY order_date DESC,order_id DESC) AS rn FROM orders o) SELECT customer_id,order_id,order_date,status FROM ranked WHERE rn=1 ORDER BY customer_id;
-- Expected output: 57 rows. ROW_NUMBER assigns an unambiguous sequence within each customer.

-- Q072 | Advanced | RANK
-- Rank employees by salary within each department, allowing gaps for ties.
SELECT employee_id,name,department,salary,RANK() OVER(PARTITION BY department ORDER BY salary DESC) AS salary_rank FROM employees ORDER BY department,salary_rank,employee_id;
-- Expected output: 14 rows. RANK gives tied salaries equal rank and may skip the next rank.

-- Q073 | Advanced | DENSE_RANK
-- Find the second-highest distinct salary in each department, including ties.
WITH ranked AS (SELECT e.*,DENSE_RANK() OVER(PARTITION BY department ORDER BY salary DESC) AS dr FROM employees e) SELECT department,employee_id,name,salary FROM ranked WHERE dr=2 ORDER BY department,employee_id;
-- Expected output: 4 rows. DENSE_RANK identifies the second distinct salary rather than the second row.

-- Q074 | Advanced | TOP N PER GROUP
-- Return up to three highest-priced products from each category.
WITH ranked AS (SELECT p.*,ROW_NUMBER() OVER(PARTITION BY category ORDER BY list_price DESC,product_id) AS rn FROM products p) SELECT category,product_id,name,list_price,rn FROM ranked WHERE rn<=3 ORDER BY category,rn;
-- Expected output: 12 rows. Rank inside each category and filter after computing the window.

-- Q075 | Advanced | RUNNING TOTAL
-- Show completed daily gross sales with cumulative gross sales.
WITH daily AS (SELECT o.order_date AS day,SUM(i.quantity*i.unit_price) AS sales FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY o.order_date) SELECT day,ROUND(sales,2) AS sales,ROUND(SUM(sales) OVER(ORDER BY day ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW),2) AS running_sales FROM daily ORDER BY day;
-- Expected output: 137 rows. Aggregate daily first, then use a cumulative window.

-- Q076 | Advanced | LAG
-- Calculate month-over-month completed gross sales growth percent.
WITH m AS (SELECT strftime('%Y-%m',o.order_date) AS month,SUM(i.quantity*i.unit_price) AS sales FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY month), p AS (SELECT *,LAG(sales) OVER(ORDER BY month) AS previous_sales FROM m) SELECT month,ROUND(sales,2) AS sales,ROUND(previous_sales,2) AS previous_sales,ROUND(100.0*(sales-previous_sales)/NULLIF(previous_sales,0),2) AS growth_pct FROM p ORDER BY month;
-- Expected output: 6 rows. LAG retrieves the preceding observed month; the first growth is NULL.

-- Q077 | Advanced | LEAD
-- Show each order and the customer's next order date.
SELECT customer_id,order_id,order_date,LEAD(order_date) OVER(PARTITION BY customer_id ORDER BY order_date,order_id) AS next_order_date FROM orders ORDER BY customer_id,order_date,order_id;
-- Expected output: 300 rows. LEAD looks forward within a customer sequence.

-- Q078 | Advanced | MOVING AVG
-- Compute a trailing three-month average of completed gross sales by observed month.
WITH m AS (SELECT strftime('%Y-%m',o.order_date) AS month,SUM(i.quantity*i.unit_price) AS sales FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY month) SELECT month,ROUND(sales,2) AS sales,ROUND(AVG(sales) OVER(ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW),2) AS trailing_avg FROM m ORDER BY month;
-- Expected output: 6 rows. ROWS includes the current and previous two available months.

-- Q079 | Advanced | PERCENT OF TOTAL
-- Show each category's share of completed gross sales.
WITH c AS (SELECT p.category,SUM(i.quantity*i.unit_price) AS sales FROM products p JOIN order_items i ON i.product_id=p.product_id JOIN orders o ON o.order_id=i.order_id WHERE o.status='Completed' GROUP BY p.category) SELECT category,ROUND(sales,2) AS sales,ROUND(100.0*sales/NULLIF(SUM(sales) OVER(),0),2) AS share_pct FROM c ORDER BY sales DESC,category;
-- Expected output: 4 rows. A window total preserves category rows while providing a common denominator.

-- Q080 | Advanced | NTILE
-- Divide ordering customers into four spending bands based on completed gross sales.
WITH c AS (SELECT o.customer_id,SUM(i.quantity*i.unit_price) AS spending FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY o.customer_id) SELECT customer_id,ROUND(spending,2) AS spending,NTILE(4) OVER(ORDER BY spending DESC,customer_id) AS spending_quartile FROM c ORDER BY spending_quartile,spending DESC,customer_id;
-- Expected output: 57 rows. NTILE distributes rows as evenly as possible; quartile 1 contains the highest spenders.

-- Q081 | Advanced | MEDIAN
-- Find the median completed order value.
WITH t AS (SELECT o.order_id,SUM(i.quantity*i.unit_price) AS amount FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY o.order_id), r AS (SELECT amount,ROW_NUMBER() OVER(ORDER BY amount,order_id) AS rn,COUNT(*) OVER() AS n FROM t) SELECT ROUND(AVG(amount),2) AS median_order_value FROM r WHERE rn IN ((n+1)/2,(n+2)/2);
-- Expected output: 1 rows. The two middle positions coincide for odd counts and are averaged for even counts.

-- Q082 | Advanced | PARETO
-- Calculate cumulative share of completed gross sales by product, largest contributors first.
WITH p AS (SELECT i.product_id,SUM(i.quantity*i.unit_price) AS sales FROM order_items i JOIN orders o ON o.order_id=i.order_id WHERE o.status='Completed' GROUP BY i.product_id) SELECT p.product_id,pr.name,ROUND(p.sales,2) AS sales,ROUND(100.0*SUM(p.sales) OVER(ORDER BY p.sales DESC,p.product_id ROWS UNBOUNDED PRECEDING)/NULLIF(SUM(p.sales) OVER(),0),2) AS cumulative_pct FROM p JOIN products pr ON pr.product_id=p.product_id ORDER BY p.sales DESC,p.product_id;
-- Expected output: 23 rows. A cumulative share identifies how concentrated sales are among products.

-- Q083 | Advanced | RFM
-- Compute recency, frequency and monetary metrics for completed-order customers as of July 1, 2025.
WITH t AS (SELECT o.customer_id,o.order_id,o.order_date,SUM(i.quantity*i.unit_price) AS amount FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY o.customer_id,o.order_id,o.order_date) SELECT customer_id,CAST(julianday('2025-07-01')-julianday(MAX(order_date)) AS INTEGER) AS recency_days,COUNT(*) AS frequency,ROUND(SUM(amount),2) AS monetary FROM t GROUP BY customer_id ORDER BY monetary DESC,customer_id;
-- Expected output: 57 rows. An explicit snapshot date makes the RFM result reproducible.

-- Q084 | Advanced | REPEAT RATE
-- Find repeat purchase rate among customers with completed orders.
WITH c AS (SELECT customer_id,COUNT(*) AS n FROM orders WHERE status='Completed' GROUP BY customer_id) SELECT COUNT(*) AS purchasing_customers,SUM(CASE WHEN n>=2 THEN 1 ELSE 0 END) AS repeat_customers,ROUND(100.0*SUM(CASE WHEN n>=2 THEN 1 ELSE 0 END)/NULLIF(COUNT(*),0),2) AS repeat_pct FROM c;
-- Expected output: 1 rows. The denominator is only customers with at least one completed purchase.

-- Q085 | Advanced | COHORT
-- Group customers by first completed order month and count their cohort size.
WITH firsts AS (SELECT customer_id,MIN(order_date) AS first_order FROM orders WHERE status='Completed' GROUP BY customer_id) SELECT strftime('%Y-%m',first_order) AS cohort,COUNT(*) AS customers FROM firsts GROUP BY cohort ORDER BY cohort;
-- Expected output: 5 rows. The cohort is anchored to first completed purchase, not registration.

-- Q086 | Advanced | RETENTION
-- For each first-purchase cohort, calculate month-one retention as a percentage of cohort size.
WITH f AS (SELECT customer_id,MIN(order_date) AS first_date FROM orders WHERE status='Completed' GROUP BY customer_id), c AS (SELECT customer_id,strftime('%Y-%m',first_date) AS cohort,date(first_date,'start of month','+1 month') AS month1 FROM f), a AS (SELECT c.*,CASE WHEN EXISTS (SELECT 1 FROM orders o WHERE o.customer_id=c.customer_id AND o.status='Completed' AND o.order_date>=c.month1 AND o.order_date<date(c.month1,'+1 month')) THEN 1 ELSE 0 END AS retained FROM c WHERE c.month1<'2025-07-01') SELECT cohort,COUNT(*) AS cohort_size,SUM(retained) AS returned_customers,ROUND(100.0*SUM(retained)/COUNT(*),2) AS retention_pct FROM a GROUP BY cohort ORDER BY cohort;
-- Expected output: 5 rows. Exclude cohorts whose next month is not observed in the dataset.

-- Q087 | Advanced | RECURSIVE CTE
-- Generate all days from Jan 1 to Jun 30, 2025 and report completed order counts, including zero days.
WITH RECURSIVE dates(day) AS (SELECT '2025-01-01' UNION ALL SELECT date(day,'+1 day') FROM dates WHERE day<'2025-06-30'), totals AS (SELECT order_date,COUNT(*) AS n FROM orders WHERE status='Completed' GROUP BY order_date) SELECT d.day,COALESCE(t.n,0) AS completed_orders FROM dates d LEFT JOIN totals t ON t.order_date=d.day ORDER BY d.day;
-- Expected output: 181 rows. A date spine retains days even when the fact table has no matching records.

-- Q088 | Advanced | ROLLING WINDOW
-- Calculate a true seven-calendar-day rolling completed order count.
WITH RECURSIVE dates(day) AS (SELECT '2025-01-01' UNION ALL SELECT date(day,'+1 day') FROM dates WHERE day<'2025-06-30'), t AS (SELECT order_date,COUNT(*) AS n FROM orders WHERE status='Completed' GROUP BY order_date), dense AS (SELECT d.day,COALESCE(t.n,0) AS n FROM dates d LEFT JOIN t ON t.order_date=d.day) SELECT day,n AS completed_orders,SUM(n) OVER(ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS rolling_7_days FROM dense ORDER BY day;
-- Expected output: 181 rows. Zero-fill the calendar so a seven-row window means seven calendar days.

-- Q089 | Advanced | GAPS & ISLANDS
-- Identify runs of consecutive calendar days with at least one completed order.
WITH d AS (SELECT DISTINCT order_date AS day FROM orders WHERE status='Completed'), g AS (SELECT day,date(day,'-' || ROW_NUMBER() OVER(ORDER BY day) || ' days') AS island FROM d) SELECT MIN(day) AS start_day,MAX(day) AS end_day,COUNT(*) AS consecutive_days FROM g GROUP BY island ORDER BY start_day;
-- Expected output: 32 rows. Subtracting the row number from each date gives a constant key within each consecutive run.

-- Q090 | Advanced | RECONCILIATION
-- Compare completed order gross value and captured payments, showing only nonzero differences.
WITH t AS (SELECT o.order_id,SUM(i.quantity*i.unit_price) AS billed FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY o.order_id), p AS (SELECT order_id,SUM(amount) AS collected FROM payments WHERE status='Captured' GROUP BY order_id) SELECT t.order_id,ROUND(t.billed,2) AS billed,ROUND(COALESCE(p.collected,0),2) AS collected,ROUND(t.billed-COALESCE(p.collected,0),2) AS balance FROM t LEFT JOIN p ON p.order_id=t.order_id WHERE ABS(t.billed-COALESCE(p.collected,0))>0.005 ORDER BY ABS(balance) DESC,t.order_id;
-- Expected output: 26 rows. Aggregate each fact table independently at order grain to avoid many-to-many inflation.

-- Q091 | Advanced | DEDUPLICATION
-- Return the latest payment attempt per order, breaking date ties by payment ID.
WITH p AS (SELECT *,ROW_NUMBER() OVER(PARTITION BY order_id ORDER BY attempted_at DESC,payment_id DESC) AS rn FROM payments) SELECT order_id,payment_id,attempted_at,status,amount FROM p WHERE rn=1 ORDER BY order_id;
-- Expected output: 300 rows. Payment ID breaks timestamp ties deterministically; latest attempt is not necessarily a capture.

-- Q092 | Advanced | RETURN RATE
-- Compute product return rate by quantity for completed orders.
WITH sold AS (SELECT i.product_id,SUM(i.quantity) AS sold_units FROM order_items i JOIN orders o ON o.order_id=i.order_id WHERE o.status='Completed' GROUP BY i.product_id), ret AS (SELECT i.product_id,SUM(r.quantity) AS returned_units FROM returns r JOIN order_items i ON i.item_id=r.item_id JOIN orders o ON o.order_id=i.order_id WHERE o.status='Completed' GROUP BY i.product_id) SELECT p.name,s.sold_units,COALESCE(r.returned_units,0) AS returned_units,ROUND(100.0*COALESCE(r.returned_units,0)/NULLIF(s.sold_units,0),2) AS return_pct FROM sold s JOIN products p ON p.product_id=s.product_id LEFT JOIN ret r ON r.product_id=s.product_id ORDER BY return_pct DESC,p.product_id;
-- Expected output: 23 rows. Compute returned and sold quantities independently, then divide.

-- Q093 | Advanced | NET SALES
-- Calculate monthly gross sales, return value and net sales attributed to original order month.
WITH s AS (SELECT strftime('%Y-%m',o.order_date) AS month,SUM(i.quantity*i.unit_price) AS gross FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY month), r AS (SELECT strftime('%Y-%m',o.order_date) AS month,SUM(ret.quantity*i.unit_price) AS returned FROM returns ret JOIN order_items i ON i.item_id=ret.item_id JOIN orders o ON o.order_id=i.order_id WHERE o.status='Completed' GROUP BY month) SELECT s.month,ROUND(s.gross,2) AS gross_sales,ROUND(COALESCE(r.returned,0),2) AS returned_value,ROUND(s.gross-COALESCE(r.returned,0),2) AS net_sales FROM s LEFT JOIN r ON r.month=s.month ORDER BY s.month;
-- Expected output: 6 rows. Attribute returns back to the original sale month rather than the return-event month.

-- Q094 | Advanced | CUSTOMER SEGMENTS
-- Segment customers with completed purchases by spending: High >= 20000, Medium >= 5000, otherwise Low; count each segment.
WITH c AS (SELECT o.customer_id,SUM(i.quantity*i.unit_price) AS spend FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY o.customer_id), b AS (SELECT CASE WHEN spend>=20000 THEN 'High' WHEN spend>=5000 THEN 'Medium' ELSE 'Low' END AS segment FROM c) SELECT segment,COUNT(*) AS customers FROM b GROUP BY segment ORDER BY customers DESC,segment;
-- Expected output: 2 rows. Aggregate per customer before segmenting to avoid counting order lines instead of people.

-- Q095 | Advanced | CROSS TAB
-- Create a city-level monthly completed-order count for Jan, Feb and Mar 2025 as columns.
SELECT c.city,SUM(CASE WHEN o.order_date>='2025-01-01' AND o.order_date<'2025-02-01' THEN 1 ELSE 0 END) AS jan,SUM(CASE WHEN o.order_date>='2025-02-01' AND o.order_date<'2025-03-01' THEN 1 ELSE 0 END) AS feb,SUM(CASE WHEN o.order_date>='2025-03-01' AND o.order_date<'2025-04-01' THEN 1 ELSE 0 END) AS mar FROM orders o JOIN customers c ON c.customer_id=o.customer_id WHERE o.status='Completed' AND o.order_date>='2025-01-01' AND o.order_date<'2025-04-01' GROUP BY c.city ORDER BY c.city;
-- Expected output: 8 rows. Conditional aggregation creates a pivot-style result in standard SQL.

-- Q096 | Advanced | HIERARCHY
-- Traverse the employee hierarchy from its root and show depth.
WITH RECURSIVE org(employee_id,name,manager_id,depth) AS (SELECT employee_id,name,manager_id,0 FROM employees WHERE manager_id IS NULL UNION ALL SELECT e.employee_id,e.name,e.manager_id,org.depth+1 FROM employees e JOIN org ON e.manager_id=org.employee_id) SELECT employee_id,name,manager_id,depth FROM org ORDER BY depth,employee_id;
-- Expected output: 14 rows. The recursive step follows manager-to-employee links in the acyclic synthetic hierarchy.

-- Q097 | Advanced | WINDOW BENCHMARK
-- Show each employee's salary and the difference from their department average.
SELECT employee_id,name,department,salary,ROUND(AVG(salary) OVER(PARTITION BY department),2) AS dept_avg,ROUND(salary-AVG(salary) OVER(PARTITION BY department),2) AS salary_difference FROM employees ORDER BY department,salary DESC,employee_id;
-- Expected output: 14 rows. Window AVG supplies the department benchmark without collapsing employee rows.

-- Q098 | Advanced | ANOMALY
-- Flag completed orders with gross value greater than twice their customer's average completed order value.
WITH t AS (SELECT o.customer_id,o.order_id,SUM(i.quantity*i.unit_price) AS amount FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY o.customer_id,o.order_id), b AS (SELECT *,AVG(amount) OVER(PARTITION BY customer_id) AS customer_avg FROM t) SELECT customer_id,order_id,ROUND(amount,2) AS amount,ROUND(customer_avg,2) AS customer_avg FROM b WHERE amount>2*customer_avg ORDER BY amount DESC,order_id;
-- Expected output: 32 rows. This is a simple investigation rule, not proof of fraud; average includes the candidate order.

-- Q099 | Advanced | DATA VALIDATION
-- Validate that returned quantity never exceeds the original item quantity; list violations.
SELECT i.item_id,i.quantity AS sold_qty,SUM(r.quantity) AS returned_qty FROM order_items i JOIN returns r ON r.item_id=i.item_id GROUP BY i.item_id,i.quantity HAVING SUM(r.quantity)>i.quantity ORDER BY i.item_id;
-- Expected output: 0 rows. A zero-row result is desirable; return quantities are compared at the item grain.

-- Q100 | Advanced | MULTI KPI
-- Build a monthly scorecard with completed orders, gross sales, captured payments on those orders and gross average order value.
WITH t AS (SELECT o.order_id,strftime('%Y-%m',o.order_date) AS month,SUM(i.quantity*i.unit_price) AS gross FROM orders o JOIN order_items i ON i.order_id=o.order_id WHERE o.status='Completed' GROUP BY o.order_id,month), p AS (SELECT order_id,SUM(amount) AS captured FROM payments WHERE status='Captured' GROUP BY order_id) SELECT t.month,COUNT(*) AS orders,ROUND(SUM(t.gross),2) AS gross_sales,ROUND(SUM(COALESCE(p.captured,0)),2) AS captured_payments,ROUND(AVG(t.gross),2) AS avg_order_value FROM t LEFT JOIN p ON p.order_id=t.order_id GROUP BY t.month ORDER BY t.month;
-- Expected output: 6 rows. Join two order-grain aggregates before rolling them up into the management scorecard.

