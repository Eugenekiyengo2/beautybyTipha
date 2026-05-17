const storageKey = "beauty-by-tipha-sales-app-v2-records";
const currency = new Intl.NumberFormat("en-UG", {
  style: "currency",
  currency: "UGX",
  currencyDisplay: "code",
  maximumFractionDigits: 0,
});
const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function makeId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const initialSales = [
  {
    id: makeId(),
    date: "2026-05-03",
    customer: "Amina Kato",
    product: "WIX Bamboo Soap",
    quantity: 3,
    unitPrice: 35000,
    unitCost: 22000,
    status: "Paid",
  },
  {
    id: makeId(),
    date: "2026-05-05",
    customer: "Grace N.",
    product: "WIX Sunscreen",
    quantity: 2,
    unitPrice: 28000,
    unitCost: 17000,
    status: "Pending",
  },
  {
    id: makeId(),
    date: "2026-05-08",
    customer: "Mariam S.",
    product: "WIX Lumi Glow",
    quantity: 4,
    unitPrice: 42000,
    unitCost: 27000,
    status: "Paid",
  },
  {
    id: makeId(),
    date: "2026-05-10",
    customer: "Stella Beauty Shop",
    product: "WIX cocoa butter Big",
    quantity: 6,
    unitPrice: 30000,
    unitCost: 19000,
    status: "Overdue",
  },
];

const elements = {
  form: document.querySelector("#saleForm"),
  formTitle: document.querySelector("#formTitle"),
  submitSale: document.querySelector("#submitSale"),
  cancelEdit: document.querySelector("#cancelEdit"),
  addItem: document.querySelector("#addItem"),
  saleItems: document.querySelector("#saleItems"),
  newSaleButton: document.querySelector("#newSaleButton"),
  openSettings: document.querySelector("#openSettings"),
  exportCsv: document.querySelector("#exportCsv"),
  table: document.querySelector("#salesTable"),
  emptyState: document.querySelector("#emptyState"),
  resultCount: document.querySelector("#resultCount"),
  totalRevenue: document.querySelector("#totalRevenue"),
  totalProfit: document.querySelector("#totalProfit"),
  totalOrders: document.querySelector("#totalOrders"),
  averageSale: document.querySelector("#averageSale"),
  search: document.querySelector("#search"),
  statusFilter: document.querySelector("#statusFilter"),
  fromDate: document.querySelector("#fromDate"),
  toDate: document.querySelector("#toDate"),
  chart: document.querySelector("#revenueChart"),
  mobileNewSale: document.querySelector("#mobileNewSale"),
  mobileViewSales: document.querySelector("#mobileViewSales"),
  mobileExportCsv: document.querySelector("#mobileExportCsv"),
  mobileSettings: document.querySelector("#mobileSettings"),
  receiptSheet: document.querySelector("#receiptSheet"),
  receiptPreview: document.querySelector("#receiptPreview"),
  shareReceipt: document.querySelector("#shareReceipt"),
  saveReceipt: document.querySelector("#saveReceipt"),
  copyReceipt: document.querySelector("#copyReceipt"),
  closeReceipt: document.querySelector("#closeReceipt"),
  settingsSheet: document.querySelector("#settingsSheet"),
  closeSettings: document.querySelector("#closeSettings"),
  settingsSalesCount: document.querySelector("#settingsSalesCount"),
  settingsExportData: document.querySelector("#settingsExportData"),
  settingsRestoreSamples: document.querySelector("#settingsRestoreSamples"),
  settingsClearData: document.querySelector("#settingsClearData"),
  settingsMessage: document.querySelector("#settingsMessage"),
};

let sales = loadSales();
let editingId = null;
let activeReceiptText = "";
let activeReceiptFileName = "beauty-by-tipha-receipt.txt";
let itemDrafts = [];

function loadSales() {
  const saved = localStorage.getItem(storageKey);
  const records = saved ? JSON.parse(saved) : initialSales;
  return records.map(normalizeSale);
}

function saveSales() {
  localStorage.setItem(storageKey, JSON.stringify(sales));
  updateSettingsStats();
}

function normalizeSale(sale) {
  if (Array.isArray(sale.items) && sale.items.length) return sale;

  return {
    ...sale,
    items: [
      {
        product: sale.product,
        quantity: Number(sale.quantity),
        unitPrice: Number(sale.unitPrice),
        unitCost: Number(sale.unitCost),
      },
    ],
  };
}

function saleItems(sale) {
  return Array.isArray(sale.items) && sale.items.length ? sale.items : normalizeSale(sale).items;
}

