
// ---------- Storage & Model ----------
const STORAGE_KEY = "spendwise-db-v1";
const DEFAULT_DB = {
    settings: {
        currency: "USD",
        monthlyBudget: 1000
    },
    categories: ["Food", "Transport", "Bills", "Shopping", "Entertainment", "Health", "Other"],
    expenses: []
};

function loadDB() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return structuredClone(DEFAULT_DB);
        const db = JSON.parse(raw);
        // Migrations / defaults
        db.settings = db.settings || {
            currency: "USD",
            monthlyBudget: 1000
        };
        db.categories = Array.isArray(db.categories) ? db.categories : structuredClone(DEFAULT_DB.categories);
        db.expenses = Array.isArray(db.expenses) ? db.expenses : [];
        return db;
    } catch {
        return structuredClone(DEFAULT_DB);
    }
}

function saveDB(db) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function uid() {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function yyyyMm(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMoney(n, cur) {
    try {
        return new Intl.NumberFormat(undefined, {
            style: 'currency',
            currency: cur,
            maximumFractionDigits: 2
        }).format(n);
    } catch {
        return '$' + (n ?? 0).toFixed(2);
    }
}

// ---------- State ----------
let DB = loadDB();
let FILTERS = {
    month: yyyyMm(new Date()),
    category: "All",
    search: ""
};

// ---------- Elements ----------
const filterMonth = document.getElementById("filterMonth");
const filterCategory = document.getElementById("filterCategory");
const filterSearch = document.getElementById("filterSearch");
const tableBody = document.getElementById("tableBody");
const statSpent = document.getElementById("statSpent");
const statRemaining = document.getElementById("statRemaining");
const statAvg = document.getElementById("statAvg");
const perCat = document.getElementById("perCat");

const addAmount = document.getElementById("addAmount");
const addCategory = document.getElementById("addCategory");
const addDate = document.getElementById("addDate");
const addNote = document.getElementById("addNote");
const addBtn = document.getElementById("addBtn");

const budgetInput = document.getElementById("budgetInput");
const budgetSave = document.getElementById("budgetSave");
const currencySelect = document.getElementById("currencySelect");
const newCategory = document.getElementById("newCategory");
const addCategoryBtn = document.getElementById("addCategoryBtn");
const categoriesPills = document.getElementById("categoriesPills");

const themeBtn = document.getElementById("themeBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");

// ---------- Theme ----------
const THEME_KEY = "spendwise-theme";

function applyTheme(val) {
    if (val === "dark") document.documentElement.classList.add("dark");
    else document.documentElement.classList.remove("dark");
}
const initialTheme = localStorage.getItem(THEME_KEY) || (window.matchMedia('(prefers-color-scheme: dark)').matches ? "dark" : "light");
applyTheme(initialTheme);
themeBtn.addEventListener("click", () => {
    const next = document.documentElement.classList.contains("dark") ? "light" : "dark";
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
});

// ---------- Init controls ----------
function initControls() {
    // Month
    filterMonth.value = FILTERS.month;
    filterMonth.addEventListener("change", () => {
        FILTERS.month = filterMonth.value;
        renderAll();
    });

    // Categories (filters & add form)
    renderCategoriesSelects();

    // Search
    filterSearch.addEventListener("input", () => {
        FILTERS.search = filterSearch.value.trim().toLowerCase();
        renderAll();
    });

    // Add expense default date
    const today = new Date();
    addDate.value = today.toISOString().slice(0, 10);

    // Budget
    budgetInput.value = DB.settings.monthlyBudget ?? 0;
    budgetSave.addEventListener("click", () => {
        const val = parseFloat(budgetInput.value);
        DB.settings.monthlyBudget = isFinite(val) && val >= 0 ? val : 0;
        saveDB(DB);
        renderAll();
    });

    // Currency
    const codes = ["USD", "EUR", "GBP", "INR", "PKR", "JPY", "AUD", "CAD"];
    currencySelect.innerHTML = codes.map(c => `<option value="${c}">${c}</option>`).join("");
    currencySelect.value = DB.settings.currency;
    currencySelect.addEventListener("change", () => {
        DB.settings.currency = currencySelect.value;
        saveDB(DB);
        renderAll();
    });

    // Add category
    addCategoryBtn.addEventListener("click", () => {
        const name = newCategory.value.trim();
        if (!name) return;
        if (!DB.categories.includes(name)) {
            DB.categories.push(name);
            saveDB(DB);
            newCategory.value = "";
            renderCategoriesSelects();
            renderAll();
        } else {
            newCategory.value = "";
        }
    });

    // Add expense
    addBtn.addEventListener("click", () => {
        const amount = parseFloat(addAmount.value);
        if (!isFinite(amount) || amount <= 0) return;
        const cat = addCategory.value;
        const date = addDate.value ? new Date(addDate.value) : new Date();
        const note = (addNote.value || "").slice(0, 280);
        DB.expenses.push({
            id: uid(),
            amount,
            category: cat,
            note,
            date: date.toISOString()
        });
        saveDB(DB);
        addAmount.value = "0";
        addNote.value = "";
        // If adding in selected month, stays visible; otherwise not.
        renderAll();
    });

    // CSV export
    exportCsvBtn.addEventListener("click", exportCSV);

    // Category pills
    renderCategoryPills();
}

function renderCategoriesSelects() {
    const opts = ["<option>All</option>"].concat(DB.categories.map(c => `<option>${c}</option>`)).join("");
    filterCategory.innerHTML = opts;
    filterCategory.value = DB.categories.includes(FILTERS.category) ? FILTERS.category : "All";
    filterCategory.onchange = () => {
        FILTERS.category = filterCategory.value;
        renderAll();
    };

    addCategory.innerHTML = DB.categories.map(c => `<option>${c}</option>`).join("");
}

function renderCategoryPills() {
    categoriesPills.innerHTML = DB.categories.map(c => `<span class="pill">${c}</span>`).join("");
}

// ---------- Query & Summary ----------
function listExpenses() {
    const {
        month,
        category,
        search
    } = FILTERS;
    return DB.expenses
        .filter(e => yyyyMm(new Date(e.date)) === month)
        .filter(e => category === "All" ? true : e.category === category)
        .filter(e => search ? (e.note || "").toLowerCase().includes(search) : true)
        .sort((a, b) => +new Date(b.date) - +new Date(a.date));
}

function buildSummary(rows) {
    const total = rows.reduce((s, e) => s + Number(e.amount || 0), 0);
    const m = FILTERS.month;
    const first = new Date(`${m}-01T00:00:00`);
    const next = new Date(first);
    next.setMonth(next.getMonth() + 1);
    const daily = [];
    for (let d = new Date(first); d < next; d.setDate(d.getDate() + 1)) {
        const key = d.toISOString().slice(0, 10);
        const t = rows.filter(e => (e.date || "").slice(0, 10) === key).reduce((s, e) => s + Number(e.amount || 0), 0);
        daily.push({
            date: key,
            total: t
        });
    }
    const perCategory = {};
    for (const e of rows) perCategory[e.category] = (perCategory[e.category] || 0) + Number(e.amount || 0);
    const days = daily.length || 30;
    return {
        total,
        daily,
        perCategory,
        remaining: Math.max(0, (DB.settings.monthlyBudget || 0) - total),
        avgPerDay: total / days
    };
}

// ---------- Render ----------
let chart;

function renderChart(daily) {
    const ctx = document.getElementById("chart").getContext("2d");
    const labels = daily.map(d => d.date.slice(8, 10));
    const data = daily.map(d => d.total);
    if (chart) {
        chart.destroy();
    }
    const gradient = ctx.createLinearGradient(0, 0, 0, 220);
    const isDark = document.documentElement.classList.contains("dark");
    const stroke = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim();
    gradient.addColorStop(0, isDark ? "rgba(167, 139, 250, .35)" : "rgba(109, 40, 217, .35)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");

    chart = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [{
                label: "Spend",
                data,
                fill: true,
                borderColor: isDark ? "#a78bfa" : "#6d28d9",
                backgroundColor: gradient,
                tension: .35
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: getTextMuted()
                    }
                },
                y: {
                    grid: {
                        color: getGrid()
                    },
                    ticks: {
                        color: getTextMuted()
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: (ctx) => formatMoney(ctx.parsed.y, DB.settings.currency)
                    }
                }
            }
        }
    });
}

