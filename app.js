const productDefaults = {
  "포슬레인 600x600mm": {
    cnfPrice: 22.3,
    boxQuantity: 920,
    taxMultiplier: 1.15,
  },
  "포슬레인 600x1200mm": {
    cnfPrice: 26.5,
    boxQuantity: 26.5,
    taxMultiplier: 1.15,
  },
  "도기질 벽타일 300x600mm": {
    cnfPrice: 17.3,
    boxQuantity: 17.3,
    taxMultiplier: 1.19,
  },
};

const fields = {
  companyName: document.querySelector("#companyName"),
  offerPrice: document.querySelector("#offerPrice"),
  boxVatCost: document.querySelector("#boxVatCost"),
  boxMargin: document.querySelector("#boxMargin"),
  boxMarginRate: document.querySelector("#boxMarginRate"),
  containerMargin: document.querySelector("#containerMargin"),
  itemName: document.querySelector("#itemName"),
  cnfPrice: document.querySelector("#cnfPrice"),
  boxQuantity: document.querySelector("#boxQuantity"),
  exchangeRate: document.querySelector("#exchangeRate"),
  baseFee: document.querySelector("#baseFee"),
  unloadingFee: document.querySelector("#unloadingFee"),
  transportFee: document.querySelector("#transportFee"),
};

const outputs = {
  savedList: document.querySelector("#savedList"),
};

const menus = {
  itemName: document.querySelector("#itemNameMenu"),
  port: document.querySelector("#portMenu"),
};

const buttons = {
  itemName: document.querySelector("#itemNameMenuButton"),
  port: document.querySelector("#portMenuButton"),
};

const storageKey = "tile-cost-items-v2";
let selectedPort = "선택안함";
let lastResult = calculate();

const won = new Intl.NumberFormat("ko-KR", {
  style: "currency",
  currency: "KRW",
  maximumFractionDigits: 0,
});

function cleanNumber(value) {
  return String(value).replace(/,/g, "");
}

function numberValue(field) {
  return Number.parseFloat(cleanNumber(field.value)) || 0;
}

function formatNumberValue(value) {
  const cleanedValue = cleanNumber(value);
  const isNegative = cleanedValue.trim().startsWith("-");
  const cleaned = cleanedValue.replace(/[^\d.]/g, "");
  if (!cleaned) return "";

  const [integerRaw, ...decimalParts] = cleaned.split(".");
  const integer = integerRaw.replace(/^0+(?=\d)/, "") || "0";
  const formattedInteger = `${isNegative ? "-" : ""}${Number(integer).toLocaleString("ko-KR")}`;

  if (decimalParts.length === 0) return formattedInteger;
  return `${formattedInteger}.${decimalParts.join("").slice(0, 4)}`;
}

function setFormattedValue(field, value) {
  field.value = formatNumberValue(value);
}

function formatNumberField(field, fallbackToZero = true) {
  const formatted = formatNumberValue(field.value);
  field.value = formatted || (fallbackToZero ? "0" : "");
  field.setSelectionRange(field.value.length, field.value.length);
}

function getSelectedProduct() {
  return productDefaults[fields.itemName.value.trim()];
}

function calculate() {
  const selectedProduct = getSelectedProduct();
  const taxMultiplier = selectedProduct?.taxMultiplier || 1.15;
  const cnfPrice = numberValue(fields.cnfPrice);
  const boxQuantity = numberValue(fields.boxQuantity);
  const exchangeRate = numberValue(fields.exchangeRate);
  const baseFee = numberValue(fields.baseFee);
  const unloadingFee = numberValue(fields.unloadingFee);
  const transportFee = numberValue(fields.transportFee);
  const cnfTotal = cnfPrice * boxQuantity * exchangeRate * 1.44;
  const taxedAmount = taxMultiplier * cnfTotal;
  const totalCost = taxedAmount + baseFee + unloadingFee + transportFee;
  const boxVatCost = boxQuantity > 0 ? totalCost / boxQuantity : 0;
  const offerPrice = numberValue(fields.offerPrice);
  const boxMargin = offerPrice > 0 ? offerPrice - boxVatCost : 0;
  const marginSalePrice = boxVatCost + boxMargin;
  const boxMarginRate = boxVatCost > 0 ? ((marginSalePrice - boxVatCost) / boxVatCost) * 100 : 0;
  const containerMargin = boxMargin * 920;

  return {
    companyName: fields.companyName.value.trim(),
    itemName: fields.itemName.value.trim() || "이름 없는 품목",
    cnfPrice,
    boxQuantity,
    exchangeRate,
    taxMultiplier,
    cnfTotal,
    taxedAmount,
    baseFee,
    unloadingFee,
    transportFee,
    totalCost,
    boxVatCost,
    offerPrice,
    boxMargin,
    marginSalePrice,
    boxMarginRate,
    containerMargin,
    selectedPort,
    savedAt: new Date().toISOString(),
    inputs: {
      companyName: fields.companyName.value,
      offerPrice: fields.offerPrice.value,
      itemName: fields.itemName.value,
      cnfPrice: fields.cnfPrice.value,
      boxQuantity: fields.boxQuantity.value,
      exchangeRate: fields.exchangeRate.value,
      baseFee: fields.baseFee.value,
      unloadingFee: fields.unloadingFee.value,
      transportFee: fields.transportFee.value,
      selectedPort,
    },
  };
}

