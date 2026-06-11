window.Game = window.Game || {};

Game.inventoryMgr = (function() {
  var INGREDIENT_INFO = {
    tea:   { key: 'tea',   name: '茶底', icon: '🍵' },
    milk:  { key: 'milk',  name: '牛奶', icon: '🥛' },
    pearl: { key: 'pearl', name: '珍珠', icon: '🫧' },
    syrup: { key: 'syrup', name: '糖浆', icon: '🍯' }
  };

  function getIngredientInfo(type) {
    return Game.state.inventory[type];
  }

  function canAfford(type, quantity) {
    return quantity * Game.state.inventory[type].currentPrice;
  }

  function purchaseIngredient(type, quantity) {
    var cost = quantity * Game.state.inventory[type].currentPrice;
    if (Game.state.money < cost) {
      return { success: false, message: '资金不足' };
    }
    Game.state.money -= cost;
    Game.state.inventory[type].quantity += quantity;
    Game.state.dailyExpense += cost;
    Game.state.totalSpent += cost;
    return { success: true, message: '采购成功', cost: cost };
  }

  function checkStock(ratios) {
    var missing = [];
    var keys = Object.keys(ratios);
    for (var i = 0; i < keys.length; i++) {
      var type = keys[i];
      if (Game.state.inventory[type].quantity < 1) {
        missing.push(type);
      }
    }
    return { can: missing.length === 0, missing: missing };
  }

  function consumeIngredients(ratios) {
    var keys = Object.keys(ratios);
    var allEnough = true;
    for (var i = 0; i < keys.length; i++) {
      var type = keys[i];
      if (Game.state.inventory[type].quantity < 1) {
        allEnough = false;
        break;
      }
    }
    if (!allEnough) {
      return false;
    }
    for (var i = 0; i < keys.length; i++) {
      var type = keys[i];
      Game.state.inventory[type].quantity -= 1;
    }
    return true;
  }

  function updatePrices() {
    var types = Object.keys(INGREDIENT_INFO);
    for (var i = 0; i < types.length; i++) {
      var type = types[i];
      Game.state.inventory[type].currentPrice = Game.state.inventory[type].basePrice;
    }
  }

  function applyPriceMultiplier(type, multiplier) {
    Game.state.inventory[type].currentPrice = Game.state.inventory[type].basePrice * multiplier;
  }

  function getInventorySummary() {
    var types = Object.keys(INGREDIENT_INFO);
    var summary = [];
    for (var i = 0; i < types.length; i++) {
      var type = types[i];
      var info = INGREDIENT_INFO[type];
      var inv = Game.state.inventory[type];
      summary.push({
        key: info.key,
        name: info.name,
        icon: info.icon,
        quantity: inv.quantity,
        price: inv.currentPrice
      });
    }
    return summary;
  }

  return {
    getIngredientInfo: getIngredientInfo,
    canAfford: canAfford,
    purchaseIngredient: purchaseIngredient,
    checkStock: checkStock,
    consumeIngredients: consumeIngredients,
    updatePrices: updatePrices,
    applyPriceMultiplier: applyPriceMultiplier,
    getInventorySummary: getInventorySummary
  };
})();