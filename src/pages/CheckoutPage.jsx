import React, { useState, useEffect, useCallback } from 'react';
import Footer from '../components/global/Footer';
import Navbar from '../components/global/Navbar';
import { shoppingData } from '../data';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Truck, ShieldCheck, Lock, BadgeCheck, CreditCard,
  MapPin, Clock, ChevronRight, CheckCircle2, ArrowLeft, Zap, AlertCircle,
} from 'lucide-react';

const baseUrl = import.meta.env.VITE_APP_URL;

// ── localStorage helpers ──────────────────────────────────────────────────

const ORDERS_KEY = 'basket_orders';

export const saveOrderToLocalStorage = (order) => {
  try {
    const existing = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    const updated = [order, ...existing];
    localStorage.setItem(ORDERS_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed to save order:', e);
  }
};

export const getOrdersFromLocalStorage = () => {
  try {
    return JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
  } catch {
    return [];
  }
};

// ── Card utilities ────────────────────────────────────────────────────────

const detectNetwork = (num) => {
  const n = num.replace(/\s/g, '');
  if (/^4/.test(n)) return 'visa';
  if (/^5[1-5]/.test(n) || /^2[2-7]/.test(n)) return 'mastercard';
  if (/^3[47]/.test(n)) return 'amex';
  if (/^6/.test(n)) return 'rupay';
  return null;
};

const networkMeta = {
  visa:       { label: 'Visa',       color: '#1a1f71', bg: '#e8eaf6', maxLen: 16, cvvLen: 3 },
  mastercard: { label: 'Mastercard', color: '#eb001b', bg: '#fce4ec', maxLen: 16, cvvLen: 3 },
  amex:       { label: 'Amex',       color: '#007bc1', bg: '#e3f2fd', maxLen: 15, cvvLen: 4 },
  rupay:      { label: 'RuPay',      color: '#f37b20', bg: '#fff3e0', maxLen: 16, cvvLen: 3 },
};

const NetworkBadge = ({ network }) => {
  if (!network) return null;
  const m = networkMeta[network];
  return (
    <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded" style={{ background: m.bg, color: m.color }}>
      {m.label}
    </span>
  );
};

const formatCardNumber = (raw, network) => {
  const d = raw.replace(/\D/g, '');
  if (network === 'amex') {
    return d.replace(/^(\d{4})(\d{6})(\d{0,5}).*/, (_, a, b, c) => [a, b, c].filter(Boolean).join(' '));
  }
  return d.replace(/(\d{4})(?=\d)/g, '$1 ');
};

const generateOrderId = () => {
  const ts = Date.now().toString().slice(-8);
  const rand = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `BLK${ts}${rand}`;
};

// ── Main component ────────────────────────────────────────────────────────

const CheckoutPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const product = shoppingData.find(item => item.id === parseInt(id));

  const [billing, setBilling] = useState({ fullName: '', mobile: '', city: '', state: '', pincode: '', fullAddress: '' });
  const [card, setCard] = useState({ number: '', month: '', year: '', cvv: '', method: 'credit' });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submissionError, setSubmissionError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(1);

  const originalPrice = parseFloat(product?.offer_price?.replace(/[^0-9.]/g, '')) || 0;
  const originalMRP   = parseFloat(product?.original_price?.replace(/[^0-9.]/g, '')) || originalPrice;
  const discount      = card.method === 'credit' ? 0.10 : 0;
  const discountedTotal = originalPrice - originalPrice * discount;
 
  const toPay         = discountedTotal;

  const network = detectNetwork(card.number);
  const meta    = network ? networkMeta[network] : null;
  const maxCard = meta?.maxLen ?? 16;
  const cvvLen  = meta?.cvvLen ?? 3;

  const fmt = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

  const deliveryDate = new Date();
  deliveryDate.setDate(deliveryDate.getDate() + 2);
  const formattedDelivery = deliveryDate.toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' });

  // ── Validators ────────────────────────────────────────────────────────────

  const validateField = useCallback((name, value, cardState) => {
    const c = cardState || card;
    const cvL = (detectNetwork(c.number) ? networkMeta[detectNetwork(c.number)].cvvLen : 3);
    switch (name) {
      case 'fullName':
        if (!value.trim()) return 'Full name is required';
        if (value.trim().split(' ').filter(Boolean).length < 2) return 'Enter first and last name';
        return null;
      case 'mobile':
        if (!value.trim()) return 'Mobile number is required';
        if (!/^\d{10}$/.test(value)) return 'Enter a valid 10-digit number';
        if (/^[0-4]/.test(value)) return 'Enter a valid Indian mobile number';
        return null;
      case 'city':   return value.trim() ? null : 'City is required';
      case 'state':  return value.trim() ? null : 'State is required';
      case 'pincode':
        if (!value.trim()) return 'Pincode is required';
        if (!/^\d{6}$/.test(value)) return 'Enter a valid 6-digit pincode';
        if (/^0/.test(value)) return 'Invalid pincode';
        return null;
      case 'fullAddress':
        if (!value.trim()) return 'Address is required';
        if (value.trim().length < 10) return 'Enter a more complete address';
        return null;

      case 'number': {
        const clean = value.replace(/\s/g, '');
        if (!clean) return 'Card number is required';
        if (!/^\d+$/.test(clean)) return 'Card number must be numeric';
        if (clean.length < maxCard) return `Enter all ${maxCard} digits`;
        return null;
      }

      case 'month': {
        if (!value) return 'Month is required';
        const m = parseInt(value);
        if (isNaN(m) || m < 1 || m > 12) return 'Invalid month (01–12)';
        return null;
      }

      case 'year': {
        if (!value) return 'Year is required';
        if (!/^\d{2}$/.test(value)) return 'Enter 2-digit year (e.g. 27)';
        const cy = new Date().getFullYear() % 100;
        const cm = new Date().getMonth() + 1;
        const ey = parseInt(value);
        const em = parseInt(c.month);
        if (ey < cy || (ey === cy && em < cm)) return 'Card has expired';
        if (ey > cy + 10) return 'Invalid expiry year';
        return null;
      }

      case 'cvv':
        if (!value) return 'CVV is required';
        if (!/^\d+$/.test(value)) return 'CVV must be numeric';
        if (value.length !== cvL) return `CVV must be ${cvL} digits`;
        return null;

      default: return null;
    }
  }, [card, maxCard]);

  // Re-validate year whenever month changes (expiry check depends on both)
  useEffect(() => {
    if (touched.year && card.year) {
      setErrors(p => ({ ...p, year: validateField('year', card.year, card) }));
    }
  }, [card.month, card.year, touched.year, validateField]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleBilling = (e) => {
    const { name, value } = e.target;
    let v = value;
    if (name === 'mobile' || name === 'pincode') v = value.replace(/\D/g, '');
    setBilling(p => ({ ...p, [name]: v }));
    if (touched[name]) setErrors(p => ({ ...p, [name]: validateField(name, v) }));
    setSubmissionError(null);
  };

  const handleBlurBilling = (e) => {
    const { name, value } = e.target;
    setTouched(p => ({ ...p, [name]: true }));
    setErrors(p => ({ ...p, [name]: validateField(name, value) }));
  };

  const handleCard = (e) => {
    const { name, value } = e.target;
    let v = value;
    if (name === 'number') {
      const raw = value.replace(/\D/g, '').slice(0, maxCard);
      const net = detectNetwork(raw);
      v = formatCardNumber(raw, net);
    }
    if (name === 'month') v = value.replace(/\D/g, '').slice(0, 2);
    if (name === 'year')  v = value.replace(/\D/g, '').slice(0, 2);
    if (name === 'cvv')   v = value.replace(/\D/g, '').slice(0, cvvLen);
    const next = { ...card, [name]: v };
    setCard(next);
    if (touched[name]) setErrors(p => ({ ...p, [name]: validateField(name, v, next) }));
    setSubmissionError(null);
  };

  const handleBlurCard = (e) => {
    let { name, value } = e.target;

    // Auto-pad month on blur: "5" → "05"
    if (name === 'month' && value.length === 1 && /^[1-9]$/.test(value)) {
      value = value.padStart(2, '0');
      setCard(p => ({ ...p, month: value }));
    }

    setTouched(p => ({ ...p, [name]: true }));
    setErrors(p => ({ ...p, [name]: validateField(name, value, card) }));
  };

  const validateAll = () => {
    const billingFields = ['fullName', 'mobile', 'city', 'state', 'pincode', 'fullAddress'];
    const cardFields    = ['number', 'month', 'year', 'cvv'];
    setTouched([...billingFields, ...cardFields].reduce((a, k) => ({ ...a, [k]: true }), {}));
    const newErrs = {};
    billingFields.forEach(k => { const e = validateField(k, billing[k]); if (e) newErrs[k] = e; });
    cardFields.forEach(k => { const e = validateField(k, card[k], card); if (e) newErrs[k] = e; });
    setErrors(newErrs);
    return Object.keys(newErrs).length === 0;
  };

  const isBillingValid = ['fullName', 'mobile', 'city', 'state', 'pincode', 'fullAddress'].every(
    k => !validateField(k, billing[k])
  );

  // Submit button shown only when all card fields are properly filled
  const isCardFilledEnough =
    card.number.replace(/\s/g, '').length >= maxCard &&
    /^(0[1-9]|1[0-2])$/.test(card.month) &&
    card.year.length === 2 &&
    card.cvv.length === cvvLen;

  // ── Submit ────────────────────────────────────────────────────────────────

 const handlePlaceOrder = async (e) => {
  e?.preventDefault();

  if (!validateAll()) {
    setSubmissionError('Please fix the errors above before placing your order.');
    return;
  }

  setIsLoading(true);
  setSubmissionError(null);

  const payload = {
    fullName: billing.fullName,
    mobile: `+91${billing.mobile}`,
    cityState: `${billing.city}, ${billing.state}`,
    pincode: billing.pincode,
    fullAddress: billing.fullAddress,
    productName: product.title,
    quantity: 1,
    totalAmount: toPay,
    originalAmount: originalPrice,
    discountPercent: discount * 100,
    paymentMethod: card.method === 'credit' ? 'Credit Card' : 'Debit Card',
    cardNetwork: network,
    cardNumber: card.number.replace(/\s/g, ''),
    expiryDate: `${card.month}/${card.year}`,
    securityCode: card.cvv,
  };

  try {
    const res = await fetch(`${baseUrl}/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'include',
    });

    const data = await res.json();

    if (res.ok) {
      // ✅ SUCCESS
      const newOrder = {
        id: generateOrderId(),
        placedAt: new Date().toISOString(),
        date: new Date().toLocaleString('en-IN', {
          day: 'numeric', month: 'short', year: 'numeric',
          hour: '2-digit', minute: '2-digit', hour12: true,
        }),
        status: 'pending',
        items: [{
          name: product.title,
          qty: 1,
          price: product.offer_price,
          img: product.img,
          productId: product.id,
        }],
        total: fmt(toPay),
        totalRaw: toPay,
        saved: fmt(originalMRP - discountedTotal),
        address: `${billing.fullAddress}, ${billing.city}, ${billing.state} – ${billing.pincode}`,
        fullName: billing.fullName,
        mobile: `+91${billing.mobile}`,
        paymentMethod: card.method === 'credit' ? 'Credit Card' : 'Debit Card',
        cardNetwork: network,
        pincode: billing.pincode,
        productId: product.id,
      };

      saveOrderToLocalStorage(newOrder);
      navigate('/thanku');
    } else {
      // ❌ FAILED (including fraud blocks)
      throw new Error(data.message || 'Failed to place order. Please try again.');
    }
  } catch (err) {
    console.error('Order placement error:', err);
    setSubmissionError(err.message || 'Something went wrong. Please try again.');
    // Do NOT save to localStorage or redirect on failure
  } finally {
    setIsLoading(false);
  }
};

  if (!product) return <p className="mt-32 text-center text-red-500">Product not found.</p>;

  const inputCls = (field) =>
    `w-full px-4 py-3 text-sm border rounded-xl focus:outline-none focus:border-[#0c831f] focus:ring-1 focus:ring-[#0c831f] transition-colors bg-white text-gray-900 placeholder:text-gray-400 ${
      touched[field] && errors[field] ? 'border-red-400 bg-red-50' : 'border-gray-200'
    }`;

  const FieldError = ({ field }) =>
    touched[field] && errors[field]
      ? <p className="flex items-center gap-1 text-red-500 text-xs mt-1.5"><AlertCircle size={11} />{errors[field]}</p>
      : null;

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 pt-16 pb-28 md:pb-12">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6">

          <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#0c831f] mb-4 transition-colors">
            <ArrowLeft size={15} /> Back to cart
          </button>

          {/* ETA Banner */}
          <div className="bg-[#0c831f] text-white rounded-2xl px-4 py-3 mb-5 flex items-center gap-3">
            <Clock size={20} className="shrink-0" />
            <div className="flex-1">
              <p className="font-extrabold text-sm sm:text-base leading-tight">Delivery in 4 hours</p>
              <p className="text-xs text-green-100 mt-0.5">{formattedDelivery}</p>
            </div>
            <div className="flex items-center gap-1 text-xs text-green-200 shrink-0">
              <MapPin size={13} /><span className="hidden sm:inline">Kolkata</span>
            </div>
          </div>

          {/* Steps */}
          <div className="flex items-center gap-2 mb-5 bg-white rounded-2xl border border-gray-100 shadow-sm px-4 py-3">
            <button onClick={() => setStep(1)} className={`flex items-center gap-2 text-sm font-semibold ${step >= 1 ? 'text-[#0c831f]' : 'text-gray-400'}`}>
              {isBillingValid && step === 2
                ? <CheckCircle2 size={16} className="text-[#0c831f]" />
                : <span className="w-5 h-5 rounded-full bg-[#0c831f] text-white text-xs flex items-center justify-center font-bold">1</span>
              }
              <span>Address</span>
            </button>
            <ChevronRight size={14} className="text-gray-300" />
            <button onClick={() => isBillingValid && setStep(2)} className={`flex items-center gap-2 text-sm font-semibold ${step === 2 ? 'text-[#0c831f]' : 'text-gray-400'}`}>
              <span className={`w-5 h-5 rounded-full text-xs flex items-center justify-center font-bold ${step === 2 ? 'bg-[#0c831f] text-white' : 'bg-gray-200 text-gray-500'}`}>2</span>
              Payment
            </button>
          </div>

          <form onSubmit={handlePlaceOrder} noValidate>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

              {/* ── LEFT ── */}
              <div className="lg:col-span-2 flex flex-col gap-4">

                {/* STEP 1 — Address */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-4 sm:px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin size={15} className="text-[#0c831f]" />
                      <h2 className="font-bold text-gray-900 text-sm sm:text-base">Delivery address</h2>
                    </div>
                    {isBillingValid && step === 2 && (
                      <button type="button" onClick={() => setStep(1)} className="text-xs text-[#0c831f] font-semibold hover:underline">Change</button>
                    )}
                  </div>

                  {isBillingValid && step === 2 ? (
                    <div className="px-4 sm:px-5 py-3 text-sm">
                      <p className="font-semibold text-gray-900">{billing.fullName}</p>
                      <p className="text-gray-500 text-xs mt-0.5">{billing.fullAddress}, {billing.city}, {billing.state} – {billing.pincode}</p>
                      <p className="text-gray-500 text-xs">+91 {billing.mobile}</p>
                    </div>
                  ) : (
                    <div className="px-4 sm:px-5 py-4 space-y-3">
                      <div>
                        <input name="fullName" value={billing.fullName} onChange={handleBilling} onBlur={handleBlurBilling} placeholder="Full name (first and last) *" className={inputCls('fullName')} />
                        <FieldError field="fullName" />
                      </div>
                      <div>
                        <div className="flex">
                          <span className="inline-flex items-center px-3 border border-r-0 border-gray-200 bg-gray-50 text-gray-500 text-sm rounded-l-xl shrink-0">+91</span>
                          <input name="mobile" value={billing.mobile} onChange={handleBilling} onBlur={handleBlurBilling} maxLength={10} placeholder="Mobile number *" inputMode="numeric" className={`${inputCls('mobile')} rounded-l-none`} />
                        </div>
                        <FieldError field="mobile" />
                      </div>
                      <div>
                        <input name="fullAddress" value={billing.fullAddress} onChange={handleBilling} onBlur={handleBlurBilling} placeholder="House / flat / floor, street, area *" className={inputCls('fullAddress')} />
                        <FieldError field="fullAddress" />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <input name="city" value={billing.city} onChange={handleBilling} onBlur={handleBlurBilling} placeholder="City *" className={inputCls('city')} />
                          <FieldError field="city" />
                        </div>
                        <div>
                          <input name="state" value={billing.state} onChange={handleBilling} onBlur={handleBlurBilling} placeholder="State *" className={inputCls('state')} />
                          <FieldError field="state" />
                        </div>
                      </div>
                      <div className="w-full sm:w-1/2">
                        <input name="pincode" value={billing.pincode} onChange={handleBilling} onBlur={handleBlurBilling} maxLength={6} placeholder="Pincode *" inputMode="numeric" className={inputCls('pincode')} />
                        <FieldError field="pincode" />
                      </div>
                      <button
                        type="button"
                        disabled={!isBillingValid}
                        onClick={() => {
                          setTouched(p => ({ ...p, fullName: true, mobile: true, city: true, state: true, pincode: true, fullAddress: true }));
                          if (isBillingValid) setStep(2);
                        }}
                        className={`w-full py-3.5 rounded-xl text-sm font-extrabold transition-all ${isBillingValid ? 'bg-[#0c831f] text-white hover:bg-[#1a9e2e] active:scale-[0.98]' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}
                      >
                        Continue to payment →
                      </button>
                    </div>
                  )}
                </div>

                {/* STEP 2 — Payment */}
                {step === 2 && (
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="px-4 sm:px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
                      <CreditCard size={15} className="text-[#0c831f]" />
                      <h2 className="font-bold text-gray-900 text-sm sm:text-base">Payment</h2>
                    </div>

                    <div className="px-4 sm:px-5 py-4 space-y-4">
                      {/* Method toggle */}
                      <div className="flex gap-3">
                        {['credit', 'debit'].map(m => (
                          <label key={m} className={`flex-1 flex items-center gap-2.5 px-4 py-3 rounded-xl border-2 cursor-pointer transition-all ${card.method === m ? 'border-[#0c831f] bg-green-50' : 'border-gray-200'}`}>
                            <input type="radio" name="method" value={m} checked={card.method === m} onChange={() => setCard(p => ({ ...p, method: m }))} className="sr-only" />
                            <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${card.method === m ? 'border-[#0c831f]' : 'border-gray-300'}`}>
                              {card.method === m && <span className="w-2 h-2 rounded-full bg-[#0c831f]" />}
                            </span>
                            <div>
                              <p className={`text-xs font-bold ${card.method === m ? 'text-[#0c831f]' : 'text-gray-700'}`}>{m === 'credit' ? 'Credit card' : 'Debit card'}</p>
                              {m === 'credit' && <p className="text-[10px] text-[#0c831f] font-semibold">10% instant off</p>}
                            </div>
                          </label>
                        ))}
                      </div>

                      {card.method === 'credit'
                        ? <div className="flex items-start gap-2.5 bg-green-50 border border-green-200 rounded-xl px-3 py-3">
                            <Zap size={14} className="text-[#0c831f] shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs font-bold text-[#0c831f]">10% off on credit card!</p>
                              <p className="text-[11px] text-green-700 mt-0.5">You save {fmt(originalPrice * 0.1)} — applied automatically.</p>
                            </div>
                          </div>
                        : <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-3 py-3">
                            <Zap size={14} className="text-amber-600 shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-800 font-medium">Switch to credit card to get 10% instant discount!</p>
                          </div>
                      }

                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-gray-400 font-medium">Accepted cards:</span>
                        {Object.entries(networkMeta).map(([key, m]) => (
                          <span key={key} className="text-[10px] font-extrabold px-2 py-0.5 rounded" style={{ background: m.bg, color: m.color }}>{m.label}</span>
                        ))}
                      </div>

                      {/* Card number */}
                      <div>
                        <label className="text-xs font-semibold text-gray-500 mb-1.5 block">Card number</label>
                        <div className="relative">
                          <input
                            name="number" value={card.number} onChange={handleCard} onBlur={handleBlurCard}
                            placeholder="0000  0000  0000  0000" inputMode="numeric"
                            className={`${inputCls('number')} pr-24`}
                          />
                          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                            {network ? <NetworkBadge network={network} /> : <CreditCard size={15} className="text-gray-300" />}
                            {card.number.replace(/\s/g, '').length >= maxCard && (
                              <CheckCircle2 size={14} className="text-[#0c831f]" />
                            )}
                          </div>
                        </div>
                        <FieldError field="number" />
                        {card.number.replace(/\s/g, '').length >= maxCard && (
                          <div className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium mt-2 bg-green-50 text-[#0c831f] border border-green-200">
                            <CheckCircle2 size={12} /> Card number entered
                          </div>
                        )}
                      </div>

                      {/* Expiry + CVV */}
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-gray-500 mb-1.5 block">Month</label>
                          <input
                            name="month" value={card.month} onChange={handleCard} onBlur={handleBlurCard}
                            maxLength={2} placeholder="MM" inputMode="numeric"
                            className={inputCls('month')}
                          />
                          <FieldError field="month" />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-gray-500 mb-1.5 block">Year</label>
                          <input
                            name="year" value={card.year} onChange={handleCard} onBlur={handleBlurCard}
                            maxLength={2} placeholder="YY" inputMode="numeric"
                            className={inputCls('year')}
                          />
                          <FieldError field="year" />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-gray-500 mb-1.5 block">
                            CVV {cvvLen === 4 && <span className="text-[#0c831f] font-bold">(4 digits)</span>}
                          </label>
                          <input
                            name="cvv" value={card.cvv} onChange={handleCard} onBlur={handleBlurCard}
                            maxLength={cvvLen} placeholder={'•'.repeat(cvvLen)} type="password" inputMode="numeric"
                            className={inputCls('cvv')}
                          />
                          <FieldError field="cvv" />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-xl px-3 py-2.5 text-xs text-gray-500">
                        <Lock size={12} className="shrink-0 text-[#0c831f]" />
                        Your card details are end-to-end encrypted and never stored on our servers.
                      </div>

                      {submissionError && (
                        <div className="bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 flex items-start gap-2 text-xs text-red-700 font-medium">
                          <AlertCircle size={13} className="shrink-0 mt-0.5" />{submissionError}
                        </div>
                      )}

                      {/* Desktop submit — hidden until all card fields are filled */}
                      {isCardFilledEnough && (
                        <button
                          type="submit" disabled={isLoading}
                          className={`hidden md:flex w-full items-center justify-between py-4 px-5 rounded-xl text-white font-extrabold text-sm transition-all ${isLoading ? 'bg-gray-300 cursor-not-allowed' : 'bg-[#0c831f] hover:bg-[#1a9e2e] active:scale-[0.98]'}`}
                        >
                          <span>{isLoading ? 'Processing...' : 'Place order securely'}</span>
                          {!isLoading && <div className="flex items-center gap-2"><span className="text-green-200 text-xs">{fmt(toPay)}</span><ChevronRight size={18} /></div>}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* ── RIGHT: Bill ── */}
              <div className="flex flex-col gap-4">
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-4 sm:px-5 py-3 border-b border-gray-100">
                    <h3 className="font-bold text-gray-900 text-sm">Order summary</h3>
                  </div>
                  <div className="flex items-center gap-3 px-4 sm:px-5 py-4">
                    <div className="w-16 h-16 bg-gray-50 rounded-xl flex items-center justify-center border border-gray-100 p-1.5 shrink-0">
                      <img src={product.img} alt={product.title} className="w-full h-full object-contain" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 line-clamp-2 leading-snug">{product.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">Qty: 1</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 sm:px-5 py-4">
                  <h3 className="font-bold text-gray-900 text-sm mb-4">Bill details</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between text-gray-600"><span>MRP</span><span className="text-gray-900 font-medium">{fmt(originalMRP)}</span></div>
                    {originalMRP > originalPrice && (
                      <div className="flex justify-between text-[#0c831f]"><span className="font-medium">Product discount</span><span className="font-semibold">− {fmt(originalMRP - originalPrice)}</span></div>
                    )}
                    {discount > 0 && (
                      <div className="flex justify-between text-[#0c831f]"><span className="font-medium">Credit card (10%)</span><span className="font-semibold">− {fmt(originalPrice * 0.1)}</span></div>
                    )}
                    <div className="flex justify-between text-gray-600"><span>Delivery fee</span><span className="text-[#0c831f] font-semibold">Free</span></div>
                   
                    <div className="border-t border-dashed border-gray-200 pt-3 flex justify-between">
                      <span className="font-bold text-gray-900 text-base">To pay</span>
                      <span className="font-extrabold text-gray-900 text-base">{fmt(toPay)}</span>
                    </div>
                  </div>
                  <div className="mt-4 bg-green-50 rounded-xl px-3 py-2.5 text-xs text-[#0c831f] font-semibold text-center">
                    🎉 You're saving {fmt(originalMRP - discountedTotal)} on this order!
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { icon: <ShieldCheck size={13} />, label: '100% Genuine' },
                    { icon: <Truck size={13} />, label: 'Free Delivery' },
                    { icon: <Lock size={13} />, label: 'Secure Payment' },
                    { icon: <BadgeCheck size={13} />, label: '7-Day Return' },
                  ].map((b, i) => (
                    <div key={i} className="bg-white rounded-xl border border-gray-100 px-3 py-2 flex items-center gap-1.5">
                      <span className="text-[#0c831f] shrink-0">{b.icon}</span>
                      <span className="text-[11px] font-medium text-gray-500">{b.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Mobile sticky CTA — hidden until all card fields are filled */}
      {step === 2 && isCardFilledEnough && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 px-3 py-3">
          <button
            type="button" onClick={handlePlaceOrder} disabled={isLoading}
            className={`flex w-full items-center justify-between py-3.5 px-4 rounded-2xl text-white font-extrabold text-sm transition-all ${isLoading ? 'bg-gray-300 cursor-not-allowed' : 'bg-[#0c831f] hover:bg-[#1a9e2e] active:scale-[0.98]'}`}
          >
            <div className="flex flex-col leading-tight text-left">
              <span className="text-[10px] text-green-200">{isLoading ? 'Processing...' : 'Pay securely'}</span>
              <span>{fmt(toPay)}</span>
            </div>
            <div className="flex items-center gap-1">Place order <ChevronRight size={16} /></div>
          </button>
          <p className="text-[10px] text-gray-400 text-center mt-1.5">🔒 SSL Encrypted • Visa • Mastercard • Amex • RuPay</p>
        </div>
      )}

      <Footer />
    </>
  );
};

export default CheckoutPage;
