// ===== STATE MANAGEMENT =====
const appState = {
  currentUser: null,
  currentRole: null,
  currentPage: "pos",
  salesData: [],
  promotions: [
    {
      code: "PROMO-ARR-001",
      name: "Oferta Arroz Integral",
      type: "percentage",
      value: 15,
      start: "2025-11-20",
      end: "2025-11-30",
      products: ["SKU-001"],
      active: true,
    },
    {
      code: "PROMO-ACEI-002",
      name: "Descuento Aceite",
      type: "fixed",
      value: 2.5,
      start: "2025-11-15",
      end: "2025-12-31",
      products: ["SKU-002"],
      active: true,
    },
  ],
  saleInProgress: false,
  saleItems: [],
  undoData: null,
  undoTimer: null,
  currentReturnSale: null,
  currentReturnDni: null,
}

// Mock data for products
const mockProducts = {
  "SKU-001": { code: "SKU-001", name: "Arroz 1kg", price: 3.5 },
  "SKU-002": { code: "SKU-002", name: "Aceite Girasol 1L", price: 8.99 },
  "SKU-003": { code: "SKU-003", name: "Azúcar 1kg", price: 4.2 },
  "SKU-004": { code: "SKU-004", name: "Leche Fresca 1L", price: 2.99 },
  "SKU-005": { code: "SKU-005", name: "Pan Francés 500g", price: 1.5 },
}

// Mock data for cashiers
const mockCashiers = ["Juan Pérez", "María García", "Carlos López", "Ana Martínez", "Roberto Sánchez"]

// ===== INITIALIZATION =====
document.addEventListener("DOMContentLoaded", () => {
  initializeApp()
})

function initializeApp() {
  attachEventListeners()
  applyTheme()
}

function attachEventListeners() {
  // Login form
  document.getElementById("loginForm").addEventListener("submit", handleLogin)

  // Sidebar menu
  document.querySelectorAll(".menu-item").forEach((item) => {
    item.addEventListener("click", handleMenuClick)
  })

  // Menu toggle
  document.getElementById("menuToggle").addEventListener("click", toggleSidebar)

  // Logout button
  document.getElementById("logoutBtn").addEventListener("click", handleLogout)

  // POS page
  document.getElementById("addItemBtn").addEventListener("click", addPosItem)
  document.getElementById("skuInput").addEventListener("keypress", (e) => {
    if (e.key === "Enter") addPosItem()
  })
  document.getElementById("pauseBtn").addEventListener("click", pauseSale)
  document.getElementById("resumeBtn").addEventListener("click", resumeSale)
  document.getElementById("cancelBtn").addEventListener("click", cancelSale)
  document.getElementById("finalizeBtn").addEventListener("click", finalizeSale)

  document.getElementById("receiptType").addEventListener("change", handleReceiptTypeChange)

  // Promotions
  document.getElementById("createPromoBtn").addEventListener("click", openPromoModal)
  document.getElementById("promoForm").addEventListener("submit", handleCreatePromo)

  // Returns
  document.getElementById("searchReturnBtn").addEventListener("click", searchReturn)
  document.getElementById("processReturnBtn").addEventListener("click", processReturn)
  document.getElementById("cancelReturnBtn").addEventListener("click", cancelReturn)

  // Reports
  document.getElementById("generateReportBtn").addEventListener("click", generateReport)
  document.getElementById("exportCSVBtn").addEventListener("click", () => exportReport("csv"))
  document.getElementById("exportPDFBtn").addEventListener("click", () => exportReport("pdf"))

  initializeCashierDropdown()

  // Modal confirmations
  document.getElementById("confirmCancel").addEventListener("click", closeConfirmModal)
  document.getElementById("confirmOK").addEventListener("click", confirmAction)
}

function applyTheme() {
  // Themes are already defined in CSS
}

