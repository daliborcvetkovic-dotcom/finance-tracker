const STORAGE_KEY = 'finance-tracker-transactions';
const RATES_KEY = 'finance-tracker-rates';
const RATES_VERSION_KEY = 'finance-tracker-rates-version';
const DISPLAY_CURRENCY_KEY = 'finance-tracker-display-currency';
const CURRENT_RATES_VERSION = '2026-03-15';

const CURRENCIES = ['RSD', 'EUR', 'CZK', 'USD'];
const CURRENCY_LABELS = { RSD: 'RSD', EUR: 'EUR', CZK: 'CZK', USD: 'USD' };

const DEFAULT_RATES = { RSD: 1, EUR: 117.41, USD: 102.08, CZK: 4.8 };

const categories = {
  income: ['plate', 'freelance', 'ostalo_prihod'],
  expense: ['hrana', 'stan', 'transport', 'zabava', 'zdravlje', 'ostalo_rashod']
};

const categoryLabels = {
  plate: 'Plate',
  freelance: 'Freelance',
  ostalo_prihod: 'Ostali prihodi',
  hrana: 'Hrana',
  stan: 'Stan / računi',
  transport: 'Transport',
  zabava: 'Zabava',
  zdravlje: 'Zdravlje',
  ostalo_rashod: 'Ostali rashodi'
};

let transactions = [];
let currentPeriod = 'day';
let currentDate = new Date();
let exchangeRates = { ...DEFAULT_RATES };
let displayCurrency = 'RSD';

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    transactions = raw ? JSON.parse(raw) : [];
    transactions.forEach(t => { if (!t.currency) t.currency = 'RSD'; });
  } catch (e) {
    transactions = [];
  }
}

function loadRates() {
  try {
    const savedVersion = localStorage.getItem(RATES_VERSION_KEY);
    if (savedVersion !== CURRENT_RATES_VERSION) {
      exchangeRates = { ...DEFAULT_RATES };
      saveRates();
      localStorage.setItem(RATES_VERSION_KEY, CURRENT_RATES_VERSION);
      return;
    }
    const raw = localStorage.getItem(RATES_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      CURRENCIES.forEach(c => { if (saved[c] != null) exchangeRates[c] = Number(saved[c]) || DEFAULT_RATES[c]; });
    }
  } catch (e) {}
}

function saveRates() {
  localStorage.setItem(RATES_KEY, JSON.stringify(exchangeRates));
}

function loadDisplayCurrency() {
  const saved = localStorage.getItem(DISPLAY_CURRENCY_KEY);
  if (saved && CURRENCIES.includes(saved)) displayCurrency = saved;
}

function saveDisplayCurrency() {
  localStorage.setItem(DISPLAY_CURRENCY_KEY, displayCurrency);
}

