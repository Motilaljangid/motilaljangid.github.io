-- SQL Server practice: original synthetic data. Run in a sandbox database.
CREATE TABLE #Sales (OrderID INT PRIMARY KEY, Region VARCHAR(20), Quantity INT, UnitPrice DECIMAL(10,2));
INSERT INTO #Sales VALUES (1,'West',5,120),(2,'North',20,15),(3,'West',10,15),(4,'South',8,120),(5,'North',7,80),(6,'South',25,15);
-- 1. Revenue per region
SELECT Region, SUM(Quantity * UnitPrice) AS Revenue FROM #Sales GROUP BY Region ORDER BY Revenue DESC;
-- 2. Rank orders by revenue within each region
SELECT *, DENSE_RANK() OVER(PARTITION BY Region ORDER BY Quantity*UnitPrice DESC) AS RevenueRank FROM #Sales;
-- 3. Above-average order revenue
SELECT * FROM #Sales WHERE Quantity*UnitPrice > (SELECT AVG(Quantity*UnitPrice) FROM #Sales);
DROP TABLE #Sales;