// ===== AUTHENTICATION =====
function handleLogin(e) {
  e.preventDefault()
  clearErrors()

  const username = document.getElementById("username").value.trim()
  const password = document.getElementById("password").value.trim()
  const role = document.getElementById("userRole").value // Get selected role

  let isValid = true

  if (!username) {
    showError("usernameError", "El usuario es requerido")
    isValid = false
  }

  if (!password) {
    showError("passwordError", "La contraseña es requerida")
    isValid = false
  }

  if (!role) {
    // Validate role selection
    showError("userRoleError", "Debe seleccionar un rol")
    isValid = false
  }

  if (!isValid) return

  // Simulate login
  appState.currentUser = username
  appState.currentRole = role // Store role
  showMainApp()
  document.getElementById("userName").textContent = username
  document.getElementById("userRoleBadge").textContent = role === "cajero" ? "Cajero" : "Supervisor" // Show role in header
  filterMenuByRole() // Show only relevant menu items
}

function filterMenuByRole() {
  // New function to show/hide menu items by role
  const menuItems = document.querySelectorAll(".menu-item")
  menuItems.forEach((item) => {
    const allowedRoles = item.dataset.roles.split(",")
    if (allowedRoles.includes(appState.currentRole)) {
      item.style.display = "flex"
    } else {
      item.style.display = "none"
    }
  })

  // Navigate to first available page
  const firstVisibleItem = document.querySelector(".menu-item[style*='display: flex']")
  if (firstVisibleItem) {
    const firstPage = firstVisibleItem.dataset.page
    navigateTo(firstPage)
    firstVisibleItem.classList.add("active")
  }
}

function handleLogout() {
  appState.currentUser = null
  appState.currentRole = null // Clear role on logout
  appState.currentPage = "pos"
  appState.saleItems = []
  appState.currentReturnSale = null
  appState.currentReturnDni = null
  document.getElementById("loginScreen").style.display = "flex"
  document.getElementById("mainApp").style.display = "none"
  document.getElementById("loginForm").reset()
}

function showMainApp() {
  document.getElementById("loginScreen").style.display = "none"
  document.getElementById("mainApp").style.display = "flex"
  navigateTo("pos")
}

// ===== NAVIGATION =====
function handleMenuClick(e) {
  const menuItem = e.currentTarget

  // Check if menu item is visible (allowed for this role)
  if (menuItem.style.display === "none") return

  const pageId = menuItem.dataset.page
  navigateTo(pageId)

  // Close sidebar on mobile after selection
  if (window.innerWidth <= 768) {
    document.getElementById("sidebar").classList.remove("open")
  }
}

function navigateTo(pageId) {
  // Hide all pages
  document.querySelectorAll(".page").forEach((page) => {
    page.classList.remove("active")
  })

  // Remove active state from menu
  document.querySelectorAll(".menu-item").forEach((item) => {
    item.classList.remove("active")
  })

  // Show selected page
  const page = document.getElementById(pageId)
  if (page) {
    page.classList.add("active")
  }

  // Set active menu item
  const menuItem = document.querySelector(`[data-page="${pageId}"]`)
  if (menuItem) {
    menuItem.classList.add("active")
  }

  appState.currentPage = pageId
}

function toggleSidebar() {
  const sidebar = document.getElementById("sidebar")
  sidebar.classList.toggle("open")
}

// ===== POS / VENTA =====
function addPosItem() {
  const skuInput = document.getElementById("skuInput")
  const sku = skuInput.value.trim().toUpperCase()

  if (!sku) {
    alert("Ingrese un código SKU")
    return
  }

  if (!mockProducts[sku]) {
    alert("SKU no encontrado")
    return
  }

  // Disable button to prevent double-click
  const btn = document.getElementById("addItemBtn")
  btn.disabled = true
  btn.classList.add("disabled")

  setTimeout(() => {
    btn.disabled = false
    btn.classList.remove("disabled")
  }, 2000)

  const product = mockProducts[sku]
  const existingItem = appState.saleItems.find((item) => item.code === sku)

  let promoCode = ""
  const applicablePromo = appState.promotions.find(
    (promo) =>
      promo.products.includes(sku) &&
      promo.active &&
      new Date() >= new Date(promo.start) &&
      new Date() <= new Date(promo.end),
  )
  if (applicablePromo) {
    promoCode = applicablePromo.code
  }

  if (existingItem) {
    existingItem.qty += 1
  } else {
    appState.saleItems.push({
      code: sku,
      description: product.name,
      price: product.price,
      qty: 1,
      promoCode: promoCode, // Set auto-applied promo code
      discountPercent: 0,
    })
  }

  updatePosTable()
  skuInput.value = ""
  skuInput.focus()
}