function convert(amount, fromCurrency, toCurrency) {
  if (!amount || !exchangeRates[fromCurrency] || !exchangeRates[toCurrency]) return 0;
  const inRSD = amount * exchangeRates[fromCurrency];
  return inRSD / exchangeRates[toCurrency];
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function formatMoney(n, currency) {
  const code = currency || displayCurrency;
  const decimals = code === 'RSD' ? 2 : 2;
  const str = new Intl.NumberFormat('sr-RS', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(Number(n));
  return str + ' ' + code;
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('sr-RS', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function getPeriodBounds() {
  const d = new Date(currentDate);
  let start, end;
  if (currentPeriod === 'day') {
    start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    end = new Date(start);
    end.setDate(end.getDate() + 1);
  } else if (currentPeriod === 'month') {
    start = new Date(d.getFullYear(), d.getMonth(), 1);
    end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  } else {
    start = new Date(d.getFullYear(), 0, 1);
    end = new Date(d.getFullYear() + 1, 0, 1);
  }
  return { start, end };
}

function filterByPeriod() {
  const { start, end } = getPeriodBounds();
  return transactions.filter(t => {
    const tDate = new Date(t.date);
    return tDate >= start && tDate < end;
  });
}

function updateSummary() {
  const list = filterByPeriod();
  let income = 0, expense = 0;
  list.forEach(t => {
    const amount = convert(t.amount, t.currency || 'RSD', displayCurrency);
    if (t.type === 'income') income += amount;
    else expense += amount;
  });
  const balance = income - expense;
  document.getElementById('totalIncome').textContent = formatMoney(income);
  document.getElementById('totalExpense').textContent = formatMoney(expense);
  document.getElementById('totalBalance').textContent = formatMoney(balance);
  document.getElementById('totalBalance').style.color = balance >= 0 ? 'var(--income)' : 'var(--expense)';
}

function getPeriodLabel() {
  const d = currentDate;
  if (currentPeriod === 'day') return formatDate(d);
  if (currentPeriod === 'month') return new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString('sr-RS', { month: 'long', year: 'numeric' });
  return d.getFullYear().toString();
}

function renderList() {
  const list = filterByPeriod();
  const ul = document.getElementById('transactionList');
  const empty = document.getElementById('emptyState');
  ul.innerHTML = '';
  list.sort((a, b) => new Date(b.date) - new Date(a.date));
  list.forEach(t => {
    const converted = convert(t.amount, t.currency || 'RSD', displayCurrency);
    const orig = t.currency !== displayCurrency ? ` <span class="meta">(${formatMoney(t.amount, t.currency)})</span>` : '';
    const li = document.createElement('li');
    li.className = t.type;
    li.innerHTML = `
      <div>
        <span class="desc">${categoryLabels[t.category] || t.category}</span>
        ${t.note ? `<span class="meta">${t.note}</span>` : ''}
      </div>
      <div>
        <span class="amount">${t.type === 'income' ? '+' : '-'} ${formatMoney(converted)}${orig}</span>
        <button type="button" data-id="${t.id}" title="Obriši">×</button>
      </div>
    `;
    li.querySelector('button').addEventListener('click', () => deleteTransaction(t.id));
    ul.appendChild(li);
  });
  empty.classList.toggle('visible', list.length === 0);
  document.getElementById('periodLabel').textContent = getPeriodLabel();
}

function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveTransactions();
  updateSummary();
  renderList();
}

function setupPeriodPickers() {
  const periodDate = document.getElementById('periodDate');
  const periodMonth = document.getElementById('periodMonth');
  const periodYear = document.getElementById('periodYear');

  const y = currentDate.getFullYear();
  for (let i = y - 2; i <= y + 2; i++) {
    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = i;
    if (i === y) opt.selected = true;
    periodYear.appendChild(opt);
  }
  for (let m = 0; m < 12; m++) {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = new Date(2000, m, 1).toLocaleDateString('sr-RS', { month: 'long' });
    if (m === currentDate.getMonth()) opt.selected = true;
    periodMonth.appendChild(opt);
  }

  function setInputVisibility() {
    periodDate.classList.toggle('hidden', currentPeriod !== 'day');
    periodMonth.classList.toggle('hidden', currentPeriod !== 'month');
    periodYear.classList.toggle('hidden', currentPeriod === 'day');
    if (currentPeriod === 'day') {
      periodDate.value = currentDate.toISOString().slice(0, 10);
    } else if (currentPeriod === 'month') {
      periodMonth.value = currentDate.getMonth();
      periodYear.value = currentDate.getFullYear();
    } else {
      periodYear.value = currentDate.getFullYear();
    }
  }

  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentPeriod = btn.dataset.period;
      setInputVisibility();
      updateSummary();
      renderList();
    });
  });

  periodDate.addEventListener('change', () => {
    currentDate = new Date(periodDate.value);
    updateSummary();
    renderList();
  });
  periodMonth.addEventListener('change', () => {
    currentDate = new Date(parseInt(periodYear.value), parseInt(periodMonth.value), 1);
    updateSummary();
    renderList();
  });
  periodYear.addEventListener('change', () => {
    if (currentPeriod === 'month') {
      currentDate = new Date(parseInt(periodYear.value), parseInt(periodMonth.value), 1);
    } else {
      currentDate = new Date(parseInt(periodYear.value), 0, 1);
    }
    updateSummary();
    renderList();
  });

  periodDate.value = currentDate.toISOString().slice(0, 10);
  setInputVisibility();
}