function saleRevenue(sale) {
  return saleItems(sale).reduce((total, item) => total + Number(item.quantity) * Number(item.unitPrice), 0);
}

function saleProfit(sale) {
  return saleItems(sale).reduce(
    (total, item) => total + Number(item.quantity) * (Number(item.unitPrice) - Number(item.unitCost)),
    0,
  );
}

function saleQuantity(sale) {
  return saleItems(sale).reduce((total, item) => total + Number(item.quantity), 0);
}

function saleProductSummary(sale) {
  const items = saleItems(sale);
  if (items.length === 1) return items[0].product;
  return `${items.length} products: ${items.map((item) => item.product).join(", ")}`;
}

function receiptNumber(sale) {
  const datePart = sale.date.replaceAll("-", "");
  return sale.receiptNo || `BBT-${datePart}-${sale.id.slice(0, 4).toUpperCase()}`;
}

function getFilteredSales() {
  const searchTerm = elements.search.value.trim().toLowerCase();
  const status = elements.statusFilter.value;
  const fromDate = elements.fromDate.value;
  const toDate = elements.toDate.value;

  return sales
    .filter((sale) => {
      const textMatches =
        sale.customer.toLowerCase().includes(searchTerm) ||
        saleItems(sale).some((item) => item.product.toLowerCase().includes(searchTerm));
      const statusMatches = status === "All" || sale.status === status;
      const afterStart = !fromDate || sale.date >= fromDate;
      const beforeEnd = !toDate || sale.date <= toDate;
      return textMatches && statusMatches && afterStart && beforeEnd;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

function render() {
  const filteredSales = getFilteredSales();
  renderMetrics(filteredSales);
  renderTable(filteredSales);
  drawChart(filteredSales);
  updateSettingsStats();
}

function renderMetrics(records) {
  const revenue = records.reduce((total, sale) => total + saleRevenue(sale), 0);
  const profit = records.reduce((total, sale) => total + saleProfit(sale), 0);
  const average = records.length ? revenue / records.length : 0;

  elements.totalRevenue.textContent = currency.format(revenue);
  elements.totalProfit.textContent = currency.format(profit);
  elements.totalOrders.textContent = String(records.length);
  elements.averageSale.textContent = currency.format(average);
}

function renderTable(records) {
  elements.table.innerHTML = records
    .map(
      (sale) => `
        <tr>
          <td data-label="Date">${dateFormatter.format(new Date(`${sale.date}T00:00:00`))}</td>
          <td data-label="Customer">${escapeHtml(sale.customer)}</td>
          <td data-label="Product">${escapeHtml(saleProductSummary(sale))}</td>
          <td data-label="Qty">${saleQuantity(sale)}</td>
          <td data-label="Revenue" class="money">${currency.format(saleRevenue(sale))}</td>
          <td data-label="Profit" class="money">${currency.format(saleProfit(sale))}</td>
          <td data-label="Status"><span class="status-pill status-${sale.status.toLowerCase()}">${sale.status}</span></td>
          <td data-label="Actions">
            <div class="actions">
              <button class="table-action" type="button" data-action="receipt" data-id="${sale.id}">Receipt</button>
              <button class="table-action" type="button" data-action="edit" data-id="${sale.id}">Edit</button>
              <button class="table-action" type="button" data-action="delete" data-id="${sale.id}">Delete</button>
            </div>
          </td>
        </tr>
      `,
    )
    .join("");

  elements.emptyState.classList.toggle("hidden", records.length > 0);
  elements.resultCount.textContent = `${records.length} ${records.length === 1 ? "record" : "records"}`;
}

function drawChart(records) {
  const context = elements.chart.getContext("2d");
  const width = elements.chart.width;
  const height = elements.chart.height;
  context.clearRect(0, 0, width, height);

  const totalsByDate = records.reduce((totals, sale) => {
    totals[sale.date] = (totals[sale.date] || 0) + saleRevenue(sale);
    return totals;
  }, {});
  const points = Object.entries(totalsByDate)
    .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
    .slice(-8);

  context.fillStyle = "#f8fafb";
  context.fillRect(0, 0, width, height);

  if (!points.length) {
    context.fillStyle = "#667085";
    context.font = "700 18px system-ui";
    context.textAlign = "center";
    context.fillText("No revenue to chart", width / 2, height / 2);
    return;
  }

  const padding = 42;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const maxValue = Math.max(...points.map(([, value]) => value), 1);
  const barWidth = Math.max(34, chartWidth / points.length - 16);

  context.strokeStyle = "#d9dee7";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(padding, padding);
  context.lineTo(padding, height - padding);
  context.lineTo(width - padding, height - padding);
  context.stroke();

  points.forEach(([date, value], index) => {
    const x = padding + index * (chartWidth / points.length) + 8;
    const barHeight = (value / maxValue) * chartHeight;
    const y = height - padding - barHeight;

    context.fillStyle = "#176b64";
    roundRect(context, x, y, barWidth, barHeight, 7);
    context.fill();

    context.fillStyle = "#20242b";
    context.font = "800 16px system-ui";
    context.textAlign = "center";
    context.fillText(currency.format(value), x + barWidth / 2, Math.max(22, y - 10));

    context.fillStyle = "#667085";
    context.font = "700 14px system-ui";
    context.fillText(formatShortDate(date), x + barWidth / 2, height - 14);
  });
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function formatShortDate(date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(
    new Date(`${date}T00:00:00`),
  );
}

function handleSubmit(event) {
  event.preventDefault();
  const formData = new FormData(elements.form);
  const items = readItemsFromForm();

  if (!items) {
    elements.submitSale.textContent = "Check values";
    setTimeout(() => {
      elements.submitSale.textContent = editingId ? "Update sale" : "Save sale";
    }, 1200);
    return;
  }

  const sale = {
    id: editingId || makeId(),
    date: formData.get("date"),
    customer: formData.get("customer").trim() || "Walk-in customer",
    product: items[0].product,
    quantity: saleQuantity({ items }),
    unitPrice: items[0].unitPrice,
    unitCost: items[0].unitCost,
    items,
    status: formData.get("status"),
  };
  sale.receiptNo = editingId ? sales.find((record) => record.id === editingId)?.receiptNo : receiptNumber(sale);

  if (editingId) {
    sales = sales.map((existingSale) => (existingSale.id === editingId ? sale : existingSale));
  } else {
    sales = [sale, ...sales];
  }

  saveSales();
  resetForm();
  render();
  showReceipt(sale);
}

function handleTableClick(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const sale = sales.find((record) => record.id === button.dataset.id);
  if (!sale) return;

  if (button.dataset.action === "edit") {
    startEdit(sale);
    return;
  }

  if (button.dataset.action === "receipt") {
    showReceipt(sale);
    return;
  }

  sales = sales.filter((record) => record.id !== sale.id);
  saveSales();
  render();
}

function buildReceiptText(sale) {
  const total = saleRevenue(sale);
  const itemLines = saleItems(sale).flatMap((item, index) => [
    `${index + 1}. ${item.product}`,
    `   Qty: ${item.quantity}`,
    `   Unit price: ${currency.format(item.unitPrice)}`,
    `   Line total: ${currency.format(Number(item.quantity) * Number(item.unitPrice))}`,
  ]);

  return [
    "BEAUTY BY TIPHA",
    "Beauty By Tipha Receipt",
    `Receipt No: ${receiptNumber(sale)}`,
    `Date: ${dateFormatter.format(new Date(`${sale.date}T00:00:00`))}`,
    `Customer: ${sale.customer}`,
    "Items:",
    ...itemLines,
    `Total paid: ${currency.format(total)}`,
    `Payment status: ${sale.status}`,
    "",
    "Issued by Beauty by Tipha",
    "Thank you for shopping with Beauty by Tipha.",
  ].join("\n");
}

function showReceipt(sale) {
  activeReceiptText = buildReceiptText(sale);
  activeReceiptFileName = `${receiptNumber(sale).toLowerCase()}-receipt.txt`;
  elements.receiptPreview.innerHTML = buildReceiptHtml(sale);
  elements.receiptSheet.classList.remove("hidden");
  elements.receiptSheet.scrollIntoView({ behavior: "smooth", block: "center" });
}

function buildReceiptHtml(sale) {
  const total = saleRevenue(sale);
  const receiptRows = [
    ["Receipt No", receiptNumber(sale)],
    ["Date", dateFormatter.format(new Date(`${sale.date}T00:00:00`))],
    ["Customer", sale.customer],
    ["Payment", sale.status],
  ];

  return `
    <div class="receipt-brand">
      <span>BBT</span>
      <div>
        <strong>Beauty by Tipha</strong>
        <small>Beauty By Tipha Receipt</small>
      </div>
    </div>
    <div class="receipt-total">
      <span>Total paid</span>
      <strong>${currency.format(total)}</strong>
    </div>
    <div class="receipt-lines">
      ${receiptRows
        .map(
          ([label, value]) => `
            <div>
              <span>${escapeHtml(String(label))}</span>
              <strong>${escapeHtml(String(value))}</strong>
            </div>
          `,
        )
        .join("")}
    </div>
    <div class="receipt-items">
      ${saleItems(sale)
        .map(
          (item) => `
            <div class="receipt-item">
              <strong>${escapeHtml(item.product)}</strong>
              <span>${item.quantity} x ${currency.format(item.unitPrice)}</span>
              <b>${currency.format(Number(item.quantity) * Number(item.unitPrice))}</b>
            </div>
          `,
        )
        .join("")}
    </div>
    <p class="receipt-note">Thank you for shopping with Beauty by Tipha.</p>
  `;
}

function closeReceipt() {
  elements.receiptSheet.classList.add("hidden");
}

async function shareReceipt() {
  if (!activeReceiptText) return;

  if (navigator.share) {
    await navigator.share({
      title: "Beauty by Tipha receipt",
      text: activeReceiptText,
    });
    return;
  }

  await copyReceipt();
}

async function copyReceipt() {
  if (!activeReceiptText) return;
  await navigator.clipboard.writeText(activeReceiptText);
  elements.copyReceipt.textContent = "Copied";
  setTimeout(() => {
    elements.copyReceipt.textContent = "Copy text";
  }, 1200);
}

function downloadTextFile(content, fileName, type = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function exportJsonData() {
  const payload = {
    app: "Beauty By Tipha Sales",
    exportedAt: new Date().toISOString(),
    sales,
  };
  downloadTextFile(
    JSON.stringify(payload, null, 2),
    `beauty-by-tipha-data-${new Date().toISOString().slice(0, 10)}.json`,
    "application/json;charset=utf-8",
  );
  showSettingsMessage("Data file saved.");
}

function saveReceiptFile() {
  if (!activeReceiptText) return;
  downloadTextFile(activeReceiptText, activeReceiptFileName);
}

function startEdit(sale) {
  editingId = sale.id;
  itemDrafts = saleItems(sale).map((item) => ({ ...item }));
  renderItemInputs();
  elements.formTitle.textContent = "Edit sale";
  elements.submitSale.textContent = "Update sale";
  elements.cancelEdit.classList.remove("hidden");
  elements.form.elements.date.value = sale.date;
  elements.form.elements.customer.value = sale.customer === "Walk-in customer" ? "" : sale.customer;
  elements.form.elements.status.value = sale.status;
  document.querySelector("#entryPanel").scrollIntoView({ behavior: "smooth", block: "start" });
}

function resetForm() {
  editingId = null;
  elements.form.reset();
  elements.form.elements.date.value = new Date().toISOString().slice(0, 10);
  itemDrafts = [emptyItem()];
  renderItemInputs();
  elements.formTitle.textContent = "Add sale";
  elements.submitSale.textContent = "Save sale";
  elements.cancelEdit.classList.add("hidden");
}

function exportCsv() {
  const headers = [
    "Date",
    "Customer",
    "Receipt No",
    "Product",
    "Quantity",
    "Unit price",
    "Unit cost",
    "Revenue",
    "Profit",
    "Status",
  ];
  const rows = getFilteredSales().flatMap((sale) =>
    saleItems(sale).map((item) => [
      sale.date,
      sale.customer,
      receiptNumber(sale),
      item.product,
      item.quantity,
      item.unitPrice,
      item.unitCost,
      Number(item.quantity) * Number(item.unitPrice),
      Number(item.quantity) * (Number(item.unitPrice) - Number(item.unitCost)),
      sale.status,
    ]),
  );
  const csv = [headers, ...rows]
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\n");
  downloadTextFile(csv, `beauty-by-tipha-sales-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv;charset=utf-8");
}

function openSettingsSheet() {
  updateSettingsStats();
  elements.settingsMessage.textContent = "";
  elements.settingsSheet.classList.remove("hidden");
}

function closeSettingsSheet() {
  elements.settingsSheet.classList.add("hidden");
}

function updateSettingsStats() {
  if (!elements.settingsSalesCount) return;
  elements.settingsSalesCount.textContent = String(sales.length);
}

function showSettingsMessage(message) {
  elements.settingsMessage.textContent = message;
}

function clearAllSalesData() {
  if (!confirm("Delete all saved sales from this device?")) return;
  sales = [];
  localStorage.setItem(storageKey, JSON.stringify(sales));
  resetForm();
  render();
  showSettingsMessage("All sales data has been deleted from this device.");
}

function restoreSampleData() {
  if (!confirm("Replace current sales with sample data?")) return;
  sales = initialSales.map(normalizeSale);
  saveSales();
  resetForm();
  render();
  showSettingsMessage("Sample data restored.");
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[character];
  });
}

function emptyItem() {
  return {
    product: "",
    quantity: 1,
    unitPrice: "",
    unitCost: "",
  };
}

function renderItemInputs() {
  elements.saleItems.innerHTML = itemDrafts
    .map(
      (item, index) => `
        <article class="sale-item" data-index="${index}">
          <div class="item-heading">
            <strong>Product ${index + 1}</strong>
            <button class="table-action ${itemDrafts.length === 1 ? "hidden" : ""}" type="button" data-item-action="remove">Remove</button>
          </div>
          <label>
            WIX product
            <input name="product" type="text" list="productList" placeholder="Select or type product" value="${escapeHtml(item.product)}" required />
          </label>
          <div class="split-fields">
            <label>
              Quantity
              <input name="quantity" type="text" inputmode="numeric" value="${escapeHtml(String(item.quantity))}" required />
            </label>
            <label>
              Unit price
              <input name="unitPrice" type="text" inputmode="decimal" placeholder="e.g. 35000 selling price" value="${escapeHtml(String(item.unitPrice))}" required />
            </label>
          </div>
          <label>
            Cost per unit
            <input name="unitCost" type="text" inputmode="decimal" placeholder="e.g. 22000 buying cost" value="${escapeHtml(String(item.unitCost))}" required />
          </label>
        </article>
      `,
    )
    .join("");
}

function syncItemDrafts() {
  itemDrafts = [...elements.saleItems.querySelectorAll(".sale-item")].map((itemElement) => ({
    product: itemElement.querySelector('[name="product"]').value,
    quantity: itemElement.querySelector('[name="quantity"]').value,
    unitPrice: itemElement.querySelector('[name="unitPrice"]').value,
    unitCost: itemElement.querySelector('[name="unitCost"]').value,
  }));
}

function readItemsFromForm() {
  syncItemDrafts();
  const items = itemDrafts.map((item) => ({
    product: item.product.trim(),
    quantity: Number(item.quantity),
    unitPrice: Number(item.unitPrice),
    unitCost: Number(item.unitCost),
  }));

  const hasInvalidItem = items.some(
    (item) =>
      !item.product ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      !Number.isFinite(item.unitPrice) ||
      item.unitPrice < 0 ||
      !Number.isFinite(item.unitCost) ||
      item.unitCost < 0,
  );

  return hasInvalidItem ? null : items;
}

elements.form.addEventListener("submit", handleSubmit);
elements.addItem.addEventListener("click", () => {
  syncItemDrafts();
  itemDrafts.push(emptyItem());
  renderItemInputs();
});
elements.saleItems.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-item-action]");
  if (!button) return;
  const itemElement = button.closest(".sale-item");
  syncItemDrafts();
  itemDrafts.splice(Number(itemElement.dataset.index), 1);
  if (!itemDrafts.length) itemDrafts.push(emptyItem());
  renderItemInputs();
});
elements.table.addEventListener("click", handleTableClick);
elements.cancelEdit.addEventListener("click", resetForm);
function focusEntryForm() {
  resetForm();
  document.querySelector("#entryPanel").scrollIntoView({ behavior: "smooth", block: "start" });
}

elements.newSaleButton.addEventListener("click", focusEntryForm);
elements.mobileNewSale.addEventListener("click", focusEntryForm);
elements.mobileViewSales.addEventListener("click", () => {
  document.querySelector(".table-panel").scrollIntoView({ behavior: "smooth", block: "start" });
});
elements.exportCsv.addEventListener("click", exportCsv);
elements.mobileExportCsv.addEventListener("click", exportCsv);
elements.openSettings.addEventListener("click", openSettingsSheet);
elements.mobileSettings.addEventListener("click", openSettingsSheet);
elements.closeSettings.addEventListener("click", closeSettingsSheet);
elements.settingsExportData.addEventListener("click", exportJsonData);
elements.settingsClearData.addEventListener("click", clearAllSalesData);
elements.settingsRestoreSamples.addEventListener("click", restoreSampleData);
elements.shareReceipt.addEventListener("click", () => {
  shareReceipt().catch(() => copyReceipt().catch(() => {}));
});
elements.saveReceipt.addEventListener("click", saveReceiptFile);
elements.copyReceipt.addEventListener("click", () => {
  copyReceipt().catch(() => {});
});
elements.closeReceipt.addEventListener("click", closeReceipt);
[elements.search, elements.statusFilter, elements.fromDate, elements.toDate].forEach((input) => {
  input.addEventListener("input", render);
});
window.addEventListener("resize", render);

resetForm();
saveSales();
render();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
