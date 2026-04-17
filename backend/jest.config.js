export default {
  testEnvironment: "node",
  testMatch: ["**/tests/**/*.test.js"],
  collectCoverageFrom: ["controllers/**/*.js", "routes/**/*.js", "middleware/**/*.js"]
};
