window.Game = window.Game || {};

Game.financeMgr = {
    getDailySummary: function() {
        var employeeCost = 0;
        if (Game.state.employees && Array.isArray(Game.state.employees)) {
            employeeCost = Game.state.employees.reduce(function(sum, emp) {
                return sum + (emp.salary || 0);
            }, 0);
        }

        var ingredientCost = Game.state.dailyIngredientCost || 0;

        return {
            revenue: Game.state.dailyRevenue,
            expense: Game.state.dailyExpense,
            net: Game.state.dailyNetProfit,
            loan: Game.state.loan,
            loanInterest: Math.floor(Game.state.loan * Game.state.loanInterestRate),
            employeeCost: employeeCost,
            ingredientCost: ingredientCost,
            money: Game.state.money
        };
    },

    getFinanceHistory: function() {
        return Game.state.financeHistory || [];
    },

    getProfitChartData: function() {
        var history = this.getFinanceHistory();
        var startIndex = Math.max(0, history.length - 30);
        var recentHistory = history.slice(startIndex);

        var labels = [];
        var revenues = [];
        var expenses = [];
        var nets = [];

        for (var i = 0; i < recentHistory.length; i++) {
            var day = startIndex + i + 1;
            labels.push('第' + day + '天');
            revenues.push(recentHistory[i].revenue || 0);
            expenses.push(recentHistory[i].expense || 0);
            nets.push(recentHistory[i].net || 0);
        }

        return {
            labels: labels,
            revenues: revenues,
            expenses: expenses,
            nets: nets
        };
    },

    takeLoan: function(amount) {
        amount = parseInt(amount);
        if (!amount || amount <= 0) {
            return {success: false, message: '贷款金额必须为正整数'};
        }

        var totalLoan = (Game.state.loan || 0) + amount;
        if (totalLoan > 50000) {
            return {success: false, message: '贷款总额不能超过¥50,000'};
        }

        Game.state.money = (Game.state.money || 0) + amount;
        Game.state.loan = totalLoan;

        return {success: true, message: '成功贷款 ¥' + amount};
    },

    repayLoan: function(amount) {
        amount = parseInt(amount);
        if (!amount || amount <= 0) {
            return {success: false, message: '还款金额必须为正整数'};
        }

        var currentLoan = Game.state.loan || 0;
        var currentMoney = Game.state.money || 0;

        if (amount > currentLoan) {
            return {success: false, message: '还款金额不能超过当前贷款余额'};
        }

        if (amount > currentMoney) {
            return {success: false, message: '资金不足'};
        }

        Game.state.money = currentMoney - amount;
        Game.state.loan = currentLoan - amount;

        return {success: true, message: '成功还款 ¥' + amount};
    },

    getDecorationCost: function() {
        var level = Game.state.decorationLevel || 1;
        switch (level) {
            case 1:
                return 2000;
            case 2:
                return 5000;
            case 3:
                return 12000;
            case 4:
                return 30000;
            case 5:
                return null;
            default:
                return 2000;
        }
    },

    upgradeDecoration: function() {
        var currentLevel = Game.state.decorationLevel || 1;
        if (currentLevel >= 5) {
            return {success: false, message: '已达到最高装修等级'};
        }

        var cost = this.getDecorationCost();
        var currentMoney = Game.state.money || 0;

        if (currentMoney < cost) {
            return {success: false, message: '资金不足'};
        }

        Game.state.money = currentMoney - cost;
        var newLevel = currentLevel + 1;
        Game.state.decorationLevel = newLevel;
        Game.state.dailyExpense = (Game.state.dailyExpense || 0) + cost;
        Game.state.totalSpent = (Game.state.totalSpent || 0) + cost;

        return {
            success: true,
            message: '装修升级成功！当前等级: ' + newLevel,
            newLevel: newLevel
        };
    },

    getDecorationInfo: function() {
        var level = Game.state.decorationLevel || 1;
        var cost = this.getDecorationCost();
        var money = Game.state.money || 0;
        var canUpgrade = level < 5 && money >= cost;

        return {
            level: level,
            maxLevel: 5,
            descriptions: ['简陋小店', '整洁小店', '温馨奶茶铺', '精致茶饮店', '网红茶饮旗舰店'],
            bonuses: ['客流量+10%', '客流量+20%', '客流量+30%', '客流量+40%', '客流量+50%'],
            cost: cost,
            canUpgrade: canUpgrade
        };
    },

    formatMoney: function(amount) {
        amount = parseInt(amount || 0);
        return '¥' + amount.toLocaleString();
    }
};
