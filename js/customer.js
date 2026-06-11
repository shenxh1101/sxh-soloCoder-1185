window.Game = window.Game || {};

Game.customerSys = {
  calculateSatisfaction: function(recipe) {
    var baristaLvl = Game.getBaristaLevel();
    var cashierLvl = Game.getCashierLevel();

    var qualityScore = Math.min(100, recipe.quality * (1 + baristaLvl * 0.1));
    var waitScore = Math.min(100, 40 + baristaLvl * 15 + cashierLvl * 5);
    var serviceScore = Math.min(100, 20 + cashierLvl * 20);

    var satisfaction = Math.round(qualityScore * 0.4 + waitScore * 0.25 + serviceScore * 0.35);
    return { qualityScore: qualityScore, waitScore: waitScore, serviceScore: serviceScore, total: satisfaction };
  },

  getSatisfactionLevel: function(score) {
    if (score >= 90) {
      return { level: 'excellent', label: '非常满意', emoji: '😍', color: '#7BC67E' };
    } else if (score >= 70) {
      return { level: 'good', label: '满意', emoji: '😊', color: '#8DAA7A' };
    } else if (score >= 50) {
      return { level: 'ok', label: '一般', emoji: '😐', color: '#E8B44F' };
    } else if (score >= 30) {
      return { level: 'poor', label: '不满意', emoji: '😟', color: '#E07B6E' };
    } else {
      return { level: 'terrible', label: '非常不满', emoji: '😡', color: '#D32F2F' };
    }
  },

  processCustomer: function() {
    var recipes = Game.recipeLab.getListedRecipes();

    if (!recipes || recipes.length === 0) {
      return {
        recipe: null,
        satisfaction: 0,
        level: null,
        purchased: false,
        revenue: 0,
        message: '没有上架的饮品，顾客离开了'
      };
    }

    var recipe = recipes[Math.floor(Math.random() * recipes.length)];

    var satisfactionResult = this.calculateSatisfaction(recipe);
    var score = satisfactionResult.total;
    var level = this.getSatisfactionLevel(score);

    var inventory = Game.inventoryMgr.getInventory();
    var hasStock = true;
    for (var i = 0; i < recipe.ratios.length; i++) {
      var ingredientId = recipe.ratios[i][0];
      if (!inventory[ingredientId] || inventory[ingredientId] < 1) {
        hasStock = false;
        break;
      }
    }

    if (!hasStock) {
      return {
        recipe: recipe,
        satisfaction: score,
        level: level,
        purchased: false,
        revenue: 0,
        message: '库存不足，顾客离开了'
      };
    }

    if (score >= 40) {
      Game.inventoryMgr.consumeIngredients(recipe.ratios);
      Game.recipeLab.recordSale(recipe.id);

      var message;
      if (level.level === 'excellent') {
        message = '顾客非常满意，开心地买了一杯！';
      } else if (level.level === 'good') {
        message = '顾客很满意，愉快地购买了！';
      } else if (level.level === 'ok') {
        message = '顾客觉得还行，勉强买了一杯。';
      } else {
        message = '顾客不太满意，但还是买了。';
      }

      return {
        recipe: recipe,
        satisfaction: score,
        level: level,
        purchased: true,
        revenue: recipe.price,
        message: message
      };
    } else {
      if (Math.random() < 0.5) {
        Game.inventoryMgr.consumeIngredients(recipe.ratios);
        Game.recipeLab.recordSale(recipe.id);
        return {
          recipe: recipe,
          satisfaction: score,
          level: level,
          purchased: true,
          revenue: recipe.price,
          message: '顾客很不满意，抱怨着但还是买了。'
        };
      } else {
        return {
          recipe: recipe,
          satisfaction: score,
          level: level,
          purchased: false,
          revenue: 0,
          message: '顾客不满意，直接走掉了。'
        };
      }
    }
  },

  getCustomerEmoji: function(level) {
    switch (level) {
      case 'excellent': return '🧑‍💼';
      case 'good': return '👩';
      case 'ok': return '🧑';
      case 'poor': return '😒';
      case 'terrible': return '😤';
      default: return '🧑';
    }
  },

  generateCustomerName: function() {
    var names = ['小明', '小红', '阿杰', '小雨', '大鹏', '静静', '老张', '阿花', '小胖', '丽丽', '阿美', '大力'];
    return names[Math.floor(Math.random() * names.length)];
  }
};