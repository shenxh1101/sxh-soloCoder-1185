window.Game = window.Game || {};

Game.eventMgr = {
    activeEvents: [],
    eventLog: [],

    triggerRandomEvent: function() {
        var allEvents = this.getEventPool();
        var availableEvents = allEvents.filter(function(evt) {
            return !this.activeEvents.some(function(active) {
                return active.title === evt.title;
            });
        }, this);

        if (availableEvents.length === 0) {
            return null;
        }

        var randomIndex = Math.floor(Math.random() * availableEvents.length);
        var eventTemplate = availableEvents[randomIndex];

        var event = {
            id: 'evt_' + Date.now(),
            day: Game.state.day,
            title: eventTemplate.title,
            description: eventTemplate.description,
            type: eventTemplate.type,
            duration: eventTemplate.duration,
            remainingDays: eventTemplate.duration,
            apply: eventTemplate.apply,
            remove: eventTemplate.remove
        };

        event.apply();
        this.eventLog.push({
            id: event.id,
            day: event.day,
            title: event.title,
            description: event.description,
            type: event.type
        });

        return event;
    },

    getEventPool: function() {
        return [
            {
                title: '网红探店',
                description: '一位美食博主来到店里，带来大量订单！',
                type: 'positive',
                duration: 1,
                apply: function() {},
                remove: function() {}
            },
            {
                title: '原料促销',
                description: '供应商搞活动，所有原料价格降低20%！',
                type: 'positive',
                duration: 2,
                apply: function() {
                    var inv = Game.state.inventory;
                    var keys = ['tea', 'milk', 'pearl', 'syrup'];
                    for (var i = 0; i < keys.length; i++) {
                        inv[keys[i]].currentPrice = Math.ceil(inv[keys[i]].basePrice * 0.8);
                    }
                },
                remove: function() {
                    var inv = Game.state.inventory;
                    var keys = ['tea', 'milk', 'pearl', 'syrup'];
                    for (var i = 0; i < keys.length; i++) {
                        inv[keys[i]].currentPrice = inv[keys[i]].basePrice;
                    }
                }
            },
            {
                title: '口碑爆棚',
                description: '顾客自发在社交媒体推荐，声誉大幅提升！',
                type: 'positive',
                duration: 0,
                apply: function() {
                    if (Game.state) {
                        Game.state.reputation = Math.min(100, (Game.state.reputation || 0) + 15);
                    }
                },
                remove: function() {}
            },
            {
                title: '节日旺季',
                description: '节日来临，客流量大幅增加！',
                type: 'positive',
                duration: 3,
                apply: function() {},
                remove: function() {}
            },
            {
                title: '珍珠短缺',
                description: '珍珠供应链出问题，价格上涨50%！',
                type: 'negative',
                duration: 3,
                apply: function() {
                    if (Game.state && Game.state.inventory && Game.state.inventory.pearl) {
                        Game.state.inventory.pearl.currentPrice = Math.ceil(Game.state.inventory.pearl.basePrice * 1.5);
                    }
                },
                remove: function() {
                    if (Game.state && Game.state.inventory && Game.state.inventory.pearl) {
                        Game.state.inventory.pearl.currentPrice = Game.state.inventory.pearl.basePrice;
                    }
                }
            },
            {
                title: '牛奶涨价',
                description: '牧场减产，牛奶价格上涨40%！',
                type: 'negative',
                duration: 2,
                apply: function() {
                    if (Game.state && Game.state.inventory && Game.state.inventory.milk) {
                        Game.state.inventory.milk.currentPrice = Math.ceil(Game.state.inventory.milk.basePrice * 1.4);
                    }
                },
                remove: function() {
                    if (Game.state && Game.state.inventory && Game.state.inventory.milk) {
                        Game.state.inventory.milk.currentPrice = Game.state.inventory.milk.basePrice;
                    }
                }
            },
            {
                title: '茶底短缺',
                description: '茶叶产区遭遇恶劣天气，价格上涨60%！',
                type: 'negative',
                duration: 2,
                apply: function() {
                    if (Game.state && Game.state.inventory && Game.state.inventory.tea) {
                        Game.state.inventory.tea.currentPrice = Math.ceil(Game.state.inventory.tea.basePrice * 1.6);
                    }
                },
                remove: function() {
                    if (Game.state && Game.state.inventory && Game.state.inventory.tea) {
                        Game.state.inventory.tea.currentPrice = Game.state.inventory.tea.basePrice;
                    }
                }
            },
            {
                title: '差评风波',
                description: '一条差评引发连锁反应，声誉受损。',
                type: 'negative',
                duration: 0,
                apply: function() {
                    if (Game.state) {
                        Game.state.reputation = Math.max(0, (Game.state.reputation || 0) - 10);
                    }
                },
                remove: function() {}
            },
            {
                title: '员工请假',
                description: '员工们状态不佳，今日服务效率降低。',
                type: 'negative',
                duration: 1,
                apply: function() {},
                remove: function() {}
            },
            {
                title: '新品潮流',
                description: '社交媒体上出现了新口味趋势，研发新品的欲望增强！',
                type: 'neutral',
                duration: 0,
                apply: function() {
                    if (Game.state) {
                        Game.state.researchFailCount = Math.max(0, (Game.state.researchFailCount || 0) - 3);
                    }
                },
                remove: function() {}
            },
            {
                title: '天气转凉',
                description: '降温了，热饮需求增加，今日销量小幅提升。',
                type: 'neutral',
                duration: 1,
                apply: function() {},
                remove: function() {}
            },
            {
                title: '供应商回馈',
                description: '长期合作的供应商送来了礼品：¥500',
                type: 'positive',
                duration: 0,
                apply: function() {
                    if (Game.state) {
                        Game.state.money = (Game.state.money || 0) + 500;
                    }
                },
                remove: function() {}
            }
        ];
    },

    getEventLog: function() {
        return this.eventLog.slice().sort(function(a, b) {
            return b.day - a.day;
        });
    },

    getActiveEvents: function() {
        return Game.state ? Game.state.activeEvents : [];
    },

    getEventsByDay: function(day) {
        return this.eventLog.filter(function(evt) {
            return evt.day === day;
        });
    },

    processDayEnd: function() {
        var eventsArray = Game.state ? Game.state.activeEvents : [];
        for (var i = eventsArray.length - 1; i >= 0; i--) {
            var event = eventsArray[i];
            event.remainingDays--;
            if (event.remainingDays <= 0) {
                event.remove();
                eventsArray.splice(i, 1);
            }
        }
    }
};