class CartSidebar {
    constructor() {
        this.sidebar = document.getElementById('cartSidebar');
        this.overlay = document.getElementById('cartOverlay');
        this.cartItems = document.getElementById('cartItems');
        this.cartTotal = document.getElementById('cartTotal');
        this.checkoutBtn = document.getElementById('checkoutBtn');

        this.bindEvents();
    }

    bindEvents() {
        document.querySelector('.cart-icon')?.addEventListener('click', () => this.open());
        document.querySelector('.cart-close')?.addEventListener('click', () => this.close());
        this.overlay?.addEventListener('click', () => this.close());
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.sidebar?.classList.contains('open')) this.close();
        });
        this.checkoutBtn?.addEventListener('click', () => this.goToCheckout());
        this.cartItems?.addEventListener('click', (e) => {
            const button = e.target.closest('[data-action]');
            if (!button) return;

            const { action, id, quantity } = button.dataset;
            if (action === 'update') this.updateQuantity(id, parseInt(quantity));
            if (action === 'remove') this.removeItem(id);
        });
    }

    open() {
        this.render();
        this.sidebar?.classList.add('open');
        this.overlay?.classList.add('open');
        document.body.style.overflow = 'hidden';
    }

    close() {
        this.sidebar?.classList.remove('open');
        this.overlay?.classList.remove('open');
        document.body.style.overflow = '';
    }

    render() {
        const cart = getCart();

        if (cart.length === 0) {
            this.cartItems.innerHTML = `
                <div class="cart-empty">
                    <svg viewBox="0 0 200 200" aria-hidden="true">${productShape({ name: 'Patang' })}</svg>
                    <p>Your cart is empty. Add a kite or some manjha to get started.</p>
                </div>
            `;
            this.checkoutBtn.disabled = true;
        } else {
            this.cartItems.innerHTML = cart.map(item => `
                <div class="cart-item">
                    ${productArt(item, 'cart-item-image')}
                    <div class="cart-item-details">
                        <div class="cart-item-name">${escapeHtml(item.name)}</div>
                        <div class="cart-item-variant">${escapeHtml(item.variant || '')}</div>
                        <div class="cart-item-controls">
                            <div class="quantity-selector">
                                <button type="button" class="qty-btn" data-action="update" data-id="${escapeHtml(item.id)}" data-quantity="${item.quantity - 1}" aria-label="Decrease quantity">−</button>
                                <span>${item.quantity}</span>
                                <button type="button" class="qty-btn" data-action="update" data-id="${escapeHtml(item.id)}" data-quantity="${item.quantity + 1}" aria-label="Increase quantity">+</button>
                            </div>
                            <div class="cart-item-price">${formatCurrency(item.price * item.quantity)}</div>
                        </div>
                    </div>
                    <button type="button" class="cart-item-remove" data-action="remove" data-id="${escapeHtml(item.id)}" aria-label="Remove ${escapeHtml(item.name)}">×</button>
                </div>
            `).join('');
            this.checkoutBtn.disabled = false;
        }

        this.cartTotal.textContent = formatCurrency(getCartTotal());
    }

    updateQuantity(productId, quantity) {
        if (quantity <= 0) {
            this.removeItem(productId);
        } else {
            updateCartItemQuantity(productId, quantity);
            this.render();
        }
    }

    removeItem(productId) {
        removeFromCart(productId);
        this.render();
        showToast('Item removed from cart');
    }

    goToCheckout() {
        if (getCart().length > 0) {
            window.location.href = '/checkout';
        }
    }
}

let cartSidebar;
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('cartSidebar')) {
        cartSidebar = new CartSidebar();
    }
    updateCartCount();
});
