import React, { useState, useEffect } from 'react';
import { CATEGORIES } from './data/warehouseData';
import { getProducts, purchaseProduct, updateStockQuantity, getOperations } from './services/warehouseService';
import './styles/main.scss';

export default function App() {
  const [currentRole, setCurrentRole] = useState('client'); // 'client' або 'warehouse'
  const [products, setProducts] = useState([]);
  const [operations, setOperations] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [notification, setNotification] = useState('');

  // Завантаження товарів та операцій при старті
  useEffect(() => {
    refreshData();
  }, []);

  const refreshData = () => {
    setProducts(getProducts());
    setOperations(getOperations());
  };

  // Фільтрація товарів
  const filteredProducts = products.filter(product => {
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          product.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Покупка товару клієнтом
  const handleBuy = (product) => {
    try {
      const updated = purchaseProduct(product.id, 1);
      setProducts(updated);
      setOperations(getOperations());
      showNotification(`Успішно замовлено: ${product.name}! Склад оновлено.`);
    } catch (err) {
      alert(err.message);
    }
  };

  // Поповнення складу працівником
  const handleRestock = (productId) => {
    const amount = prompt('Введіть кількість товару для приходу на склад:', '10');
    if (amount && !isNaN(amount)) {
      try {
        const updated = updateStockQuantity(productId, Number(amount), true, 'Ручне поповнення працівником складу');
        setProducts(updated);
        setOperations(getOperations());
        showNotification('Склад успішно поповнено!');
      } catch (err) {
        alert(err.message);
      }
    }
  };

  const showNotification = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 4000);
  };

  return (
    <div className="app-container">
      {/* Сповіщення */}
      {notification && (
        <div style={{ position: 'fixed', top: '20px', right: '20px', background: '#16a34a', color: '#fff', padding: '12px 20px', borderRadius: '8px', zIndex: 1000, fontWeight: 'bold', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
          {notification}
        </div>
      )}

      {/* Шапка сайту */}
      <header className="header">
        <div className="logo-area">
          <h1>LEO-SHOP <span>Warehouse</span></h1>
        </div>
        <div className="nav-roles">
          <button 
            className={currentRole === 'client' ? 'active' : ''} 
            onClick={() => setCurrentRole('client')}
          >
            🛒 Вітрина інтернет-магазину
          </button>
          <button 
            className={currentRole === 'warehouse' ? 'active' : ''} 
            onClick={() => setCurrentRole('warehouse')}
          >
            📦 Панель управління складом
          </button>
        </div>
      </header>

      {/* Основний контент */}
      <main className="main-content">
        {currentRole === 'client' ? (
          <div>
            {/* Фільтри та пошук */}
            <div className="filters-bar">
              <select 
                value={selectedCategory} 
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                {CATEGORIES.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>

              <input 
                type="text" 
                placeholder="Пошук за назвою або артикулом (наприклад, Гусак, Jam12121)..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Сітка товарів */}
            <div className="products-grid">
              {filteredProducts.map(product => (
                <div key={product.id} className="product-card">
                  <div className="badge-container">
                    {product.badges && product.badges.map((b, idx) => (
                      <span key={idx}>{b}</span>
                    ))}
                    {product.discount && <span style={{background: '#ea580c'}}>{product.discount}</span>}
                  </div>

                  <img src={product.image || "https://placehold.co/240x180/f4f6f9/1e293b?text=Leo-Shop"} alt={product.name} className="product-img" />
                  
                  <div className="sku">Артикул: {product.sku}</div>
                  <div className="title" title={product.name}>{product.name}</div>

                  <div className="stock-info">
                    <span>Залишок:</span>
                    <span className={product.quantity > product.minStock ? 'in-stock' : 'low-stock'}>
                      {product.quantity} {product.unit}
                    </span>
                  </div>

                  <div className="price-row">
                    <div>
                      {product.oldPrice && <div className="old-price">{product.oldPrice} грн</div>}
                      <div className="current-price">{product.price} грн</div>
                    </div>
                  </div>

                  <button 
                    className="buy-btn" 
                    onClick={() => handleBuy(product)}
                    disabled={product.quantity <= 0}
                  >
                    {product.quantity > 0 ? 'Купити / Замовити' : 'Немає на складі'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Панель працівника складу */
          <div>
            <h2 style={{ marginBottom: '20px', color: '#1e293b' }}>📦 Операційний облік та залишки складу</h2>
            
            <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', border: '1px solid #cbd5e1', marginBottom: '30px' }}>
              <h3 style={{ marginBottom: '15px', fontSize: '18px' }}>Актуальні залишки товарів у секторах:</h3>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1' }}>
                      <th style={{ padding: '10px' }}>Артикул</th>
                      <th style={{ padding: '10px' }}>Назва товару</th>
                      <th style={{ padding: '10px' }}>Зона зберігання</th>
                      <th style={{ padding: '10px' }}>Залишок</th>
                      <th style={{ padding: '10px' }}>Дія</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(p => (
                      <tr key={p.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '10px', fontWeight: 'bold' }}>{p.sku}</td>
                        <td style={{ padding: '10px' }}>{p.name}</td>
                        <td style={{ padding: '10px', color: '#64748b' }}>{p.zone}</td>
                        <td style={{ padding: '10px', fontWeight: 'bold', color: p.quantity <= p.minStock ? '#dc2626' : '#16a34a' }}>
                          {p.quantity} {p.unit}
                        </td>
                        <td style={{ padding: '10px' }}>
                          <button 
                            onClick={() => handleRestock(p.sku)}
                            style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}
                          >
                            + Прихід партії
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Журнал операцій */}
            <div style={{ background: '#fff', padding: '20px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
              <h3 style={{ marginBottom: '15px', fontSize: '18px' }}>Журнал складських операцій (Прихід / Витрата):</h3>
              <ul style={{ listStyle: 'none' }}>
                {operations.map((op, index) => (
                  <li key={index} style={{ padding: '10px 0', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontWeight: 'bold', color: op.type === 'income' ? '#16a34a' : '#dc2626', marginRight: '10px' }}>
                        [{op.type === 'income' ? 'ПРИХІД' : 'ВИДАТАК'}]
                      </span>
                      <span>{op.productName} — <b>{op.quantity} шт.</b> ({op.comment})</span>
                    </div>
                    <div style={{ fontSize: '13px', color: '#64748b' }}>{op.date} | {op.user}</div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}