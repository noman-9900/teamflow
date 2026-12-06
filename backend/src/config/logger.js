const write = (level, message, meta = {}) => {
  const record = { timestamp: new Date().toISOString(), level, message, ...meta };
  const line = `${JSON.stringify(record)}\n`;
  (level === "error" ? process.stderr : process.stdout).write(line);
};
module.exports = {
  info: (message, meta) => write("info", message, meta),
  warn: (message, meta) => write("warn", message, meta),
  error: (message, meta) => write("error", message, meta),
  http: (message) => write("http", message),
};