function getTextMuted() {
    return getComputedStyle(document.documentElement).getPropertyValue("--muted-fg").trim();
}

function getGrid() {
    return getComputedStyle(document.documentElement).getPropertyValue("--border").trim();
}

function renderTable(rows) {
    tableBody.innerHTML = rows.map(e => `
         <tr>
           <td>${new Date(e.date).toLocaleDateString()}</td>
           <td>${e.category}</td>
           <td title="${(e.note || "").replaceAll('"', '&quot;')}">${e.note || ""}</td>
           <td style="text-align:right; font-weight:700">${formatMoney(Number(e.amount || 0), DB.settings.currency)}</td>
           <td style="text-align:right">
             <button class="btn btn-ghost" title="Delete" onclick="deleteExpense('${e.id}')">🗑️</button>
           </td>
         </tr>
       `).join("") || `
         <tr><td colspan="5" class="muted" style="text-align:center; padding:22px">No expenses yet</td></tr>
       `;
}

function renderStats(summary) {
    statSpent.textContent = formatMoney(summary.total, DB.settings.currency);
    statRemaining.textContent = formatMoney(summary.remaining, DB.settings.currency);
    statAvg.textContent = formatMoney(summary.avgPerDay || 0, DB.settings.currency);
}

function renderPerCategory(perCategory) {
    const entries = Object.entries(perCategory);
    perCat.innerHTML = entries.length ?
        entries.map(([k, v]) => `
             <div class="sp-between" style="gap:8px"><span>${k}</span>
               <strong>${formatMoney(v, DB.settings.currency)}</strong>
             </div>
           `).join("") :
        `<div class="muted">No spending this month</div>`;
}

