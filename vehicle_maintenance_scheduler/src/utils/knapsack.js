function knapsack(tasks, maxHours) {
  const n = tasks.length;
  // dp[i][w] = max importance using first i tasks with w hours
  const dp = Array.from({ length: n + 1 }, () => Array(maxHours + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    const { Duration, Impact } = tasks[i - 1];
    for (let w = 0; w <= maxHours; w++) {
      dp[i][w] = dp[i - 1][w]; // don't take task
      if (Duration <= w) {
        dp[i][w] = Math.max(dp[i][w], dp[i - 1][w - Duration] + Impact);
      }
    }
  }

  // Backtrack to find selected tasks
  const selected = [];
  let w = maxHours;
  for (let i = n; i > 0; i--) {
    if (dp[i][w] !== dp[i - 1][w]) {
      selected.push(tasks[i - 1]);
      w -= tasks[i - 1].Duration;
    }
  }

  return {
    selectedTasks: selected,
    totalDuration: selected.reduce((s, t) => s + t.Duration, 0),
    totalImportance: selected.reduce((s, t) => s + t.Impact, 0)
  };
}

module.exports = { knapsack };