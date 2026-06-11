window.Game = window.Game || {};

Game.ui = (function() {
  'use strict';

  var selectedInventoryItem = null;
  var purchaseQuantity = 0;
  var hirePoolCache = null;

  function $(selector) {
    return document.querySelector(selector);
  }

  function $$(selector) {
    return document.querySelectorAll(selector);
  }

  function el(id) {
    return document.getElementById(id);
  }

  function getRecipeRatios(recipe) {
    if (recipe.ratios) {
      return recipe.ratios;
    }
    return {
      tea: recipe.tea || 0,
      milk: recipe.milk || 0,
      pearl: recipe.pearl || 0,
      syrup: recipe.syrup || 0
    };
  }

  function isRecipeListed(recipe) {
    if (recipe.isListed !== undefined) {
      return recipe.isListed;
    }
    if (recipe.listed !== undefined) {
      return recipe.listed;
    }
    return false;
  }

  function getEmployeeExp(emp) {
    return emp.experience || emp.exp || 0;
  }

  function formatMoney(amount) {
    amount = parseInt(amount || 0);
    return '\u00a5' + amount.toLocaleString();
  }

  function renderStars(count) {
    var filled = parseInt(count) || 0;
    filled = Math.max(0, Math.min(5, filled));
    var result = '';
    for (var i = 0; i < filled; i++) {
      result += '<span style="color:#E8B44F;">\u2605</span>';
    }
    for (var j = filled; j < 5; j++) {
      result += '<span style="color:#A89890;">\u2606</span>';
    }
    return result;
  }

  function showToast(message, type) {
    type = type || 'info';
    var toast = document.createElement('div');
    toast.className = 'notification-toast ' + type;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(function() {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 3000);
  }

  function showModal(title, text, actions) {
    var existing = $('.modal-overlay');
    if (existing) {
      existing.parentNode.removeChild(existing);
    }

    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    var box = document.createElement('div');
    box.className = 'modal-box';

    var titleEl = document.createElement('h3');
    titleEl.className = 'modal-title';
    titleEl.textContent = title;

    var textEl = document.createElement('p');
    textEl.className = 'modal-text';
    textEl.textContent = text;

    box.appendChild(titleEl);
    box.appendChild(textEl);

    if (actions && actions.length) {
      var actionsEl = document.createElement('div');
      actionsEl.className = 'modal-actions';

      for (var i = 0; i < actions.length; i++) {
        var action = actions[i];
        var btn = document.createElement('button');
        btn.className = 'btn ' + (action.class || 'btn-secondary');
        btn.textContent = action.text;
        btn.onclick = (function(cb) {
          return function(e) {
            e.stopPropagation();
            hideModal();
            if (typeof cb === 'function') {
              cb();
            }
          };
        })(action.callback);
        actionsEl.appendChild(btn);
      }

      box.appendChild(actionsEl);
    }

    overlay.appendChild(box);

    overlay.onclick = function(e) {
      if (e.target === overlay) {
        hideModal();
      }
    };

    document.body.appendChild(overlay);
  }

  function hideModal() {
    var overlay = $('.modal-overlay');
    if (overlay && overlay.parentNode) {
      overlay.parentNode.removeChild(overlay);
    }
  }

  function switchTab(tabName) {
    var tabs = $$('.nav-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.remove('active');
    }

    var panels = $$('.panel');
    for (var j = 0; j < panels.length; j++) {
      panels[j].classList.remove('active');
    }

    var targetTab = $('.nav-tab[data-tab="' + tabName + '"]');
    if (targetTab) {
      targetTab.classList.add('active');
    }

    var targetPanel = el('panel-' + tabName);
    if (targetPanel) {
      targetPanel.classList.add('active');
    }

    switch (tabName) {
      case 'dashboard':
        renderDashboard();
        break;
      case 'inventory':
        renderInventory();
        break;
      case 'employees':
        renderEmployees();
        break;
      case 'lab':
        renderLab();
        break;
      case 'menu':
        renderMenu();
        break;
      case 'finance':
        renderFinance();
        break;
      case 'upgrade':
        renderUpgrade();
        break;
      case 'events':
        renderEvents();
        break;
      case 'saveLoad':
        renderSaveLoad();
        break;
    }
  }

  function renderAll() {
    renderDashboard();
    renderInventory();
    renderEmployees();
    renderLab();
    renderMenu();
    renderFinance();
    renderUpgrade();
    renderEvents();
    renderSaveLoad();
  }

  function renderDashboard() {
    var state = Game.state;

    var shopNameEl = el('shop-name-display');
    if (shopNameEl) {
      shopNameEl.textContent = state.shopName || '我的奶茶店';
    }

    var statsEl = el('dashboard-stats');
    if (statsEl) {
      var net = (state.dailyRevenue || 0) - (state.dailyExpense || 0);
      var rep = state.reputation || 0;
      var decorationStars = '';
      for (var d = 1; d <= 5; d++) {
        decorationStars += d <= (state.decorationLevel || 1) ? '\u2b50' : '\u2606';
      }
      statsEl.innerHTML =
        '<div class="stat-card stat-money">' +
        '<div class="stat-label">\u73b0\u6709\u8d44\u91d1</div>' +
        '<div class="stat-value' + (state.money >= 0 ? ' money-positive' : ' money-negative') + '">' + formatMoney(state.money) + '</div>' +
        '<div class="stat-detail">\u4eca\u65e5\u51c0\u5229 ' + formatMoney(net) + '</div>' +
        '</div>' +
        '<div class="stat-card stat-customers">' +
        '<div class="stat-label">\u4eca\u65e5\u5ba2\u6d41\u91cf</div>' +
        '<div class="stat-value">' + (state.dailyCustomers || 0) + '</div>' +
        '<div class="stat-detail">\u88c5\u4fee\u7b49\u7ea7 ' + decorationStars + '</div>' +
        '</div>' +
        '<div class="stat-card stat-reputation">' +
        '<div class="stat-label">\u5e97\u94fa\u53e3\u7891</div>' +
        '<div class="stat-value">' + rep + '</div>' +
        '<div class="stat-detail">' + (rep >= 80 ? '\u8d5e\u4e0d\u7edd\u53e3' : rep >= 50 ? '\u826f\u597d' : rep >= 30 ? '\u4e00\u822c' : '\u9700\u8981\u6539\u5584') + '</div>' +
        '</div>' +
        '<div class="stat-card stat-day">' +
        '<div class="stat-label">\u7ecf\u8425\u5929\u6570</div>' +
        '<div class="stat-value">' + state.day + '</div>' +
        '<div class="stat-detail">\u7b2c' + state.day + '\u5929</div>' +
        '</div>';
    }

    var tickerEl = el('event-ticker-text');
    if (tickerEl) {
      var eventTicker = el('event-ticker');
      var activeEvents = state.activeEvents || [];
      if (activeEvents.length > 0) {
        if (eventTicker) { eventTicker.style.display = 'flex'; }
        var titles = [];
        for (var i = 0; i < activeEvents.length; i++) {
          var evt = activeEvents[i];
          titles.push((evt.title || evt.name || '') + '(' + (evt.remainingDays !== undefined ? evt.remainingDays : evt.duration) + '天)');
        }
        tickerEl.textContent = '\u26a1 ' + titles.join(' | ');
      } else {
        if (eventTicker) { eventTicker.style.display = 'none'; }
      }
    }

    var summaryEl = el('dashboard-summary');
    if (summaryEl) {
      summaryEl.innerHTML =
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;text-align:center;">' +
        '<div><div style="color:#7A6E65;">\u4eca\u65e5\u6536\u5165</div><div style="font-size:1.5rem;font-weight:700;color:#7BC67E;">' + formatMoney(state.dailyRevenue || 0) + '</div></div>' +
        '<div><div style="color:#7A6E65;">\u4eca\u65e5\u652f\u51fa</div><div style="font-size:1.5rem;font-weight:700;color:#E07B6E;">' + formatMoney(state.dailyExpense || 0) + '</div></div>' +
        '<div><div style="color:#7A6E65;">\u4eca\u65e5\u51c0\u5229</div><div style="font-size:1.5rem;font-weight:700;color:' + (net >= 0 ? '#E8B44F' : '#E07B6E') + ';">' + formatMoney(net) + '</div></div>' +
        '</div>';
    }
  }

  function renderInventory() {
    var state = Game.state;
    var summary = Game.inventoryMgr.getInventorySummary();

    var gridEl = el('ingredient-grid');
    if (!gridEl) {
      return;
    }

    var html = '';
    for (var i = 0; i < summary.length; i++) {
      var item = summary[i];
      var key = item.key;
      var invData = state.inventory[key];
      var basePrice = invData ? invData.basePrice : item.price;
      var currentPrice = item.price;
      var isSelected = selectedInventoryItem === key;
      var selectedClass = isSelected ? ' selected' : '';

      html += '<div class="ingredient-card' + selectedClass + '" data-ingredient="' + key + '">';
      html += '<span class="ingredient-icon">' + item.icon + '</span>';
      html += '<div class="ingredient-name">' + item.name + '</div>';
      html += '<div class="ingredient-stock">\u5e93\u5b58\uff1a' + item.quantity + '</div>';

      if (currentPrice > basePrice) {
        html += '<div class="ingredient-price" style="text-decoration:line-through;color:#A89890;">' + formatMoney(basePrice) + '</div>';
        html += '<div class="ingredient-price" style="color:#E07B6E;">' + formatMoney(currentPrice) + ' (\u6da8\u4ef7\u4e2d)</div>';
      } else {
        html += '<div class="ingredient-price">' + formatMoney(currentPrice) + '</div>';
      }

      html += '</div>';
    }

    gridEl.innerHTML = html;

    var cards = gridEl.querySelectorAll('.ingredient-card');
    for (var c = 0; c < cards.length; c++) {
      cards[c].onclick = function() {
        var ingredientKey = this.getAttribute('data-ingredient');
        selectedInventoryItem = ingredientKey;
        purchaseQuantity = 0;
        renderInventory();
      };
    }

    var controlsEl = el('purchase-controls-container');
    if (!controlsEl) {
      return;
    }

    if (selectedInventoryItem) {
      var selectedInfo = null;
      for (var s = 0; s < summary.length; s++) {
        if (summary[s].key === selectedInventoryItem) {
          selectedInfo = summary[s];
          break;
        }
      }

      if (selectedInfo) {
        var price = selectedInfo.price;
        var totalCost = purchaseQuantity * price;

        controlsEl.innerHTML =
          '<div class="purchase-controls">' +
          '<div class="purchase-slider">' +
          '<input type="range" id="purchase-range" min="0" max="200" value="' + purchaseQuantity + '" step="1">' +
          '</div>' +
          '<div class="purchase-amount" id="purchase-amount">' + purchaseQuantity + ' \u4efd</div>' +
          '<div class="purchase-total" id="purchase-total">\u603b\u4ef7\uff1a' + formatMoney(totalCost) + '</div>' +
          '<button class="btn btn-primary" id="purchase-btn" ' + (purchaseQuantity <= 0 ? 'disabled' : '') + '>\u91c7\u8d2d</button>' +
          '</div>';

        var rangeEl = el('purchase-range');
        if (rangeEl) {
          rangeEl.oninput = function() {
            purchaseQuantity = parseInt(this.value);
            var amtEl = el('purchase-amount');
            if (amtEl) {
              amtEl.textContent = purchaseQuantity + ' \u4efd';
            }
            var totEl = el('purchase-total');
            if (totEl) {
              totEl.textContent = '\u603b\u4ef7\uff1a' + formatMoney(purchaseQuantity * price);
            }
            var btnEl = el('purchase-btn');
            if (btnEl) {
              btnEl.disabled = purchaseQuantity <= 0;
            }
          };
        }

        var purchBtn = el('purchase-btn');
        if (purchBtn) {
          purchBtn.onclick = function() {
            if (purchaseQuantity <= 0) {
              return;
            }
            var result = Game.inventoryMgr.purchaseIngredient(selectedInventoryItem, purchaseQuantity);
            if (result.success) {
              showToast(result.message, 'success');
            } else {
              showToast(result.message, 'error');
            }
            selectedInventoryItem = null;
            purchaseQuantity = 0;
            renderInventory();
            renderDashboard();
          };
        }
      }
    } else {
      controlsEl.innerHTML =
        '<div class="purchase-controls" style="justify-content:center;color:#A89890;">' +
        '\u8bf7\u70b9\u51fb\u4e0a\u65b9\u539f\u6599\u9009\u62e9\u91c7\u8d2d\u79cd\u7c7b' +
        '</div>';
    }
  }

  function renderEmployees() {
    var state = Game.state;

    var hiredEl = el('employee-grid');
    if (hiredEl) {
      var employees = state.employees || [];
      if (employees.length === 0) {
        hiredEl.innerHTML =
          '<div class="empty-state">' +
          '<span class="empty-icon">\ud83d\udc65</span>' +
          '<p class="empty-text">\u8fd8\u6ca1\u6709\u62db\u8058\u5458\u5de5\uff0c\u53bb\u4e0b\u65b9\u5e02\u573a\u770b\u770b\u5427\uff01</p>' +
          '</div>';
      } else {
        var empHtml = '';
        for (var i = 0; i < employees.length; i++) {
          var emp = employees[i];
          var level = emp.level || 1;
          var exp = getEmployeeExp(emp);
          var expNeeded = (emp.level || 1) * 100;
          var expPercent = Math.min(100, Math.floor((exp / expNeeded) * 100));
          var salary = emp.salary || (500 + level * 200);
          var roleLabel = '';
          var roleColor = '';
          switch (emp.role) {
            case 'manager':
              roleLabel = '\u5e97\u957f';
              roleColor = '#8B5E3C';
              break;
            case 'barista':
              roleLabel = '\u8c03\u8336\u5e08';
              roleColor = '#6B8E5A';
              break;
            case 'cashier':
              roleLabel = '\u6536\u94f6\u5458';
              roleColor = '#6BAADD';
              break;
            default:
              roleLabel = emp.role;
              roleColor = '#8B5E3C';
          }

          var skills = emp.skills || [];
          if (Game.employeeMgr && typeof Game.employeeMgr.getEmployeeSkills === 'function') {
            skills = Game.employeeMgr.getEmployeeSkills(emp);
          }

          empHtml += '<div class="employee-card">';
          empHtml += '<div class="employee-header">';
          empHtml += '<div class="employee-avatar">' + (emp.avatar || '\ud83d\udc64') + '</div>';
          empHtml += '<div class="employee-info">';
          empHtml += '<h4>' + emp.name + '</h4>';
          empHtml += '<span class="employee-role" style="background:' + roleColor + '20;color:' + roleColor + ';">' + roleLabel + '</span>';
          empHtml += '</div>';
          empHtml += '</div>';

          empHtml += '<div class="level-stars">' + renderStars(level) + ' Lv.' + level + '</div>';

          empHtml += '<div class="exp-bar">';
          empHtml += '<div class="exp-fill" style="width:' + expPercent + '%;"></div>';
          empHtml += '</div>';
          empHtml += '<div style="font-size:0.75rem;color:#A89890;">EXP: ' + exp + ' / ' + expNeeded + '</div>';

          empHtml += '<div class="employee-salary">\ud83d\udcb0 \u65e5\u85aa\uff1a' + formatMoney(salary) + '</div>';

          if (skills.length > 0) {
            empHtml += '<div style="margin-top:4px;font-size:0.8rem;color:#6B8E5A;">\u6280\u80fd\uff1a' + skills.join('\u3001') + '</div>';
          }

          empHtml += '<div class="employee-actions">';
          empHtml += '<button class="btn btn-danger btn-small" data-fire="' + emp.id + '">\u89e3\u96c7</button>';
          empHtml += '</div>';
          empHtml += '</div>';
        }
        hiredEl.innerHTML = empHtml;

        var fireBtns = hiredEl.querySelectorAll('[data-fire]');
        for (var f = 0; f < fireBtns.length; f++) {
          fireBtns[f].onclick = function() {
            var empId = this.getAttribute('data-fire');
            var empName = '';
            var emps = state.employees;
            for (var e = 0; e < emps.length; e++) {
              if (emps[e].id === empId) {
                empName = emps[e].name;
                break;
              }
            }
            showModal(
              '\u89e3\u96c7\u5458\u5de5',
              '\u786e\u5b9a\u8981\u89e3\u96c7 ' + empName + ' \u5417\uff1f\u6b64\u64cd\u4f5c\u4e0d\u53ef\u64a4\u9500\u3002',
              [
                {
                  text: '\u53d6\u6d88',
                  class: 'btn-secondary',
                  callback: function() {}
                },
                {
                  text: '\u786e\u8ba4\u89e3\u96c7',
                  class: 'btn-danger',
                  callback: function() {
                    var result = Game.employeeMgr.fireEmployee(empId);
                    if (result.success) {
                      showToast(result.message, 'success');
                    } else {
                      showToast(result.message, 'error');
                    }
                    renderEmployees();
                    renderDashboard();
                  }
                }
              ]
            );
          };
        }
      }
    }

    var marketEl = el('hire-market');
    if (!marketEl) {
      return;
    }

    if (!hirePoolCache) {
      hirePoolCache = Game.employeeMgr.generateHirePool();
    }

    var marketHtml = '';
    for (var m = 0; m < hirePoolCache.length; m++) {
      var candidate = hirePoolCache[m];
      var canHire = Game.employeeMgr.canHireRole(candidate.role);

      marketHtml += '<div class="hire-card">';
      marketHtml += '<div class="employee-avatar" style="width:40px;height:40px;font-size:1.2rem;margin:0 auto 8px;">' + candidate.avatar + '</div>';
      marketHtml += '<div class="hire-name">' + candidate.name + '</div>';
      marketHtml += '<div class="hire-role">' + candidate.roleLabel + '</div>';
      marketHtml += '<div class="hire-cost">\u62db\u8058\u8d39\uff1a' + formatMoney(candidate.salary) + '</div>';
      marketHtml += '<button class="btn btn-primary btn-small" data-hire-name="' + candidate.name + '" data-hire-role="' + candidate.role + '"' + (!canHire ? ' disabled' : '') + '>' + (canHire ? '\u62db\u8058' : '\u5df2\u6ee1\u5458') + '</button>';
      marketHtml += '</div>';
    }

    marketHtml += '<div style="text-align:center;margin-top:12px;">';
    marketHtml += '<button class="btn btn-secondary btn-small" id="refresh-candidates">\u5237\u65b0\u5019\u9009\u4eba</button>';
    marketHtml += '</div>';

    marketEl.innerHTML = marketHtml;

    var hireBtns = marketEl.querySelectorAll('[data-hire-name]');
    for (var h = 0; h < hireBtns.length; h++) {
      hireBtns[h].onclick = function() {
        var name = this.getAttribute('data-hire-name');
        var role = this.getAttribute('data-hire-role');
        var result = Game.employeeMgr.hireEmployee(name, role);
        if (result.success) {
          showToast(result.message, 'success');
          hirePoolCache = null;
          renderEmployees();
          renderDashboard();
        } else {
          showToast(result.message, 'error');
        }
      };
    }

    var refreshBtn = el('refresh-candidates');
    if (refreshBtn) {
      refreshBtn.onclick = function() {
        hirePoolCache = null;
        renderEmployees();
      };
    }
  }

  function renderLab() {
    var state = Game.state;
    var baristaLvl = Game.getBaristaLevel ? Game.getBaristaLevel() : 0;
    var successRate = 20 + baristaLvl * 5 + (state.researchFailCount || 0) * 2;
    successRate = Math.min(70, successRate);

    var rateColor = '#E07B6E';
    if (successRate >= 60) {
      rateColor = '#7BC67E';
    } else if (successRate >= 40) {
      rateColor = '#E8B44F';
    }

    var slidersEl = el('lab-sliders');
    if (slidersEl) {
      slidersEl.innerHTML =
        '<div class="slider-group">' +
        '<span class="slider-icon">\ud83c\udf75</span>' +
        '<span class="slider-label">\u8336\u5e95</span>' +
        '<input type="range" id="lab-tea" min="0" max="100" value="40" step="1">' +
        '<span class="slider-value" id="lab-tea-val">40%</span>' +
        '</div>' +
        '<div class="slider-group">' +
        '<span class="slider-icon">\ud83e\udd5b</span>' +
        '<span class="slider-label">\u725b\u5976</span>' +
        '<input type="range" id="lab-milk" min="0" max="100" value="30" step="1">' +
        '<span class="slider-value" id="lab-milk-val">30%</span>' +
        '</div>' +
        '<div class="slider-group">' +
        '<span class="slider-icon">\ud83e\udea7</span>' +
        '<span class="slider-label">\u73cd\u73e0</span>' +
        '<input type="range" id="lab-pearl" min="0" max="100" value="20" step="1">' +
        '<span class="slider-value" id="lab-pearl-val">20%</span>' +
        '</div>' +
        '<div class="slider-group">' +
        '<span class="slider-icon">\ud83c\udf6f</span>' +
        '<span class="slider-label">\u7cd6\u6d46</span>' +
        '<input type="range" id="lab-syrup" min="0" max="100" value="10" step="1">' +
        '<span class="slider-value" id="lab-syrup-val">10%</span>' +
        '</div>';

      function updateLabSliders() {
        var tea = parseInt(el('lab-tea').value) || 0;
        var milk = parseInt(el('lab-milk').value) || 0;
        var pearl = parseInt(el('lab-pearl').value) || 0;
        var syrup = parseInt(el('lab-syrup').value) || 0;
        var total = tea + milk + pearl + syrup;

        var teaVal = el('lab-tea-val');
        var milkVal = el('lab-milk-val');
        var pearlVal = el('lab-pearl-val');
        var syrupVal = el('lab-syrup-val');
        var totalEl = el('lab-total-display');
        var researchBtn = el('lab-research-btn');

        if (teaVal) { teaVal.textContent = tea + '%'; }
        if (milkVal) { milkVal.textContent = milk + '%'; }
        if (pearlVal) { pearlVal.textContent = pearl + '%'; }
        if (syrupVal) { syrupVal.textContent = syrup + '%'; }

        if (totalEl) {
          totalEl.textContent = '\u603b\u6bd4\u4f8b\uff1a' + total + '%';
          totalEl.className = 'ratio-total ' + (total === 100 ? 'valid' : 'invalid');
        }

        if (researchBtn) {
          researchBtn.disabled = total !== 100;
        }
      }

      var sliders = slidersEl.querySelectorAll('input[type="range"]');
      for (var s = 0; s < sliders.length; s++) {
        sliders[s].oninput = updateLabSliders;
      }
      updateLabSliders();
    }

    var totalDisplay = el('lab-total-display');
    if (!totalDisplay) {
      var slidersParent = el('lab-sliders');
      if (slidersParent) {
        var totalDiv = document.createElement('div');
        totalDiv.id = 'lab-total-display';
        totalDiv.className = 'ratio-total invalid';
        totalDiv.textContent = '\u603b\u6bd4\u4f8b\uff1a100%';
        slidersParent.parentNode.insertBefore(totalDiv, slidersParent.nextSibling);
      }
    }

    var rateEl = el('lab-success-rate');
    if (rateEl) {
      rateEl.innerHTML = '\u7814\u53d1\u6210\u529f\u7387\uff1a<span style="color:' + rateColor + ';font-weight:700;">' + successRate + '%</span>';
    }

    var researchBtn = el('lab-research-btn');
    if (researchBtn) {
      researchBtn.onclick = function() {
        var tea = parseInt(el('lab-tea').value) || 0;
        var milk = parseInt(el('lab-milk').value) || 0;
        var pearl = parseInt(el('lab-pearl').value) || 0;
        var syrup = parseInt(el('lab-syrup').value) || 0;

        var ratios = {
          tea: tea,
          milk: milk,
          pearl: pearl,
          syrup: syrup
        };

        var result = Game.recipeLab.researchRecipe(ratios);

        var resultEl = el('lab-research-result');
        if (resultEl) {
          if (result.success) {
            resultEl.className = 'research-result success';
            resultEl.innerHTML = '\ud83c\udf89 ' + result.message + '<br>\u65b0\u996e\u54c1\uff1a' + (result.recipe ? result.recipe.name : '') + ' | \u8d28\u91cf\uff1a' + (result.recipe ? result.recipe.quality : '') + ' | \u6210\u672c\uff1a' + formatMoney(result.recipe ? result.recipe.cost : 0);
          } else {
            resultEl.className = 'research-result failure';
            resultEl.innerHTML = '\ud83d\ude22 ' + result.message;
          }
        }

        renderLab();
        renderDashboard();
      };
    }

    var galleryEl = el('recipe-gallery');
    if (galleryEl) {
      var recipes = state.recipes || [];
      if (recipes.length === 0) {
        galleryEl.innerHTML =
          '<div class="empty-state">' +
          '<span class="empty-icon">\ud83e\uddea</span>' +
          '<p class="empty-text">\u8fd8\u6ca1\u6709\u7814\u53d1\u51fa\u996e\u54c1\u914d\u65b9\uff0c\u8c03\u6574\u6ed1\u5757\u5f00\u59cb\u7814\u53d1\u5427\uff01</p>' +
          '</div>';
      } else {
        var galleryHtml = '<div class="recipe-grid">';
        for (var r = 0; r < recipes.length; r++) {
          var recipe = recipes[r];
          var listed = isRecipeListed(recipe);
          var quality = recipe.quality || 0;
          var cost = recipe.cost || 0;
          var price = recipe.price || 0;
          var popularity = recipe.popularity || 1;
          var borderClass = listed ? ' listed' : '';

          galleryHtml += '<div class="recipe-card' + borderClass + '">';
          galleryHtml += '<span class="recipe-icon">\ud83e\uddcb</span>';
          galleryHtml += '<div class="recipe-name">' + recipe.name + '</div>';
          galleryHtml += '<div class="recipe-stats">';
          galleryHtml += '<span>\u8d28\u91cf\uff1a' + quality + '</span>';
          galleryHtml += '<span>\u6210\u672c\uff1a' + formatMoney(cost) + '</span>';
          galleryHtml += '<span>\u552e\u4ef7\uff1a' + formatMoney(price) + '</span>';
          galleryHtml += '</div>';
          galleryHtml += '<div class="popularity-stars">\u4eba\u6c14\uff1a' + renderStars(popularity) + '</div>';
          if (listed) {
            galleryHtml += '<div style="text-align:center;color:#7BC67E;font-size:0.8rem;">\u2714 \u5df2\u4e0a\u67b6</div>';
          }
          galleryHtml += '</div>';
        }
        galleryHtml += '</div>';
        galleryEl.innerHTML = galleryHtml;
      }
    }

    renderResearchLog();
  }

  function renderResearchLog() {
    var logEl = el('research-log-list');
    if (!logEl) { return; }

    var log = [];
    if (Game.recipeLab && typeof Game.recipeLab.getResearchLog === 'function') {
      log = Game.recipeLab.getResearchLog();
    }

    if (log.length === 0) {
      logEl.innerHTML =
        '<div class="empty-state">' +
        '<span class="empty-icon">🧪</span>' +
        '<span class="empty-text">还没有研发记录</span>' +
        '</div>';
      return;
    }

    var html = '<div class="event-timeline">';
    for (var i = 0; i < log.length; i++) {
      var entry = log[i];
      var isSuccess = entry.success;
      var color = isSuccess ? '#7BC67E' : '#E07B6E';
      var iconClass = isSuccess ? 'positive' : 'negative';

      var ratiosStr = '';
      var ingNames = ['tea', 'milk', 'pearl', 'syrup'];
      var ingIcons = { tea: '🍵', milk: '🥛', pearl: '🫧', syrup: '🍯' };
      for (var j = 0; j < ingNames.length; j++) {
        var k = ingNames[j];
        var val = (entry.ratios && entry.ratios[k]) ? entry.ratios[k] : 0;
        if (val > 0) {
          ratiosStr += ingIcons[k] + val + '% ';
        }
      }

      var consumedStr = '';
      if (entry.consumed && entry.consumed.length > 0) {
        for (var c = 0; c < entry.consumed.length; c++) {
          consumedStr += entry.consumed[c].icon + entry.consumed[c].name + '×' + entry.consumed[c].amount + ' ';
        }
      }

      html += '<div class="event-item ' + iconClass + '" style="border-left:3px solid ' + color + ';margin-bottom:10px;padding:10px 14px;background:#FFF;border-radius:8px;">';
      html += '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">';
      html += '<span class="event-title" style="color:' + color + ';">' + (isSuccess ? '✅' : '❌') + ' ' + entry.result + '</span>';
      html += '<span class="event-day">第' + entry.day + '天</span>';
      html += '</div>';
      html += '<div style="font-size:0.85rem;color:#7A6E65;margin-bottom:4px;">配方配比：' + ratiosStr + '</div>';
      html += '<div style="font-size:0.85rem;color:#7A6E65;margin-bottom:4px;">成功率：' + entry.successRate + '% | 随机值：' + entry.roll + '</div>';
      html += '<div style="font-size:0.85rem;color:#7A6E65;margin-bottom:4px;">消耗原料：' + consumedStr + '</div>';
      if (isSuccess && entry.newRecipeName) {
        html += '<div style="font-size:0.85rem;color:#7BC67E;">新品：' + entry.newRecipeName + '（品质' + entry.newRecipeQuality + '，成本' + formatMoney(entry.newRecipeCost || 0) + '）</div>';
      } else if (!isSuccess && entry.newRate) {
        html += '<div style="font-size:0.85rem;color:#E8B44F;">下次成功率：' + entry.newRate + '%</div>';
      }
      html += '</div>';
    }
    html += '</div>';
    logEl.innerHTML = html;
  }

  function renderMenu() {
    var state = Game.state;
    var menuEl = el('menu-table-body');

    if (!menuEl) {
      return;
    }

    var recipes = state.recipes || [];
    if (recipes.length === 0) {
      menuEl.innerHTML =
        '<tr><td colspan="7" style="text-align:center;padding:40px;color:#A89890;">' +
        '\ud83d\udcdc \u8fd8\u6ca1\u6709\u996e\u54c1\u914d\u65b9\uff0c\u53bb\u5b9e\u9a8c\u5ba4\u7814\u53d1\u65b0\u54c1\u5427\uff01' +
        '</td></tr>';
      return;
    }

    var html = '';
    for (var i = 0; i < recipes.length; i++) {
      var recipe = recipes[i];
      var listed = isRecipeListed(recipe);
      var quality = recipe.quality || 0;
      var cost = recipe.cost || 0;
      var price = recipe.price || 0;
      var popularity = recipe.popularity || 1;
      var salesCount = recipe.salesCount || 0;

      html += '<tr>';
      html += '<td style="white-space:nowrap;"><span style="font-size:1.2rem;">\ud83e\uddcb</span> ' + recipe.name + '</td>';
      html += '<td style="text-align:center;">' + quality + '</td>';
      html += '<td style="text-align:center;">' + formatMoney(cost) + '</td>';
      html += '<td style="text-align:center;"><input type="number" class="price-input" data-recipe-id="' + recipe.id + '" value="' + price + '" min="1" max="999" step="1"></td>';
      html += '<td style="text-align:center;">' + renderStars(popularity) + '</td>';
      html += '<td style="text-align:center;">' + salesCount + '</td>';
      html += '<td style="text-align:center;">';
      html += '<label class="toggle-switch">';
      html += '<input type="checkbox" data-toggle-id="' + recipe.id + '"' + (listed ? ' checked' : '') + '>';
      html += '<span class="toggle-slider"></span>';
      html += '</label>';
      html += '</td>';
      html += '</tr>';
    }

    menuEl.innerHTML = html;

    var priceInputs = menuEl.querySelectorAll('.price-input');
    for (var p = 0; p < priceInputs.length; p++) {
      priceInputs[p].onchange = function() {
        var recipeId = this.getAttribute('data-recipe-id');
        var newPrice = parseInt(this.value) || 0;
        if (newPrice <= 0) {
          showToast('\u4ef7\u683c\u5fc5\u987b\u5927\u4e8e0', 'error');
          renderMenu();
          return;
        }
        Game.recipeLab.setRecipePrice(recipeId, newPrice);
        showToast('\u4ef7\u683c\u5df2\u66f4\u65b0', 'success');
        renderMenu();
      };
    }

    var toggles = menuEl.querySelectorAll('[data-toggle-id]');
    for (var t = 0; t < toggles.length; t++) {
      toggles[t].onchange = function() {
        var recipeId = this.getAttribute('data-toggle-id');
        Game.recipeLab.toggleListing(recipeId);
        renderMenu();
        renderLab();
      };
    }
  }

  renderSalesCompare();
  }

  function renderSalesCompare() {
    var compareBody = el('sales-compare-body');
    if (!compareBody) { return; }

    var state = Game.state;
    var recipes = state.recipes || [];

    var listedRecipes = [];
    for (var i = 0; i < recipes.length; i++) {
      if (recipes[i].isListed) {
        listedRecipes.push(recipes[i]);
      }
    }

    if (listedRecipes.length === 0) {
      compareBody.innerHTML =
        '<tr><td colspan="8" style="text-align:center;padding:30px;color:#A89890;">' +
        '还没有上架的饮品，推进几天后查看销量对比' +
        '</td></tr>';
      return;
    }

    listedRecipes.sort(function(a, b) {
      return (b.salesCount || 0) - (a.salesCount || 0);
    });

    var html = '';
    for (var r = 0; r < listedRecipes.length; r++) {
      var recipe = listedRecipes[r];
      var price = recipe.price || 0;
      var cost = recipe.cost || 0;
      var sales = recipe.salesCount || 0;
      var totalRevenue = price * sales;
      var totalCost = cost * sales;
      var totalProfit = totalRevenue - totalCost;
      var profitRate = totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0;

      var profitColor = '#7BC67E';
      if (profitRate < 30) { profitColor = '#E07B6E'; }
      else if (profitRate < 50) { profitColor = '#E8B44F'; }

      html += '<tr>';
      html += '<td>🧋 ' + recipe.name + '</td>';
      html += '<td style="text-align:center;">' + formatMoney(price) + '</td>';
      html += '<td style="text-align:center;">' + formatMoney(cost) + '</td>';
      html += '<td style="text-align:center;">' + sales + '</td>';
      html += '<td style="text-align:center;">' + formatMoney(totalRevenue) + '</td>';
      html += '<td style="text-align:center;">' + formatMoney(totalCost) + '</td>';
      html += '<td style="text-align:center;color:' + profitColor + ';font-weight:700;">' + formatMoney(totalProfit) + '</td>';
      html += '<td style="text-align:center;color:' + profitColor + ';font-weight:600;">' + profitRate + '%</td>';
      html += '</tr>';
    }
    compareBody.innerHTML = html;
  }

  function renderFinance() {
    var state = Game.state;
    var summary = Game.financeMgr.getDailySummary();

    var summaryEl = el('finance-summary');
    if (summaryEl) {
      var net = summary.net;
      summaryEl.innerHTML =
        '<div class="finance-card revenue">' +
        '<div class="fc-label">\u4eca\u65e5\u6536\u5165</div>' +
        '<div class="fc-value">' + formatMoney(summary.revenue) + '</div>' +
        '</div>' +
        '<div class="finance-card expense">' +
        '<div class="fc-label">\u4eca\u65e5\u652f\u51fa</div>' +
        '<div class="fc-value">' + formatMoney(summary.expense) + '</div>' +
        '</div>' +
        '<div class="finance-card net">' +
        '<div class="fc-label">\u4eca\u65e5\u51c0\u5229\u6da6</div>' +
        '<div class="fc-value">' + formatMoney(net) + '</div>' +
        '</div>';
    }

    var loanEl = el('loan-section');
    if (loanEl) {
      var dailyInterest = Math.floor((state.loan || 0) * state.loanInterestRate);
      loanEl.innerHTML =
        '<div class="loan-info">' +
        '<div style="font-size:0.85rem;color:#7A6E65;">\u5f53\u524d\u8d37\u6b3e\u4f59\u989d</div>' +
        '<div class="loan-amount">' + formatMoney(state.loan || 0) + '</div>' +
        '<div class="loan-rate">\u65e5\u5229\u7387\uff1a' + (state.loanInterestRate * 100).toFixed(1) + '% | \u6bcf\u65e5\u5229\u606f\uff1a' + formatMoney(dailyInterest) + '</div>' +
        '</div>' +
        '<div class="loan-actions">' +
        '<input type="number" class="loan-input" id="loan-amount-in" placeholder="\u8d37\u6b3e\u91d1\u989d" min="100" value="1000">' +
        '<button class="btn btn-danger btn-small" id="take-loan-btn">\u8d37\u6b3e</button>' +
        '</div>' +
        '<div class="loan-actions">' +
        '<input type="number" class="loan-input" id="repay-amount-in" placeholder="\u8fd8\u6b3e\u91d1\u989d" min="100" value="500">' +
        '<button class="btn btn-success btn-small" id="repay-loan-btn">\u8fd8\u6b3e</button>' +
        '</div>';

      var takeBtn = el('take-loan-btn');
      if (takeBtn) {
        takeBtn.onclick = function() {
          var input = el('loan-amount-in');
          var amount = input ? parseInt(input.value) || 0 : 0;
          var result = Game.financeMgr.takeLoan(amount);
          if (result.success) {
            showToast(result.message, 'success');
          } else {
            showToast(result.message, 'error');
          }
          renderFinance();
          renderDashboard();
        };
      }

      var repayBtn = el('repay-loan-btn');
      if (repayBtn) {
        repayBtn.onclick = function() {
          var input = el('repay-amount-in');
          var amount = input ? parseInt(input.value) || 0 : 0;
          var result = Game.financeMgr.repayLoan(amount);
          if (result.success) {
            showToast(result.message, 'success');
          } else {
            showToast(result.message, 'error');
          }
          renderFinance();
          renderDashboard();
        };
      }
    }

    drawProfitChart();
  }

  function drawProfitChart() {
    var canvas = el('profit-chart');
    if (!canvas) {
      return;
    }

    var data = Game.financeMgr.getProfitChartData();
    if (!data || !data.labels || data.labels.length === 0) {
      return;
    }

    var ctx = canvas.getContext('2d');

    var container = canvas.parentNode;
    var containerWidth = container ? container.clientWidth - 32 : 600;
    var dpr = window.devicePixelRatio || 1;

    canvas.width = containerWidth * dpr;
    canvas.height = 250 * dpr;
    canvas.style.width = containerWidth + 'px';
    canvas.style.height = '250px';

    ctx.scale(dpr, dpr);

    var padding = { top: 30, right: 30, bottom: 50, left: 70 };
    var chartWidth = containerWidth - padding.left - padding.right;
    var chartHeight = 250 - padding.top - padding.bottom;

    ctx.clearRect(0, 0, containerWidth, 250);

    var allValues = data.revenues.concat(data.expenses).concat(data.nets);
    var maxVal = allValues.length > 0 ? Math.max.apply(null, allValues) : 0;
    var minVal = allValues.length > 0 ? Math.min.apply(null, allValues) : 0;
    minVal = Math.min(0, minVal);

    var range = maxVal - minVal;
    if (range === 0) {
      range = 100;
    }

    var ySteps = 5;
    ctx.strokeStyle = '#E8D5C4';
    ctx.fillStyle = '#A89890';
    ctx.font = '11px Microsoft YaHei, sans-serif';
    ctx.textAlign = 'right';

    for (var y = 0; y <= ySteps; y++) {
      var value = minVal + (range / ySteps) * y;
      var yPos = padding.top + chartHeight - ((value - minVal) / range) * chartHeight;

      ctx.beginPath();
      ctx.moveTo(padding.left, yPos);
      ctx.lineTo(containerWidth - padding.right, yPos);
      ctx.stroke();

      ctx.fillText(formatMoney(Math.round(value)), padding.left - 8, yPos + 4);
    }

    var xStep = data.labels.length > 1 ? chartWidth / (data.labels.length - 1) : chartWidth / 2;
    var xStart = data.labels.length === 1 ? padding.left + chartWidth / 2 : padding.left;

    function getX(index) {
      if (data.labels.length === 1) {
        return xStart;
      }
      return padding.left + xStep * index;
    }

    function getY(value) {
      return padding.top + chartHeight - ((value - minVal) / range) * chartHeight;
    }

    function drawLine(values, color) {
      if (values.length === 0) {
        return;
      }
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';

      ctx.moveTo(getX(0), getY(values[0]));
      for (var i = 1; i < values.length; i++) {
        ctx.lineTo(getX(i), getY(values[i]));
      }
      ctx.stroke();

      for (var j = 0; j < values.length; j++) {
        ctx.beginPath();
        ctx.fillStyle = color;
        ctx.arc(getX(j), getY(values[j]), 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawLine(data.revenues, '#7BC67E');
    drawLine(data.expenses, '#E07B6E');
    drawLine(data.nets, '#E8B44F');

    ctx.fillStyle = '#A89890';
    ctx.font = '11px Microsoft YaHei, sans-serif';
    ctx.textAlign = 'center';

    var labelStep = Math.max(1, Math.floor(data.labels.length / 8));
    for (var l = 0; l < data.labels.length; l += labelStep) {
      var xPos = getX(l);
      ctx.fillText(data.labels[l], xPos, padding.top + chartHeight + 16);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = '#7BC67E';
    ctx.font = 'bold 12px Microsoft YaHei, sans-serif';
    ctx.fillText('\u2014 \u6536\u5165', padding.left, padding.top - 8);
    ctx.fillStyle = '#E07B6E';
    ctx.fillText('\u2014 \u652f\u51fa', padding.left + 90, padding.top - 8);
    ctx.fillStyle = '#E8B44F';
    ctx.fillText('\u2014 \u51c0\u5229\u6da6', padding.left + 180, padding.top - 8);
  }

  function renderUpgrade() {
    var info = Game.financeMgr.getDecorationInfo();
    var level = info.level;
    var descs = info.descriptions;
    var bonuses = info.bonuses;

    var card = el('upgrade-card');
    if (!card) {
      return;
    }

    var shopEmoji = '\ud83c\udfe0';
    switch (level) {
      case 1: shopEmoji = '\ud83c\udfe0'; break;
      case 2: shopEmoji = '\ud83c\udfe2'; break;
      case 3: shopEmoji = '\ud83c\udfe4'; break;
      case 4: shopEmoji = '\ud83c\udfdb\ufe0f'; break;
      case 5: shopEmoji = '\ud83c\udfd7\ufe0f'; break;
    }

    var bonusHtml = '';
    for (var b = 0; b < bonuses.length; b++) {
      bonusHtml += '<span class="upgrade-bonus">' + bonuses[b] + '</span>';
    }

    var costText = '';
    var btnText = '';
    var btnDisabled = '';
    if (level >= info.maxLevel) {
      costText = '\u5df2\u8fbe\u6700\u9ad8\u7b49\u7ea7\uff01';
      btnText = '\u5df2\u6700\u9ad8\u7ea7';
      btnDisabled = 'disabled';
    } else {
      costText = '\u5347\u7ea7\u8d39\u7528\uff1a' + formatMoney(info.cost);
      if (Game.state.money < info.cost) {
        btnText = '\u8d44\u91d1\u4e0d\u8db3';
        btnDisabled = 'disabled';
      } else {
        btnText = '\u5347\u7ea7\u88c5\u4fee';
        btnDisabled = '';
      }
    }

    card.innerHTML =
      '<div style="font-size:4rem;">' + shopEmoji + '</div>' +
      '<div class="upgrade-level">Lv.' + level + '</div>' +
      '<div class="upgrade-desc">' + (descs[level - 1] || '\u5c0f\u5e97') + '</div>' +
      '<div style="margin:8px 0;">' + bonusHtml + '</div>' +
      '<div class="upgrade-cost">' + costText + '</div>' +
      '<button class="btn btn-primary btn-large" id="upgrade-btn" ' + btnDisabled + '>' + btnText + '</button>';

    var upgradeBtn = el('upgrade-btn');
    if (upgradeBtn && !upgradeBtn.disabled) {
      upgradeBtn.onclick = function() {
        var result = Game.financeMgr.upgradeDecoration();
        if (result.success) {
          showToast(result.message, 'success');
        } else {
          showToast(result.message, 'error');
        }
        renderUpgrade();
        renderDashboard();
      };
    }
  }

  function renderEvents() {
    var state = Game.state;
    var logEvents = [];
    if (Game.eventMgr && typeof Game.eventMgr.getEventLog === 'function') {
      logEvents = Game.eventMgr.getEventLog();
    }
    var activeEvents = state.activeEvents || [];
    if (Game.eventMgr && typeof Game.eventMgr.getActiveEvents === 'function') {
      activeEvents = Game.eventMgr.getActiveEvents();
    }

    var activeEl = el('active-events-list');
    if (activeEl) {
      if (activeEvents.length === 0) {
        activeEl.innerHTML =
          '<div class="empty-state">' +
          '<span class="empty-icon">\u2600\ufe0f</span>' +
          '<span class="empty-text">\u5f53\u524d\u6ca1\u6709\u8fdb\u884c\u4e2d\u7684\u4e8b\u4ef6</span>' +
          '</div>';
      } else {
        var activeHtml = '';
        for (var a = 0; a < activeEvents.length; a++) {
          var evt = activeEvents[a];
          var remaining = evt.remainingDays !== undefined ? evt.remainingDays : evt.duration;
          var typeClass = '';
          var typeIcon = '\ud83d\udfe6';
          var borderColor = '#E8B44F';
          if (evt.type === 'positive') {
            typeClass = 'positive';
            typeIcon = '\ud83d\udfe2';
            borderColor = '#7BC67E';
          } else if (evt.type === 'negative') {
            typeClass = 'negative';
            typeIcon = '\ud83d\udd34';
            borderColor = '#E07B6E';
          }

          var effectDesc = '';
          if (evt.title === '网红探店') {
            effectDesc = '<div style="font-size:0.85rem;color:' + borderColor + ';font-weight:600;">影响：客流量 ×2.0</div>';
          } else if (evt.title === '节日旺季') {
            effectDesc = '<div style="font-size:0.85rem;color:' + borderColor + ';font-weight:600;">影响：客流量 ×1.5</div>';
          } else if (evt.title === '原料促销') {
            effectDesc = '<div style="font-size:0.85rem;color:' + borderColor + ';font-weight:600;">影响：所有原料价格 ×0.8</div>';
          } else if (evt.title === '珍珠短缺') {
            effectDesc = '<div style="font-size:0.85rem;color:' + borderColor + ';font-weight:600;">影响：珍珠价格 ×1.5</div>';
          } else if (evt.title === '牛奶涨价') {
            effectDesc = '<div style="font-size:0.85rem;color:' + borderColor + ';font-weight:600;">影响：牛奶价格 ×1.4</div>';
          } else if (evt.title === '茶底短缺') {
            effectDesc = '<div style="font-size:0.85rem;color:' + borderColor + ';font-weight:600;">影响：茶底价格 ×1.6</div>';
          } else if (evt.title === '员工请假') {
            effectDesc = '<div style="font-size:0.85rem;color:' + borderColor + ';font-weight:600;">影响：服务效率降低</div>';
          } else if (evt.title === '口碑爆棚') {
            effectDesc = '<div style="font-size:0.85rem;color:' + borderColor + ';font-weight:600;">影响：声誉 +15</div>';
          } else if (evt.title === '差评风波') {
            effectDesc = '<div style="font-size:0.85rem;color:' + borderColor + ';font-weight:600;">影响：声誉 -10</div>';
          } else if (evt.title === '供应商回馈') {
            effectDesc = '<div style="font-size:0.85rem;color:' + borderColor + ';font-weight:600;">影响：获得 +¥500</div>';
          } else if (evt.title === '新品潮流') {
            effectDesc = '<div style="font-size:0.85rem;color:' + borderColor + ';font-weight:600;">影响：研发失败次数 -3（成功率提升）</div>';
          }

          activeHtml += '<div class="card event-item ' + typeClass + '" style="border-left:4px solid ' + borderColor + ';">';
          activeHtml += '<div class="event-title">' + typeIcon + ' ' + (evt.title || evt.name || '') + '</div>';
          activeHtml += '<div class="event-desc">' + (evt.description || '') + '</div>';
          activeHtml += effectDesc;
          if (remaining > 0) {
            activeHtml += '<div class="event-day">\u5269\u4f59 ' + remaining + ' \u5929</div>';
          } else {
            activeHtml += '<div class="event-day">\u5373\u65f6\u751f\u6548</div>';
          }
          activeHtml += '</div>';
        }
        activeEl.innerHTML = activeHtml;
      }
    }

    var timelineEl = el('event-timeline');
    if (!timelineEl) {
      return;
    }

    if (logEvents.length === 0) {
      timelineEl.innerHTML =
        '<div class="empty-state">' +
        '<span class="empty-icon">\ud83d\udcc5</span>' +
        '<p class="empty-text">\u6682\u65e0\u4e8b\u4ef6\u8bb0\u5f55</p>' +
        '</div>';
      return;
    }

    var timelineHtml = '<div class="event-timeline">';
    for (var l = 0; l < logEvents.length; l++) {
      var log = logEvents[l];
      var logType = log.type || 'neutral';
      var logTypeLabel = '';
      var logTypeColor = '#E8B44F';
      if (logType === 'positive') {
        logTypeLabel = '\u597d\u4e8b';
        logTypeColor = '#7BC67E';
      } else if (logType === 'negative') {
        logTypeLabel = '\u574f\u4e8b';
        logTypeColor = '#E07B6E';
      } else {
        logTypeLabel = '\u4e2d\u6027';
      }

      timelineHtml += '<div class="event-item ' + logType + '">';
      timelineHtml += '<div class="event-day">\u7b2c' + log.day + '\u5929 <span style="color:' + logTypeColor + ';">[' + logTypeLabel + ']</span></div>';
      timelineHtml += '<div class="event-title">' + log.title + '</div>';
      timelineHtml += '<div class="event-desc">' + (log.description || '') + '</div>';
      timelineHtml += '</div>';
    }
    timelineHtml += '</div>';

    timelineEl.innerHTML = timelineHtml;
  }

  function renderSaveLoad() {
    var exportBtn = el('btn-export-save');
    if (exportBtn) {
      exportBtn.onclick = function() {
        var result = Game.saveLoad.exportToJSON();
        if (result.success) {
          showToast(result.message, 'success');
        }
      };
    }

    var importBtn = el('btn-import-save');
    var importInput = el('import-file-input');
    if (importBtn && importInput) {
      importBtn.onclick = function() {
        importInput.click();
      };

      if (!importInput._initialized) {
        importInput._initialized = true;
        importInput.onchange = function(e) {
          var file = e.target.files[0];
          if (!file) {
            return;
          }
          Game.saveLoad.importFromJSON(file).then(function(result) {
            if (result.success) {
              showToast(result.message, 'success');
            } else {
              showToast(result.message, 'error');
            }
          });
          importInput.value = '';
        };
      }
    }

    var saveLocalBtn = el('btn-local-save');
    if (saveLocalBtn) {
      saveLocalBtn.onclick = function() {
        var result = Game.saveLoad.saveToLocalStorage();
        if (result.success) {
          showToast(result.message, 'success');
        } else {
          showToast(result.message, 'error');
        }
        renderSaveLoad();
      };
    }

    var loadLocalBtn = el('btn-local-load');
    if (loadLocalBtn) {
      loadLocalBtn.onclick = function() {
        showModal(
          '\u52a0\u8f7d\u5b58\u6863',
          '\u52a0\u8f7d\u5b58\u6863\u5c06\u8986\u76d6\u5f53\u524d\u6e38\u620f\u8fdb\u5ea6\uff0c\u662f\u5426\u786e\u8ba4\uff1f',
          [
            {
              text: '\u53d6\u6d88',
              class: 'btn-secondary',
              callback: function() {}
            },
            {
              text: '\u786e\u8ba4\u52a0\u8f7d',
              class: 'btn-primary',
              callback: function() {
                var result = Game.saveLoad.loadFromLocalStorage();
                if (result.success) {
                  showToast(result.message, 'success');
                } else {
                  showToast(result.message, 'error');
                }
                renderSaveLoad();
              }
            }
          ]
        );
      };
    }

    var resetBtn = el('btn-reset-game');
    if (resetBtn) {
      resetBtn.onclick = function() {
        showModal(
          '\u91cd\u7f6e\u6e38\u620f',
          '\u91cd\u7f6e\u5c06\u6e05\u9664\u6240\u6709\u8fdb\u5ea6\uff0c\u5305\u62ec\u5b58\u6863\u6570\u636e\u3002\u6b64\u64cd\u4f5c\u4e0d\u53ef\u64a4\u9500\uff01',
          [
            {
              text: '\u53d6\u6d88',
              class: 'btn-secondary',
              callback: function() {}
            },
            {
              text: '\u786e\u8ba4\u91cd\u7f6e',
              class: 'btn-danger',
              callback: function() {
                var result = Game.saveLoad.resetGame();
                if (result.success) {
                  showToast(result.message, 'success');
                }
                renderAll();
              }
            }
          ]
        );
      };
    }

    var indicatorEl = el('auto-save-indicator');
    if (indicatorEl) {
      indicatorEl.textContent = '\ud83d\udccd \u6bcf60\u79d2\u81ea\u52a8\u4fdd\u5b58\u4e00\u6b21';
    }
  }

  function init() {
    var tabs = $$('.nav-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].onclick = function() {
        var tabName = this.getAttribute('data-tab');
        if (tabName) {
          switchTab(tabName);
        }
      };
    }

    var advanceBtn = el('btn-advance-day');
    if (advanceBtn) {
      advanceBtn.onclick = function() {
        Game.advanceDay();
      };
    }

    var quickBtns = $$('.quick-action-btn');
    for (var q = 0; q < quickBtns.length; q++) {
      quickBtns[q].onclick = function() {
        var tabName = this.getAttribute('data-tab');
        if (tabName) {
          switchTab(tabName);
        }
      };
    }
  }

  return {
    init: init,
    switchTab: switchTab,
    renderAll: renderAll,
    renderDashboard: renderDashboard,
    renderInventory: renderInventory,
    renderEmployees: renderEmployees,
    renderLab: renderLab,
    renderMenu: renderMenu,
    renderFinance: renderFinance,
    renderUpgrade: renderUpgrade,
    renderEvents: renderEvents,
    renderSaveLoad: renderSaveLoad,
    showToast: showToast,
    showModal: showModal,
    hideModal: hideModal,
    renderStars: renderStars
  };
})();