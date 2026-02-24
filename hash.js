const bcrypt = require("bcrypt");

(async () => {
  const hash = await bcrypt.hash("support123", 10);
  console.log(hash);
})();