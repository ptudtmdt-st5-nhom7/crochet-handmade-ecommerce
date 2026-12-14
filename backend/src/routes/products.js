const { Router } = require('express');
const { products } = require('../controllers/product.controller');
module.exports = pool => Router().get('/', products(pool)).get('/:id', products(pool));