function render() {
  lastResult = calculate();
  fields.boxVatCost.value = won.format(lastResult.boxVatCost);
  fields.boxMargin.value = won.format(lastResult.boxMargin);
  fields.boxMarginRate.value = `${lastResult.boxMarginRate.toFixed(1)}%`;
  fields.containerMargin.value = won.format(lastResult.containerMargin);
}

function closeMenu(menu) {
  menu.hidden = true;
}

function closeAllMenus() {
  Object.values(menus).forEach(closeMenu);
}

function toggleMenu(menu) {
  const shouldOpen = menu.hidden;
  closeAllMenus();
  menu.hidden = !shouldOpen;
}

function applyProductDefaults(productName) {
  const defaults = productDefaults[productName];
  if (!defaults) return;
  fields.itemName.value = productName;
  setFormattedValue(fields.cnfPrice, defaults.cnfPrice);
  setFormattedValue(fields.boxQuantity, defaults.boxQuantity);
  render();
}

function savedItems() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || [];
  } catch {
    return [];
  }
}

function setSavedItems(items) {
  localStorage.setItem(storageKey, JSON.stringify(items));
}

function renderSaved() {
  const items = savedItems();
  outputs.savedList.innerHTML = "";

  if (items.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = "저장된 품목이 없습니다.";
    outputs.savedList.append(empty);
    return;
  }

  items.forEach((item, index) => {
    const li = document.createElement("li");
    const companyName = item.companyName || "업체명 없음";
    const offerPrice = Number(item.offerPrice) || 0;
    const boxMarginRate = Number(item.boxMarginRate) || 0;
    const containerMargin = Number(item.containerMargin) || 0;

    li.innerHTML = `
      <div class="saved-main">
        <span>${companyName}</span>
        <span>${item.itemName}</span>
      </div>
      <div class="saved-metrics">
        <span><b>박스원가</b>${won.format(item.boxVatCost || 0)}</span>
        <span><b>제시가격</b>${won.format(offerPrice)}</span>
        <span><b>마진율</b>${boxMarginRate.toFixed(1)}%</span>
        <span><b>1con 마진</b>${won.format(containerMargin)}</span>
      </div>
      <div class="saved-actions">
        <button type="button" data-action="load">불러오기</button>
        <button type="button" data-action="delete">삭제</button>
      </div>
    `;

    li.querySelector('[data-action="load"]').addEventListener("click", () => loadSaved(index));
    li.querySelector('[data-action="delete"]').addEventListener("click", () => deleteSaved(index));
    outputs.savedList.append(li);
  });
}

function deleteSaved(index) {
  const items = savedItems();
  items.splice(index, 1);
  setSavedItems(items);
  renderSaved();
}

function loadSaved(index) {
  const item = savedItems()[index];
  if (!item) return;
  Object.entries(item.inputs).forEach(([key, value]) => {
    if (fields[key]) fields[key].value = value;
  });
  document.querySelectorAll("[data-number-format]").forEach(formatNumberField);
  selectedPort = item.inputs.selectedPort || "선택안함";
  closeAllMenus();
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function saveCurrent() {
  const items = savedItems();
  items.unshift(lastResult);
  setSavedItems(items.slice(0, 30));
  renderSaved();
}

async function shareCurrent() {
  const text = [
    lastResult.companyName ? `[${lastResult.companyName}]` : "",
    `[${lastResult.itemName}]`,
    `박스원가(VAT포함): ${won.format(lastResult.boxVatCost)}`,
    `박스당 마진: ${won.format(lastResult.boxMargin)}`,
    `박스당 마진율: ${lastResult.boxMarginRate.toFixed(1)}%`,
    `1con 당 실제 마진: ${won.format(lastResult.containerMargin)}`,
    `총 원가: ${won.format(lastResult.totalCost)}`,
    `항구: ${lastResult.selectedPort}`,
  ].filter(Boolean).join("\n");

  if (navigator.share) {
    await navigator.share({ title: "타일 수입 원가 계산", text });
  } else {
    await navigator.clipboard.writeText(text);
    alert("계산 결과를 클립보드에 복사했습니다.");
  }
}

function resetForm() {
  document.querySelector("#costForm").reset();
  fields.offerPrice.value = "0";
  document.querySelectorAll("[data-number-format]").forEach(formatNumberField);
  selectedPort = "선택안함";
  closeAllMenus();
  render();
}

Object.values(fields).forEach((field) => field.addEventListener("input", render));
document.querySelectorAll("[data-number-format]").forEach((field) => {
  formatNumberField(field);
  field.addEventListener("input", () => {
    formatNumberField(field, false);
    render();
  });
});

buttons.itemName.addEventListener("click", () => toggleMenu(menus.itemName));
menus.itemName.querySelectorAll("button").forEach((button) => {
  button.addEventListener("click", () => {
    applyProductDefaults(button.dataset.value);
    closeAllMenus();
  });
});

buttons.port.addEventListener("click", () => toggleMenu(menus.port));
menus.port.querySelectorAll("button").forEach((button) => {
  button.addEventListener("click", () => {
    selectedPort = button.dataset.label;
    setFormattedValue(fields.unloadingFee, button.dataset.value);
    closeAllMenus();
    render();
  });
});

document.addEventListener("click", (event) => {
  if (!event.target.closest("[data-menu-wrap]")) closeAllMenus();
});
document.querySelector("#saveButton").addEventListener("click", saveCurrent);
document.querySelector("#shareButton").addEventListener("click", shareCurrent);
document.querySelector("#resetButton").addEventListener("click", resetForm);
document.querySelector("#clearSavedButton").addEventListener("click", () => {
  setSavedItems([]);
  renderSaved();
});

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

render();
renderSaved();
