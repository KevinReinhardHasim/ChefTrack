document.addEventListener("DOMContentLoaded", () => {
  const menuContainer = document.getElementById("menu-items");
  const orderList = document.getElementById("order-list");
  const totalDisplay = document.getElementById("total-amount");
  const cashDisplay = document.getElementById("cash-amount");
  const changeDisplay = document.getElementById("change-amount");

  const numpadButtons = document.querySelectorAll(".numpad-btn");
  const dotBtn = document.getElementById("numpad-dot");
  const cashBtn = document.getElementById("cash-btn");
  const edcBtn = document.getElementById("edc-btn");
  const deleteBtn = document.getElementById("delete-btn");
  const checkoutBtn = document.getElementById("checkout-btn");
  const clearOrderBtn = document.getElementById("clear-order");
  const orderDropdown = document.getElementById("order-dropdown");

  let selectedItem = null;
  let order = [];
  let inputBuffer = "";
  let allMenuItems = [];
  let currentCash = 0;
  let isEnteringCash = false;
  let roundedTotal = 0;
  let selectedPaymentMethod = "cash"; 

  // Fungsi saat page load & layout setup
  function setupLayout() {
    // Pastikan kategori container terlihat dengan baik pada mobile
    const categoryNav = document.querySelector('.category-nav');
    if (categoryNav && window.innerWidth < 768) {
      categoryNav.style.maxWidth = '100%';
    }
  }

  // Initialize layout
  setupLayout();

  // Resize listener
  window.addEventListener('resize', setupLayout);

  // Fetch menu items
  fetch("../backend/fetch.php")
    .then((res) => res.json())
    .then((data) => {
      allMenuItems = data;
      renderMenuItems(allMenuItems);
    })
    .catch((err) => console.error("Failed to fetch menu items:", err));

  document.getElementById("search-input").addEventListener("input", (e) => {
    const keyword = e.target.value.trim().toLowerCase();
    
    // Reset semua tombol kategori ke tidak aktif
    document.querySelectorAll("#category-buttons button").forEach(btn => {
      btn.classList.remove("active");
    });
    
    // Aktifkan tombol "Semua" jika keyword kosong
    if (keyword === "") {
      document.querySelector('#category-buttons button[data-category="Semua"]').classList.add("active");
      renderMenuItems(allMenuItems);
      return;
    }
    
    // Filter berdasarkan keyword
    const filteredItems = allMenuItems.filter(item =>
      item.name.toLowerCase().includes(keyword)
    );
    
    // Render hasil pencarian dengan informasi tambahan jika tidak ditemukan
    if (filteredItems.length === 0) {
      menuContainer.innerHTML = "";
      const emptyMessage = document.createElement("div");
      emptyMessage.className = "col-12 text-center py-5";
      emptyMessage.innerHTML = `
        <div class="empty-category-message">
          <i class="fas fa-search fa-4x text-muted mb-3"></i>
          <h5 class="text-muted">Tidak ditemukan hasil untuk "${keyword}"</h5>
          <p class="text-muted">Coba dengan kata kunci lain atau pilih dari kategori yang tersedia</p>
        </div>
      `;
      menuContainer.appendChild(emptyMessage);
    } else {
      renderMenuItems(filteredItems);
    }
  });

  // Filter berdasarkan kategori
  document.getElementById("category-buttons").addEventListener("click", (e) => {
    // Mendapatkan button meskipun yang diklik adalah icon di dalamnya
    const targetButton = e.target.closest('button');
    
    if (targetButton) {
      const selectedCategory = targetButton.getAttribute("data-category");

      // Aktifkan tombol yang diklik
      document.querySelectorAll("#category-buttons button").forEach(btn =>
        btn.classList.remove("active")
      );
      targetButton.classList.add("active");

      if (selectedCategory === "Semua") {
        renderMenuItems(allMenuItems);
      } else {
        const filtered = allMenuItems.filter(item =>
          item.category && item.category.toLowerCase() === selectedCategory.toLowerCase()
        );
        renderMenuItems(filtered);
      }
    }
  });

  function renderMenuItems(items) {
    menuContainer.innerHTML = "";
    
    // Cek apakah tidak ada item pada kategori yang dipilih
    if (items.length === 0) {
      const emptyMessage = document.createElement("div");
      emptyMessage.className = "col-12 text-center py-4";
      emptyMessage.innerHTML = `
        <div class="empty-category-message">
          <i class="fas fa-exclamation-circle fa-4x text-muted mb-3"></i>
          <h5 class="text-muted">Tidak ada produk tersedia dalam kategori ini</h5>
          <p class="text-muted">Silakan pilih kategori lain atau cari dengan kata kunci berbeda</p>
        </div>
      `;
      menuContainer.appendChild(emptyMessage);
      return;
    }
    
    items.forEach((item) => {
      const col = document.createElement("div");
      col.className = "col-md-4 col-sm-6";
      
      // Cek apakah image_path adalah URL Cloudinary atau path lokal
      const imageSrc = item.image_path.startsWith('http') ? item.image_path : `/Project_ChefTrack/${item.image_path}`;
      
      col.innerHTML = `
        <div class="card menu-item-card" data-id="${item.id}">
          <img src="${imageSrc}" class="card-img-top" alt="${item.name}">
          <div class="card-body text-center">
            <h6 class="card-title mb-1">${item.name}</h6>
            <p class="card-text mb-0">Rp ${parseInt(item.price).toLocaleString("id-ID")}</p>
          </div>
        </div>
      `;

      col.querySelector(".menu-item-card").addEventListener("click", () => {
        selectedItem = item;
        inputBuffer = "";
        isEnteringCash = false;
        highlightSelected(col);
      });

      menuContainer.appendChild(col);
    });
  }

    // dropdown order number
  function loadWaitingOrders() {
    fetch("../backend/fetch_waiting_orders.php")
      .then(res => res.json())
      .then(data => {
        orderDropdown.innerHTML = `
          <option value="new">Make Order</option>
          <option disabled>────────────</option>
        `;
        data.forEach(order => {
          const option = document.createElement("option");
          option.value = order.order_number;
          option.textContent = `#${order.order_number.toString().padStart(4, '0')}`;
          orderDropdown.appendChild(option);
        });
      })
      .catch(err => console.error("Gagal memuat order:", err));
  }
  loadWaitingOrders();

  orderDropdown.addEventListener("change", () => {
    const orderNum = orderDropdown.value;

    if (orderNum === "new") {
      clearCart();
      return;
    }

    fetch(`../backend/fetch_order_detail.php?order_number=${orderNum}`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.items.length > 0) {
          order = data.items;
          order.forEach(i => i.price = parseFloat(i.price));
          updateOrderDisplay();
        } else {
          alert("Order kosong atau tidak ditemukan.");
        }
      })
      .catch(err => {
        console.error("Gagal mengambil data pesanan:", err);
      });
  });


    function highlightSelected(col) {
      document
        .querySelectorAll(".menu-item-card")
        .forEach((card) => card.classList.remove("border", "border-primary"));
      col
        .querySelector(".menu-item-card")
        .classList.add("border", "border-primary");
    }

    function addToOrder(item, qty) {
      const existing = order.find((o) => o.id === item.id);
      if (existing) {
        existing.qty += qty;
      } else {
        order.push({ ...item, qty });
      }
      updateOrderDisplay();
    }

  function updateOrderDisplay() {
    orderList.innerHTML = "";
    let subtotal = 0;
    
    // Tampilkan pesan keranjang kosong jika tidak ada item
    const emptyCartMessage = document.getElementById('empty-cart-message');
    if (order.length === 0) {
      if (emptyCartMessage) emptyCartMessage.classList.remove('d-none');
    } else {
      if (emptyCartMessage) emptyCartMessage.classList.add('d-none');
    }

    order.forEach((item) => {
      const itemTotal = item.qty * parseFloat(item.price);
      subtotal += itemTotal;

      const row = document.createElement("div");
      row.className = "order-entry";
      row.dataset.id = item.id;
      row.innerHTML = `
        <div class="d-flex align-items-center">
          <div class="qty-control">
            <button type="button" class="qty-btn minus-btn" data-action="decrease">-</button>
            <span class="qty-value">${item.qty}</span>
            <button type="button" class="qty-btn plus-btn" data-action="increase">+</button>
          </div>
          <div class="item-info">
            <div class="item-name">${item.name}</div>
            <div class="price-per-item">@Rp ${parseFloat(item.price).toLocaleString("id-ID")}</div>
          </div>
        </div>
        <div class="item-price">Rp ${itemTotal.toLocaleString("id-ID")}</div>
      `;
      
      orderList.appendChild(row);
      
      // Add event listeners for quantity buttons - attach AFTER appending to DOM
      const minusBtn = row.querySelector('.minus-btn');
      const plusBtn = row.querySelector('.plus-btn');
      
      if (minusBtn) {
        minusBtn.addEventListener('click', function(e) {
          e.preventDefault();
          e.stopPropagation(); // Prevent row click event
          
          const itemId = row.dataset.id;
          const orderItem = order.find(i => i.id === itemId);
          
          if (orderItem.qty > 1) {
            orderItem.qty -= 1;
          } else {
            order = order.filter(i => i.id !== itemId);
          }
          
          updateOrderDisplay();
        });
      }
      
      if (plusBtn) {
        plusBtn.addEventListener('click', function(e) {
          e.preventDefault();
          e.stopPropagation(); // Prevent row click event
          
          const itemId = row.dataset.id;
          const orderItem = order.find(i => i.id === itemId);
          orderItem.qty += 1;
          
          updateOrderDisplay();
        });
      }
    });
    
    // Full row click event for selecting items
    document.querySelectorAll('.order-entry').forEach(entry => {
      entry.addEventListener('click', function() {
        const itemId = this.dataset.id;
        const orderItem = order.find(i => i.id === itemId);
        if (orderItem) {
          selectedItem = orderItem;
          highlightSelectedOrder(itemId);
        }
      });
    });

    // Update totals display
    const tax = subtotal * 0.10;
    const total = subtotal + tax;
    roundedTotal = Math.round(total); // simpan total global

    const change = Math.max(0, currentCash - roundedTotal);

    // Update subtotal and tax displays
    const subtotalDisplay = document.getElementById('subtotal-amount');
    const taxDisplay = document.getElementById('tax-amount');
    
    if (subtotalDisplay) subtotalDisplay.textContent = `Rp ${subtotal.toLocaleString("id-ID")}`;
    if (taxDisplay) taxDisplay.textContent = `Rp ${tax.toLocaleString("id-ID")}`;
    
    totalDisplay.textContent = `Rp ${roundedTotal.toLocaleString("id-ID")}`;
    cashDisplay.textContent = `Rp ${currentCash.toLocaleString("id-ID")}`;
    changeDisplay.textContent = `Rp ${change.toLocaleString("id-ID")}`;
  }

    function highlightSelectedOrder(itemId) {
      document
        .querySelectorAll(".order-entry")
        .forEach((entry) => entry.classList.remove("bg-warning"));
      const selected = document.querySelector(
        `.order-entry[data-id="${itemId}"]`
      );
      if (selected) selected.classList.add("bg-warning");
    }

    function getCartItems() {
      return order.map((item) => ({
        id: item.id,
        quantity: item.qty,
      }));
    }

    function clearCart() {
      order = [];
      selectedItem = null;
      inputBuffer = "";
      currentCash = 0;
      isEnteringCash = false;
      
      // Sembunyikan payment details
      const paymentDetails = document.getElementById("payment-details");
      if (paymentDetails) {
        paymentDetails.classList.add("d-none");
        // Reset label cash
        const cashLabel = document.querySelector("#cash-row strong");
        if (cashLabel) cashLabel.textContent = "Cash";
      }
      
      updateOrderDisplay();
    }

  function checkoutOrder() {
    const items = getCartItems();
    const notes = "-";
    const status = "Waiting";

    if (items.length === 0) {
      alert("Keranjang kosong.");
      return;
    }

    const payment_method = selectedPaymentMethod; // 🔧 Ganti dari logika sebelumnya
    const paid_amount = currentCash;
    const change_given = Math.max(0, currentCash - roundedTotal);

    fetch("../backend/checkout_order.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items,
        notes,
        status,
        payment_method,
        paid_amount,
        change_given
      }),
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.success) {
          alert(`Pesanan berhasil dengan Order Number: ${data.order_number}`);
          clearCart();
        } else {
          alert(`Gagal: ${data.message}`);
        }
      })
      .catch((error) => {
        console.error("Error:", error);
        alert("Terjadi kesalahan saat memproses pesanan.");
      });
  }

    // Numpad
    numpadButtons.forEach((btn) =>
      btn.addEventListener("click", () => {
        let value = btn.textContent;
        if (value === "000") {
          inputBuffer += "000";
        } else {
          inputBuffer += value;
        }

        if (isEnteringCash) {
          currentCash = parseInt(inputBuffer) || 0;
          updateOrderDisplay();
        } else if (selectedItem) {
          const qty = parseInt(inputBuffer);
          if (!isNaN(qty) && qty > 0) {
            addToOrder(selectedItem, qty);
          }
          inputBuffer = "";
        }
      })
    );

    dotBtn.addEventListener("click", () => {
      inputBuffer = "";
      if (isEnteringCash) {
        currentCash = 0;
        updateOrderDisplay();
      }
    });

  cashBtn.addEventListener("click", () => {
    if (order.length === 0) {
      alert("Tidak ada item dalam pesanan.");
      return;
    }
    selectedPaymentMethod = "cash"; // ✅ set metode cash
    isEnteringCash = true;
    inputBuffer = "";
    currentCash = 0;
    
    // Tampilkan cash dan kembalian
    const paymentDetails = document.getElementById("payment-details");
    const cashRow = document.getElementById("cash-row");
    const changeRow = document.getElementById("change-row");
    
    if (paymentDetails) {
      paymentDetails.classList.remove("d-none");
      if (cashRow) cashRow.style.display = "flex";
      if (changeRow) changeRow.style.display = "flex";
    }
    
    updateOrderDisplay();
  });

  edcBtn.addEventListener("click", () => {
    if (order.length === 0) {
      alert("Tidak ada item dalam pesanan.");
      return;
    }
    selectedPaymentMethod = "qris"; // ✅ set metode QRIS
    isEnteringCash = false;
    currentCash = roundedTotal; // diasumsikan QRIS langsung bayar pas total
    inputBuffer = "";
    
    // Tampilkan hanya cash, sembunyikan kembalian
    const paymentDetails = document.getElementById("payment-details");
    const cashRow = document.getElementById("cash-row");
    const changeRow = document.getElementById("change-row");
    
    if (paymentDetails) {
      paymentDetails.classList.remove("d-none");
      if (cashRow) {
        cashRow.style.display = "flex";
        document.querySelector("#cash-row strong").textContent = "QRIS";
      }
      if (changeRow) changeRow.style.display = "none";
    }
    
    updateOrderDisplay();
  });

    deleteBtn.addEventListener("click", () => {
      if (isEnteringCash) {
        inputBuffer = inputBuffer.slice(0, -1);
        currentCash = parseInt(inputBuffer) || 0;
        updateOrderDisplay();
        return;
      }

      if (selectedItem) {
        const existingIndex = order.findIndex((o) => o.id === selectedItem.id);
        if (existingIndex > -1) {
          if (order[existingIndex].qty > 1) {
            order[existingIndex].qty -= 1;
          } else {
            order.splice(existingIndex, 1);
            selectedItem = null;
          }
          updateOrderDisplay();
        }
      }
    });

  checkoutBtn.addEventListener("click", () => {
    const total = order.reduce((sum, item) => sum + item.qty * parseFloat(item.price), 0);

    if (order.length === 0) {
      alert("Keranjang masih kosong.");
      return;
    }

    if (currentCash < total) {
      alert("Jumlah cash kurang dari total yang harus dibayar.");
      return;
    }

    const printBill = confirm("Pesanan akan disimpan. Ingin melihat preview struk?");
    
    // Kirim order ke backend
    const items = getCartItems();
    const notes = "-";
    const status = "Waiting";
    const payment_method = selectedPaymentMethod;
    const paid_amount = currentCash;
    const change_given = Math.max(0, currentCash - roundedTotal);

    fetch("../backend/checkout_order.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items,
        notes,
        status,
        payment_method,
        paid_amount,
        change_given
      }),
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.success) {
          if (printBill) {
            const now = new Date();
            const formattedDate = now.toLocaleDateString("id-ID");
            const formattedTime = now.toLocaleTimeString("id-ID");

            let html = `
              <div class="center bold">ChefTrack POS</div>
              <div class="center">Jl. Contoh No.1</div>
              <div class="center">Tel: 0812-3456-7890</div>
              <div class="line"></div>
              <div>Kasir: Admin</div>
              <div>Tanggal: ${formattedDate} ${formattedTime}</div>
              <div>Order Number: ${data.order_number}</div>
              <div class="line"></div>
            `;

            let subtotal = 0;
            order.forEach(item => {
              const hargaTotal = item.qty * item.price;
              subtotal += hargaTotal;

              html += `
                <div>${item.name}</div>
                <div class="item-row">
                  <div class="left">x${item.qty}</div>
                  <div class="right">Rp ${hargaTotal.toLocaleString("id-ID")}</div>
                </div>
              `;
            });

            const tax = Math.floor(subtotal * 0.10);
            const grandTotal = subtotal + tax;

            html += `
              <div class="line"></div>
              <div class="item-row"><div>Subtotal</div><div>Rp ${subtotal.toLocaleString("id-ID")}</div></div>
              <div class="item-row"><div>PPN (10%)</div><div>Rp ${tax.toLocaleString("id-ID")}</div></div>
              <div class="line"></div>
              <div class="item-row bold"><div>Total</div><div>Rp ${grandTotal.toLocaleString("id-ID")}</div></div>
              <div class="line"></div>
              <div class="center">※ Terima kasih ※</div>
              <div class="center">Buka: 10:00 - 22:00</div>
            `;

            const receiptDiv = document.getElementById("receipt");
            receiptDiv.innerHTML = html;

            document.getElementById("print-area").classList.remove("d-none");
            setTimeout(() => {
              window.print();
              document.getElementById("print-area").classList.add("d-none");
            }, 200);
          }

          alert(`Pesanan berhasil dengan Order Number: ${data.order_number}`);
          clearCart();
          loadWaitingOrders();
        } else {
          alert(`Gagal: ${data.message}`);
        }
      })
      .catch((error) => {
        console.error("Error:", error);
        alert("Terjadi kesalahan saat memproses pesanan.");
      });
  });

  clearOrderBtn.addEventListener("click", () => {
    const selectedOrder = orderDropdown.value;

    if (!selectedOrder || selectedOrder === "new") {
      if (order.length === 0) {
        alert("Keranjang sudah kosong.");
        return;
      }

      if (confirm("Hapus semua item dalam pesanan baru ini?")) {
        clearCart();
      }
    } else {
      if (confirm(`Batalkan order #${selectedOrder}?`)) {
        fetch("../backend/delete_order.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order_number: selectedOrder })
        })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            alert("Order berhasil dibatalkan.");
            clearCart();
            loadWaitingOrders();
          } else {
            alert("Gagal membatalkan order.");
          }
        });
      }
    }
  });

  // Event listener for quick-checkout button on tablets
  document.getElementById('quick-checkout')?.addEventListener('click', function() {
    // Scroll to order section on mobile
    const orderCard = document.querySelector('.col-lg-5 .card');
    if (orderCard) {
      orderCard.scrollIntoView({ behavior: 'smooth' });
    }
  });

  // Menambahkan event listener untuk tombol lihat menu
  const browseMenuBtn = document.getElementById('browse-menu-btn');
  if (browseMenuBtn) {
    browseMenuBtn.addEventListener('click', () => {
      // Pada tablet, ini akan scroll ke bagian menu
      const productsContainer = document.querySelector('.products-container');
      if (productsContainer) {
        productsContainer.scrollIntoView({ behavior: 'smooth' });
        
        // Efek highlight sebentar pada container menu
        const menuCard = document.querySelector('.products-column .card');
        if (menuCard) {
          menuCard.classList.add('menu-highlight');
          setTimeout(() => {
            menuCard.classList.remove('menu-highlight');
          }, 1500);
        }
      }
    });
  }
});
