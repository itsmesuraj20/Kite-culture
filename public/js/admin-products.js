const MAX_PHOTO_SIDE = 1200;

class AdminProducts {
    constructor() {
        if (!localStorage.getItem('adminToken')) {
            window.location.href = '/admin/login';
            return;
        }

        this.table = document.getElementById('productsTable');
        this.modal = document.getElementById('productModal');
        this.form = document.getElementById('productForm');
        this.errorEl = document.getElementById('productError');
        this.preview = document.getElementById('photoPreview');
        this.photoInput = document.getElementById('photoInput');
        this.removePhotoBtn = document.getElementById('removePhotoBtn');
        this.saveBtn = document.getElementById('saveProductBtn');
        this.fields = {
            name: document.getElementById('productName'),
            price: document.getElementById('productPrice'),
            stock: document.getElementById('productStock'),
            category: document.getElementById('productCategory'),
            variant: document.getElementById('productVariant'),
            description: document.getElementById('productDescription'),
            isActive: document.getElementById('productActive')
        };

        this.products = [];
        this.filter = 'all';
        this.editing = null;
        this.saving = false;
        this.resetPhoto();

        this.bindEvents();
        this.load();
    }

    bindEvents() {
        document.querySelector('.logout-btn').addEventListener('click', () => this.logout());
        document.getElementById('addProductBtn').addEventListener('click', () => this.open(null));

        document.getElementById('productFilters').addEventListener('click', (e) => {
            const button = e.target.closest('[data-filter]');
            if (!button) return;
            this.filter = button.dataset.filter;
            document.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('active', b === button));
            this.render();
        });

        this.table.addEventListener('click', (e) => {
            const button = e.target.closest('[data-edit]');
            if (button) this.open(this.products.find(p => p.id === button.dataset.edit));
        });

        this.modal.querySelectorAll('[data-action="close"]').forEach(button => {
            button.addEventListener('click', () => this.close());
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.close();
        });

