const bcrypt = require('bcrypt');

const pass = 'admin123';
bcrypt.hash(pass, 10).then(hash => {
  console.log("HASH:", hash);
});