function renderAll() {
    // Keep budget control in sync
    budgetInput.value = DB.settings.monthlyBudget ?? 0;

    // Query & summary
    const rows = listExpenses();
    const summary = buildSummary(rows);

    // UI
    renderStats(summary);
    renderPerCategory(summary.perCategory);
    renderTable(rows);
    renderChart(summary.daily);
}

// ---------- Actions ----------
window.deleteExpense = function (id) {
    DB.expenses = DB.expenses.filter(e => e.id !== id);
    saveDB(DB);
    renderAll();
}

function exportCSV() {
    const headers = ["id", "date", "category", "note", "amount"];
    const rows = DB.expenses.map(e => [
        e.id,
        new Date(e.date).toISOString(),
        e.category,
        (e.note || "").replaceAll('"', '""'),
        Number(e.amount || 0)
    ]);
    const csv = [headers.join(","), ...rows.map(r => r.map(x => typeof x === "string" ? `"${x}"` : x).join(","))].join("\n");
    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `spendwise-${FILTERS.month}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

// ---------- Bootstrap ----------
(function bootstrap() {
    // Default filters
    const now = new Date();
    FILTERS.month = yyyyMm(now);
    filterMonth.value = FILTERS.month;

    // Fill selects
    renderCategoriesSelects();
    renderCategoryPills();

    // Add form defaults
    addCategory.value = DB.categories[0] || "Other";
    addDate.value = now.toISOString().slice(0, 10);

    // Currency
    currencySelect.value = DB.settings.currency;

    initControls();
    renderAll();

    // Re-render chart on theme change (simple observer)
    const mo = new MutationObserver(() => renderAll());
    mo.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"]
    });
})();