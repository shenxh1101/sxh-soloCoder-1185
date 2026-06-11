window.Game = window.Game || {};

Game.recipeLab = {
  getAllRecipes() {
    return Game.state.recipes;
  },

  getListedRecipes() {
    return Game.state.recipes.filter(function(r) { return r.isListed === true; });
  },

  getRecipeById(id) {
    return Game.state.recipes.find(function(r) { return r.id === id; });
  },

  calculateQuality(ratios) {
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

  calculateCost(ratios) {
    var inv = Game.inventory;
    var teaPrice = inv.getTeaPrice ? inv.getTeaPrice() : 0;
    var milkPrice = inv.getMilkPrice ? inv.getMilkPrice() : 0;
    var pearlPrice = inv.getPearlPrice ? inv.getPearlPrice() : 0;
    var syrupPrice = inv.getSyrupPrice ? inv.getSyrupPrice() : 0;

    return ratios.tea * 0.05 * teaPrice
      + ratios.milk * 0.03 * milkPrice
      + ratios.pearl * 0.04 * pearlPrice
      + ratios.syrup * 0.02 * syrupPrice;
  },

  generateRecipeName(ratios) {
    var parts = [];

    var adjectives = ['经典', '招牌', '特调', '冰爽', '暖心', '清新', '浓郁', '香醇'];
    var randAdj = adjectives[Math.floor(Math.random() * adjectives.length)];

    if (ratios.milk > 40) {
      parts.push('丝滑');
    }

    if (ratios.pearl > 15) {
      parts.push('珍珠');
    }

    if (ratios.tea >= ratios.milk) {
      parts.push('奶茶');
    } else {
      parts.push('奶绿');
    }

    if (ratios.tea > 50) {
      parts.unshift('醇厚');
    }

    if (ratios.syrup > 10) {
      parts.unshift('甜蜜');
    }

    return randAdj + parts.join('');
  },

  researchRecipe(ratios) {
    var sum = ratios.tea + ratios.milk + ratios.pearl + ratios.syrup;

    if (sum < 99 || sum > 101) {
      return { success: false, message: '配方比例总和必须为100！', recipe: null };
    }

    var ingredients = ['tea', 'milk', 'pearl', 'syrup'];
    for (var i = 0; i < ingredients.length; i++) {
      var key = ingredients[i];
      if (ratios[key] > 0) {
        var stock = Game.inventory[key] || 0;
        if (stock < 10) {
          return { success: false, message: key + ' 库存不足，需要至少10份！', recipe: null };
        }
      }
    }

    var successRate = 20 + (Game.getBaristaLevel() * 5) + (Game.state.researchFailCount * 2);
    successRate = Math.min(70, successRate);

    var roll = Math.floor(Math.random() * 100);

    if (roll < successRate) {
      for (var j = 0; j < ingredients.length; j++) {
        var k = ingredients[j];
        if (ratios[k] > 0) {
          Game.inventory[k] -= 10;
        }
      }

      var quality = this.calculateQuality(ratios);
      var cost = this.calculateCost(ratios);
      var name = this.generateRecipeName(ratios);

      var allRecipes = this.getAllRecipes();
      var similarExists = allRecipes.some(function(r) {
        return Math.abs(r.ratios.tea - ratios.tea) <= 5
          && Math.abs(r.ratios.milk - ratios.milk) <= 5
          && Math.abs(r.ratios.pearl - ratios.pearl) <= 5
          && Math.abs(r.ratios.syrup - ratios.syrup) <= 5;
      });

      if (similarExists) {
        name += '（升级版）';
      }

      var recipe = {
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
        popularity: 1,
        salesCount: 0,
        discoveredDay: Game.state.day
      };

      Game.state.recipes.push(recipe);
      Game.state.researchFailCount = 0;

      return { success: true, message: '研发成功！', recipe: recipe };
    } else {
      for (var m = 0; m < ingredients.length; m++) {
        var n = ingredients[m];
        if (ratios[n] > 0) {
          Game.inventory[n] -= 5;
        }
      }

      Game.state.researchFailCount++;

      return { success: false, message: '研发失败，但积累了经验！下次成功率+2%', recipe: null };
    }
  },

  toggleListing(recipeId) {
    var recipe = this.getRecipeById(recipeId);
    if (recipe) {
      recipe.isListed = !recipe.isListed;
    }
  },

  setRecipePrice(recipeId, price) {
    var recipe = this.getRecipeById(recipeId);
    if (recipe && Number.isInteger(price) && price > 0) {
      recipe.price = price;
    }
  },

  recordSale(recipeId) {
    var recipe = this.getRecipeById(recipeId);
    if (recipe) {
      recipe.salesCount++;
      recipe.popularity = Math.min(5, Math.max(1, Math.ceil((recipe.salesCount / Math.max(1, Game.state.day)) * 5)));
    }
  },

  getRateColor(rate) {
    if (rate < 40) {
      return '#E07B6E';
    } else if (rate < 60) {
      return '#E8B44F';
    } else {
      return '#7BC67E';
    }
  }
};