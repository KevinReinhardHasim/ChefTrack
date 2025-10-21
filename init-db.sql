-- Create tables
CREATE TABLE menu_items (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    image_path TEXT,
    stocks INTEGER DEFAULT 0,
    category VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_list (
    order_id SERIAL PRIMARY KEY,
    order_number INT NOT NULL,
    item_id INT REFERENCES menu_items(id),
    quantity INT NOT NULL,
    notes TEXT,
    status VARCHAR(20) DEFAULT 'pending', -- pending, cooking, done
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_history (
    history_id SERIAL PRIMARY KEY,
    order_id INT,
    item_id INT REFERENCES menu_items(id),
    quantity INT,
    total_price NUMERIC(10, 2),
    payment_method VARCHAR(20), -- cash, edc, qris
    pb1_tax NUMERIC(10,2),
    paid_amount NUMERIC(10,2),
    change_given NUMERIC(10,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
); 