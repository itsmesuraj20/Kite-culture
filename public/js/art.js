// Drawn product illustrations. They sit behind each product photo, so a photo
// added to /public/images under the product's filename covers its drawing.
const ART = {
    ink: '#12233f',
    pink: '#e0195f',
    pinkDark: '#b00d48',
    marigold: '#ffb61e',
    leaf: '#0c9a66',
    blue: '#1f6fd6',
    blueDark: '#154f9f',
    white: '#ffffff'
};

const SPARS = `<path d="M28 92Q100 18 172 92M100 22V168" fill="none" stroke="${ART.ink}" stroke-opacity=".5" stroke-width="2"/>`;

const kiteShapes = {
    patang: (a, b, c) => `
        <path d="M100 160 78 190h44z" fill="${c}"/>
        <path d="M100 22 28 92l72 76z" fill="${a}"/>
        <path d="M100 22l72 70-72 76z" fill="${b}"/>
        <path d="M100 60l33 33-33 35-33-35z" fill="${c}"/>${SPARS}`,

    diamond: (main, dark, accent) => `
        <path d="M100 160 78 190h44z" fill="${accent}"/>
        <path d="M100 22l72 70-72 76-72-76z" fill="${main}"/>
        <path d="M28 92l72 30 72-30-72 76z" fill="${dark}"/>
        <path d="M100 22l22 21.400-22 18-22-18z" fill="${accent}"/>${SPARS}`,

    fighter: (a, b, c, d) => `
        <path d="M100 160 78 190h44z" fill="${a}"/>
        <path d="M100 22 28 92h72z" fill="${a}"/>
        <path d="M100 22l72 70h-72z" fill="${b}"/>
        <path d="M28 92l72 76V92z" fill="${c}"/>
        <path d="M172 92l-72 76V92z" fill="${d}"/>
        <circle cx="100" cy="92" r="17" fill="${ART.white}"/>${SPARS}`,

    box: () => {
        const band = (y, left, right) => `
            <path d="M50 ${y}l50-18 50 18-50 18z" fill="${ART.ink}" fill-opacity=".22"/>
            <path d="M50 ${y}l50 18v20l-50-18z" fill="${left[0]}"/>
            <path d="M50 ${y + 20}l50 18v20l-50-18z" fill="${left[1]}"/>
            <path d="M150 ${y}l-50 18v20l50-18z" fill="${right[0]}"/>
            <path d="M150 ${y + 20}l-50 18v20l50-18z" fill="${right[1]}"/>`;
        return `<g transform="rotate(14 100 100)">
            <path d="M100 18v110" stroke="${ART.ink}" stroke-opacity=".4" stroke-width="2.500"/>
            ${band(38, [ART.pink, ART.marigold], [ART.pinkDark, '#f09a00'])}
            ${band(114, [ART.leaf, ART.blue], ['#087a50', ART.blueDark])}
            <path d="M50 26v138M100 44v138M150 26v138" stroke="${ART.ink}" stroke-width="2.500" stroke-linecap="round"/>
        </g>`;
    },

    delta: () => `
        <path d="M84 134c-14 18 10 26-4 50M116 134c14 18-10 26 4 50" fill="none" stroke="${ART.pink}" stroke-width="6" stroke-linecap="round"/>
        <path d="M100 26 12 138l88-6z" fill="${ART.marigold}"/>
        <path d="M100 26l88 112-88-6z" fill="#ffc94f"/>
        <path d="M12 138l31-39 17 36zM188 138l-31-39-17 36z" fill="${ART.leaf}"/>
        <circle cx="84" cy="90" r="9" fill="#fff"/><circle cx="116" cy="90" r="9" fill="#fff"/>
        <circle cx="86" cy="92" r="4.500" fill="${ART.ink}"/><circle cx="114" cy="92" r="4.500" fill="${ART.ink}"/>
        <path d="M84 108q16 15 32 0" fill="none" stroke="${ART.ink}" stroke-width="4" stroke-linecap="round"/>`
};

