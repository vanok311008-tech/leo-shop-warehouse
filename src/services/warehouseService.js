import { INITIAL_PRODUCTS, INITIAL_OPERATIONS } from '../data/warehouseData';

// Ключі для localStorage, щоб дані зберігалися між перезавантаженнями
const STORAGE_KEYS = {
  PRODUCTS: 'leo_shop_products',
  OPERATIONS: 'leo_shop_operations',
};

// Отримати актуальний список товарів (з localStorage або початкові)
export const getProducts = () => {
  const saved = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
  if (!saved) {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
    return INITIAL_PRODUCTS;
  }
  return JSON.parse(saved);
};

// Зберегти товари
export const saveProducts = (products) => {
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
};

// Отримати історію операцій
export const getOperations = () => {
  const saved = localStorage.getItem(STORAGE_KEYS.OPERATIONS);
  if (!saved) {
    localStorage.setItem(STORAGE_KEYS.OPERATIONS, JSON.stringify(INITIAL_OPERATIONS));
    return INITIAL_OPERATIONS;
  }
  return JSON.parse(saved);
};

// Додати нову операцію (прихід/витрата)
export const addOperation = (operation) => {
  const operations = getOperations();
  const newOp = {
    id: `OP-${Date.now().toString().slice(-4)}`,
    date: new Date().toISOString().replace('T', ' ').slice(0, 16),
    ...operation,
  };
  const updated = [newOp, ...operations];
  localStorage.setItem(STORAGE_KEYS.OPERATIONS, JSON.stringify(updated));
  return updated;
};

// Купівля товару клієнтом (зменшення кількості на складі)
export const purchaseProduct = (productId, count = 1) => {
  const products = getProducts();
  const product = products.find(p => p.id === productId || p.sku === productId);
  
  if (!product) {
    throw new Error('Товар не знайдено на складі!');
  }

  if (product.quantity < count) {
    throw new Error(`Недостатньо товару на складі! Доступно: ${product.quantity} шт.`);
  }

  product.quantity -= count;
  saveProducts(products);

  // Додаємо запис у журнал операцій
  addOperation({
    type: 'outcome',
    productSku: product.sku,
    productName: product.name,
    quantity: count,
    user: 'Покупець (Інтернет-магазин)',
    comment: 'Оформлення замовлення покупцем на сайті',
  });

  return products;
};

// Додавання нового товару або прихід партії (для працівника складу)
export const updateStockQuantity = (productId, amount, isIncome = true, comment = '') => {
  const products = getProducts();
  const product = products.find(p => p.id === productId || p.sku === productId);

  if (!product) {
    throw new Error('Товар не знайдено!');
  }

  if (isIncome) {
    product.quantity += Number(amount);
  } else {
    product.quantity = Math.max(0, product.quantity - Number(amount));
  }

  saveProducts(products);

  addOperation({
    type: isIncome ? 'income' : 'outcome',
    productSku: product.sku,
    productName: product.name,
    quantity: Number(amount),
    user: 'Працівник складу',
    comment: comment || (isIncome ? 'Прихід накладної' : 'Списання ревізії'),
  });

  return products;
};