function removeItem(btn) {
  const row = btn.closest("tr")
  const index = Array.from(row.parentElement.children).indexOf(row) - 1

  if (index >= 0) {
    appState.undoData = appState.saleItems[index]
    appState.saleItems.splice(index, 1)
    updatePosTable()
    showUndoNotification("Item eliminado")
  }
}

function updatePosTable() {
  const tbody = document.getElementById("posItems")
  const template = tbody.querySelector(".template")

  // Clear existing rows
  const existingRows = tbody.querySelectorAll("tr:not(.template)")
  existingRows.forEach((row) => row.remove())

  let subtotal = 0
  let totalDiscounts = 0

  appState.saleItems.forEach((item, index) => {
    const row = template.cloneNode(true)
    row.classList.remove("template")
    row.style.display = ""

    row.querySelector(".code").textContent = item.code
    row.querySelector(".description").textContent = item.description
    row.querySelector(".qty").value = item.qty
    row.querySelector(".price").textContent = "S/" + item.price.toFixed(2)
    row.querySelector(".promo-code").value = item.promoCode

    let discountAmount = 0
    if (item.promoCode) {
      const promo = getPromotionByCode(item.promoCode)
      if (promo && promo.products.includes(item.code)) {
        if (promo.type === "percentage") {
          discountAmount = (item.price * item.qty * promo.value) / 100
          item.discountPercent = promo.value
        } else {
          discountAmount = promo.value * item.qty
          item.discountPercent = (discountAmount / (item.price * item.qty)) * 100
        }
      } else {
        row.querySelector(".promo-code").style.borderColor = "#d32f2f"
        item.promoCode = ""
      }
    }

    const itemSubtotal = item.price * item.qty - discountAmount
    row.querySelector(".discount").textContent = item.discountPercent > 0 ? item.discountPercent.toFixed(0) + "%" : "0%"
    row.querySelector(".subtotal").textContent = "S/" + itemSubtotal.toFixed(2)

    subtotal += itemSubtotal
    totalDiscounts += discountAmount

    tbody.appendChild(row)

    // Update item on input change
    row.querySelector(".qty").addEventListener("change", (e) => {
      item.qty = Number.parseInt(e.target.value) || 0
      updatePosTable()
    })

    row.querySelector(".promo-code").addEventListener("change", (e) => {
      item.promoCode = e.target.value.trim()
      updatePosTable()
    })
  })

  document.getElementById("subtotal").textContent = "S/" + subtotal.toFixed(2)
  document.getElementById("discounts").textContent = "S/" + totalDiscounts.toFixed(2)
  document.getElementById("total").textContent = "S/" + subtotal.toFixed(2)
}

function pauseSale() {
  appState.saleInProgress = false
  document.getElementById("pauseBtn").style.display = "none"
  document.getElementById("resumeBtn").style.display = "inline-flex"
  document.getElementById("skuInput").disabled = true
  document.getElementById("addItemBtn").disabled = true
}

function resumeSale() {
  appState.saleInProgress = true
  document.getElementById("pauseBtn").style.display = "inline-flex"
  document.getElementById("resumeBtn").style.display = "none"
  document.getElementById("skuInput").disabled = false
  document.getElementById("addItemBtn").disabled = false
  document.getElementById("skuInput").focus()
}

function cancelSale() {
  if (confirm("¿Desea anular esta venta?")) {
    appState.undoData = {
      items: [...appState.saleItems],
      timestamp: new Date(),
    }
    appState.saleItems = []
    updatePosTable()
    showUndoNotification("Venta anulada")
    resumeSale()
  }
}

