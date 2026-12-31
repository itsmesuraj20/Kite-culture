class CheckoutPage {
    constructor() {
        this.form = document.getElementById('checkoutForm');
        this.summaryContainer = document.getElementById('orderSummary');
        this.submitBtn = document.getElementById('submitBtn');
        this.orderId = new URLSearchParams(window.location.search).get('orderId');

        this.pendingOrder = null;

        this.init();
    }

    async init() {
        if (this.orderId) {
            this.bindEvents();
            await this.loadExistingOrder();
        } else {
            await this.refreshPrices();
            this.renderSummary();
            this.bindEvents();
        }
    }

    async refreshPrices() {
        try {
            const response = await apiRequest('/products');
            if (refreshCart(response.data)) showToast('Your cart was updated with the latest prices');
        } catch (error) {
            console.error('Could not refresh prices:', error);
        }
    }

    bindEvents() {
        this.form?.addEventListener('submit', (e) => this.handleSubmit(e));
    }

    renderSummary() {
        const cart = getCart();

        if (cart.length === 0) {
            window.location.href = '/';
            return;
        }

        this.summaryContainer.innerHTML = `
            <h3>Your order</h3>
            ${cart.map(item => `
                <div class="summary-item">
                    ${productArt(item, 'summary-thumb')}
                    <span>
                        ${escapeHtml(item.name)}
                        <small>${item.variant ? `${escapeHtml(item.variant)}, ` : ''}qty ${item.quantity}</small>
                    </span>
                    <span>${formatCurrency(item.price * item.quantity)}</span>
                </div>
            `).join('')}
            <div class="summary-total">
                <span>Total</span>
                <span>${formatCurrency(getCartTotal())}</span>
            </div>
        `;
    }

    async handleSubmit(e) {
        e.preventDefault();

        if (typeof Razorpay === 'undefined') {
            showToast('The payment window could not load. Turn off any ad blocker for this site and refresh.', 'error');
            return;
        }

        // The order already exists, so retry its payment instead of ordering again.
        if (this.pendingOrder) {
            this.openPayment();
            return;
        }

        if (this.orderId) return;

        const customerName = document.getElementById('customerName').value.trim();
        const customerMobile = document.getElementById('customerMobile').value.trim();
        const customerAddress = document.getElementById('customerAddress').value.trim();

        if (!validateName(customerName)) {
            showToast('Please enter a valid name', 'error');
            return;
        }

        if (!validateMobile(customerMobile)) {
            showToast('Please enter a valid 10-digit mobile number', 'error');
            return;
        }

        if (!validateAddress(customerAddress)) {
            showToast('Please enter a complete address (min 10 characters)', 'error');
            return;
        }

        const cart = getCart();
        if (cart.length === 0) {
            showToast('Your cart is empty', 'error');
            return;
        }

        this.submitBtn.disabled = true;
        this.submitBtn.textContent = 'Processing...';

        try {
            const response = await apiRequest('/orders', {
                method: 'POST',
                body: JSON.stringify({
                    customerName,
                    customerMobile,
                    customerAddress,
                    items: cart.map(item => ({
                        productId: item.id,
                        quantity: item.quantity
                    }))
                })
            });

            this.pendingOrder = { ...response.data, customerName, customerMobile };
            this.lockDetails();
            this.openPayment();
        } catch (error) {
            showToast(error.message || 'Failed to create order', 'error');
            this.resetButton('Proceed to Pay');
        }
    }

    async loadExistingOrder() {
        try {
            const response = await apiRequest(`/orders/${this.orderId}/payment`);
            const data = response.data;

            document.getElementById('customerName').value = data.customerName;
            document.getElementById('customerMobile').value = data.customerMobile;
            document.getElementById('customerAddress').closest('.form-group').hidden = true;
            this.lockDetails();

            this.summaryContainer.innerHTML = `
                <h3>Your order</h3>
                <div class="summary-item">
                    <span>Order ID</span>
                    <span>${escapeHtml(data.orderId)}</span>
                </div>
                <div class="summary-total">
                    <span>Total</span>
                    <span>${formatCurrency(data.amount)}</span>
                </div>
            `;

            this.pendingOrder = data;
        } catch (error) {
            showToast(error.message || 'Order not found or already processed', 'error');
            setTimeout(() => window.location.href = '/', 2000);
            return;
        }

        if (typeof Razorpay !== 'undefined') this.openPayment();
    }

    lockDetails() {
        ['customerName', 'customerMobile', 'customerAddress'].forEach(id => {
            document.getElementById(id).disabled = true;
        });
    }

    resetButton(label) {
        this.submitBtn.disabled = false;
        this.submitBtn.textContent = label;
    }

    openPayment() {
        this.submitBtn.disabled = true;
        this.submitBtn.textContent = 'Processing...';

        try {
            const { customerName, customerMobile } = this.pendingOrder;
            this.initiatePayment(this.pendingOrder, customerName, customerMobile);
        } catch (error) {
            console.error('Failed to open payment:', error);
            showToast('The payment window could not open. Please try again.', 'error');
            this.resetButton('Retry Payment');
        }
    }

    initiatePayment(orderData, name, mobile) {
        const options = {
            key: orderData.razorpayKeyId,
            amount: Math.round(orderData.amount * 100),
            currency: orderData.currency,
            name: 'Kite Culture',
            description: `Order #${orderData.orderId}`,
            order_id: orderData.razorpayOrderId,
            prefill: {
                name: name,
                contact: mobile
            },
            theme: {
                color: '#d6135b'
            },
            handler: async (response) => {
                await this.verifyPayment(response, orderData.orderId);
            },
            modal: {
                ondismiss: () => {
                    this.resetButton('Retry Payment');
                    showToast('Payment not completed. You can try again.', 'warning');
                }
            }
        };

        const rzp = new Razorpay(options);
        rzp.on('payment.failed', (response) => {
            showToast('Payment failed: ' + response.error.description, 'error');
            this.resetButton('Retry Payment');
        });

        rzp.open();
    }

    async verifyPayment(paymentResponse, orderId) {
        try {
            await apiRequest('/orders/verify-payment', {
                method: 'POST',
                body: JSON.stringify({
                    razorpayOrderId: paymentResponse.razorpay_order_id,
                    razorpayPaymentId: paymentResponse.razorpay_payment_id,
                    razorpaySignature: paymentResponse.razorpay_signature
                })
            });

            clearCart();
            window.location.href = `/order-confirmation?orderId=${orderId}`;
        } catch (error) {
            showToast('Payment verification failed', 'error');
            window.location.href = `/order-confirmation?orderId=${orderId}`;
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('checkoutForm')) {
        new CheckoutPage();
    }
});
