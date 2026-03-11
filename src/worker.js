function cpuHeavyCheck(str) {
  let sum = 0
  for (let i = 0; i < str.length * 100000; i++) {
    sum += i
  }
  return sum % 2 === 0
}

module.exports = (workerData) => {
  return cpuHeavyCheck(workerData);
}