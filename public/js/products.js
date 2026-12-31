class ProductCatalog {
    constructor() {
        this.products = [];
        this.currentCategory = null;
        this.productsContainer = document.getElementById('productsGrid');
        this.loadingEl = document.getElementById('loading');

        this.init();
    }

    async init() {
        this.bindEvents();
        await this.loadProducts();
    }

    bindEvents() {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const category = e.target.dataset.category || null;
                this.filterByCategory(category);
                
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
            });
        });

        document.querySelectorAll('[data-shop]').forEach(link => {
            link.addEventListener('click', () => {
                document.querySelector(`.tab-btn[data-category="${link.dataset.shop}"]`)?.click();
            });
        });

        this.productsContainer.addEventListener('click', (e) => {
            const button = e.target.closest('[data-action]');
            if (!button) return;

            const { action, id } = button.dataset;
            if (action === 'decrement') this.decrementQty(id);
            if (action === 'increment') this.incrementQty(id);
            if (action === 'add') this.addToCart(id);
        });
    }

    async loadProducts() {
        try {
            this.showLoading();
            const response = await apiRequest('/products');
            this.products = response.data;
            if (refreshCart(this.products)) showToast('Your cart was updated with the latest prices');
            this.render();
            this.hideLoading();
        } catch (error) {
            console.error('Failed to load products:', error);
            this.showError('Failed to load products. Please refresh the page.');
        }
    }

    filterByCategory(category) {
        this.currentCategory = category;
        this.render();
    }

    getFilteredProducts() {
        if (!this.currentCategory) return this.products;
        return this.products.filter(p => p.category === this.currentCategory);
    }

    render() {
        const filtered = this.getFilteredProducts();

        if (filtered.length === 0) {
            this.productsContainer.innerHTML = `
                <div class="empty-state">
                    <p>No products found</p>
                </div>
            `;
            return;
        }

        const groups = [
            { category: 'kite', title: 'Kites' },
            { category: 'manjha', title: 'Manjha' }
        ];

        this.productsContainer.innerHTML = groups.map(({ category, title }) => {
            const products = filtered.filter(p => p.category === category);
            if (products.length === 0) return '';

            return `
                <div class="product-group">
                    ${this.currentCategory ? '' : `<h3>${title}</h3>`}
                    <div class="products-row products-row-${category}">
                        ${products.map(p => this.renderCard(p)).join('')}
                    </div>
                </div>
            `;
        }).join('');
    }

    renderCard(product) {
        const inStock = product.stock > 0;
        const label = escapeHtml(`${product.name} ${product.variant || ''}`.trim());

        return `
            <article class="product-card">
                ${productArt(product, 'product-image')}
                <div class="product-info">
                    <div class="product-heading">
                        <h4 class="product-name">${escapeHtml(product.name)}</h4>
                        <p class="product-price">${formatCurrency(product.price)}</p>
                    </div>
                    <p class="product-variant">${escapeHtml(product.variant || '')}</p>
                    <p class="product-description">${escapeHtml(product.description || '')}</p>
                    <div class="product-buy">
                        ${inStock ? `
                            <div class="quantity-selector">
                                <button type="button" class="qty-btn" data-action="decrement" data-id="${product.id}" aria-label="Decrease quantity of ${label}">−</button>
                                <input type="number" class="qty-input" id="qty-${product.id}" value="1" min="1" max="${product.stock}" aria-label="Quantity of ${label}">
                                <button type="button" class="qty-btn" data-action="increment" data-id="${product.id}" aria-label="Increase quantity of ${label}">+</button>
                            </div>
                            <button type="button" class="btn btn-primary" data-action="add" data-id="${product.id}">Add to cart</button>
                        ` : `
                            <button type="button" class="btn" disabled>Out of stock</button>
                        `}
                    </div>
                </div>
            </article>
        `;
    }

    incrementQty(productId) {
        const input = document.getElementById(`qty-${productId}`);
        if (parseInt(input.value) < parseInt(input.max)) {
            input.value = parseInt(input.value) + 1;
        }
    }

    decrementQty(productId) {
        const input = document.getElementById(`qty-${productId}`);
        if (parseInt(input.value) > 1) {
            input.value = parseInt(input.value) - 1;
        }
    }

    addToCart(productId) {
        const product = this.products.find(p => p.id === productId);
        const quantity = parseInt(document.getElementById(`qty-${productId}`).value);

        if (product && quantity > 0) {
            addToCart(product, quantity);
        }
    }

    showLoading() {
        if (this.loadingEl) this.loadingEl.style.display = 'block';
        if (this.productsContainer) this.productsContainer.style.display = 'none';
    }

    hideLoading() {
        if (this.loadingEl) this.loadingEl.style.display = 'none';
        if (this.productsContainer) this.productsContainer.style.display = '';
    }

    showError(message) {
        if (this.loadingEl) this.loadingEl.style.display = 'none';
        if (this.productsContainer) {
            this.productsContainer.style.display = 'block';
            this.productsContainer.innerHTML = `
                <div class="alert alert-error">
                    ${message}
                </div>
            `;
        }
    }
}

let catalog;
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('productsGrid')) {
        catalog = new ProductCatalog();
    }
});