function finalizeSale() {
  if (appState.saleItems.length === 0) {
    alert("Agregue items a la venta")
    return
  }

  clearErrors()
  const receiptType = document.getElementById("receiptType").value
  const customerDni = document.getElementById("customerDni").value.trim()
  const customerRuc = document.getElementById("customerRuc").value.trim()
  const paymentMethod = document.getElementById("paymentMethod").value

  let isValid = true

  if (receiptType === "factura" && !customerRuc) {
    showError("customerRucError", "RUC es obligatorio para factura")
    isValid = false
  }

  if (receiptType === "factura" && customerRuc && customerRuc.length !== 11) {
    showError("customerRucError", "RUC debe tener 11 dígitos")
    isValid = false
  }

  if (customerDni && customerDni.length !== 8) {
    showError("customerDniError", "DNI debe tener 8 dígitos")
    isValid = false
  }

  if (!paymentMethod) {
    showError("paymentMethodError", "Seleccione un método de pago")
    isValid = false
  }

  if (!isValid) return

  const statusDiv = document.getElementById("saleStatusMessage")
  const finalizeBtn = document.getElementById("finalizeBtn")

  statusDiv.textContent = "Procesando..."
  statusDiv.className = "status-message processing"
  statusDiv.style.display = "block"

  finalizeBtn.disabled = true

  setTimeout(() => {
    let subtotal = 0
    let totalDiscounts = 0

    appState.saleItems.forEach((item) => {
      const itemSubtotal = item.price * item.qty
      subtotal += itemSubtotal

      if (item.promoCode) {
        const promo = getPromotionByCode(item.promoCode)
        if (promo && promo.products.includes(item.code)) {
          if (promo.type === "percentage") {
            totalDiscounts += (itemSubtotal * promo.value) / 100
          } else {
            totalDiscounts += promo.value * item.qty
          }
        }
      }
    })

    const total = subtotal - totalDiscounts

    const saleId = "BOL-" + Date.now()
    const sale = {
      id: saleId,
      items: [...appState.saleItems],
      subtotal: subtotal,
      discounts: totalDiscounts,
      total: total,
      date: new Date(),
      cashier: appState.currentUser,
      receiptType: receiptType,
      customerDni: customerDni || null,
      customerRuc: customerRuc || null,
      paymentMethod: paymentMethod,
    }

    appState.salesData.push(sale)
    appState.saleItems = []

    statusDiv.textContent = "✓ Venta registrada: " + saleId
    statusDiv.className = "status-message success"

    updatePosTable()
    resumeSale()

    finalizeBtn.disabled = false

    showReceipt(sale)

    document.getElementById("receiptType").value = "boleta"
    document.getElementById("customerDni").value = ""
    document.getElementById("customerRuc").value = ""
    document.getElementById("paymentMethod").value = ""
    handleReceiptTypeChange()

    setTimeout(() => {
      statusDiv.style.display = "none"
    }, 3000)
  }, 2000)
}

function showReceipt(sale) {
  const receiptType = sale.receiptType === "factura" ? "FACTURA" : "BOLETA"
  const customerInfo = sale.customerRuc
    ? `RUC: ${sale.customerRuc}`
    : sale.customerDni
      ? `DNI: ${sale.customerDni}`
      : "Sin identificación"

  document.getElementById("receiptNumber").textContent = sale.id
  document.getElementById("receiptType").textContent = receiptType
  document.getElementById("receiptCustomer").textContent = customerInfo
  document.getElementById("receiptDate").textContent = sale.date.toLocaleDateString("es-PE")
  document.getElementById("receiptTime").textContent = sale.date.toLocaleTimeString("es-PE")
  document.getElementById("receiptCashier").textContent = sale.cashier

  const itemsBody = document.getElementById("receiptItemsBody")
  itemsBody.innerHTML = ""

  sale.items.forEach((item) => {
    const tr = document.createElement("tr")
    tr.innerHTML = `
            <td>${item.description}</td>
            <td>${item.qty}</td>
            <td>S/${item.price.toFixed(2)}</td>
            <td>S/${(item.price * item.qty).toFixed(2)}</td>
        `
    itemsBody.appendChild(tr)
  })

  document.getElementById("receiptSubtotal").textContent = "S/" + sale.subtotal.toFixed(2)
  document.getElementById("receiptDiscounts").textContent = "S/" + sale.discounts.toFixed(2)
  document.getElementById("receiptTotal").textContent = "S/" + sale.total.toFixed(2)

  const paymentMethodLabel = {
    efectivo: "Efectivo",
    tarjeta_debito: "Tarjeta de Débito",
    tarjeta_credito: "Tarjeta de Crédito",
    transferencia: "Transferencia Bancaria",
    billetera_digital: "Billetera Digital",
  }
  document.getElementById("receiptPaymentMethod").textContent =
    paymentMethodLabel[sale.paymentMethod] || sale.paymentMethod

  const validationCode = "V" + Math.random().toString(36).substring(2, 11).toUpperCase()
  document.getElementById("validationCode").textContent = validationCode

  document.getElementById("receiptModal").style.display = "flex"

  document.getElementById("printReceiptBtn").onclick = () => {
    window.print()
  }
}

