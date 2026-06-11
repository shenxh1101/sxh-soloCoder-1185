window.Game = window.Game || {};

Game.recipeLab = {
  getAllRecipes: function() {
    return Game.state.recipes;
  },

  getListedRecipes: function() {
    return Game.state.recipes.filter(function(r) { return r.isListed === true; });
  },

  getRecipeById: function(id) {
    for (var i = 0; i < Game.state.recipes.length; i++) {
      if (Game.state.recipes[i].id === id) {
        return Game.state.recipes[i];
      }
    }
    return null;
  },

  calculateQuality: function(ratios) {
    var quality = 50;
    var tea = ratios.tea;
    var milk = ratios.milk;
    var pearl = ratios.pearl;
    var syrup = ratios.syrup;

    if (tea >= 30 && tea <= 50) {
      quality += 15;
    } else if (tea > 50) {
      quality += 5;
    }

    if (milk >= 25 && milk <= 40) {
      quality += 15;
    } else if (milk > 40) {
      quality += 5;
    }

    if (pearl >= 10 && pearl <= 25) {
      quality += 10;
    } else if (pearl > 25) {
      quality += 0;
    }

    if (syrup >= 5 && syrup <= 15) {
      quality += 10;
    } else if (syrup > 15) {
      quality -= 5;
    }

    quality += Math.floor(Math.random() * 15) - 5;
    quality = Math.max(20, Math.min(100, quality));

    return quality;
  },

  calculateCost: function(ratios) {
    var inv = Game.state.inventory;
    var teaPrice = inv.tea ? inv.tea.currentPrice : 5;
    var milkPrice = inv.milk ? inv.milk.currentPrice : 3;
    var pearlPrice = inv.pearl ? inv.pearl.currentPrice : 4;
    var syrupPrice = inv.syrup ? inv.syrup.currentPrice : 2;

    return Math.ceil(
      ratios.tea * 0.05 * teaPrice +
      ratios.milk * 0.03 * milkPrice +
      ratios.pearl * 0.04 * pearlPrice +
      ratios.syrup * 0.02 * syrupPrice
    );
  },

  generateRecipeName: function(ratios) {
    var parts = [];
    var adjectives = ['经典', '招牌', '特调', '冰爽', '暖心', '清新', '浓郁', '香醇'];
    var randAdj = adjectives[Math.floor(Math.random() * adjectives.length)];

    if (ratios.milk > 40) { parts.push('丝滑'); }
    if (ratios.pearl > 15) { parts.push('珍珠'); }
    if (ratios.tea >= ratios.milk) { parts.push('奶茶'); }
    else { parts.push('奶绿'); }
    if (ratios.tea > 50) { parts.unshift('醇厚'); }
    if (ratios.syrup > 10) { parts.unshift('甜蜜'); }

    return randAdj + parts.join('');
  },

  ingredientNames: {
    tea: '茶底',
    milk: '牛奶',
    pearl: '珍珠',
    syrup: '糖浆'
  },

  ingredientIcons: {
    tea: '🍵',
    milk: '🥛',
    pearl: '🫧',
    syrup: '🍯'
  },

  checkResearchStock: function(ratios) {
    var ingredients = ['tea', 'milk', 'pearl', 'syrup'];
    var shortages = [];
    var inv = Game.state.inventory;

    for (var i = 0; i < ingredients.length; i++) {
      var key = ingredients[i];
      if (ratios[key] > 0) {
        var stock = inv[key] ? inv[key].quantity : 0;
        if (stock < 10) {
          shortages.push({
            key: key,
            name: this.ingredientNames[key] || key,
            icon: this.ingredientIcons[key] || '',
            have: stock,
            need: 10
          });
        }
      }
    }

    return { canResearch: shortages.length === 0, shortages: shortages };
  },

  deductResearchIngredients: function(ratios, amount) {
    var ingredients = ['tea', 'milk', 'pearl', 'syrup'];
    var inv = Game.state.inventory;
    var consumed = [];

    for (var i = 0; i < ingredients.length; i++) {
      var key = ingredients[i];
      if (ratios[key] > 0) {
        inv[key].quantity -= amount;
        consumed.push({
          key: key,
          name: this.ingredientNames[key] || key,
          icon: this.ingredientIcons[key] || '',
          amount: amount
        });
      }
    }

    return consumed;
  },

  researchRecipe: function(ratios) {
    var sum = ratios.tea + ratios.milk + ratios.pearl + ratios.syrup;

    if (sum !== 100) {
      return {
        success: false,
        message: '配方比例总和必须为100%，当前为' + sum + '%',
        recipe: null
      };
    }

    var stockCheck = this.checkResearchStock(ratios);
    if (!stockCheck.canResearch) {
      var msgParts = [];
      for (var s = 0; s < stockCheck.shortages.length; s++) {
        var sh = stockCheck.shortages[s];
        msgParts.push(sh.icon + sh.name + '：只有' + sh.have + '份，需要10份');
      }
      return {
        success: false,
        message: '库存不足！\n' + msgParts.join('\n'),
        recipe: null,
        shortages: stockCheck.shortages
      };
    }

    var baristaLvl = Game.getBaristaLevel ? Game.getBaristaLevel() : 0;
    var successRate = 20 + baristaLvl * 5 + (Game.state.researchFailCount || 0) * 2;
    successRate = Math.min(70, successRate);

    var roll = Math.floor(Math.random() * 100);
    var isSuccess = roll < successRate;

    var consumed = this.deductResearchIngredients(ratios, 10);

    if (isSuccess) {
      var quality = this.calculateQuality(ratios);
      var cost = this.calculateCost(ratios);
      var name = this.generateRecipeName(ratios);

      var allRecipes = this.getAllRecipes();
      var similarExists = false;
      for (var r = 0; r < allRecipes.length; r++) {
        var existing = allRecipes[r];
        if (Math.abs(existing.ratios.tea - ratios.tea) <= 5 &&
            Math.abs(existing.ratios.milk - ratios.milk) <= 5 &&
            Math.abs(existing.ratios.pearl - ratios.pearl) <= 5 &&
            Math.abs(existing.ratios.syrup - ratios.syrup) <= 5) {
          similarExists = true;
          break;
        }
      }

      if (similarExists) {
        name += '（升级版）';
      }

      var newRecipe = {
        id: 'rec_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        name: name,
        ratios: {
          tea: ratios.tea,
          milk: ratios.milk,
          pearl: ratios.pearl,
          syrup: ratios.syrup
        },
        quality: quality,
        cost: cost,
        price: Math.ceil(cost * 2),
        isListed: false,
        popularity: 3,
        salesCount: 0,
        discoveredDay: Game.state.day
      };

      Game.state.recipes.push(newRecipe);
      Game.state.researchFailCount = 0;

      this.addResearchLog({
        day: Game.state.day,
        ratios: {
          tea: ratios.tea,
          milk: ratios.milk,
          pearl: ratios.pearl,
          syrup: ratios.syrup
        },
        successRate: successRate,
        roll: roll,
        success: true,
        result: '研发成功',
        newRecipeName: name,
        newRecipeQuality: quality,
        newRecipeCost: cost,
        consumed: consumed
      });

      return {
        success: true,
        message: '研发成功！获得新配方：' + name,
        recipe: newRecipe
      };
    } else {
      Game.state.researchFailCount = (Game.state.researchFailCount || 0) + 1;

      var newSuccessRate = Math.min(70, 20 + baristaLvl * 5 + Game.state.researchFailCount * 2);

      this.addResearchLog({
        day: Game.state.day,
        ratios: {
          tea: ratios.tea,
          milk: ratios.milk,
          pearl: ratios.pearl,
          syrup: ratios.syrup
        },
        successRate: successRate,
        roll: roll,
        success: false,
        result: '研发失败',
        newRate: newSuccessRate,
        consumed: consumed
      });

      return {
        success: false,
        message: '研发失败，但积累了经验！下次成功率提升至' + newSuccessRate + '%',
        recipe: null
      };
    }
  },

  addResearchLog: function(entry) {
    if (!Game.state.researchLog) {
      Game.state.researchLog = [];
    }
    Game.state.researchLog.unshift({
      day: entry.day,
      ratios: entry.ratios,
      successRate: entry.successRate,
      roll: entry.roll,
      success: entry.success,
      result: entry.result,
      newRecipeName: entry.newRecipeName || '',
      newRecipeQuality: entry.newRecipeQuality || 0,
      newRecipeCost: entry.newRecipeCost || 0,
      newRate: entry.newRate || 0,
      consumed: entry.consumed || []
    });
  },

  getResearchLog: function() {
    return Game.state.researchLog || [];
  },

  toggleListing: function(recipeId) {
    var recipe = this.getRecipeById(recipeId);
    if (recipe) {
      recipe.isListed = !recipe.isListed;
    }
  },

  setRecipePrice: function(recipeId, price) {
    var recipe = this.getRecipeById(recipeId);
    if (recipe && typeof price === 'number' && price > 0) {
      recipe.price = price;
    }
  },

  recordSale: function(recipeId) {
    var recipe = this.getRecipeById(recipeId);
    if (recipe) {
      if (!recipe.salesCount) { recipe.salesCount = 0; }
      recipe.salesCount++;
      recipe.popularity = Math.min(5, Math.max(1, Math.ceil((recipe.salesCount / Math.max(1, Game.state.day)) * 5)));
    }
  },

  getRateColor: function(rate) {
    if (rate < 40) {
      return '#E07B6E';
    } else if (rate < 60) {
      return '#E8B44F';
    } else {
      return '#7BC67E';
    }
  }
};