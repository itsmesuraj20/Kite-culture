class OrderConfirmation {
    constructor() {
        this.orderId = new URLSearchParams(window.location.search).get('orderId');
        this.container = document.getElementById('confirmationContainer');

        if (this.orderId) {
            this.loadOrder();
        } else {
            this.showError('No order ID provided');
        }
    }

    async loadOrder() {
        try {
            const response = await apiRequest(`/orders/${this.orderId}`);
            this.render(response.data);
        } catch (error) {
            this.showError('Order not found');
        }
    }

    render(order) {
        const statusConfig = {
            'PAID': { icon: '✓', class: 'success', text: 'Payment received', note: 'Thank you for your order. We will message you when it ships.' },
            'INITIATED': { icon: '…', class: 'pending', text: 'Payment pending', note: 'We have your order but have not received the payment yet.' },
            'FAILED': { icon: '×', class: 'failed', text: 'Payment failed', note: 'Your payment did not go through. You can place the order again from the shop.' },
            'DISPATCHED': { icon: '✓', class: 'success', text: 'Order dispatched', note: 'Your order is on its way.' },
            'DELIVERED': { icon: '✓', class: 'success', text: 'Order delivered', note: 'Your order has been delivered.' },
            'CANCELLED': { icon: '×', class: 'failed', text: 'Order cancelled', note: 'This order has been cancelled.' }
        };

        const status = statusConfig[order.status] || statusConfig['INITIATED'];

        this.container.innerHTML = `
            <div class="confirmation-icon ${status.class}">${status.icon}</div>
            <h1>${status.text}</h1>
            <p>${status.note}</p>

            <div class="confirmation-details">
                <div class="detail-row">
                    <span class="detail-label">Order ID</span>
                    <span class="detail-value">${escapeHtml(order.order_id)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Status</span>
                    <span class="status-badge status-${order.status.toLowerCase()}">${order.status}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Customer Name</span>
                    <span class="detail-value">${escapeHtml(order.customer_name)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Mobile</span>
                    <span class="detail-value">${escapeHtml(order.customer_mobile)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Delivery Address</span>
                    <span class="detail-value">${escapeHtml(order.customer_address)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Order Date</span>
                    <span class="detail-value">${formatDate(order.created_at)}</span>
                </div>

                <h3>Items</h3>
                ${order.items.map(item => `
                    <div class="detail-row">
                        <span class="detail-label">${escapeHtml(item.product_name)} ${item.product_variant ? `(${escapeHtml(item.product_variant)})` : ''} × ${item.quantity}</span>
                        <span class="detail-value">${formatCurrency(item.total_price)}</span>
                    </div>
                `).join('')}

                <div class="detail-row detail-total">
                    <span class="detail-label">Total</span>
                    <span class="detail-value">
                        ${formatCurrency(order.total_amount)}
                    </span>
                </div>

                ${order.razorpay_payment_id ? `
                    <div class="detail-row">
                        <span class="detail-label">Payment ID</span>
                        <span class="detail-value">${escapeHtml(order.razorpay_payment_id)}</span>
                    </div>
                ` : ''}

                ${order.dispatch_status ? `
                    <div class="detail-row">
                        <span class="detail-label">Dispatch Status</span>
                        <span class="detail-value">${escapeHtml(order.dispatch_status)}</span>
                    </div>
                ` : ''}
            </div>

            <div class="confirmation-actions">
                <a href="/" class="btn btn-primary">Continue Shopping</a>
            </div>
        `;
    }

    showError(message) {
        this.container.innerHTML = `
            <div class="confirmation-icon failed">×</div>
            <h1>Error</h1>
            <p>${message}</p>
            <div class="confirmation-actions">
                <a href="/" class="btn btn-primary">Go to Home</a>
            </div>
        `;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('confirmationContainer')) {
        new OrderConfirmation();
    }
});