function initForm() {
  const form = document.getElementById('transactionForm');
  const dateInput = document.getElementById('date');
  dateInput.value = new Date().toISOString().slice(0, 10);

  document.getElementById('typeIncome').addEventListener('change', updateCategoryOptions);
  document.getElementById('typeExpense').addEventListener('change', updateCategoryOptions);

  function updateCategoryOptions() {
    const type = document.querySelector('input[name="type"]:checked').value;
    const select = document.getElementById('category');
    select.innerHTML = '';
    (categories[type] || []).forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = categoryLabels[cat] || cat;
      select.appendChild(opt);
    });
  }
  updateCategoryOptions();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const type = document.querySelector('input[name="type"]:checked').value;
    const amount = Math.abs(parseFloat(document.getElementById('amount').value) || 0);
    const category = document.getElementById('category').value;
    const date = document.getElementById('date').value;
    const note = document.getElementById('note').value.trim();
    if (!amount || !date) return;
    const transaction = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      type,
      amount,
      currency: document.getElementById('transactionCurrency').value,
      category,
      date,
      note
    };
    transactions.push(transaction);
    saveTransactions();
    updateSummary();
    renderList();
    form.reset();
    dateInput.value = new Date().toISOString().slice(0, 10);
    document.getElementById('typeExpense').checked = true;
    updateCategoryOptions();
  });
}

function setupRatesPanel() {
  const toggle = document.getElementById('ratesToggle');
  const panel = document.getElementById('ratesPanel');
  const inputs = { EUR: document.getElementById('rateEUR'), USD: document.getElementById('rateUSD'), CZK: document.getElementById('rateCZK') };

  function updateRatesFromInputs() {
    ['EUR', 'USD', 'CZK'].forEach(c => {
      const v = parseFloat(inputs[c].value);
      if (!isNaN(v) && v > 0) exchangeRates[c] = v;
    });
    saveRates();
    document.getElementById('previewEUR').textContent = exchangeRates.EUR.toFixed(2);
    document.getElementById('previewUSD').textContent = exchangeRates.USD.toFixed(2);
    document.getElementById('previewCZK').textContent = exchangeRates.CZK.toFixed(4);
    updateSummary();
    renderList();
  }

  toggle.addEventListener('click', () => {
    const open = !panel.classList.toggle('hidden');
    toggle.setAttribute('aria-expanded', open);
  });

  inputs.EUR.value = exchangeRates.EUR;
  inputs.USD.value = exchangeRates.USD;
  inputs.CZK.value = exchangeRates.CZK;
  ['EUR', 'USD', 'CZK'].forEach(c => inputs[c].addEventListener('input', updateRatesFromInputs));
  document.getElementById('previewEUR').textContent = exchangeRates.EUR.toFixed(2);
  document.getElementById('previewUSD').textContent = exchangeRates.USD.toFixed(2);
  document.getElementById('previewCZK').textContent = exchangeRates.CZK.toFixed(4);
}

function setupDisplayCurrency() {
  const sel = document.getElementById('displayCurrency');
  sel.value = displayCurrency;
  sel.addEventListener('change', () => {
    displayCurrency = sel.value;
    saveDisplayCurrency();
    updateSummary();
    renderList();
  });
}

function init() {
  loadRates();
  loadDisplayCurrency();
  loadTransactions();
  setupDisplayCurrency();
  setupPeriodPickers();
  setupRatesPanel();
  initForm();
  updateSummary();
  renderList();
}

init();
