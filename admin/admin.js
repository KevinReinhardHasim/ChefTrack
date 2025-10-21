document.getElementById("menuForm").addEventListener("submit", function (e) {
  e.preventDefault();

  const formData = new FormData(this);
  
  // Tampilkan loading indicator
  document.getElementById("responseMessage").innerHTML = `
    <div class="alert alert-info">
      <div class="d-flex align-items-center">
        <div class="spinner-border spinner-border-sm me-2" role="status"></div>
        <span>Sedang menambahkan item...</span>
      </div>
    </div>
  `;

  fetch("../backend/insert_item.php", {
    method: "POST",
    body: formData,
  })
    .then((response) => response.text())
    .then((data) => {
      document.getElementById(
        "responseMessage"
      ).innerHTML = `<div class="alert alert-success"><i class="fas fa-check-circle me-2"></i>${data}</div>`;
      document.getElementById("menuForm").reset();
      loadMenuItems(); // Refresh data langsung setelah tambah
      
      // Animasi sukses
      setTimeout(() => {
        document.getElementById("responseMessage").innerHTML = "";
      }, 3000);
    })
    .catch((error) => {
      document.getElementById(
        "responseMessage"
      ).innerHTML = `<div class="alert alert-danger"><i class="fas fa-exclamation-circle me-2"></i>Gagal menambahkan item.</div>`;
      console.error(error);
    });
});

