document.addEventListener("DOMContentLoaded", function () {
  // Refresh interval in milliseconds (10 seconds)
  const REFRESH_INTERVAL = 10000;
  
  // Elements
  const loadingIndicator = document.getElementById("loading-indicator");
  const orderGrid = document.getElementById("order-grid");
  const noOrders = document.getElementById("no-orders");
  const errorMessage = document.getElementById("error-message");
  
  // Helper function to show/hide elements
  function showElement(element) {
    if (element) element.classList.remove("hidden");
  }
  
  function hideElement(element) {
    if (element) element.classList.add("hidden");
  }
  
  function fetchCustomerOrders() {
    // Show loading indicator, hide other elements
    showElement(loadingIndicator);
    hideElement(orderGrid);
    hideElement(noOrders);
    hideElement(errorMessage);
    
    fetch("../backend/fetch_waiting_orders.php")
      .then(res => {
        if (!res.ok) {
          throw new Error(`HTTP error! Status: ${res.status}`);
        }
        return res.json();
      })
      .then(orders => {
        // Hide loading indicator
        hideElement(loadingIndicator);
        
        // Clear the order grid
        orderGrid.innerHTML = "";
        
        if (orders.length === 0) {
          // Show no orders message
          showElement(noOrders);
          return;
        }
        
        // Show order grid
        showElement(orderGrid);
        
        // Process each order
        const promises = orders.map(order => {
          return fetch(`../backend/fetch_order_detail.php?order_number=${order.order_number}`)
            .then(res => {
              if (!res.ok) {
                throw new Error(`HTTP error! Status: ${res.status}`);
              }
              return res.json();
            })
            .then(detail => {
              if (!detail.success || !detail.items.length) return null;
              
              const status = detail.items[0].status.toUpperCase();
              if (status === "WAITING" || status === "PROGRESS") {
                // Create order card
                const orderCard = document.createElement("div");
                orderCard.className = "order-card";
                
                // Order number
                const orderNumber = document.createElement("div");
                orderNumber.className = "order-number";
                orderNumber.textContent = order.order_number.toString().padStart(4, "0");
                orderCard.appendChild(orderNumber);
                
                // Status badge
                const statusBadge = document.createElement("div");
                statusBadge.classList.add("status");
                
                if (status === "WAITING") {
                  statusBadge.classList.add("waiting");
                  statusBadge.innerHTML = '<i class="fas fa-clock mr-2"></i> Menunggu';
                } else if (status === "PROGRESS") {
                  statusBadge.classList.add("cooking");
                  statusBadge.innerHTML = '<i class="fas fa-fire mr-2"></i> Memasak';
                }
                
                orderCard.appendChild(statusBadge);
                
                return orderCard;
              }
              return null;
            })
            .catch(err => {
              console.error(`Error fetching order details for ${order.order_number}:`, err);
              return null;
            });
        });
        
        // Wait for all fetch operations to complete
        Promise.all(promises)
          .then(cards => {
            // Filter out null values and add cards to grid
            const validCards = cards.filter(card => card !== null);
            
            if (validCards.length === 0) {
              showElement(noOrders);
              return;
            }
            
            // Add all cards to the grid
            validCards.forEach(card => {
              orderGrid.appendChild(card);
            });
            
            // Adjust grid columns based on number of orders and screen size
            optimizeGridLayout(validCards.length);
          })
          .catch(err => {
            console.error("Error processing orders:", err);
            showElement(errorMessage);
          });
      })
      .catch(err => {
        console.error("Gagal mengambil data pesanan:", err);
        hideElement(loadingIndicator);
        showElement(errorMessage);
      });
  }
  
  // Optimize grid layout to fit maximum number of orders
  function optimizeGridLayout(itemCount) {
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;
    const aspectRatio = screenWidth / screenHeight;
    
    // Base layout preferences
    let maxColumns = 5;
    let maxRows = 3;
    
    // Calculate optimal grid based on item count
    if (itemCount > maxColumns * maxRows) {
      // Need to fit more items, adjust layout
      const idealColumns = Math.ceil(Math.sqrt(itemCount * aspectRatio));
      const idealRows = Math.ceil(itemCount / idealColumns);
      
      maxColumns = Math.max(idealColumns, maxColumns);
      maxRows = Math.max(idealRows, maxRows);
      
      // Apply zoom out effect if needed
      const zoomFactor = Math.min(
        1,
        (maxColumns * maxRows) / itemCount * 0.95 // 0.95 for slight margin
      );
      
      document.body.style.transform = `scale(${zoomFactor})`;
      document.body.style.transformOrigin = 'center center';
    } else {
      // Reset zoom if not needed
      document.body.style.transform = 'scale(1)';
    }
    
    // Calculate columns based on item count and screen size
    let columns;
    
    if (itemCount <= maxColumns) {
      // If we have fewer items than max columns, use item count
      columns = itemCount;
    } else {
      // Otherwise distribute evenly
      columns = Math.min(maxColumns, Math.ceil(Math.sqrt(itemCount * aspectRatio)));
    }
    
    // Calculate rows needed
    const rows = Math.ceil(itemCount / columns);
    
    // Set the grid template
    orderGrid.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;
    orderGrid.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    
    // Adjust card height based on number of rows
    const cards = orderGrid.querySelectorAll('.order-card');
    cards.forEach(card => {
      card.style.height = '100%';
    });
  }

  // Initial fetch
  fetchCustomerOrders();
  
  // Set up auto-refresh
  setInterval(fetchCustomerOrders, REFRESH_INTERVAL);
  
  // Add visual feedback for auto-refresh
  const refreshCounter = document.createElement("div");
  refreshCounter.className = "fixed bottom-2 right-3 bg-white bg-opacity-90 text-sky-600 text-sm py-1 px-3 rounded-full shadow-md border border-sky-100";
  refreshCounter.innerHTML = "<i class='fas fa-sync-alt mr-1'></i> <span id='countdown'>10</span>s";
  document.body.appendChild(refreshCounter);
  
  // Countdown timer
  let countdown = 10;
  setInterval(() => {
    countdown -= 1;
    if (countdown <= 0) {
      countdown = 10;
      // Add a small animation when refreshing
      refreshCounter.classList.add('animate-pulse');
      setTimeout(() => {
        refreshCounter.classList.remove('animate-pulse');
      }, 1000);
    }
    document.getElementById("countdown").textContent = countdown;
  }, 1000);
  
  // Adjust grid on window resize
  window.addEventListener('resize', () => {
    const cards = orderGrid.querySelectorAll('.order-card');
    if (cards.length > 0) {
      optimizeGridLayout(cards.length);
    }
  });
});
