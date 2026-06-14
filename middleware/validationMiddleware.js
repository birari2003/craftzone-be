const validateAdmin = (req, res, next) => {
  const { name, email, password, roleId } = req.body;
  
  if (req.method === 'POST') {
    if (!name || !email || !password || !roleId) {
      return res.status(400).json({ error: 'Name, email, password, and roleId are required' });
    }
  }

  if (email && !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  next();
};

const validateCustomer = (req, res, next) => {
  const { name, email, password } = req.body;

  if (req.method === 'POST') {
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
  }

  if (email && !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  next();
};

module.exports = { validateAdmin, validateCustomer };