// ===== PROMOTIONS =====
function openPromoModal() {
  document.getElementById("createPromoModal").style.display = "flex"
}

function closeModal(modalId) {
  document.getElementById(modalId).style.display = "none"
}

function handleCreatePromo(e) {
  e.preventDefault()
  clearPromoErrors()

  const code = document.getElementById("promoCode").value.trim()
  const name = document.getElementById("promoName").value.trim()
  const type = document.getElementById("promoType").value
  const value = document.getElementById("promoValue").value
  const start = document.getElementById("promoStart").value
  const end = document.getElementById("promoEnd").value

  const products = Array.from(document.querySelectorAll('input[name="product"]:checked')).map((cb) => cb.value)

  let isValid = true

  if (!code) {
    showError("promoCodeError", "Código requerido")
    isValid = false
  }
  if (!name) {
    showError("promoNameError", "Nombre requerido")
    isValid = false
  }
  if (!type) {
    showError("promoTypeError", "Tipo requerido")
    isValid = false
  }
  if (!value || value <= 0) {
    showError("promoValueError", "Valor debe ser mayor a 0")
    isValid = false
  }
  if (!start) {
    showError("promoStartError", "Fecha inicio requerida")
    isValid = false
  }
  if (!end) {
    showError("promoEndError", "Fecha fin requerida")
    isValid = false
  }
  if (start && end && new Date(start) > new Date(end)) {
    showError("promoEndError", "Fin debe ser >= Inicio")
    isValid = false
  }
  if (products.length === 0) {
    showError("promoProductsError", "Debe seleccionar al menos un producto")
    isValid = false
  }

  if (!isValid) return

  appState.promotions.push({
    code: code.toUpperCase(),
    name,
    type,
    value: Number.parseFloat(value),
    start,
    end,
    products,
    active: true,
  })

  closeModal("createPromoModal")
  document.getElementById("promoForm").reset()
  alert("Promoción creada: " + name)
}

// ===== RETURNS =====
function searchReturn() {
  const receipt = document.getElementById("receiptSearch").value.trim()
  const dni = document.getElementById("dniSearch").value.trim()

  if (!receipt && !dni) {
    alert("Ingrese N° boleta o DNI")
    return
  }

  // Mock search - find a sale matching receipt or similar logic
  const sale = appState.salesData.find((s) => s.id.includes(receipt)) || {
    id: "BOL-2025-001",
    items: [
      { code: "SKU-001", description: "Arroz 1kg", price: 3.5, qty: 2 },
      { code: "SKU-002", description: "Aceite Girasol", price: 8.99, qty: 1 },
    ],
    total: 16.49,
    date: new Date(),
    cashier: "Juan Pérez",
  }

  if (!sale) {
    document.getElementById("noResults").style.display = "block"
    document.getElementById("returnDetails").style.display = "none"
    return
  }

  // Show return details
  document.getElementById("noResults").style.display = "none"
  document.getElementById("returnDetails").style.display = "block"

  document.getElementById("receiptNum").textContent = sale.id
  document.getElementById("clientDni").textContent = dni || "1234567"
  document.getElementById("saleDate").textContent = sale.date ? sale.date.toLocaleDateString("es-PE") : "20/11/2025"
  document.getElementById("totalAmount").textContent = "S/" + sale.total.toFixed(2)

  const tbody = document.getElementById("returnItems")
  const template = tbody.querySelector(".template")
  tbody.querySelectorAll("tr:not(.template)").forEach((r) => r.remove())

  sale.items.forEach((item) => {
    const row = template.cloneNode(true)
    row.classList.remove("template")
    row.style.display = ""

    row.querySelector(".code").textContent = item.code
    row.querySelector(".description").textContent = item.description
    row.querySelector(".sold-qty").textContent = item.qty

    tbody.appendChild(row)
  })

  appState.currentReturnSale = sale
  appState.currentReturnDni = dni || "1234567"
}