function loadMenuItems() {
  // Tampilkan loading spinner di tabel
  const tbody = document.querySelector("#menuTable tbody");
  tbody.innerHTML = `
    <tr>
      <td colspan="8" class="text-center py-4">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Loading...</span>
        </div>
        <p class="mt-2 text-muted">Memuat data menu...</p>
      </td>
    </tr>
  `;

  fetch("../backend/fetch.php")
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      tbody.innerHTML = "";
      
      if (data.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="8" class="text-center py-4">
              <i class="fas fa-info-circle text-info mb-3" style="font-size: 2rem;"></i>
              <p class="mb-0">Belum ada data menu. Silakan tambahkan menu baru.</p>
            </td>
          </tr>
        `;
        return;
      }
      
      data.forEach((item) => {
        // Cek apakah image_path adalah URL Cloudinary atau path lokal
        const imageSrc = item.image_path.startsWith('http') ? item.image_path : `../${item.image_path}`;
        
        const row = `<tr data-id="${item.id}">
          <td>${item.id}</td>
          <td><span class="editable" data-field="name">${item.name}</span></td>
          <td><span class="editable" data-field="price">Rp ${parseFloat(item.price).toLocaleString()}</span></td>
          <td><span class="editable" data-field="stocks">${item.stocks}</span></td>
          <td><span class="editable" data-field="category">${item.category}</span></td>
          <td><img src="${imageSrc}" class="img-thumbnail" style="max-height: 60px" /></td>
          <td>${formatDate(item.created_at)}</td>
          <td>
            <div class="btn-group">
              <button class="btn btn-sm btn-warning btn-edit">
                <i class="fas fa-edit me-1"></i>Update
              </button>
              <button class="btn btn-sm btn-danger btn-delete">
                <i class="fas fa-trash me-1"></i>Delete
              </button>
            </div>
          </td>
        </tr>`;

        tbody.insertAdjacentHTML("beforeend", row);
      });
    })
    .catch((error) => {
      console.error("Gagal ambil data:", error);
      tbody.innerHTML = `
        <tr>
          <td colspan="8" class="text-center py-4">
            <i class="fas fa-exclamation-triangle text-danger mb-3" style="font-size: 2rem;"></i>
            <p class="mb-0">Gagal memuat data: ${error.message}</p>
            <button id="retryButton" class="btn btn-outline-primary btn-sm mt-3">
              <i class="fas fa-sync-alt me-1"></i>Coba Lagi
            </button>
          </td>
        </tr>
      `;
      
      document.getElementById("retryButton")?.addEventListener("click", loadMenuItems);
    });
}

// Format tanggal menjadi lebih user-friendly
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('id-ID', { 
    day: 'numeric', 
    month: 'short', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Tangani tombol Update, Simpan, Batal dan Delete
document.addEventListener("click", function (e) {
  const row = e.target.closest("tr");
  const id = row?.dataset.id;

  // DELETE
  if (e.target.classList.contains("btn-delete") || e.target.closest(".btn-delete")) {
    const confirmDelete = Swal ? 
      Swal.fire({
        title: 'Konfirmasi Hapus',
        text: "Yakin ingin menghapus item ini?",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Ya, Hapus!',
        cancelButtonText: 'Batal'
      }).then((result) => {
        if (result.isConfirmed) {
          deleteItem(id);
        }
      }) : 
      confirm("Yakin ingin menghapus item ini?") ? deleteItem(id) : null;
  }

  // UPDATE
  if (e.target.classList.contains("btn-edit") || e.target.closest(".btn-edit")) {
    const button = e.target.classList.contains("btn-edit") ? e.target : e.target.closest(".btn-edit");
    
    if (button.textContent.includes("Update")) {
      // Ubah ke mode edit
      row.querySelectorAll(".editable").forEach((span) => {
        let value = span.textContent;
        const field = span.getAttribute('data-field');
        
        // Kategori akan menggunakan dropdown
        if (field === 'category') {
          const categories = ["Makanan", "Minuman", "Snack", "Dessert", "Lainnya"];
          let options = categories.map(cat => 
            `<option value="${cat}" ${cat === value ? 'selected' : ''}>${cat}</option>`
          ).join('');
          
          span.innerHTML = `
            <select class="form-control form-control-sm" data-field="${field}">
              ${options}
            </select>
          `;
        } else {
          // Bersihkan format harga jika ada
          if (field === 'price' && value.includes("Rp")) {
            value = value.replace("Rp ", "").replace(/\./g, "").replace(/,/g, ".");
          }
          span.innerHTML = `<input type="text" class="form-control form-control-sm" data-field="${field}" value="${value}">`;
        }
      });

      // Tambah input file untuk gambar
      const imgCell = row.querySelector("td:nth-child(6)");
      const currentImg = imgCell.querySelector("img");
      imgCell.innerHTML += `
        <div class="mt-2">
          <input type="file" class="form-control form-control-sm" accept="image/*">
          <small class="form-text text-muted">Kosongkan jika tidak ingin mengubah gambar</small>
        </div>
      `;

      // Perbarui tombol
      button.innerHTML = `<i class="fas fa-save me-1"></i>Simpan`;
      button.classList.replace("btn-warning", "btn-success");
      
      // Tambah tombol batal
      if (!row.querySelector(".btn-cancel")) {
        const cancelBtn = document.createElement("button");
        cancelBtn.innerHTML = `<i class="fas fa-times me-1"></i>Batal`;
        cancelBtn.className = "btn btn-sm btn-secondary ms-2 btn-cancel";
        button.after(cancelBtn);
      }
    } else {
      // Simpan perubahan
      const formData = new FormData();
      formData.append("id", id);
      
      // Ambil nilai dari semua input dan select
      row.querySelectorAll(".editable input, .editable select").forEach(input => {
        const field = input.getAttribute('data-field');
        formData.append(field, input.value);
      });

      // Tambahkan file gambar jika ada
      const fileInput = row.querySelector("input[type='file']");
      if (fileInput && fileInput.files[0]) {
        formData.append("image", fileInput.files[0]);
      }

      // Tampilkan loading pada tombol
      button.disabled = true;
      button.innerHTML = `
        <span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
        Menyimpan...
      `;

      fetch("../backend/update_item.php", {
        method: "POST",
        body: formData,
      })
        .then((res) => res.text())
        .then((data) => {
          // Tampilkan notifikasi sukses
          if (Swal) {
            Swal.fire({
              icon: 'success',
              title: 'Berhasil!',
              text: 'Item berhasil diperbarui',
              timer: 1500,
              showConfirmButton: false
            });
          }
          loadMenuItems();
        })
        .catch((error) => {
          console.error("Error updating:", error);
          if (Swal) {
            Swal.fire({
              icon: 'error',
              title: 'Gagal!',
              text: 'Terjadi kesalahan saat memperbarui item'
            });
          }
          button.disabled = false;
          button.innerHTML = `<i class="fas fa-save me-1"></i>Simpan`;
        });
    }
  }

  // BATAL
  if (e.target.classList.contains("btn-cancel") || e.target.closest(".btn-cancel")) {
    loadMenuItems(); // Reset ulang tampilan
  }
});

function deleteItem(id) {
  fetch(`../backend/delete_item.php?id=${id}`, { method: "GET" })
    .then((res) => res.text())
    .then((data) => {
      loadMenuItems();
      // Tampilkan notifikasi sukses jika SweetAlert tersedia
      if (window.Swal) {
        Swal.fire({
          icon: 'success',
          title: 'Terhapus!',
          text: 'Item berhasil dihapus',
          timer: 1500,
          showConfirmButton: false
        });
      }
    })
    .catch(error => {
      console.error("Error deleting:", error);
      if (window.Swal) {
        Swal.fire({
          icon: 'error',
          title: 'Gagal!',
          text: 'Terjadi kesalahan saat menghapus item'
        });
      }
    });
}

let revenueChart, quantityChart, perItemChart;

function fetchAndRenderChart(range = "day") {
  const start = document.getElementById("startDate").value;
  const end = document.getElementById("endDate").value;

  const params = new URLSearchParams({
    range,
    ...(start && { start }),
    ...(end && { end }),
  });
  
  // Tampilkan loading state
  const revenueChartContainer = document.getElementById("revenue-chart-container");
  const quantityChartContainer = document.getElementById("quantity-chart-container");
  
  if (revenueChartContainer) {
    revenueChartContainer.innerHTML = `
      <div class="chart-loading">
        <div class="spinner-border text-primary" role="status"></div>
        <p>Memuat data pendapatan...</p>
      </div>
    `;
  }
  
  if (quantityChartContainer) {
    quantityChartContainer.innerHTML = `
      <div class="chart-loading">
        <div class="spinner-border text-primary" role="status"></div>
        <p>Memuat data jumlah penjualan...</p>
      </div>
    `;
  }

  fetch(`../backend/fetch_sales_data.php?${params}`)
    .then(res => {
      if (!res.ok) {
        throw new Error(`HTTP error! Status: ${res.status}`);
      }
      return res.json();
    })
    .then(data => {
      // Pastikan data adalah array dan tidak kosong
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("Data kosong atau format tidak valid");
      }

      const labels = data.map(item => {
        if (!item || !item.period) return "Tidak ada data";
        
        const date = new Date(item.period);
        if (isNaN(date.getTime())) return "Tanggal tidak valid";
        
        return range === "hour" ? date.getHours() + ":00" :
               range === "day" ? date.toLocaleDateString('id-ID', {day: 'numeric', month: 'short'}) :
               range === "week" ? `Minggu ${getWeekNumber(date)} ${date.getFullYear()}` :
               date.toLocaleString("id-ID", { month: "short", year: "numeric" });
      });

      const revenues = data.map(item => parseFloat(item.total_revenue || 0));
      const quantities = data.map(item => parseInt(item.total_quantity || 0));
      
      // Kembalikan canvas untuk chart
      if (revenueChartContainer) {
        revenueChartContainer.innerHTML = `<canvas id="salesChart"></canvas>`;
      }
      
      if (quantityChartContainer) {
        quantityChartContainer.innerHTML = `<canvas id="quantityChart"></canvas>`;
      }

      if (revenueChart) revenueChart.destroy();
      if (quantityChart) quantityChart.destroy();

      const revenueCtx = document.getElementById("salesChart");
      if (!revenueCtx) {
        console.error("Canvas element 'salesChart' tidak ditemukan");
        return;
      }
      
      revenueChart = new Chart(revenueCtx, {
        type: "bar",
        data: {
          labels: labels,
          datasets: [{
            label: "Total Pendapatan (Rp)",
            data: revenues,
            backgroundColor: "rgba(78, 115, 223, 0.6)",
            borderColor: "rgba(78, 115, 223, 1)",
            borderWidth: 1
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'top',
            },
            tooltip: {
              callbacks: {
                label: function(context) {
                  let label = context.dataset.label || '';
                  if (label) {
                    label += ': ';
                  }
                  if (context.parsed.y !== null) {
                    label += new Intl.NumberFormat('id-ID', { 
                      style: 'currency', 
                      currency: 'IDR',
                      minimumFractionDigits: 0
                    }).format(context.parsed.y);
                  }
                  return label;
                }
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              title: { display: true, text: "Pendapatan (Rp)" },
              ticks: {
                callback: function(value) {
                  return new Intl.NumberFormat('id-ID', { 
                    style: 'currency', 
                    currency: 'IDR',
                    notation: 'compact',
                    compactDisplay: 'short'
                  }).format(value);
                }
              }
            }
          }
        }
      });

      const quantityCtx = document.getElementById("quantityChart");
      if (!quantityCtx) {
        console.error("Canvas element 'quantityChart' tidak ditemukan");
        return;
      }
      
      quantityChart = new Chart(quantityCtx, {
        type: "line",
        data: {
          labels: labels,
          datasets: [{
            label: "Jumlah Barang Terjual",
            data: quantities,
            borderColor: "rgba(28, 200, 138, 1)",
            backgroundColor: "rgba(28, 200, 138, 0.2)",
            fill: true,
            tension: 0.4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'top',
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              title: { display: true, text: "Jumlah" }
            }
          }
        }
      });
    })
    .catch(error => {
      console.error("Error fetching chart data:", error);
      
      const errorMessage = `
        <div class="chart-error">
          <i class="fas fa-exclamation-circle text-danger"></i>
          <p>${error.message || 'Gagal memuat data'}</p>
          <button class="btn btn-outline-primary btn-sm retry-chart-btn">
            <i class="fas fa-sync-alt me-1"></i>Coba Lagi
          </button>
        </div>
      `;
      
      if (revenueChartContainer) {
        revenueChartContainer.innerHTML = errorMessage;
      }
      
      if (quantityChartContainer) {
        quantityChartContainer.innerHTML = errorMessage;
      }
      
      document.querySelectorAll(".retry-chart-btn").forEach(btn => {
        btn.addEventListener("click", () => fetchAndRenderChart(range));
      });
    });
}

function getWeekNumber(date) {
  const firstDay = new Date(date.getFullYear(), 0, 1);
  const pastDays = (date - firstDay) / 86400000;
  return Math.ceil((pastDays + firstDay.getDay() + 1) / 7);
}

["startDate", "endDate"].forEach(id =>
  document.getElementById(id).addEventListener("change", () => {
    refreshAll(document.getElementById("timeRange").value);
  })
);


function fetchAndRenderSummary() {
  fetch("../backend/fetch_sales_data.php?summary=1")
    .then(res => res.json())
    .then(data => {
      // Periksa data sebelum diproses
      if (!data) {
        throw new Error("Data kosong atau format tidak valid");
      }
      
      // Update stat cards dengan pengecekan null/undefined
      document.getElementById("revenue-today").textContent = new Intl.NumberFormat('id-ID', { 
        style: 'currency', 
        currency: 'IDR',
        minimumFractionDigits: 0
      }).format(data.revenue_today || 0);
      
      document.getElementById("sold-today").textContent = data.sold_today || 0;
      
      document.getElementById("best-item").textContent = data.best_item ? 
        `${data.best_item.name || 'Tidak ada'} (${data.best_item.qty || 0})` : '-';
        
      document.getElementById("worst-item").textContent = data.worst_item ? 
        `${data.worst_item.name || 'Tidak ada'} (${data.worst_item.qty || 0})` : '-';
    })
    .catch(error => {
      console.error("Error fetching summary:", error);
      document.querySelectorAll(".stat-card .stat-value").forEach(el => {
        el.innerHTML = `<span class="text-danger"><i class="fas fa-exclamation-circle me-1"></i>Error</span>`;
      });
    });
}

function fetchAndRenderPerItemChart() {
  const start = document.getElementById("startDate").value;
  const end = document.getElementById("endDate").value;

  const params = new URLSearchParams({
    by_item: "true",
    ...(start && { start }),
    ...(end && { end }),
  });
  
  // Tampilkan loading state
  const chartContainer = document.getElementById("item-chart-container");
  if (!chartContainer) {
    console.error("Container untuk chart item tidak ditemukan");
    return;
  }
  
  chartContainer.innerHTML = `
    <div class="chart-loading">
      <div class="spinner-border text-primary" role="status"></div>
      <p>Memuat data penjualan per item...</p>
    </div>
  `;

  fetch(`../backend/fetch_sales_data.php?${params}`)
    .then(res => {
      if (!res.ok) {
        throw new Error(`HTTP error! Status: ${res.status}`);
      }
      return res.json();
    })
    .then(data => {
      // Periksa data sebelum diproses
      if (!Array.isArray(data) || data.length === 0) {
        chartContainer.innerHTML = `
          <div class="chart-error">
            <i class="fas fa-info-circle text-info"></i>
            <p>Tidak ada data penjualan untuk periode yang dipilih</p>
          </div>
        `;
        return;
      }
      
      // Sort data berdasarkan jumlah terjual (descending)
      data.sort((a, b) => parseInt(b.total_quantity || 0) - parseInt(a.total_quantity || 0));
      
      const itemNames = data.map(item => item.item_name || "Tidak ada nama");
      const itemQty = data.map(item => parseInt(item.total_quantity || 0));
      
      // Kembalikan canvas untuk chart
      chartContainer.innerHTML = `<canvas id="perItemChart"></canvas>`;

      if (perItemChart) perItemChart.destroy();

      const ctx = document.getElementById("perItemChart");
      if (!ctx) {
        console.error("Canvas element 'perItemChart' tidak ditemukan");
        return;
      }
      
      perItemChart = new Chart(ctx, {
        type: "bar",
        data: {
          labels: itemNames,
          datasets: [
            {
              label: "Total Terjual",
              data: itemQty,
              backgroundColor: "rgba(153, 102, 255, 0.6)",
              borderColor: "rgba(153, 102, 255, 1)",
              borderWidth: 1
            }
          ]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'top',
            },
            tooltip: {
              callbacks: {
                label: function(context) {
                  return `${context.dataset.label}: ${context.raw}`;
                }
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              title: { 
                display: true, 
                text: "Item" 
              },
              ticks: {
                autoSkip: false
              }
            },
            x: {
              beginAtZero: true,
              title: { 
                display: true, 
                text: "Jumlah Terjual" 
              },
              position: 'top'
            }
          }
        }
      });
    })
    .catch(error => {
      console.error("Error fetching per-item chart:", error);
      chartContainer.innerHTML = `
        <div class="chart-error">
          <i class="fas fa-exclamation-circle text-danger"></i>
          <p>${error.message || 'Gagal memuat data'}</p>
          <button class="btn btn-outline-primary btn-sm retry-item-chart-btn">
            <i class="fas fa-sync-alt me-1"></i>Coba Lagi
          </button>
        </div>
      `;
      
      document.querySelector(".retry-item-chart-btn")?.addEventListener("click", fetchAndRenderPerItemChart);
    });
}

function refreshAll(range = "day") {
  fetchAndRenderChart(range);
  fetchAndRenderPerItemChart();
  fetchAndRenderSummary();
}

document.getElementById("timeRange").addEventListener("change", function () {
  refreshAll(this.value);
});

document.addEventListener("DOMContentLoaded", () => {
  // Tambahkan SweetAlert2 untuk notifikasi yang lebih menarik
  const sweetAlertScript = document.createElement('script');
  sweetAlertScript.src = 'https://cdn.jsdelivr.net/npm/sweetalert2@11';
  document.head.appendChild(sweetAlertScript);
  
  // Load data awal
  refreshAll("day");
  loadMenuItems();
});

// Tombol refresh
document
  .getElementById("refreshButton")
  .addEventListener("click", function() {
    const button = this;
    button.disabled = true;
    button.innerHTML = `<i class="fas fa-sync-alt fa-spin me-1"></i>Refreshing...`;
    
    loadMenuItems();
    
    setTimeout(() => {
      button.disabled = false;
      button.innerHTML = `<i class="fas fa-sync-alt me-1"></i>Refresh`;
    }, 1000);
  });


