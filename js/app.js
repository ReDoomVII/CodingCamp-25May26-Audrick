// --- Application State ---
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let categories = JSON.parse(localStorage.getItem('categories')) || ['Food', 'Transport', 'Fun'];
let currentTheme = localStorage.getItem('theme') || 'light';
let spendingChart = null;

// --- DOM Elements ---
const balanceEl = document.getElementById('total-balance');
const transactionForm = document.getElementById('transaction-form');
const itemNameInput = document.getElementById('item-name');
const itemAmountInput = document.getElementById('item-amount');
const itemCategorySelect = document.getElementById('item-category');
const transactionListEl = document.getElementById('transaction-list');

const categoryForm = document.getElementById('category-form');
const newCategoryNameInput = document.getElementById('new-category-name');
const monthFilterSelect = document.getElementById('month-filter');
const themeToggleBtn = document.getElementById('theme-toggle');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    populateCategoryDropdowns();
    populateMonthFilter();
    updateUI();
});

// --- Theme Management (Dark/Light Challenge) ---
function initTheme() {
    document.documentElement.setAttribute('data-theme', currentTheme);
    themeToggleBtn.textContent = currentTheme === 'light' ? 'Dark Mode' : 'Light Mode';
}

themeToggleBtn.addEventListener('click', () => {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', currentTheme);
    initTheme();
    // Re-render chart to handle canvas aesthetic variables naturally if needed
    updateChart();
});

// --- Category Management (Custom Categories Challenge) ---
function populateCategoryDropdowns() {
    // Clear dynamic items except hardcoded frameworks if required, or clean reload
    itemCategorySelect.innerHTML = '';
    categories.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        itemCategorySelect.appendChild(option);
    });
}

categoryForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const newCat = newCategoryNameInput.value.trim();
    
    if (newCat && !categories.map(c => c.toLowerCase()).includes(newCat.toLowerCase())) {
        categories.push(newCat);
        localStorage.setItem('categories', JSON.stringify(categories));
        populateCategoryDropdowns();
        newCategoryNameInput.value = '';
        updateUI(); // updates summary charts tracking structure
    } else {
        alert('Category name invalid or already exists!');
    }
});

// --- Timeline Filters (Monthly Summary Challenge) ---
function populateMonthFilter() {
    const monthsSet = new Set();
    transactions.forEach(t => {
        if(t.date) {
            const monthYear = t.date.substring(0, 7); // Format: "YYYY-MM"
            monthsSet.add(monthYear);
        }
    });

    // Save previous selection state
    const currentSelection = monthFilterSelect.value;
    monthFilterSelect.innerHTML = '<option value="all">All Time</option>';
    
    // Sort chronological descending order
    Array.from(monthsSet).sort().reverse().forEach(m => {
        const option = document.createElement('option');
        option.value = m;
        // Format string into prettier format e.g., "October 2025"
        const [year, month] = m.split('-');
        const dateObj = new Date(year, month - 1);
        option.textContent = dateObj.toLocaleString('default', { month: 'long', year: 'numeric' });
        monthFilterSelect.appendChild(option);
    });

    // Reapply filter state if it still exists
    if([...monthFilterSelect.options].some(o => o.value === currentSelection)) {
        monthFilterSelect.value = currentSelection;
    }
}

monthFilterSelect.addEventListener('change', () => {
    updateUI();
});

// --- Transaction Actions Engine ---
transactionForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = itemNameInput.value.trim();
    const amount = parseFloat(itemAmountInput.value);
    const category = itemCategorySelect.value;
    
    // Explicit Validation Rules Check (MVP requirement)
    if (!name || isNaN(amount) || !category) {
        alert('Please fill out all fields correctly.');
        return;
    }

    const transaction = {
        id: Date.now(),
        name,
        amount,
        category,
        date: new Date().toISOString() // Keeps tracking timestamps for monthly breakdown
    };

    transactions.push(transaction);
    saveData();
    
    // Reset fields cleanly
    itemNameInput.value = '';
    itemAmountInput.value = '';
    
    populateMonthFilter();
    updateUI();
});