function processReturn() {
  const tbody = document.getElementById("returnItems")
  const rows = tbody.querySelectorAll("tr:not(.template)")
  const refundPaymentMethod = document.getElementById("refundPaymentMethod").value

  const returnItems = []
  let totalReturned = 0

  rows.forEach((row) => {
    const returnQty = Number.parseInt(row.querySelector(".return-qty").value) || 0
    const reason = row.querySelector(".return-reason").value

    if (returnQty > 0 && reason) {
      const code = row.querySelector(".code").textContent
      const description = row.querySelector(".description").textContent
      const saleItem = appState.currentReturnSale.items.find((item) => item.code === code)

      if (saleItem) {
        const itemTotal = saleItem.price * returnQty
        returnItems.push({
          code,
          description,
          returnQty,
          price: saleItem.price,
          subtotal: itemTotal,
          reason,
        })
        totalReturned += itemTotal
      }
    }
  })

  if (returnItems.length === 0) {
    alert("Seleccione al menos un item para devolver")
    return
  }

  showReturnReceipt(returnItems, totalReturned, refundPaymentMethod)

  document.getElementById("returnDetails").style.display = "none"
  document.getElementById("receiptSearch").value = ""
  document.getElementById("dniSearch").value = ""
}

function showReturnReceipt(returnItems, totalReturned, refundPaymentMethod) {
  const returnNumber = "DEV-" + Date.now()

  document.getElementById("returnReceiptNumber").textContent = returnNumber
  document.getElementById("returnOriginalReceipt").textContent = appState.currentReturnSale.id
  document.getElementById("returnReceiptDate").textContent = new Date().toLocaleDateString("es-PE")
  document.getElementById("returnReceiptTime").textContent = new Date().toLocaleTimeString("es-PE")
  document.getElementById("returnReceiptCashier").textContent = appState.currentUser
  document.getElementById("returnReceiptDni").textContent = appState.currentReturnDni

  const tbody = document.getElementById("returnReceiptItemsBody")
  tbody.innerHTML = ""

  returnItems.forEach((item) => {
    const tr = document.createElement("tr")
    tr.innerHTML = `
            <td>${item.code}</td>
            <td>${item.description}</td>
            <td>${item.returnQty}</td>
            <td>S/${item.price.toFixed(2)}</td>
            <td>S/${item.subtotal.toFixed(2)}</td>
            <td>${item.reason}</td>
        `
    tbody.appendChild(tr)
  })

  document.getElementById("returnReceiptTotal").textContent = "S/" + totalReturned.toFixed(2)

  const paymentMethodLabel = {
    efectivo: "Efectivo",
    tarjeta_debito: "Tarjeta de Débito",
    tarjeta_credito: "Tarjeta de Crédito",
    transferencia: "Transferencia Bancaria",
    billetera_digital: "Billetera Digital",
  }
  document.getElementById("returnReceiptRefundMethod").textContent =
    paymentMethodLabel[refundPaymentMethod] || refundPaymentMethod

  const validationCode = "D" + Math.random().toString(36).substring(2, 11).toUpperCase()
  document.getElementById("returnValidationCode").textContent = validationCode

  document.getElementById("returnReceiptModal").style.display = "flex"

  document.getElementById("printReturnReceiptBtn").onclick = () => {
    window.print()
  }
}

function cancelReturn() {
  document.getElementById("returnDetails").style.display = "none"
}

// ===== REPORTS =====
function generateReport() {
  const from = document.getElementById("dateFrom").value
  const to = document.getElementById("dateTo").value

  if (!from || !to) {
    alert("Seleccione rango de fechas")
    return
  }

  const cashier = document.getElementById("cashierFilter").value // Get value from dropdown

  const reportData = appState.salesData.filter((sale) => {
    const saleDate = sale.date.toISOString().split("T")[0]
    const fromDate = from
    const toDate = to
    const matchDate = saleDate >= fromDate && saleDate <= toDate

    const matchCashier = !cashier || sale.cashier === cashier // Exact match from dropdown

    return matchDate && matchCashier
  })

  if (reportData.length === 0) {
    alert("No hay datos para el período seleccionado")
    return
  }

  const tbody = document.getElementById("reportTableBody")
  tbody.innerHTML = ""

  reportData.forEach((row) => {
    const tr = document.createElement("tr")
    tr.innerHTML = `
            <td>${row.id}</td>
            <td>${row.date.toLocaleDateString("es-PE")}</td>
            <td>${row.cashier}</td>
            <td>S/${row.total.toFixed(2)}</td>
            <td>${row.items.length}</td>
        `
    tbody.appendChild(tr)
  })

  document.getElementById("reportResults").style.display = "block"
}

