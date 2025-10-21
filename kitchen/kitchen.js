document.addEventListener('DOMContentLoaded', function() {
  // DOM Elements
  const waitingOrders = document.getElementById('waiting-orders');
  const progressOrders = document.getElementById('progress-orders');
  
  const modal = document.getElementById('order-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalItems = document.getElementById('modal-items');
  const closeModalBtn = document.getElementById('close-modal');
  
  const waitingBtn = document.getElementById('waiting-btn');
  const progressBtn = document.getElementById('progress-btn');
  const doneBtn = document.getElementById('done-btn');
  
  const refreshBtn = document.getElementById('refresh-btn');
  const countdownEl = document.getElementById('countdown');
  
  // Counters
  const waitingCount = document.getElementById('waiting-count');
  const progressCount = document.getElementById('progress-count');
  
  // State
  let currentOrderNumber = null;
  let refreshInterval = null;
  let refreshCountdown = null;
  let secondsLeft = 0;
  
  // Constants
  const REFRESH_TIME = 10000; // 10 seconds
  
  // Initialize
  function init() {
    loadOrders();
    setupEventListeners();
    startAutoRefresh();
    startCountdown();
  }
  
  // Start countdown timer
  function startCountdown() {
    secondsLeft = 10;
    
    if (!countdownEl) return;
    
    if (refreshCountdown) {
      clearInterval(refreshCountdown);
    }
    
    countdownEl.textContent = secondsLeft;
    
    refreshCountdown = setInterval(() => {
      secondsLeft--;
      if (countdownEl) {
        countdownEl.textContent = secondsLeft;
      }
      
      if (secondsLeft <= 0) {
        clearInterval(refreshCountdown);
      }
    }, 1000);
  }
  
  // Load orders from server
  function loadOrders() {
    // Show loading spinners
    waitingOrders.innerHTML = createSpinner();
    progressOrders.innerHTML = createSpinner();
    
    // Reset counters
    let waitingCounter = 0;
    let progressCounter = 0;
    
    // Fetch orders
    fetch('../backend/fetch_waiting_orders.php')
      .then(response => {
        if (!response.ok) throw new Error('Network response was not ok');
        return response.json();
      })
      .then(orders => {
        // Clear containers
        waitingOrders.innerHTML = '';
        progressOrders.innerHTML = '';
        
        if (!orders || orders.length === 0) {
          // No orders
          waitingOrders.innerHTML = createEmptyState('Tidak ada pesanan yang menunggu', 'clock');
          progressOrders.innerHTML = createEmptyState('Tidak ada pesanan yang dimasak', 'fire');
          updateCounters(0, 0);
          return;
        }
        
        // Process each order
        const promises = orders.map(order => {
          return fetch(`../backend/fetch_order_detail.php?order_number=${order.order_number}`)
            .then(response => {
              if (!response.ok) throw new Error('Failed to fetch order details');
              return response.json();
            })
            .then(data => {
              if (!data.success || !data.items || !data.items.length) return;
              
              const status = data.items[0].status.toUpperCase();
              
              if (status === 'WAITING' || status === 'PROGRESS') {
                // Create order card
                const card = createOrderCard(order.order_number, data.items, status);
                
                // Add to appropriate container
                if (status === 'WAITING') {
                  waitingOrders.appendChild(card);
                  waitingCounter++;
                } else {
                  progressOrders.appendChild(card);
                  progressCounter++;
                }
              }
            })
            .catch(error => console.error(`Error processing order ${order.order_number}:`, error));
        });
        
        // After all orders are processed
        Promise.all(promises)
          .then(() => {
            // Update counters
            updateCounters(waitingCounter, progressCounter);
            
            // Show empty states if needed
            if (waitingCounter === 0) {
              waitingOrders.innerHTML = createEmptyState('Tidak ada pesanan yang menunggu', 'clock');
            }
            
            if (progressCounter === 0) {
              progressOrders.innerHTML = createEmptyState('Tidak ada pesanan yang dimasak', 'fire');
            }
          });
      })
      .catch(error => {
        console.error('Error loading orders:', error);
        waitingOrders.innerHTML = createErrorState();
        progressOrders.innerHTML = '';
        updateCounters(0, 0);
      });
  }
  
  // Create order card
  function createOrderCard(orderNumber, items, status) {
    const isProgress = status === 'PROGRESS';
    
    // Create card element
    const card = document.createElement('div');
    card.className = `order-card ${isProgress ? 'progress' : 'waiting'}`;
    card.dataset.orderNumber = orderNumber;
    
    // Create header
    const header = document.createElement('div');
    header.className = 'card-header';
    
    const orderNumberEl = document.createElement('div');
    orderNumberEl.className = 'order-number';
    orderNumberEl.textContent = `#${orderNumber.toString().padStart(4, '0')}`;
    
    const statusTag = document.createElement('div');
    statusTag.className = `status-tag ${isProgress ? 'progress' : 'waiting'}`;
    statusTag.innerHTML = isProgress ? 
      '<i class="fas fa-fire"></i> Memasak' : 
      '<i class="fas fa-clock"></i> Menunggu';
    
    header.appendChild(orderNumberEl);
    header.appendChild(statusTag);
    
    // Create body
    const body = document.createElement('div');
    body.className = 'card-body';
    
    // Add items
    items.forEach(item => {
      const itemEl = document.createElement('div');
      itemEl.className = 'item';
      
      const name = document.createElement('div');
      name.className = 'item-name';
      name.textContent = item.name;
      
      const qty = document.createElement('div');
      qty.className = 'item-qty';
      qty.textContent = `${item.qty}x`;
      
      itemEl.appendChild(name);
      itemEl.appendChild(qty);
      body.appendChild(itemEl);
    });
    
    // Create footer with action button
    const footer = document.createElement('div');
    footer.className = 'card-footer';
    
    if (isProgress) {
      // For progress status: only Done button
      const doneBtn = createButton('done', 'Selesai', 'check');
      footer.appendChild(doneBtn);
    } else {
      // For waiting status: only Progress button
      const progressBtn = createButton('progress', 'Memasak', 'fire');
      footer.appendChild(progressBtn);
    }
    
    // Assemble card
    card.appendChild(header);
    card.appendChild(body);
    card.appendChild(footer);
    
    // Add click event to open details
    card.addEventListener('click', event => {
      if (!event.target.closest('.action-btn')) {
        openOrderModal(orderNumber, items, status);
      }
    });
    
    return card;
  }
  
  // Create button helper
  function createButton(type, text, icon) {
    const btn = document.createElement('button');
    btn.className = `action-btn ${type}`;
    btn.dataset.action = type.toUpperCase();
    btn.innerHTML = `<i class="fas fa-${icon}"></i> ${text}`;
    
    btn.addEventListener('click', event => {
      event.stopPropagation();
      const card = event.target.closest('.order-card');
      const orderNumber = card.dataset.orderNumber;
      updateOrderStatus(orderNumber, type.toUpperCase());
    });
    
    return btn;
  }
  
  // Create spinner
  function createSpinner() {
    return `
      <div class="spinner-container">
        <div class="spinner"></div>
      </div>
    `;
  }
  
  // Create empty state
  function createEmptyState(message, icon) {
    return `
      <div class="empty-state">
        <i class="fas fa-${icon}"></i>
        <p>${message}</p>
      </div>
    `;
  }
  
  // Create error state
  function createErrorState() {
    return `
      <div class="empty-state">
        <i class="fas fa-exclamation-triangle"></i>
        <p>Gagal memuat data pesanan</p>
        <button onclick="location.reload()" class="action-btn">Coba Lagi</button>
      </div>
    `;
  }
  
  // Open order modal
  function openOrderModal(orderNumber, items, status) {
    currentOrderNumber = orderNumber;
    
    // Set title
    modalTitle.textContent = `Order #${orderNumber.toString().padStart(4, '0')}`;
    
    // Clear and populate items
    modalItems.innerHTML = '';
    
    items.forEach(item => {
      const itemEl = document.createElement('div');
      itemEl.className = 'item';
      
      const name = document.createElement('div');
      name.className = 'item-name';
      name.textContent = item.name;
      
      const qty = document.createElement('div');
      qty.className = 'item-qty';
      qty.textContent = `${item.qty}x`;
      
      itemEl.appendChild(name);
      itemEl.appendChild(qty);
      modalItems.appendChild(itemEl);
    });
    
    // Set up buttons
    setupModalButtons(status);
    
    // Show modal
    modal.classList.add('show');
  }
  
  // Setup modal buttons
  function setupModalButtons(status) {
    // Reset buttons
    waitingBtn.disabled = false;
    progressBtn.disabled = false;
    doneBtn.disabled = false;
    
    // Disable current status button
    if (status === 'WAITING') {
      waitingBtn.disabled = true;
    } else if (status === 'PROGRESS') {
      progressBtn.disabled = true;
    }
  }
  
  // Close modal
  function closeModal() {
    modal.classList.remove('show');
    currentOrderNumber = null;
  }
  
  // Update order status
  function updateOrderStatus(orderNumber, status) {
    fetch('../backend/update_order_status.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        order_number: orderNumber,
        status: status
      })
    })
      .then(response => {
        if (!response.ok) throw new Error('Network response was not ok');
        return response.json();
      })
      .then(result => {
        if (result.success) {
          // Reload orders
          loadOrders();
          
          // Close modal if open
          closeModal();
          
          // Reset auto refresh and countdown
          startAutoRefresh();
          startCountdown();
        } else {
          alert('Gagal mengubah status: ' + (result.message || 'Unknown error'));
        }
      })
      .catch(error => {
        console.error('Error updating status:', error);
        alert('Gagal mengubah status. Silakan coba lagi.');
      });
  }
  
  // Update counters
  function updateCounters(waitingNum, progressNum) {
    waitingCount.textContent = waitingNum;
    progressCount.textContent = progressNum;
  }
  
  // Start auto refresh
  function startAutoRefresh() {
    if (refreshInterval) {
      clearInterval(refreshInterval);
    }
    
    refreshInterval = setInterval(() => {
      loadOrders();
      startCountdown(); // Reset countdown after refresh
    }, REFRESH_TIME);
  }
  
  // Setup event listeners
  function setupEventListeners() {
    // Refresh button
    refreshBtn.addEventListener('click', () => {
      loadOrders();
      
      // Visual feedback
      refreshBtn.classList.add('spin');
      setTimeout(() => {
        refreshBtn.classList.remove('spin');
      }, 1000);
      
      // Reset auto refresh and countdown
      startAutoRefresh();
      startCountdown();
    });
    
    // Modal close button
    closeModalBtn.addEventListener('click', closeModal);
    
    // Modal background click
    modal.addEventListener('click', event => {
      if (event.target === modal) {
        closeModal();
      }
    });
    
    // Modal action buttons
    waitingBtn.addEventListener('click', () => {
      if (currentOrderNumber) {
        updateOrderStatus(currentOrderNumber, 'WAITING');
      }
    });
    
    progressBtn.addEventListener('click', () => {
      if (currentOrderNumber) {
        updateOrderStatus(currentOrderNumber, 'PROGRESS');
      }
    });
    
    doneBtn.addEventListener('click', () => {
      if (currentOrderNumber) {
        updateOrderStatus(currentOrderNumber, 'DONE');
      }
    });
    
    // Escape key to close modal
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && modal.classList.contains('show')) {
        closeModal();
      }
    });
  }
  
  // Initialize
  init();
});

