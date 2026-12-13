AOS.init({
    duration: 800,
    once: true
});

const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSCL9Rn3Jg5iXDDGSUW7z5GwhUfdT29FknLNluACQGpCGmJgXUGEmFJP2-1a0TnQ3OCufaxrd9SWVEr/pub?gid=0&single=true&output=csv";
let productsData = [];

// Parser CSV sederhana agar aman jika ada tanda koma di dalam teks
function parseCSV(text) {
    const rows = [];
    let row = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const nextChar = text[i + 1];

        if (char === '"' && inQuotes && nextChar === '"') {
            current += '"';
            i++;
        } else if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            row.push(current.trim());
            current = "";
        } else if ((char === '\n' || char === '\r') && !inQuotes) {
            if (char === '\r' && nextChar === '\n') i++;
            row.push(current.trim());
            if (row.some(cell => cell !== "")) rows.push(row);
            row = [];
            current = "";
        } else {
            current += char;
        }
    }
    if (current !== "" || row.length > 0) {
        row.push(current.trim());
        if (row.some(cell => cell !== "")) rows.push(row);
    }
    return rows;
}

async function loadProductsFromSheet() {
    try {
        const response = await fetch(SHEET_CSV_URL);
        if (!response.ok) throw new Error("Gagal mengambil data dari Google Sheets");

        const csvText = await response.text();
        const rows = parseCSV(csvText);

        // Lewati baris pertama (header: id, title, category, price, image, shopeeUrl)
        productsData = rows.slice(1).map((cols, index) => {
            const id = cols[0] || index + 1;
            const title = cols[1] || "";
            const categoryLabel = cols[2] || "";
            const price = cols[3] || "";
            const image = cols[4] || "";
            const shopeeUrl = cols[5] || "#";

            const waText = `Halo Stylist Pantaskan, saya tertarik untuk membeli produk '${title}' (ID: ${id}) seharga ${price}. Saya ingin berkonsultasi mengenai rekomendasi padu padan (mix & match) outfit yang cocok untuk produk ini beserta informasi ketersediaan stoknya. Mohon bantuannya ya, terima kasih!`;

            return {
                id,
                title,
                categoryLabel,
                price,
                image,
                shopeeUrl,
                waMessage: encodeURIComponent(waText)
            };
        });

        renderAll();
    } catch (error) {
        console.error(error);
        const fullGrid = document.getElementById("full-katalog-grid");
        if (fullGrid) {
            fullGrid.innerHTML = `<div class="col-12 text-center text-muted py-4">Gagal memuat katalog dari Google Sheets. Pastikan link CSV sudah di-publish ke web.</div>`;
        }
    }
}

function createProductCard(p) {
    return `
        <div class="col-6 col-md-4 col-lg-3">
            <div class="card-custom">
                <div class="img-container">
                    <span class="badge-affiliate"><i class="fa-solid fa-bag-shopping"></i> Shopee</span>
                    <img src="${p.image}" alt="${p.title} - ${p.categoryLabel}" loading="lazy">
                </div>
                <div class="p-3 d-flex flex-column flex-grow-1 justify-content-between">
                    <div>
                        <div class="mb-2">
                            <span class="badge-category">${p.categoryLabel}</span>
                        </div>
                        <h6 class="product-title" title="${p.title}">${p.title}</h6>
                        <div class="product-price">${p.price}</div>
                    </div>
                    <div class="d-flex flex-column gap-2 mt-auto">
                        <a href="${p.shopeeUrl}" target="_blank" rel="noopener noreferrer" class="btn-shopee">
                            <i class="fa-solid fa-cart-shopping"></i> Beli di Shopee
                        </a>
                        <a href="https://api.whatsapp.com/send?phone=6285290956001&text=${p.waMessage}" target="_blank" rel="noopener noreferrer" class="btn-wa-outline">
                            <i class="fa-brands fa-whatsapp"></i> Tanya Stylist
                        </a>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function renderAll() {
    const homeGrid = document.getElementById("home-katalog-grid");
    if (homeGrid) homeGrid.innerHTML = productsData.slice(0, 4).map(createProductCard).join("");

    const fullGrid = document.getElementById("full-katalog-grid");
    if (fullGrid) fullGrid.innerHTML = productsData.map(createProductCard).join("");
}

function filterKatalog(cat, btn) {
    document.querySelectorAll(".filter-btn").forEach(b => {
        b.classList.remove("btn-dark", "active", "shadow-sm");
        b.style.backgroundColor = "";
        b.style.borderColor = "";
        b.classList.add("btn-outline-dark");
    });

    btn.classList.remove("btn-outline-dark");
    btn.classList.add("btn-dark", "active", "shadow-sm");
    btn.style.backgroundColor = "var(--text-primary)";
    btn.style.borderColor = "var(--text-primary)";

    const fullGrid = document.getElementById("full-katalog-grid");
    if (!fullGrid) return;

    if (cat === "all") {
        fullGrid.innerHTML = productsData.map(createProductCard).join("");
    } else {
        const filtered = productsData.filter(p =>
            Array.isArray(cat) ? cat.includes(p.categoryLabel) : p.categoryLabel === cat
        );
        fullGrid.innerHTML = filtered.map(createProductCard).join("");
    }
}

document.addEventListener("DOMContentLoaded", loadProductsFromSheet);