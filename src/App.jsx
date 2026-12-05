import React, { useState, useEffect, useRef } from 'react';
import { CATEGORIES } from './data/warehouseData';
import { getProducts, saveProducts } from './services/warehouseService';
import './styles/main.scss';

const INITIAL_USERS = [
  { id: 'u1', login: 'admin', password: '123', name: 'Олена (Адміністратор)', role: 'admin', blocked: false, phone: '+380501112233', address: 'м. Вінниця' },
  { id: 'u2', login: 'worker_1', password: '123', name: 'Микола (Комірник)', role: 'warehouse', blocked: false, phone: '+380672223344', address: 'Склад №1' },
  { id: 'u3', login: 'client', password: '123', name: 'Олександр (Покупець)', role: 'customer', blocked: false, phone: '+380933334455', address: 'м. Київ' }
];

export default function App() {
  const [users, setUsers] = useState(INITIAL_USERS);
  const [currentUser, setCurrentUser] = useState({ id: 'guest', name: 'Гість', role: 'guest' });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [intendedProductId, setIntendedProductId] = useState(null);

  const [loginInput, setLoginInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [regNameInput, setRegNameInput] = useState('');
  const [regPhoneInput, setRegPhoneInput] = useState('');
  const [authError, setAuthError] = useState('');

  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const categoriesScrollRef = useRef(null);

  const [cart, setCart] = useState([]);
  const [deliveryMethod, setDeliveryMethod] = useState('Нова Пошта');
  const [orderComment, setOrderComment] = useState('');
  const [orders, setOrders] = useState([
    {
      id: 'ORD-1001',
      userId: 'u3',
      customerName: 'Олександр (Покупець)',
      phone: '+380933334455',
      address: 'м. Київ, відділення НП №14',
      delivery: 'Нова Пошта',
      comment: 'Зателефонувати перед відправкою',
      date: '2026-12-04',
      items: [{ id: 'LEO-101', sku: 'JAM-01', name: 'Товар зі складу', qty: 1, price: 265, zone: 'Сектор А-1' }],
      total: 265,
      status: 'Підтверджене'
    }
  ]);

  const [inflows, setInflows] = useState([
    { id: 'НК-001', date: '2026-12-03', supplier: 'ТОВ "АгроПром"', sku: 'JAM-01', productName: 'Товар зі складу', qty: 20, buyPrice: 180, batch: 'П-2026-12', user: 'Микола (Комірник)' }
  ]);
  const [stockLogs, setStockLogs] = useState([
    { id: 1, date: '2026-12-03 14:20', type: 'Прихід (Накладна НК-001)', sku: 'JAM-01', change: '+20', user: 'Микола (Комірник)', reason: 'Поставка від ТОВ "АгроПром"' }
  ]);

  const [customerTab, setCustomerTab] = useState('catalog');
  const [warehouseTab, setWarehouseTab] = useState('dashboard');
  const [adminTab, setAdminTab] = useState('analytics');

  const [inflowForm, setInflowForm] = useState({ invoiceNum: '', supplier: '', productId: '', qty: '', buyPrice: '', batch: '' });
  const [adjustForm, setAdjustForm] = useState({ productId: '', delta: '', reason: 'Бій / пошкодження' });
  const [newUserForm, setNewUserForm] = useState({ login: '', password: '', name: '', role: 'customer' });
  const [catalogForm, setCatalogForm] = useState({ id: null, sku: '', name: '', category: 'all', price: '', quantity: '', minStock: 5, zone: 'Сектор А-1', unit: 'шт.' });

  const [notification, setNotification] = useState('');

  useEffect(() => {
    const loaded = getProducts();
    setProducts(loaded);
    if (loaded.length > 0) {
      setInflowForm(prev => ({ ...prev, productId: loaded[0].id || loaded[0].sku }));
      setAdjustForm(prev => ({ ...prev, productId: loaded[0].id || loaded[0].sku }));
    }
  }, []);

  const notify = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 4000);
  };

  const completeLogin = (userObj) => {
    if (userObj.blocked) {
      setAuthError('Ваш обліковий запис заблоковано адміністратором!');
      return;
    }
    setCurrentUser(userObj);
    setShowAuthModal(false);
    setLoginInput('');
    setPasswordInput('');
    setAuthError('');
    notify(`Ви увійшли як ${userObj.name}`);

    if (intendedProductId && userObj.role === 'customer') {
      const targetProd = products.find(p => (p.id || p.sku) === intendedProductId);
      if (targetProd) {
        addToCartDirect(targetProd);
        setCustomerTab('cart');
      }
      setIntendedProductId(null);
    }
  };

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    setAuthError('');
    const cleanLogin = loginInput.trim().toLowerCase();

    if (authMode === 'login') {
      const found = users.find(u => u.login.toLowerCase() === cleanLogin);
      
      if (!found) {
        setAuthError('Користувача не знайдено. Будь ласка, зареєструйтеся!');
        return;
      }

      if (found.password !== passwordInput) {
        setAuthError('Неправильний пароль, спробуйте ще раз!');
        return;
      }

      completeLogin(found);
    } else {
      if (!cleanLogin || !regNameInput.trim()) {
        setAuthError('Заповніть обов’язкові поля!');
        return;
      }
      const exists = users.find(u => u.login.toLowerCase() === cleanLogin);
      if (exists) {
        setAuthError('Користувач із таким логіном вже існує!');
        return;
      }

      const created = {
        id: `u-${Date.now()}`,
        login: cleanLogin,
        password: passwordInput || '123',
        name: regNameInput.trim(),
        role: 'customer',
        blocked: false,
        phone: regPhoneInput || '+380000000000',
        address: 'Вкажіть адресу в профілі'
      };
      setUsers([...users, created]);
      completeLogin(created);
    }
  };

  const handleLogout = () => {
    setCurrentUser({ id: 'guest', name: 'Гість', role: 'guest' });
    setCart([]);
    setCustomerTab('catalog');
    notify('Ви вийшли з облікового запису (Режим гостя)');
  };

  const addToCartDirect = (product) => {
    if (product.quantity <= 0) {
      alert('Товару немає в наявності!');
      return;
    }
    setCart(prev => {
      const exists = prev.find(item => (item.id || item.sku) === (product.id || product.sku));
      if (exists) {
        if (exists.qty + 1 > product.quantity) {
          alert('Досягнуто максимальної кількості на складі!');
          return prev;
        }
        return prev.map(item => (item.id || item.sku) === (product.id || product.sku) ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { ...product, qty: 1 }];
    });
    notify(`«${product.name}» додано до кошика!`);
  };

  const handleBuyClick = (product) => {
    if (currentUser.role === 'guest') {
      setIntendedProductId(product.id || product.sku);
      setAuthMode('login');
      setAuthError('');
      setShowAuthModal(true);
      return;
    }
    if (currentUser.role !== 'customer') {
      alert('Оформлення замовлень доступне лише з облікового запису Покупця.');
      return;
    }
    addToCartDirect(product);
  };

  const updateCartQty = (prodId, newQty) => {
    const stockItem = products.find(p => (p.id || p.sku) === prodId);
    if (!stockItem) return;
    if (newQty <= 0) {
      setCart(cart.filter(c => (c.id || c.sku) !== prodId));
      return;
    }
    if (newQty > stockItem.quantity) {
      alert('Перевищено доступний залишок на складі.');
      return;
    }
    setCart(cart.map(c => (c.id || c.sku) === prodId ? { ...c, qty: newQty } : c));
  };

  const handlePlaceOrder = (e) => {
    e.preventDefault();
    if (cart.length === 0) return;

    const totalSum = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
    const newOrder = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: currentUser.id,
      customerName: currentUser.name,
      phone: currentUser.phone || 'Не вказано',
      address: currentUser.address || 'Самовивіз',
      delivery: deliveryMethod,
      comment: orderComment,
      date: new Date().toISOString().slice(0, 10),
      items: cart.map(c => ({ id: c.id || c.sku, sku: c.sku, name: c.name, qty: c.qty, price: c.price, zone: c.zone })),
      total: totalSum,
      status: 'Нове'
    };

    setOrders([newOrder, ...orders]);
    setCart([]);
    setOrderComment('');
    setCustomerTab('orders');
    notify(`Замовлення ${newOrder.id} успішно оформлено!`);
  };

  const handleUpdateProfile = (e) => {
    e.preventDefault();
    setUsers(users.map(u => u.id === currentUser.id ? currentUser : u));
    notify('Контактні дані та адресу збережено!');
  };

  const handleOrderStatusChange = (orderId, nextStatus) => {
    const targetOrder = orders.find(o => o.id === orderId);
    if (!targetOrder) return;

    if (nextStatus === 'Передано в доставку' && targetOrder.status !== 'Передано в доставку') {
      for (const item of targetOrder.items) {
        const stockProd = products.find(p => (p.id || p.sku) === item.id || p.sku === item.sku);
        if (!stockProd || stockProd.quantity < item.qty) {
          alert(`Помилка списання! Недостатньо товару «${item.name}» на складі.`);
          return;
        }
      }

      const updatedProducts = products.map(p => {
        const orderedItem = targetOrder.items.find(i => i.id === (p.id || p.sku) || i.sku === p.sku);
        if (orderedItem) {
          return { ...p, quantity: p.quantity - orderedItem.qty };
        }
        return p;
      });

      saveProducts(updatedProducts);
      setProducts(updatedProducts);

      const newLogs = targetOrder.items.map((item, idx) => ({
        id: Date.now() + idx,
        date: new Date().toLocaleString('uk-UA'),
        type: `Видаток (Замовлення ${orderId})`,
        sku: item.sku,
        change: `-${item.qty}`,
        user: currentUser.name,
        reason: `Відвантаження клієнту ${targetOrder.customerName}`
      }));
      setStockLogs([...newLogs, ...stockLogs]);
    }

    setOrders(orders.map(o => o.id === orderId ? { ...o, status: nextStatus } : o));
    notify(`Статус замовлення ${orderId} змінено на «${nextStatus}»`);
  };

  const handleConductInflow = (e) => {
    e.preventDefault();
    const qtyNum = Number(inflowForm.qty);
    if (!inflowForm.invoiceNum || !inflowForm.supplier || !inflowForm.productId || qtyNum <= 0) {
      alert('Заповніть усі поля накладної коректно!');
      return;
    }

    const targetProd = products.find(p => (p.id || p.sku) === inflowForm.productId);
    if (!targetProd) return;

    const updatedProducts = products.map(p =>
      (p.id || p.sku) === inflowForm.productId ? { ...p, quantity: p.quantity + qtyNum } : p
    );
    saveProducts(updatedProducts);
    setProducts(updatedProducts);

    const newInflowRecord = {
      id: inflowForm.invoiceNum,
      date: new Date().toISOString().slice(0, 10),
      supplier: inflowForm.supplier,
      sku: targetProd.sku,
      productName: targetProd.name,
      qty: qtyNum,
      buyPrice: Number(inflowForm.buyPrice) || 0,
      batch: inflowForm.batch || 'Б/Н',
      user: currentUser.name
    };
    setInflows([newInflowRecord, ...inflows]);

    setStockLogs([{
      id: Date.now(),
      date: new Date().toLocaleString('uk-UA'),
      type: `Прихід (Накладна ${inflowForm.invoiceNum})`,
      sku: targetProd.sku,
      change: `+${qtyNum}`,
      user: currentUser.name,
      reason: `Партія ${newInflowRecord.batch} від ${inflowForm.supplier}`
    }, ...stockLogs]);

    setInflowForm({ ...inflowForm, invoiceNum: '', supplier: '', qty: '', buyPrice: '', batch: '' });
    notify('Поставку проведено! Залишок оновлено.');
  };

  const handleInventoryAdjust = (e) => {
    e.preventDefault();
    const deltaNum = Number(adjustForm.delta);
    if (!adjustForm.productId || deltaNum === 0) return;

    const targetProd = products.find(p => (p.id || p.sku) === adjustForm.productId);
    if (!targetProd) return;
    if (targetProd.quantity + deltaNum < 0) {
      alert('Залишок не може стати від’ємним!');
      return;
    }

    const updatedProducts = products.map(p =>
      (p.id || p.sku) === adjustForm.productId ? { ...p, quantity: p.quantity + deltaNum } : p
    );
    saveProducts(updatedProducts);
    setProducts(updatedProducts);

    setStockLogs([{
      id: Date.now(),
      date: new Date().toLocaleString('uk-UA'),
      type: 'Інвентаризація / Коригування',
      sku: targetProd.sku,
      change: deltaNum > 0 ? `+${deltaNum}` : `${deltaNum}`,
      user: currentUser.name,
      reason: adjustForm.reason
    }, ...stockLogs]);

    setAdjustForm({ ...adjustForm, delta: '' });
    notify('Коригування залишку зафіксовано в журналі!');
  };

  const handleCreateUser = (e) => {
    e.preventDefault();
    if (!newUserForm.login || !newUserForm.name) return;
    const created = {
      id: `u-${Date.now()}`,
      login: newUserForm.login,
      password: newUserForm.password || '123',
      name: newUserForm.name,
      role: newUserForm.role,
      blocked: false,
      phone: '+380000000000',
      address: 'Службовий акаунт'
    };
    setUsers([...users, created]);
    setNewUserForm({ login: '', password: '', name: '', role: 'customer' });
    notify('Користувача створено!');
  };

  const handleSaveCatalogProduct = (e) => {
    e.preventDefault();
    if (!catalogForm.sku || !catalogForm.name || !catalogForm.price) return;

    if (catalogForm.id) {
      const updated = products.map(p => (p.id || p.sku) === catalogForm.id ? {
        ...p,
        sku: catalogForm.sku,
        name: catalogForm.name,
        category: catalogForm.category,
        price: Number(catalogForm.price),
        quantity: Number(catalogForm.quantity),
        minStock: Number(catalogForm.minStock),
        zone: catalogForm.zone,
        unit: catalogForm.unit
      } : p);
      saveProducts(updated);
      setProducts(updated);
      notify('Товар оновлено!');
    } else {
      const newItem = {
        id: `LEO-${Date.now().toString().slice(-4)}`,
        sku: catalogForm.sku,
        name: catalogForm.name,
        category: catalogForm.category === 'all' ? 'appliances' : catalogForm.category,
        price: Number(catalogForm.price),
        quantity: Number(catalogForm.quantity) || 0,
        minStock: Number(catalogForm.minStock) || 5,
        zone: catalogForm.zone,
        unit: catalogForm.unit,
        image: '📦'
      };
      const updated = [newItem, ...products];
      saveProducts(updated);
      setProducts(updated);
      notify('Новий товар додано в каталог!');
    }
    setCatalogForm({ id: null, sku: '', name: '', category: 'all', price: '', quantity: '', minStock: 5, zone: 'Сектор А-1', unit: 'шт.' });
  };

  const handleDeleteProduct = (prodId) => {
    if (!window.confirm('Видалити цей товар з каталогу?')) return;
    const updated = products.filter(p => (p.id || p.sku) !== prodId);
    saveProducts(updated);
    setProducts(updated);
    notify('Товар видалено з каталогу');
  };

  const scrollCategories = (dir) => {
    if (categoriesScrollRef.current) {
      categoriesScrollRef.current.scrollBy({ left: dir === 'left' ? -200 : 200, behavior: 'smooth' });
    }
  };

  const filteredProducts = products.filter(p => {
    const matchCat = selectedCategory === 'all' || p.category === selectedCategory;
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const totalStockValue = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
  const totalRevenue = orders.filter(o => o.status !== 'Скасоване').reduce((sum, o) => sum + o.total, 0);

  return (
    <div style={{ background: '#f1f5f9', minHeight: '100vh', fontFamily: 'Arial, sans-serif', color: '#1e293b' }}>
      
      {notification && (
        <div style={{ position: 'fixed', top: '15px', right: '15px', background: '#16a34a', color: '#fff', padding: '10px 18px', borderRadius: '4px', zIndex: 3000, fontWeight: 'bold', fontSize: '13px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
          {notification}
        </div>
      )}

      {/* МОДАЛЬНЕ ВІКНО АВТОРИЗАЦІЇ */}
      {showAuthModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(15, 23, 42, 0.65)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2500 }}>
          <div style={{ background: '#fff', padding: '28px', borderRadius: '6px', width: '410px', border: '1px solid #cbd5e1', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
            {intendedProductId && (
              <div style={{ background: '#fef3c7', border: '1px solid #f59e0b', color: '#92400e', padding: '8px 12px', borderRadius: '4px', fontSize: '12px', marginBottom: '15px' }}>
                Щоб додавати товари в кошик та оформлювати замовлення, увійдіть або створіть акаунт.
              </div>
            )}

            {/* ВКЛАДКИ З ЧІТКИМ ТЕКСТОМ ТА ВИДИМИМИ НАЗВАМИ */}
            <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', marginBottom: '18px' }}>
              <button 
                type="button" 
                onClick={() => { setAuthMode('login'); setAuthError(''); }} 
                style={{ 
                  flex: 1, 
                  padding: '10px', 
                  background: 'none', 
                  border: 'none', 
                  borderBottom: authMode === 'login' ? '2px solid #0284c7' : '2px solid transparent', 
                  fontWeight: authMode === 'login' ? 'bold' : 'normal', 
                  color: authMode === 'login' ? '#0284c7' : '#64748b',
                  cursor: 'pointer',
                  fontSize: '14px' 
                }}
              >
                Увійти
              </button>
              <button 
                type="button" 
                onClick={() => { setAuthMode('register'); setAuthError(''); }} 
                style={{ 
                  flex: 1, 
                  padding: '10px', 
                  background: 'none', 
                  border: 'none', 
                  borderBottom: authMode === 'register' ? '2px solid #0284c7' : '2px solid transparent', 
                  fontWeight: authMode === 'register' ? 'bold' : 'normal', 
                  color: authMode === 'register' ? '#0284c7' : '#64748b',
                  cursor: 'pointer',
                  fontSize: '14px' 
                }}
              >
                Створити акаунт
              </button>
            </div>

            {authError && (
              <div style={{ background: '#ffeeec', border: '1px solid #f87171', color: '#991b1b', padding: '8px 12px', borderRadius: '4px', fontSize: '12px', marginBottom: '12px', fontWeight: 'bold' }}>
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {authMode === 'register' && (
                <>
                  <input type="text" placeholder="Ваше ПІБ" value={regNameInput} onChange={e => setRegNameInput(e.target.value)} style={{ padding: '9px', border: '1px solid #94a3b8', borderRadius: '4px' }} required />
                  <input type="text" placeholder="Телефон (+380...)" value={regPhoneInput} onChange={e => setRegPhoneInput(e.target.value)} style={{ padding: '9px', border: '1px solid #94a3b8', borderRadius: '4px' }} />
                </>
              )}
              <input type="text" placeholder="Логін або email" value={loginInput} onChange={e => setLoginInput(e.target.value)} style={{ padding: '9px', border: '1px solid #94a3b8', borderRadius: '4px' }} required />
              <input type="password" placeholder="Пароль" value={passwordInput} onChange={e => setPasswordInput(e.target.value)} style={{ padding: '9px', border: '1px solid #94a3b8', borderRadius: '4px' }} required />
              <button type="submit" style={{ padding: '10px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>
                {authMode === 'login' ? 'Увійти' : 'Зареєструватися'}
              </button>
            </form>

            <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #e2e8f0', textAlign: 'right' }}>
              <button type="button" onClick={() => { setShowAuthModal(false); setIntendedProductId(null); setAuthError(''); }} style={{ background: 'none', border: 'none', color: '#64748b', fontSize: '13px', cursor: 'pointer', textDecoration: 'underline' }}>
                Продовжити як гість
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ВЕРХНЯ ПАНЕЛЬ НАВІГАЦІЇ */}
      <header style={{ background: '#e2e8f0', borderBottom: '1px solid #cbd5e1', padding: '12px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <h2 style={{ margin: 0, fontSize: '19px', color: '#0f172a' }}>LEO-SHOP <span style={{ fontWeight: 'normal', color: '#475569' }}>| Система управління складом</span></h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '13px', background: '#fff', padding: '6px 12px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
            Користувач: <b>{currentUser.name}</b> ({currentUser.role})
          </span>

          {currentUser.role === 'guest' ? (
            <button onClick={() => { setIntendedProductId(null); setAuthError(''); setShowAuthModal(true); }} style={{ padding: '7px 14px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}>
              Ввійти / Створити акаунт
            </button>
          ) : (
            <button onClick={handleLogout} style={{ padding: '7px 14px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' }}>
              Вийти
            </button>
          )}
        </div>
      </header>

      <main style={{ maxWidth: '1240px', margin: '0 auto', padding: '20px' }}>

        {/* ІНТЕРФЕЙС ГОСТЯ ТА ПОКУПЦЯ */}
        {(currentUser.role === 'guest' || currentUser.role === 'customer') && (
          <div>
            {currentUser.role === 'customer' && (
              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', borderBottom: '1px solid #cbd5e1', paddingBottom: '10px' }}>
                <button onClick={() => setCustomerTab('catalog')} style={{ padding: '8px 16px', background: customerTab === 'catalog' ? '#0284c7' : '#fff', color: customerTab === 'catalog' ? '#fff' : '#1e293b', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Каталог товарів</button>
                <button onClick={() => setCustomerTab('cart')} style={{ padding: '8px 16px', background: customerTab === 'cart' ? '#0284c7' : '#fff', color: customerTab === 'cart' ? '#fff' : '#1e293b', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                  Кошик ({cart.reduce((s, i) => s + i.qty, 0)})
                </button>
                <button onClick={() => setCustomerTab('orders')} style={{ padding: '8px 16px', background: customerTab === 'orders' ? '#0284c7' : '#fff', color: customerTab === 'orders' ? '#fff' : '#1e293b', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Мої замовлення</button>
                <button onClick={() => setCustomerTab('profile')} style={{ padding: '8px 16px', background: customerTab === 'profile' ? '#0284c7' : '#fff', color: customerTab === 'profile' ? '#fff' : '#1e293b', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Мій профіль</button>
              </div>
            )}

            {customerTab === 'catalog' && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '15px' }}>
                  <button onClick={() => scrollCategories('left')} style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '4px', width: '34px', height: '34px', cursor: 'pointer', fontWeight: 'bold' }}>‹</button>
                  <div ref={categoriesScrollRef} style={{ display: 'flex', gap: '8px', overflowX: 'auto', flex: 1, scrollbarWidth: 'none' }}>
                    {CATEGORIES.map(cat => (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        style={{ padding: '8px 14px', background: selectedCategory === cat.id ? '#334155' : '#fff', color: selectedCategory === cat.id ? '#fff' : '#1e293b', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', whiteSpace: 'nowrap', fontSize: '13px' }}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => scrollCategories('right')} style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: '4px', width: '34px', height: '34px', cursor: 'pointer', fontWeight: 'bold' }}>›</button>
                </div>

                <div style={{ marginBottom: '20px' }}>
                  <input
                    type="text"
                    placeholder="Пошук товарів за назвою або артикулом..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{ width: '100%', padding: '10px 14px', border: '1px solid #94a3b8', borderRadius: '4px', boxSizing: 'border-box' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '16px' }}>
                  {filteredProducts.map(prod => {
                    const isOutOfStock = prod.quantity <= 0;
                    return (
                      <div 
                        key={prod.id || prod.sku} 
                        style={{ 
                          background: isOutOfStock ? '#f1f5f9' : '#fff', 
                          border: '1px solid #cbd5e1', 
                          borderRadius: '4px', 
                          padding: '16px', 
                          display: 'flex', 
                          flexDirection: 'column', 
                          justifyContent: 'space-between',
                          opacity: isOutOfStock ? 0.75 : 1 
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '42px', textAlign: 'center', margin: '10px 0', filter: isOutOfStock ? 'grayscale(100%)' : 'none' }}>
                            {prod.image || '📦'}
                          </div>
                          <div style={{ fontSize: '11px', color: '#64748b' }}>Артикул: {prod.sku}</div>
                          <div style={{ fontSize: '15px', fontWeight: 'bold', margin: '6px 0', color: isOutOfStock ? '#64748b' : '#1e293b' }}>{prod.name}</div>
                          
                          <div style={{ fontSize: '13px', marginTop: '8px' }}>
                            Наявність:{' '}
                            {isOutOfStock ? (
                              <span style={{ color: '#64748b', fontWeight: 'bold' }}>Не в наявності</span>
                            ) : (
                              <span style={{ color: '#16a34a', fontWeight: 'bold' }}>В наявності</span>
                            )}
                          </div>
                        </div>

                        <div style={{ marginTop: '14px', paddingTop: '10px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '17px', fontWeight: 'bold', color: isOutOfStock ? '#94a3b8' : '#0284c7' }}>{prod.price} грн</span>
                          <button
                            onClick={() => handleBuyClick(prod)}
                            disabled={isOutOfStock}
                            style={{ 
                              padding: '7px 12px', 
                              background: isOutOfStock ? '#cbd5e1' : '#0284c7', 
                              color: isOutOfStock ? '#64748b' : '#fff', 
                              border: 'none', 
                              borderRadius: '4px', 
                              cursor: isOutOfStock ? 'not-allowed' : 'pointer', 
                              fontSize: '13px', 
                              fontWeight: 'bold' 
                            }}
                          >
                            {isOutOfStock ? 'Немає' : 'У кошик'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {currentUser.role === 'customer' && customerTab === 'cart' && (
              <div style={{ background: '#fff', padding: '20px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                <h3 style={{ marginTop: 0 }}>Кошик покупця</h3>
                {cart.length === 0 ? (
                  <p style={{ color: '#64748b' }}>Ваш кошик порожній.</p>
                ) : (
                  <div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px', fontSize: '14px' }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1', textAlign: 'left' }}>
                          <th style={{ padding: '10px' }}>Товар</th>
                          <th style={{ padding: '10px' }}>Ціна</th>
                          <th style={{ padding: '10px' }}>Кількість</th>
                          <th style={{ padding: '10px' }}>Сума</th>
                          <th style={{ padding: '10px' }}>Дія</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cart.map(item => (
                          <tr key={item.id || item.sku} style={{ borderBottom: '1px solid #e2e8f0' }}>
                            <td style={{ padding: '10px' }}>{item.name}</td>
                            <td style={{ padding: '10px' }}>{item.price} грн</td>
                            <td style={{ padding: '10px' }}>
                              <button onClick={() => updateCartQty(item.id || item.sku, item.qty - 1)} style={{ padding: '2px 8px' }}>-</button>
                              <span style={{ margin: '0 10px', fontWeight: 'bold' }}>{item.qty}</span>
                              <button onClick={() => updateCartQty(item.id || item.sku, item.qty + 1)} style={{ padding: '2px 8px' }}>+</button>
                            </td>
                            <td style={{ padding: '10px', fontWeight: 'bold' }}>{item.price * item.qty} грн</td>
                            <td style={{ padding: '10px' }}>
                              <button onClick={() => updateCartQty(item.id || item.sku, 0)} style={{ color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer' }}>Видалити</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <form onSubmit={handlePlaceOrder} style={{ background: '#f8fafc', padding: '16px', border: '1px solid #e2e8f0', borderRadius: '4px', display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '500px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Спосіб доставки:</label>
                        <select value={deliveryMethod} onChange={e => setDeliveryMethod(e.target.value)} style={{ width: '100%', padding: '8px', border: '1px solid #94a3b8', borderRadius: '4px' }}>
                          <option value="Нова Пошта">Нова Пошта</option>
                          <option value="Укрпошта">Укрпошта</option>
                          <option value="Самовивіз зі складу">Самовивіз зі складу</option>
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Коментар:</label>
                        <input type="text" placeholder="Уточнення..." value={orderComment} onChange={e => setOrderComment(e.target.value)} style={{ width: '100%', padding: '8px', border: '1px solid #94a3b8', borderRadius: '4px', boxSizing: 'border-box' }} />
                      </div>
                      <div style={{ fontSize: '16px', fontWeight: 'bold' }}>
                        Разом до сплати: {cart.reduce((s, i) => s + i.price * i.qty, 0)} грн
                      </div>
                      <button type="submit" style={{ padding: '10px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>
                        Оформити замовлення
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}

            {currentUser.role === 'customer' && customerTab === 'orders' && (
              <div style={{ background: '#fff', padding: '20px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                <h3 style={{ marginTop: 0 }}>Історія моїх замовлень</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1', textAlign: 'left' }}>
                      <th style={{ padding: '10px' }}>№</th>
                      <th style={{ padding: '10px' }}>Дата</th>
                      <th style={{ padding: '10px' }}>Товари</th>
                      <th style={{ padding: '10px' }}>Доставка</th>
                      <th style={{ padding: '10px' }}>Сума</th>
                      <th style={{ padding: '10px' }}>Статус</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.filter(o => o.userId === currentUser.id).map(ord => (
                      <tr key={ord.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '10px', fontWeight: 'bold' }}>{ord.id}</td>
                        <td style={{ padding: '10px' }}>{ord.date}</td>
                        <td style={{ padding: '10px' }}>{ord.items.map(i => `${i.name} (${i.qty} шт.)`).join(', ')}</td>
                        <td style={{ padding: '10px' }}>{ord.delivery}</td>
                        <td style={{ padding: '10px', fontWeight: 'bold' }}>{ord.total} грн</td>
                        <td style={{ padding: '10px', color: '#0284c7', fontWeight: 'bold' }}>{ord.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {currentUser.role === 'customer' && customerTab === 'profile' && (
              <div style={{ background: '#fff', padding: '20px', border: '1px solid #cbd5e1', borderRadius: '4px', maxWidth: '500px' }}>
                <h3 style={{ marginTop: 0 }}>Профіль</h3>
                <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '13px' }}>ПІБ:</label>
                    <input type="text" value={currentUser.name} onChange={e => setCurrentUser({ ...currentUser, name: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #94a3b8', borderRadius: '4px', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '13px' }}>Телефон:</label>
                    <input type="text" value={currentUser.phone || ''} onChange={e => setCurrentUser({ ...currentUser, phone: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #94a3b8', borderRadius: '4px', boxSizing: 'border-box' }} />
                  </div>
                  <div>
                    <label style={{ fontSize: '13px' }}>Адреса:</label>
                    <input type="text" value={currentUser.address || ''} onChange={e => setCurrentUser({ ...currentUser, address: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #94a3b8', borderRadius: '4px', boxSizing: 'border-box' }} />
                  </div>
                  <button type="submit" style={{ padding: '10px', background: '#0284c7', color: '#fff', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>Зберегти</button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* ІНТЕРФЕЙС КОМІРНИКА */}
        {currentUser.role === 'warehouse' && (
          <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', borderBottom: '1px solid #cbd5e1', paddingBottom: '10px', flexWrap: 'wrap' }}>
              <button onClick={() => setWarehouseTab('dashboard')} style={{ padding: '8px 16px', background: warehouseTab === 'dashboard' ? '#0284c7' : '#fff', color: warehouseTab === 'dashboard' ? '#fff' : '#1e293b', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Дашборд та залишки</button>
              <button onClick={() => setWarehouseTab('orders')} style={{ padding: '8px 16px', background: warehouseTab === 'orders' ? '#0284c7' : '#fff', color: warehouseTab === 'orders' ? '#fff' : '#1e293b', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Замовлення</button>
              <button onClick={() => setWarehouseTab('inflow')} style={{ padding: '8px 16px', background: warehouseTab === 'inflow' ? '#0284c7' : '#fff', color: warehouseTab === 'inflow' ? '#fff' : '#1e293b', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Прихід</button>
              <button onClick={() => setWarehouseTab('inventory')} style={{ padding: '8px 16px', background: warehouseTab === 'inventory' ? '#0284c7' : '#fff', color: warehouseTab === 'inventory' ? '#fff' : '#1e293b', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Інвентаризація</button>
            </div>

            {warehouseTab === 'dashboard' && (
              <div style={{ background: '#fff', padding: '20px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                <h3 style={{ marginTop: 0 }}>Внутрішні залишки на складі (Тільки для працівників)</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1', textAlign: 'left' }}>
                      <th style={{ padding: '10px' }}>Артикул</th>
                      <th style={{ padding: '10px' }}>Назва</th>
                      <th style={{ padding: '10px' }}>Зона</th>
                      <th style={{ padding: '10px' }}>Точний залишок</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(p => (
                      <tr key={p.id || p.sku} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '10px' }}>{p.sku}</td>
                        <td style={{ padding: '10px' }}>{p.name}</td>
                        <td style={{ padding: '10px' }}>{p.zone}</td>
                        <td style={{ padding: '10px', fontWeight: 'bold', color: p.quantity <= 5 ? '#dc2626' : '#16a34a' }}>
                          {p.quantity} {p.unit || 'шт.'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {warehouseTab === 'orders' && (
              <div style={{ background: '#fff', padding: '20px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                <h3 style={{ marginTop: 0 }}>Обробка замовлень</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1', textAlign: 'left' }}>
                      <th style={{ padding: '10px' }}>№</th>
                      <th style={{ padding: '10px' }}>Клієнт</th>
                      <th style={{ padding: '10px' }}>Товари</th>
                      <th style={{ padding: '10px' }}>Статус</th>
                      <th style={{ padding: '10px' }}>Дія</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(ord => (
                      <tr key={ord.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '10px', fontWeight: 'bold' }}>{ord.id}</td>
                        <td style={{ padding: '10px' }}>{ord.customerName}</td>
                        <td style={{ padding: '10px' }}>{ord.items.map(i => `${i.name} (${i.qty} шт.)`).join(', ')}</td>
                        <td style={{ padding: '10px', fontWeight: 'bold' }}>{ord.status}</td>
                        <td style={{ padding: '10px' }}>
                          <select value={ord.status} onChange={e => handleOrderStatusChange(ord.id, e.target.value)} style={{ padding: '6px' }}>
                            <option value="Нове">Нове</option>
                            <option value="Підтверджене">Підтверджене</option>
                            <option value="Передано в доставку">Передано в доставку (Списати)</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {warehouseTab === 'inflow' && (
              <div style={{ background: '#fff', padding: '20px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                <h3 style={{ marginTop: 0 }}>Приймання поставок</h3>
                <form onSubmit={handleConductInflow} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px', background: '#f8fafc', padding: '15px', border: '1px solid #e2e8f0', borderRadius: '4px', marginBottom: '20px' }}>
                  <input type="text" placeholder="№ Накладної" value={inflowForm.invoiceNum} onChange={e => setInflowForm({ ...inflowForm, invoiceNum: e.target.value })} style={{ padding: '8px' }} required />
                  <input type="text" placeholder="Постачальник" value={inflowForm.supplier} onChange={e => setInflowForm({ ...inflowForm, supplier: e.target.value })} style={{ padding: '8px' }} required />
                  <select value={inflowForm.productId} onChange={e => setInflowForm({ ...inflowForm, productId: e.target.value })} style={{ padding: '8px' }}>
                    {products.map(p => <option key={p.id || p.sku} value={p.id || p.sku}>{p.sku} — {p.name}</option>)}
                  </select>
                  <input type="number" placeholder="Кількість" value={inflowForm.qty} onChange={e => setInflowForm({ ...inflowForm, qty: e.target.value })} style={{ padding: '8px' }} required />
                  <button type="submit" style={{ gridColumn: '1 / -1', padding: '10px', background: '#16a34a', color: '#fff', border: 'none', fontWeight: 'bold', cursor: 'pointer' }}>Провести прихід</button>
                </form>
              </div>
            )}

            {warehouseTab === 'inventory' && (
              <div style={{ background: '#fff', padding: '20px', border: '1px solid #cbd5e1', borderRadius: '4px', maxWidth: '600px' }}>
                <h3 style={{ marginTop: 0 }}>Інвентаризація</h3>
                <form onSubmit={handleInventoryAdjust} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <select value={adjustForm.productId} onChange={e => setAdjustForm({ ...adjustForm, productId: e.target.value })} style={{ padding: '9px' }}>
                    {products.map(p => <option key={p.id || p.sku} value={p.id || p.sku}>{p.sku} — {p.name}</option>)}
                  </select>
                  <input type="number" placeholder="Зміна (+/-)" value={adjustForm.delta} onChange={e => setAdjustForm({ ...adjustForm, delta: e.target.value })} style={{ padding: '9px' }} required />
                  <button type="submit" style={{ padding: '10px', background: '#0284c7', color: '#fff', border: 'none', fontWeight: 'bold', cursor: 'pointer' }}>Зберегти</button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* ІНТЕРФЕЙС АДМІНІСТРАТОРА */}
        {currentUser.role === 'admin' && (
          <div>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', borderBottom: '1px solid #cbd5e1', paddingBottom: '10px', flexWrap: 'wrap' }}>
              <button onClick={() => setAdminTab('analytics')} style={{ padding: '8px 16px', background: adminTab === 'analytics' ? '#334155' : '#fff', color: adminTab === 'analytics' ? '#fff' : '#1e293b', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Аналітика</button>
              <button onClick={() => setAdminTab('catalog')} style={{ padding: '8px 16px', background: adminTab === 'catalog' ? '#334155' : '#fff', color: adminTab === 'catalog' ? '#fff' : '#1e293b', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Каталог</button>
              <button onClick={() => setAdminTab('users')} style={{ padding: '8px 16px', background: adminTab === 'users' ? '#334155' : '#fff', color: adminTab === 'users' ? '#fff' : '#1e293b', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Користувачі</button>
              <button onClick={() => setAdminTab('logs')} style={{ padding: '8px 16px', background: adminTab === 'logs' ? '#334155' : '#fff', color: adminTab === 'logs' ? '#fff' : '#1e293b', border: '1px solid #cbd5e1', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Журнал</button>
            </div>

            {adminTab === 'analytics' && (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '15px', marginBottom: '20px' }}>
                  <div style={{ background: '#fff', padding: '18px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>Вартість залишків</div>
                    <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#0284c7' }}>{totalStockValue.toFixed(2)} грн</div>
                  </div>
                  <div style={{ background: '#fff', padding: '18px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>Загальні продажі</div>
                    <div style={{ fontSize: '22px', fontWeight: 'bold', color: '#16a34a' }}>{totalRevenue.toFixed(2)} грн</div>
                  </div>
                </div>
              </div>
            )}

            {adminTab === 'catalog' && (
              <div style={{ background: '#fff', padding: '20px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                <h3 style={{ marginTop: 0 }}>Адміністрування каталогу</h3>
                <form onSubmit={handleSaveCatalogProduct} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', background: '#f8fafc', padding: '15px', border: '1px solid #e2e8f0', borderRadius: '4px', marginBottom: '20px' }}>
                  <input type="text" placeholder="Артикул" value={catalogForm.sku} onChange={e => setCatalogForm({ ...catalogForm, sku: e.target.value })} style={{ padding: '8px' }} required />
                  <input type="text" placeholder="Назва" value={catalogForm.name} onChange={e => setCatalogForm({ ...catalogForm, name: e.target.value })} style={{ padding: '8px' }} required />
                  <input type="number" placeholder="Ціна" value={catalogForm.price} onChange={e => setCatalogForm({ ...catalogForm, price: e.target.value })} style={{ padding: '8px' }} required />
                  <input type="number" placeholder="Кількість" value={catalogForm.quantity} onChange={e => setCatalogForm({ ...catalogForm, quantity: e.target.value })} style={{ padding: '8px' }} />
                  <button type="submit" style={{ padding: '8px 14px', background: '#0284c7', color: '#fff', border: 'none', fontWeight: 'bold', cursor: 'pointer' }}>Зберегти</button>
                </form>
              </div>
            )}

            {adminTab === 'users' && (
              <div style={{ background: '#fff', padding: '20px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                <h3 style={{ marginTop: 0 }}>Користувачі</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1', textAlign: 'left' }}>
                      <th style={{ padding: '10px' }}>Логін</th>
                      <th style={{ padding: '10px' }}>Ім'я</th>
                      <th style={{ padding: '10px' }}>Роль</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '10px', fontWeight: 'bold' }}>{u.login}</td>
                        <td style={{ padding: '10px' }}>{u.name}</td>
                        <td style={{ padding: '10px' }}>{u.role}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {adminTab === 'logs' && (
              <div style={{ background: '#fff', padding: '20px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                <h3 style={{ marginTop: 0 }}>Журнал</h3>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '2px solid #cbd5e1', textAlign: 'left' }}>
                      <th style={{ padding: '10px' }}>Дата</th>
                      <th style={{ padding: '10px' }}>Тип</th>
                      <th style={{ padding: '10px' }}>Зміна</th>
                      <th style={{ padding: '10px' }}>Виконавець</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockLogs.map(log => (
                      <tr key={log.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ padding: '10px' }}>{log.date}</td>
                        <td style={{ padding: '10px', fontWeight: 'bold' }}>{log.type}</td>
                        <td style={{ padding: '10px' }}>{log.change}</td>
                        <td style={{ padding: '10px' }}>{log.user}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}