function exportReport(format) {
  const table = document.getElementById("reportTable")
  const rows = Array.from(table.querySelectorAll("tr"))
  let content = ""

  if (format === "csv") {
    content = rows
      .map((row) => {
        return Array.from(row.querySelectorAll("th, td"))
          .map((cell) => '"' + cell.textContent.trim() + '"')
          .join(",")
      })
      .join("\n")

    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" })
    downloadFile(blob, "reporte.csv")
  } else if (format === "pdf") {
    content = "<html><body><table border='1' style='border-collapse: collapse;'>"
    content += rows
      .map((row) => {
        return (
          "<tr>" +
          Array.from(row.querySelectorAll("th, td"))
            .map((cell) => "<td style='padding: 8px;'>" + cell.textContent + "</td>")
            .join("") +
          "</tr>"
        )
      })
      .join("")
    content += "</table></body></html>"

    const blob = new Blob([content], { type: "text/html;charset=utf-8;" })
    downloadFile(blob, "reporte.pdf")
  }
}

function downloadFile(blob, filename) {
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  window.URL.revokeObjectURL(url)
  document.body.removeChild(a)
}

// ===== UTILITIES =====
function showError(elementId, message) {
  const errorEl = document.getElementById(elementId)
  if (errorEl) {
    errorEl.textContent = message
    errorEl.classList.add("show")
  }
}

function clearErrors() {
  document.querySelectorAll(".error-message").forEach((el) => {
    el.textContent = ""
    el.classList.remove("show")
  })
}

function clearPromoErrors() {
  ;[
    "promoCodeError",
    "promoNameError",
    "promoTypeError",
    "promoValueError",
    "promoStartError",
    "promoEndError",
    "promoProductsError",
  ].forEach((id) => {
    const el = document.getElementById(id)
    if (el) {
      el.textContent = ""
      el.classList.remove("show")
    }
  })
}

// Close modals when clicking outside
document.addEventListener("click", (e) => {
  if (e.target.classList.contains("modal")) {
    e.target.style.display = "none"
  }
})

// Responsive behavior
window.addEventListener("resize", () => {
  if (window.innerWidth > 768) {
    document.getElementById("sidebar").classList.remove("open")
  }
})

// Modal confirmations
function closeConfirmModal() {
  document.getElementById("confirmModal").style.display = "none"
}

function confirmAction() {
  alert("Action confirmed")
  document.getElementById("confirmModal").style.display = "none"
}

function getPromotionByCode(promoCode) {
  return appState.promotions.find((p) => p.code.toUpperCase() === promoCode.toUpperCase() && p.active)
}

function initializeCashierDropdown() {
  const cashierSelect = document.getElementById("cashierFilter")
  mockCashiers.forEach((cashier) => {
    const option = document.createElement("option")
    option.value = cashier
    option.textContent = cashier
    cashierSelect.appendChild(option)
  })
}

function handleReceiptTypeChange() {
  const receiptType = document.getElementById("receiptType").value
  const rucGroup = document.getElementById("rucGroup")
  const customerRuc = document.getElementById("customerRuc")
  const customerDni = document.getElementById("customerDni")

  if (receiptType === "factura") {
    rucGroup.style.display = "block"
    customerRuc.required = true
    customerDni.required = false
  } else {
    rucGroup.style.display = "none"
    customerRuc.required = false
    customerRuc.value = ""
    customerDni.required = false
  }
}

function showUndoNotification(message) {
  const notificationDiv = document.getElementById("undoNotification")
  notificationDiv.textContent = message
  notificationDiv.style.display = "block"

  // Hide notification after 3 seconds
  setTimeout(() => {
    notificationDiv.style.display = "none"
  }, 3000)
}
