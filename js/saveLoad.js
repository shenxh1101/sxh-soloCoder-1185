window.Game = window.Game || {};

Game.saveLoad = {
    saveToLocalStorage: function() {
        var saveData = Object.assign({}, Game.state, {
            timestamp: Date.now()
        });
        localStorage.setItem('milkTeaShop_autosave', JSON.stringify(saveData));
        return {success: true, message: '存档已保存'};
    },

    loadFromLocalStorage: function() {
        var saveJson = localStorage.getItem('milkTeaShop_autosave');
        if (!saveJson) {
            return {success: false, message: '没有找到存档'};
        }

        try {
            var saveData = JSON.parse(saveJson);
            var validation = this.validateSaveData(saveData);
            if (!validation.valid) {
                return {success: false, message: '存档数据损坏: ' + validation.errors.join(', ')};
            }

            Object.assign(Game.state, saveData);
            if (Game.ui && Game.ui.renderAll) {
                Game.ui.renderAll();
            }
            return {success: true, message: '存档已加载', data: saveData};
        } catch (e) {
            return {success: false, message: '存档解析失败: ' + e.message};
        }
    },

    exportToJSON: function() {
        var exportData = {
            version: '1.0',
            exportDate: new Date().toISOString(),
            state: Game.state
        };

        var blob = new Blob([JSON.stringify(exportData, null, 2)], {type: 'application/json'});
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = '奶茶店存档_第' + Game.state.day + '天.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        return {success: true, message: '存档已导出'};
    },

    importFromJSON: function(file) {
        var self = this;
        return new Promise(function(resolve) {
            var reader = new FileReader();
            reader.onload = function(event) {
                try {
                    var content = event.target.result;
                    var importedData = JSON.parse(content);

                    var saveData = importedData.state || importedData;
                    var validation = self.validateSaveData(saveData);

                    if (!validation.valid) {
                        resolve({success: false, message: '数据验证失败: ' + validation.errors.join(', ')});
                        return;
                    }

                    Object.assign(Game.state, saveData);
                    if (Game.ui && Game.ui.renderAll) {
                        Game.ui.renderAll();
                    }
                    resolve({success: true, message: '存档导入成功'});
                } catch (e) {
                    resolve({success: false, message: '导入失败: ' + e.message});
                }
            };
            reader.readAsText(file);
        });
    },

    validateSaveData: function(data) {
        var errors = [];
        var requiredFields = ['day', 'money', 'loan', 'reputation', 'decorationLevel', 'inventory', 'employees', 'recipes', 'researchLog', 'eventLog', 'financeHistory'];

        for (var i = 0; i < requiredFields.length; i++) {
            var field = requiredFields[i];
            if (data[field] === undefined) {
                errors.push('缺少必填字段: ' + field);
            }
        }

        if (data.day !== undefined && typeof data.day !== 'number') {
            errors.push('day 必须是数字');
        }

        if (data.money !== undefined && typeof data.money !== 'number') {
            errors.push('money 必须是数字');
        }

        if (data.inventory !== undefined && typeof data.inventory !== 'object') {
            errors.push('inventory 必须是对象');
        }

        if (data.employees !== undefined && !Array.isArray(data.employees)) {
            errors.push('employees 必须是数组');
        }

        if (data.financeHistory !== undefined && !Array.isArray(data.financeHistory)) {
            errors.push('financeHistory 必须是数组');
        }

        return {
            valid: errors.length === 0,
            errors: errors
        };
    },

    resetGame: function() {
        localStorage.removeItem('milkTeaShop_autosave');
        if (typeof Game.createDefaultState === 'function') {
            Game.state = Game.createDefaultState();
            Game.state.recipes = [];
            Game.state.researchLog = [];
            var defaultRecipes = [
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
            for (var i = 0; i < defaultRecipes.length; i++) {
                var r = defaultRecipes[i];
                var cost = (r.ratios.tea * 0.05 * 5) + (r.ratios.milk * 0.03 * 3) + (r.ratios.pearl * 0.04 * 4) + (r.ratios.syrup * 0.02 * 2);
                Game.state.recipes.push({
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
        }
        if (Game.ui && Game.ui.renderAll) {
            Game.ui.renderAll();
        }
        return {success: true, message: '游戏已重置'};
    },

    getSaveInfo: function() {
        var saveJson = localStorage.getItem('milkTeaShop_autosave');
        if (!saveJson) {
            return {hasSave: false};
        }

        try {
            var saveData = JSON.parse(saveJson);
            return {
                hasSave: true,
                day: saveData.day,
                money: saveData.money,
                timestamp: saveData.timestamp
            };
        } catch (e) {
            return {hasSave: false};
        }
    }
};