function spoolShape(thread, shade, glass = false) {
    const winds = Array.from({ length: 9 }, (_, i) => {
        const x = 58 + i * 9;
        return `M${x} 57l10 86`;
    }).join('');
    const sparkle = (x, y, r) => `<path d="M${x} ${y - r}l${r * 0.28} ${r * 0.72} ${r * 0.72} ${r * 0.28}-${r * 0.72} ${r * 0.28}-${r * 0.28} ${r * 0.72}-${r * 0.28}-${r * 0.72}-${r * 0.72}-${r * 0.28} ${r * 0.72}-${r * 0.28}z" fill="#fff"/>`;

    return `<g transform="rotate(-14 100 100)">
        <path d="M128 140c6 40 34 10 58 42" fill="none" stroke="${thread}" stroke-width="2.500" stroke-linecap="round"/>
        <rect x="8" y="92" width="184" height="16" rx="8" fill="#a8652c"/>
        <path d="M54 60q46-12 92 0v80q-46 12-92 0z" fill="${thread}"/>
        <path d="${winds}" stroke="${shade}" stroke-width="2.500"/>
        <rect x="42" y="42" width="14" height="116" rx="7" fill="#d08a45"/>
        <rect x="144" y="42" width="14" height="116" rx="7" fill="#d08a45"/>
        ${glass ? sparkle(82, 82, 15) + sparkle(120, 112, 19) + sparkle(112, 72, 9) : ''}
    </g>`;
}

// Cart entries saved by older versions have no category, so fall back to the name.
function isManjha({ name = '', category }) {
    return category ? category === 'manjha' : /manjha/i.test(name);
}

function productShape(product) {
    const { name = '', variant = '' } = product;
    const text = `${name} ${variant || ''}`.toLowerCase();

    if (isManjha(product)) {
        if (text.includes('glass')) return spoolShape('#2ba9b8', '#1b8794', true);
        if (text.includes('12')) return spoolShape(ART.pink, ART.pinkDark);
        if (text.includes('9')) return spoolShape(ART.leaf, '#087a50');
        return spoolShape(ART.blue, ART.blueDark);
    }
    if (text.includes('box')) return kiteShapes.box();
    if (text.includes('delta')) return kiteShapes.delta();
    if (text.includes('fighter')) return kiteShapes.fighter(ART.pink, ART.marigold, ART.leaf, ART.blue);
    if (text.includes('diamond')) {
        return text.includes('blue')
            ? kiteShapes.diamond(ART.blue, ART.blueDark, ART.marigold)
            : kiteShapes.diamond(ART.pink, ART.pinkDark, ART.marigold);
    }
    return kiteShapes.patang(ART.leaf, ART.marigold, ART.pink);
}

function productArt(product, className = '') {
    const photo = product.image
        ? `<img src="${escapeHtml(product.image)}" alt="" data-product-photo>`
        : '';

    return `
        <div class="art ${isManjha(product) ? 'art-manjha' : 'art-kite'} ${className}">
            <svg viewBox="0 0 200 200" aria-hidden="true">${productShape(product)}</svg>
            ${photo}
        </div>`;
}

// Image load and error events don't bubble, so listen during capture.
document.addEventListener('load', (e) => {
    if (e.target.matches?.('[data-product-photo]')) e.target.parentElement.classList.add('has-photo');
}, true);

document.addEventListener('error', (e) => {
    if (e.target.matches?.('[data-product-photo]')) e.target.remove();
}, true);

function renderHeroScene(svg) {
    const kites = [
        { x: 330, y: 20, size: 1.25, tilt: 14, anchor: [250, 560], shape: kiteShapes.fighter(ART.pink, ART.marigold, ART.leaf, ART.blue) },
        { x: 90, y: 90, size: 0.85, tilt: -12, anchor: [210, 560], shape: kiteShapes.diamond(ART.pink, ART.pinkDark, ART.marigold) },
        { x: 480, y: 235, size: 0.7, tilt: 20, anchor: [330, 560], shape: kiteShapes.patang(ART.leaf, ART.marigold, ART.white) },
        { x: 255, y: 255, size: 0.5, tilt: -8, anchor: [420, 560], shape: kiteShapes.diamond(ART.blue, ART.blueDark, ART.white) }
    ];

    svg.innerHTML = kites.map(({ x, y, size, tilt, anchor, shape }, i) => {
        const cx = x + 100 * size;
        const cy = y + 92 * size;
        const [ax, ay] = anchor;
        return `
            <g class="fly fly-${i + 1}" style="transform-origin: ${ax}px ${ay}px">
                <path d="M${cx} ${cy}Q${(cx + ax) / 2 - 20} ${(cy + ay) / 2 + 50} ${ax} ${ay}" fill="none" stroke="${ART.ink}" stroke-opacity=".45" stroke-width="1.500"/>
                <g transform="translate(${x} ${y}) scale(${size}) rotate(${tilt} 100 92)">${shape}</g>
            </g>`;
    }).join('');
}

document.addEventListener('DOMContentLoaded', () => {
    const scene = document.getElementById('heroScene');
    if (scene) renderHeroScene(scene);
});