        this.photoInput.addEventListener('change', () => this.choosePhoto());
        this.removePhotoBtn.addEventListener('click', () => this.clearPhoto());
        this.preview.addEventListener('load', () => { this.removePhotoBtn.hidden = false; }, true);
        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.save();
        });
    }

    async request(endpoint, options) {
        try {
            return await apiRequest(endpoint, options);
        } catch (error) {
            if (['Invalid or expired token', 'Authentication required'].includes(error.message)) this.logout();
            throw error;
        }
    }

    async load() {
        try {
            this.products = (await this.request('/admin/products')).data;
            this.render();
        } catch (error) {
            this.table.innerHTML = '<tr><td colspan="6" class="loading">Could not load products. Refresh the page to try again.</td></tr>';
        }
    }

    render() {
        const visible = this.products.filter(p => {
            if (this.filter === 'all') return true;
            if (this.filter === 'hidden') return !p.is_active;
            return p.category === this.filter;
        });

        if (visible.length === 0) {
            this.table.innerHTML = '<tr><td colspan="6" class="loading">No products here</td></tr>';
            return;
        }

        this.table.innerHTML = visible.map(p => `
            <tr>
                <td>
                    <div class="product-cell">
                        ${productArt(p, 'thumb')}
                        <div>
                            <strong>${escapeHtml(p.name)}</strong>
                            <small>${escapeHtml(p.variant)}</small>
                        </div>
                    </div>
                </td>
                <td>${p.category === 'kite' ? 'Kite' : 'Manjha'}</td>
                <td>${formatCurrency(p.price)}</td>
                <td class="${p.stock > 0 ? '' : 'stock-out'}">${p.stock > 0 ? p.stock : `${p.stock} (sold out)`}</td>
                <td><span class="status-badge ${p.is_active ? 'status-paid' : ''}">${p.is_active ? 'In shop' : 'Hidden'}</span></td>
                <td><button type="button" class="btn btn-sm btn-info" data-edit="${p.id}" aria-label="Edit ${escapeHtml(p.name)} ${escapeHtml(p.variant)}">Edit</button></td>
            </tr>
        `).join('');
    }

    open(product) {
        this.editing = product;
        this.resetPhoto();
        this.showError('');
        document.getElementById('productModalTitle').textContent = product ? 'Edit product' : 'Add product';

        this.fields.name.value = product?.name ?? '';
        this.fields.price.value = product ? parseFloat(product.price) : '';
        this.fields.stock.value = product?.stock ?? '';
        this.fields.category.value = product?.category ?? 'kite';
        this.fields.variant.value = product?.variant ?? '';
        this.fields.description.value = product?.description ?? '';
        this.fields.isActive.checked = product?.is_active ?? true;
        this.original = this.readForm();

        this.renderPreview(product?.image);
        this.modal.classList.add('open');
        this.modal.querySelector('.modal-body').scrollTop = 0;
        setTimeout(() => this.fields.name.focus(), 50);
    }

    close() {
        if (!this.saving) this.modal.classList.remove('open');
    }

    resetPhoto() {
        this.newPhoto = null;
        this.photoRemoved = false;
        this.photoInput.value = '';
    }

    renderPreview(image) {
        this.removePhotoBtn.hidden = true;
        const { name, variant, category } = this.readForm();
        this.preview.innerHTML = productArt({ name, variant, category, image }, 'photo-preview');
    }

    async choosePhoto() {
        const file = this.photoInput.files[0];
        this.photoInput.value = '';
        if (!file) return;

        try {
            this.newPhoto = await this.shrinkPhoto(file);
        } catch (error) {
            this.showError('That file could not be opened as a photo. Use a JPG, PNG or WebP image.');
            return;
        }

        this.photoRemoved = false;
        this.showError('');
        const reader = new FileReader();
        reader.onload = () => this.renderPreview(reader.result);
        reader.readAsDataURL(this.newPhoto);
    }

    // Phone photos are far bigger than the shop needs, so shrink before uploading.
    async shrinkPhoto(file) {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();

        // PNG and WebP can be transparent, which JPEG would turn black.
        const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp';
        const blob = await new Promise(resolve => canvas.toBlob(resolve, type, 0.85));
        if (!blob) throw new Error('Could not process photo');
        return blob;
    }

    clearPhoto() {
        this.newPhoto = null;
        this.photoRemoved = Boolean(this.editing?.image);
        this.renderPreview(null);
    }

    readForm() {
        const { name, price, stock, category, variant, description, isActive } = this.fields;
        return {
            name: name.value.trim(),
            price: price.value === '' ? NaN : Number(price.value),
            stock: stock.value === '' ? NaN : Number(stock.value),
            category: category.value,
            variant: variant.value.trim(),
            description: description.value.trim(),
            isActive: isActive.checked
        };
    }

    validate(values, changes) {
        if (values.name.length < 2) return [this.fields.name, 'Enter a product name.'];
        if (!(values.price >= 1)) return [this.fields.price, 'Enter a price of at least ₹1.'];
        if (Math.abs(values.price * 100 - Math.round(values.price * 100)) > 1e-6) {
            return [this.fields.price, 'Price can have at most 2 decimal places.'];
        }
        if ('stock' in changes && !(Number.isInteger(values.stock) && values.stock >= 0)) {
            return [this.fields.stock, 'Stock must be a whole number, 0 or more.'];
        }
        return null;
    }

    async save() {
        if (this.saving) return;

        const values = this.readForm();
        // Send only what changed, so saving a new price can't undo stock that
        // sold while this form was open.
        const changes = this.editing
            ? Object.fromEntries(Object.entries(values).filter(([key, value]) => !Object.is(value, this.original[key])))
            : values;

        const problem = this.validate(values, changes);
        if (problem) {
            this.showError(problem[1]);
            problem[0].focus();
            return;
        }

        this.setSaving(true);
        try {
            if (!this.editing) {
                this.editing = (await this.request('/admin/products', { method: 'POST', body: JSON.stringify(values) })).data;
            } else if (Object.keys(changes).length > 0) {
                this.editing = (await this.request(`/admin/products/${this.editing.id}`, { method: 'PATCH', body: JSON.stringify(changes) })).data;
            }
            // From here the details are saved, so a retry only repeats the photo.
            this.original = values;

            const imageUrl = `/admin/products/${this.editing.id}/image`;
            if (this.newPhoto) {
                await this.request(imageUrl, { method: 'PUT', headers: { 'Content-Type': this.newPhoto.type }, body: this.newPhoto });
            } else if (this.photoRemoved) {
                await this.request(imageUrl, { method: 'DELETE' });
            }

            this.setSaving(false);
            this.close();
            showToast('Product saved', 'success');
        } catch (error) {
            this.setSaving(false);
            this.showError(`Could not save everything: ${error.message}. Please try again.`);
        }
        await this.load();
    }

    setSaving(saving) {
        this.saving = saving;
        this.saveBtn.disabled = saving;
        this.saveBtn.textContent = saving ? 'Saving...' : 'Save product';
    }

    showError(message) {
        this.errorEl.textContent = message;
        this.errorEl.hidden = !message;
        if (message) this.errorEl.scrollIntoView({ block: 'nearest' });
    }

    logout() {
        localStorage.removeItem('adminToken');
        window.location.href = '/admin/login';
    }
}

document.addEventListener('DOMContentLoaded', () => new AdminProducts());
