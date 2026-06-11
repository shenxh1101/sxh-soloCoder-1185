window.Game = window.Game || {};

Game.employeeMgr = (function () {
  const ROLE_CONFIG = {
    manager: { salary: 200, avatar: '👔', roleLabel: '店长' },
    barista: { salary: 150, avatar: '👨‍🍳', roleLabel: '调茶师' },
    cashier: { salary: 120, avatar: '💁', roleLabel: '收银员' }
  };

  const MAX_PER_ROLE = {
    manager: 1,
    barista: 3,
    cashier: 2
  };

  const SKILL_TREE = {
    manager: {
      1: ['客流引导'],
      3: ['高效管理'],
      5: ['品牌运营']
    },
    barista: {
      1: ['基础调配'],
      3: ['精准配比'],
      5: ['创意研发']
    },
    cashier: {
      1: ['微笑服务'],
      3: ['快速收银'],
      5: ['客户维护']
    }
  };

  const NAME_POOL = [
    '张小茶', '李小奶', '王珍珠', '赵糖糖', '刘茗茗',
    '陈香香', '杨甜甜', '周冰冰', '吴暖暖', '郑清新'
  ];

  function generateId() {
    return 'emp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
  }

  function getAllEmployees() {
    return Game.state.employees;
  }

  function getEmployeesByRole(role) {
    return Game.state.employees.filter(function (emp) {
      return emp.role === role;
    });
  }

  function hireEmployee(name, role) {
    var config = ROLE_CONFIG[role];
    if (!config) {
      return { success: false, message: '无效的员工角色: ' + role };
    }

    if (Game.state.hiredCount[role] >= MAX_PER_ROLE[role]) {
      return { success: false, message: config.roleLabel + '已满员，无法继续招聘' };
    }

    if (Game.state.money < config.salary) {
      return { success: false, message: '资金不足，招聘' + config.roleLabel + '需要 ' + config.salary + ' 元' };
    }

    Game.state.money -= config.salary;
    Game.state.dailyExpense += config.salary;
    Game.state.totalSpent += config.salary;

    var employee = {
      id: generateId(),
      name: name,
      role: role,
      level: 1,
      experience: 0,
      salary: config.salary,
      skills: [],
      avatar: config.avatar
    };

    employee.skills = getEmployeeSkills(employee);

    Game.state.employees.push(employee);
    Game.state.hiredCount[role]++;

    return {
      success: true,
      employee: employee,
      message: '成功招聘 ' + config.roleLabel + '：' + name
    };
  }

  function fireEmployee(empId) {
    var index = -1;
    for (var i = 0; i < Game.state.employees.length; i++) {
      if (Game.state.employees[i].id === empId) {
        index = i;
        break;
      }
    }

    if (index === -1) {
      return { success: false, message: '未找到指定员工' };
    }

    var emp = Game.state.employees[index];
    Game.state.employees.splice(index, 1);
    Game.state.hiredCount[emp.role]--;

    return {
      success: true,
      message: '已辞退员工：' + emp.name
    };
  }

  function addExperience(empId, amount) {
    for (var i = 0; i < Game.state.employees.length; i++) {
      if (Game.state.employees[i].id === empId) {
        Game.state.employees[i].experience += amount;
        checkLevelUp(Game.state.employees[i]);
        return;
      }
    }
  }

  function checkLevelUp(emp) {
    var expNeeded = getLevelUpCost(emp);
    if (emp.experience >= expNeeded) {
      emp.level++;
      emp.experience = 0;
      emp.salary += emp.level * 20;
      emp.skills = getEmployeeSkills(emp);
      return true;
    }
    return false;
  }

  function getLevelUpCost(emp) {
    return emp.level * 100;
  }

  function getEmployeeSkills(emp) {
    var skills = [];
    var tree = SKILL_TREE[emp.role];
    if (!tree) {
      return skills;
    }

    var levels = Object.keys(tree).sort(function (a, b) { return a - b; });
    for (var i = 0; i < levels.length; i++) {
      if (emp.level >= parseInt(levels[i], 10)) {
        skills = skills.concat(tree[levels[i]]);
      }
    }

    return skills;
  }

  function generateHirePool() {
    var pool = [];
    var usedNames = {};
    var roles = ['manager', 'barista', 'cashier'];

    for (var i = 0; i < 3; i++) {
      var name;
      do {
        name = NAME_POOL[Math.floor(Math.random() * NAME_POOL.length)];
      } while (usedNames[name]);

      usedNames[name] = true;

      var role = roles[Math.floor(Math.random() * roles.length)];
      var config = ROLE_CONFIG[role];

      pool.push({
        name: name,
        role: role,
        salary: config.salary,
        avatar: config.avatar,
        roleLabel: config.roleLabel
      });
    }

    return pool;
  }

  function getMaxPerRole(role) {
    return MAX_PER_ROLE[role] || 0;
  }

  function canHireRole(role) {
    return Game.state.hiredCount[role] < getMaxPerRole(role);
  }

  return {
    getAllEmployees: getAllEmployees,
    getEmployeesByRole: getEmployeesByRole,
    hireEmployee: hireEmployee,
    fireEmployee: fireEmployee,
    addExperience: addExperience,
    checkLevelUp: checkLevelUp,
    getLevelUpCost: getLevelUpCost,
    getEmployeeSkills: getEmployeeSkills,
    generateHirePool: generateHirePool,
    getMaxPerRole: getMaxPerRole,
    canHireRole: canHireRole
  };
})();