window.Game = window.Game || {};

(function () {
  'use strict';

  var DEFAULT_RECIPES = [
    {
      name: '经典珍珠奶茶',
      ratios: { tea: 40, milk: 30, pearl: 20, syrup: 10 },
      quality: 75,
      price: 15,
      isListed: true
    },
    {
      name: '原味奶茶',
      ratios: { tea: 50, milk: 35, pearl: 5, syrup: 10 },
      quality: 65,
      price: 12,
      isListed: true
    },
    {
      name: '珍珠奶绿',
      ratios: { tea: 35, milk: 40, pearl: 20, syrup: 5 },
      quality: 70,
      price: 14,
      isListed: true
    }
  ];

  function createDefaultState() {
    return {
      day: 1,
      money: 5000,
      loan: 0,
      loanInterestRate: 0.05,
      reputation: 50,
      decorationLevel: 1,
      shopName: '我的奶茶店',
      dailyCustomers: 0,
      dailyRevenue: 0,
      dailyExpense: 0,
      dailyNetProfit: 0,
      totalEarned: 0,
      totalSpent: 0,
      researchFailCount: 0,
      researchLog: [],
      activeEvents: [],
      eventLog: [],
      financeHistory: [],
      inventory: {
        tea: { quantity: 100, basePrice: 5, currentPrice: 5 },
        milk: { quantity: 100, basePrice: 3, currentPrice: 3 },
        pearl: { quantity: 100, basePrice: 4, currentPrice: 4 },
        syrup: { quantity: 100, basePrice: 2, currentPrice: 2 }
      },
      employees: [],
      recipes: [],
      hiredCount: { manager: 0, barista: 0, cashier: 0 }
    };
  }

  function initDefaultRecipes() {
    var recipes = [];
    for (var i = 0; i < DEFAULT_RECIPES.length; i++) {
      var r = DEFAULT_RECIPES[i];
      var cost = (r.ratios.tea * 0.05 * 5) + (r.ratios.milk * 0.03 * 3) + (r.ratios.pearl * 0.04 * 4) + (r.ratios.syrup * 0.02 * 2);
      recipes.push({
        id: 'rec_default_' + i,
        name: r.name,
        ratios: { tea: r.ratios.tea, milk: r.ratios.milk, pearl: r.ratios.pearl, syrup: r.ratios.syrup },
        quality: r.quality,
        cost: Math.ceil(cost),
        price: r.price,
        isListed: r.isListed,
        popularity: 3,
        salesCount: 0,
        discoveredDay: 1
      });
    }
    return recipes;
  }

  function findMaxLevel(employees, role) {
    var max = 0;
    for (var i = 0; i < employees.length; i++) {
      if (employees[i].role === role && employees[i].level > max) {
        max = employees[i].level;
      }
    }
    return max;
  }

  Game.getBaristaLevel = function () {
    return findMaxLevel(Game.state.employees, 'barista');
  };

  Game.getManagerLevel = function () {
    return findMaxLevel(Game.state.employees, 'manager');
  };

  Game.getCashierLevel = function () {
    return findMaxLevel(Game.state.employees, 'cashier');
  };

  Game.getCustomerBase = function () {
    return 20 + Game.state.decorationLevel * 10 + Math.floor(Game.state.reputation / 5) + Game.getManagerLevel() * 5;
  };

  Game.calculateDecoBonus = function () {
    return Game.state.decorationLevel * 0.1;
  };

  Game.createDefaultState = createDefaultState;

  Game.saveAutoSave = function () {
    try {
      var data = JSON.stringify(Game.state);
      localStorage.setItem('milkTeaShop_autosave', data);
    } catch (e) {}
  };

  Game.loadAutoSave = function () {
    try {
      var raw = localStorage.getItem('milkTeaShop_autosave');
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {}
    return null;
  };

  Game.processActiveEvents = function () {
    var state = Game.state;
    var i = state.activeEvents.length;
    while (i--) {
      var evt = state.activeEvents[i];
      evt.remainingDays -= 1;
      if (evt.remainingDays <= 0) {
        if (typeof evt.remove === 'function') {
          evt.remove();
        }
        state.activeEvents.splice(i, 1);
      }
    }
  };

  Game.triggerRandomEvent = function () {
    if (Game.eventMgr && typeof Game.eventMgr.triggerRandomEvent === 'function') {
      var event = Game.eventMgr.triggerRandomEvent();
      if (event) {
        Game.state.activeEvents.push(event);
        Game.state.eventLog.push({
          id: event.id,
          day: event.day,
          title: event.title,
          description: event.description,
          type: event.type
        });
        return event;
      }
    }
    return null;
  };

  Game.hasActiveEvent = function (eventTitle) {
    var events = Game.state.activeEvents;
    for (var i = 0; i < events.length; i++) {
      if (events[i].title === eventTitle) {
        return true;
      }
    }
    return false;
  };

  Game.getCustomerMultiplier = function () {
    var multiplier = 1;
    if (Game.hasActiveEvent('网红探店')) {
      multiplier *= 2;
    }
    if (Game.hasActiveEvent('节日旺季')) {
      multiplier *= 1.5;
    }
    return multiplier;
  };

  Game.advanceDay = function () {
    var state = Game.state;

    Game.processActiveEvents();

    if (Math.random() < 0.3) {
      Game.triggerRandomEvent();
    }

    state.dailyCustomers = 0;
    state.dailyRevenue = 0;
    state.dailyExpense = 0;
    state.dailyNetProfit = 0;

    var baseCustomers = Game.getCustomerBase();
    var multiplier = Game.getCustomerMultiplier();
    var totalCustomers = Math.floor(baseCustomers * multiplier);
    state.dailyCustomers = totalCustomers;

    var listedRecipes = [];
    for (var j = 0; j < state.recipes.length; j++) {
      if (state.recipes[j].isListed) {
        listedRecipes.push(state.recipes[j]);
      }
    }

    for (var c = 0; c < totalCustomers; c++) {
      if (listedRecipes.length === 0) {
        continue;
      }

      var totalWeight = 0;
      var weights = [];
      for (var r = 0; r < listedRecipes.length; r++) {
        var rp = listedRecipes[r];
        var cost = rp.cost || 1;
        var expectedPrice = cost * 2;
        var priceDiff = rp.price - expectedPrice;
        var weight = Math.max(0.1, 1 - priceDiff * 0.1);
        weights[r] = weight;
        totalWeight += weight;
      }

      var randomPoint = Math.random() * totalWeight;
      var currentSum = 0;
      var selectedIndex = 0;
      for (var i = 0; i < weights.length; i++) {
        currentSum += weights[i];
        if (randomPoint <= currentSum) {
          selectedIndex = i;
          break;
        }
      }
      var recipe = listedRecipes[selectedIndex];
      var inv = state.inventory;

      if (inv.tea.quantity < 1 || inv.milk.quantity < 1 || inv.pearl.quantity < 1 || inv.syrup.quantity < 1) {
        continue;
      }

      var baristaLvl = Game.getBaristaLevel();
      var cashierLvl = Game.getCashierLevel();

      var qualityScore = Math.min(100, Math.floor(recipe.quality * (1 + baristaLvl * 0.1)));
      var waitScore = Math.min(100, 40 + baristaLvl * 15 + cashierLvl * 5);
      var serviceScore = Math.min(100, 20 + cashierLvl * 20);

      var satisfaction = qualityScore * 0.4 + waitScore * 0.25 + serviceScore * 0.35;

      if (satisfaction >= 40) {
        inv.tea.quantity -= 1;
        inv.milk.quantity -= 1;
        inv.pearl.quantity -= 1;
        inv.syrup.quantity -= 1;
        state.dailyRevenue += recipe.price;
        state.totalEarned += recipe.price;
        state.money += recipe.price;
        recipe.salesCount = (recipe.salesCount || 0) + 1;
      }

      if (satisfaction >= 80) {
        state.reputation = Math.min(100, state.reputation + 1);
      } else if (satisfaction < 40) {
        state.reputation = Math.max(0, state.reputation - 1);
      }
    }

    var hasSpeedPenalty = Game.hasActiveEvent('员工请假');
    for (var e = 0; e < state.employees.length; e++) {
      var emp = state.employees[e];
      var salary = emp.salary || 120;
      if (hasSpeedPenalty) {
        salary = Math.floor(salary * 0.8);
      }
      state.dailyExpense += salary;
      state.totalSpent += salary;
      state.money -= salary;
    }

    var loanInterest = Math.floor(state.loan * state.loanInterestRate);
    state.dailyExpense += loanInterest;
    state.totalSpent += loanInterest;
    state.money -= loanInterest;

    for (var i = 0; i < state.employees.length; i++) {
      var employee = state.employees[i];
      employee.experience = (employee.experience || 0) + 10 + (employee.level || 1) * 2;
      var expNeeded = (employee.level || 1) * 100;
      while (employee.experience >= expNeeded && (employee.level || 1) < 5) {
        employee.experience -= expNeeded;
        employee.level = (employee.level || 1) + 1;
        employee.salary = (employee.salary || 120) + employee.level * 20;
        expNeeded = employee.level * 100;
      }
    }

    state.dailyNetProfit = state.dailyRevenue - state.dailyExpense;

    state.financeHistory.push({
      day: state.day,
      revenue: state.dailyRevenue,
      expense: state.dailyExpense,
      net: state.dailyNetProfit
    });

    state.day += 1;

    Game.saveAutoSave();

    if (Game.ui && Game.ui.renderAll) {
      Game.ui.renderAll();
    }
  };

  Game.showWelcomeModal = function () {
    if (Game.ui && typeof Game.ui.showModal === 'function') {
      Game.ui.showModal(
        '🧋 欢迎来到奶茶店！',
        '你刚刚接手了这家奶茶店。经营策略、管理员工、研发新品，打造最受欢迎的奶茶品牌吧！\n当前资金：¥' + Game.state.money.toLocaleString(),
        [{ text: '开始经营', class: 'btn-primary', callback: function () { Game.ui.hideModal(); } }]
      );
    } else {
      var modal = document.createElement('div');
      modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:9999;';
      var box = document.createElement('div');
      box.style.cssText = 'background:#fff;border-radius:16px;padding:32px;max-width:420px;width:90%;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,0.2);';
      box.innerHTML = '<h1 style="margin:0 0 8px;font-size:24px;color:#8B5E3C;">🧋 欢迎来到奶茶店！</h1>' +
        '<p style="margin:0 0 24px;color:#666;font-size:14px;line-height:1.6;">你刚刚接手了这家奶茶店。<br>经营策略、管理员工、研发新品，打造最受欢迎的奶茶品牌！</p>' +
        '<p style="color:#E8B44F;font-weight:bold;">当前资金：¥' + Game.state.money.toLocaleString() + '</p>' +
        '<button id="welcome-start-btn" style="background:#E8B44F;color:#fff;border:none;padding:12px 36px;font-size:16px;border-radius:24px;cursor:pointer;margin-top:16px;">开始经营</button>';
      modal.appendChild(box);
      document.body.appendChild(modal);
      document.getElementById('welcome-start-btn').onclick = function () {
        document.body.removeChild(modal);
      };
    }
  };

  var autoSaveTimer = null;

  Game.startAutoSave = function () {
    if (autoSaveTimer) {
      clearInterval(autoSaveTimer);
    }
    autoSaveTimer = setInterval(function () {
      Game.saveAutoSave();
    }, 60000);
  };

  Game.init = function () {
    var saved = Game.loadAutoSave();
    if (saved) {
      Game.state = saved;
    } else {
      Game.state = createDefaultState();
      Game.state.recipes = initDefaultRecipes();
    }

    if (Game.ui && Game.ui.init) {
      Game.ui.init();
    }

    if (Game.ui && Game.ui.renderAll) {
      Game.ui.renderAll();
    }

    Game.startAutoSave();
    Game.showWelcomeModal();
  };

})();