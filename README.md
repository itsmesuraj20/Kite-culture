# Kite Culture E-commerce

Production-ready e-commerce website for selling Manjha and Kites.

## Tech Stack

- **Frontend**: HTML, CSS, Vanilla JavaScript
- **Backend**: Node.js + Express
- **Database**: PostgreSQL
- **Payment**: Razorpay
- **Messaging**: WhatsApp Business API

## Setup

### 1. Prerequisites

- Node.js >= 18
- PostgreSQL

### 2. Database Setup

```bash
createdb kite_culture
```

The app creates its tables and sample products the first time it starts.

### 3. Environment Variables

```bash
cp .env.example .env
# Edit .env with your credentials
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Run Server

```bash
# Development
npm run dev

# Production
npm start
```

## Admin

Sign in at `/admin/login` to manage orders and products. `ADMIN_USERNAME` and `ADMIN_PASSWORD` are only read when the admin account is first created.

Uploaded product photos are stored in the database, so a database backup includes them.

## Deploy

`render.yaml` describes the web service and database for [Render](https://render.com). Create a new Blueprint from this repository and enter the Razorpay values when asked. Render generates the admin password; find it under the service's Environment tab.

## WhatsApp Templates Required

Create these templates in WhatsApp Business Manager:

1. **order_created** - Parameters: customer_name, order_id, amount, payment_link
2. **order_notification_admin** - Parameters: admin_name, order_id, amount, customer_info
3. **payment_confirmed** - Parameters: customer_name, order_id, amount
4. **payment_received_admin** - Parameters: order_id, amount, payment_id
5. **order_dispatched** - Parameters: customer_name, order_id, dispatch_status

## Razorpay Webhook

Configure webhook URL in Razorpay Dashboard:
```
https://yourdomain.com/api/webhooks/razorpay
```

Events to enable:
- payment.captured
- payment.failed
- order.paid

## Project Structure

```
├── database/
│   └── schema.sql
├── public/
│   ├── css/
│   ├── js/
│   ├── images/
│   ├── admin/
│   ├── index.html
│   ├── checkout.html
│   └── order-confirmation.html
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── webhooks/
│   ├── app.js
│   └── server.js
├── .env.example
├── package.json
└── README.md
```
