ALTER TABLE cod_orders ADD COLUMN cost_amount integer CHECK (cost_amount >= 0);
ALTER TABLE custom_orders ADD COLUMN cost_amount integer CHECK (cost_amount >= 0);

CREATE TABLE studio_expenses (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title text NOT NULL,
    category text NOT NULL,
    amount integer NOT NULL CHECK (amount > 0),
    spent_on date NOT NULL,
    paid boolean NOT NULL DEFAULT true,
    voided boolean NOT NULL DEFAULT false
);

-- Match the existing dashboard's cohort: order date or original request date in Vietnam.
CREATE VIEW studio_orders AS
SELECT code AS id, account_id, (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day,
       status, paid_amount, cost_amount, payment_method AS method
FROM cod_orders
UNION ALL
SELECT o.request_id::text, r.account_id, (r.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
       o.status, o.paid_amount, o.cost_amount, 'custom'
FROM custom_orders o JOIN custom_requests r ON r.id=o.request_id;

CREATE VIEW studio_days AS
WITH daily AS (
    SELECT day, sum(paid_amount) AS revenue, sum(cost_amount) AS cost,
           count(*) FILTER(WHERE cost_amount IS NULL) AS missing,
           count(*) AS completed
    FROM studio_orders WHERE status='completed' GROUP BY day
), expenses AS (
    SELECT spent_on AS day, sum(amount) AS expense
    FROM studio_expenses WHERE paid AND NOT voided GROUP BY spent_on
)
SELECT day, coalesce(revenue,0) AS revenue, coalesce(cost,0) AS cost,
       coalesce(expense,0) AS expense, coalesce(missing,0) AS missing,
       coalesce(completed,0) AS completed
FROM daily FULL JOIN expenses USING(day);