function deleteTransaction(id) {
    transactions = transactions.filter(t => t.id !== id);
    saveData();
    populateMonthFilter();
    updateUI();
}

function saveData() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// --- Get Filtered Datasets ---
function getFilteredTransactions() {
    const selectedMonth = monthFilterSelect.value;
    if (selectedMonth === 'all') {
        return transactions;
    }
    return transactions.filter(t => t.date && t.date.startsWith(selectedMonth));
}

// --- UI Engine Redraw ---
function updateUI() {
    const filteredData = getFilteredTransactions();
    
    // 1. Calculate and update Balance Metrics
    const total = filteredData.reduce((acc, item) => acc + item.amount, 0);
    balanceEl.textContent = `$${total.toFixed(2)}`;

    // 2. Render Transaction List Elements (Scrollable Box Component)
    transactionListEl.innerHTML = '';
    if (filteredData.length === 0) {
        transactionListEl.innerHTML = '<li class="transaction-item" style="color: var(--text-muted)">No items found.</li>';
    } else {
        filteredData.forEach(t => {
            const li = document.createElement('li');
            li.className = 'transaction-item';
            
            const itemDate = t.date ? new Date(t.date).toLocaleDateString() : 'N/A';
            
            li.innerHTML = `
                <div class="transaction-info">
                    <h4>${escapeHtml(t.name)}</h4>
                    <span>${escapeHtml(t.category)}</span>
                    <small>${itemDate}</small>
                </div>
                <div class="transaction-actions">
                    <span class="transaction-amount">$${t.amount.toFixed(2)}</span>
                    <button class="btn-delete" onclick="deleteTransaction(${t.id})">Remove</button>
                </div>
            `;
            transactionListEl.appendChild(li);
        });
    }

    // 3. Redraw visual chart canvas element
    updateChart();
}

// --- ChartJS Integration Engine ---
function updateChart() {
    const filteredData = getFilteredTransactions();
    
    // Group expenditure data by active configured lists
    const chartDataMap = {};
    categories.forEach(cat => chartDataMap[cat] = 0);
    
    filteredData.forEach(t => {
        if (chartDataMap[t.category] !== undefined) {
            chartDataMap[t.category] += t.amount;
        } else {
            // Edge safety check: capture if records exist with historical custom labels
            chartDataMap[t.category] = t.amount;
        }
    });

    const activeLabels = Object.keys(chartDataMap).filter(cat => chartDataMap[cat] > 0);
    const activeValues = activeLabels.map(cat => chartDataMap[cat]);

    const ctx = document.getElementById('spending-chart').getContext('2d');

    if (spendingChart) {
        spendingChart.destroy();
    }

    if (activeValues.length === 0) {
        return; // Empty state handles chart teardown clean safely
    }

    // Use dynamically generated distinct theme-agnostic hex palettes
    const backgroundPalette = [
        '#3498db', '#2ecc71', '#9b59b6', '#f1c40f', '#e67e22', 
        '#e74c3c', '#1abc9c', '#34495e', '#fd79a8', '#ffeaa7'
    ];

    spendingChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: activeLabels,
            datasets: [{
                data: activeValues,
                backgroundColor: backgroundPalette.slice(0, activeLabels.length),
                borderWidth: 1,
                borderColor: getComputedStyle(document.documentElement).getPropertyValue('--bg-card').trim()
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: getComputedStyle(document.documentElement).getPropertyValue('--text-main').trim(),
                        font: { size: 12 }
                    }
                }
            }
        }
    });
}

// --- Sanitization Utilities ---
function escapeHtml(str) {
    return str.replace(/&/g, "&amp;")
              .replace(/</g, "&lt;")
              .replace(/>/g, "&gt;")
              .replace(/"/g, "&quot;")
              .replace(/'/g, "&#039;");
}