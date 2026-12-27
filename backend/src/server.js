import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { createAuthMiddleware, createOptionalAuthMiddleware, roles, permission } from './middleware/auth.js';

const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const required = ['SUPABASE_URL'];
const isProduction = process.env.NODE_ENV === 'production';
if (isProduction) {
  const missing = required.filter(key => !process.env[key]);
  if (!supabaseSecretKey) missing.push('SUPABASE_SECRET_KEY');
  if (missing.length) throw new Error(`Missing required production configuration: ${missing.join(', ')}`);
  if (!process.env.FRONTEND_ORIGIN?.trim()) throw new Error('FRONTEND_ORIGIN must be set to the trusted frontend origin(s) in production.');
  const invalidOrigin = process.env.FRONTEND_ORIGIN.split(',').some(value => {
    const origin = value.trim();
    try { return origin === '*' || new URL(origin).origin !== origin || new URL(origin).protocol !== 'https:'; }
    catch { return true; }
  });
  if (invalidOrigin) {
    throw new Error('Production FRONTEND_ORIGIN entries must be exact HTTPS origins; wildcard origins are not allowed.');
  }
  try {
    if (new URL(process.env.SUPABASE_URL).protocol !== 'https:') throw new Error();
  } catch {
    throw new Error('SUPABASE_URL must be a valid HTTPS URL in production.');
  }
  if (/YOUR_|missing-key|placeholder/i.test(supabaseSecretKey)) {
    throw new Error('SUPABASE_SECRET_KEY is still a placeholder.');
  }
} else {
  for (const key of required) if (!process.env[key]) console.warn(`Missing ${key}; database operations will fail until configured.`);
  if (!supabaseSecretKey) console.warn('Missing SUPABASE_SECRET_KEY; database operations will fail until configured.');
}

if (!process.env.SUPABASE_URL || !supabaseSecretKey) {
  throw new Error('Configure SUPABASE_URL and SUPABASE_SECRET_KEY before starting the API.');
}

export const supabase = createClient(
  process.env.SUPABASE_URL,
  supabaseSecretKey,
  {
    auth: { persistSession: false, autoRefreshToken: false },
  }
);

export const app = express();
app.disable('x-powered-by');
// Trust the single hosting-platform proxy hop for rate limiting without
// trusting arbitrary client-supplied X-Forwarded-For headers.
app.set('trust proxy', isProduction ? 1 : false);
app.use(helmet());
const configuredOrigins = (process.env.FRONTEND_ORIGIN || '')
  .split(',').map(origin => origin.trim()).filter(Boolean);
const developmentOrigins = new Set([
  'http://localhost:5173', 'http://localhost:5174',
  'http://127.0.0.1:5173', 'http://127.0.0.1:5174'
]);
function isLocalDevelopmentOrigin(origin) {
  try {
    const url = new URL(origin);
    if (url.protocol !== 'http:' || !['5173', '5174'].includes(url.port)) return false;
    const host = url.hostname.replace(/^\[|\]$/g, '');
    return developmentOrigins.has(origin)
      || host === '::1'
      || /^10\.(?:\d{1,3}\.){2}\d{1,3}$/.test(host)
      || /^192\.168\.(?:\d{1,3}\.)\d{1,3}$/.test(host)
      || /^172\.(?:1[6-9]|2\d|3[01])\.(?:\d{1,3}\.)\d{1,3}$/.test(host);
  } catch {
    return false;
  }
}
app.use(cors({
  origin(origin, callback) {
    // Requests without an Origin header are non-browser clients; browser origins must be allowlisted.
    if (!origin || configuredOrigins.includes(origin) || (!isProduction && isLocalDevelopmentOrigin(origin))) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type'],
  maxAge: 600
}));
app.use(express.json({ limit: '1mb' }));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false }));

const api = express.Router();
const fail = (res, error, status = 500) => {
  const safeMessage = String(error?.message || 'Request failed').slice(0, 500);
  console.error('[api] Database operation failed', {
    status,
    code: error?.code || null,
    message: safeMessage.replace(/sb_(?:secret|publishable)_[A-Za-z0-9_-]+/gi, '[redacted]')
  });
  return res.status(status).json({ error: isProduction ? 'Request failed' : safeMessage });
};

const auth = createAuthMiddleware(supabase);
const optionalAuth = createOptionalAuthMiddleware(supabase);

async function activity(actorId, action, entityType, entityId, metadata = {}) {
  const { error } = await supabase.from('activity_logs').insert({ actor_id: actorId, action, entity_type: entityType, entity_id: String(entityId), metadata });
  // Audit logging is a secondary write. A failure here must not turn a
  // successfully committed sale, payment, or order into an apparent failure
  // that callers may retry and duplicate.
  if (error) console.error(`Could not record activity (${action})`, error.message);
}

api.get('/health', async (_req, res) => {
  const databaseProject = new URL(process.env.SUPABASE_URL).hostname.split('.')[0];
  try {
    const restUrl = new URL('/rest/v1/profiles?select=id&limit=0', process.env.SUPABASE_URL);
    const restHeaders = {
      apikey: supabaseSecretKey,
      Accept: 'application/json'
    };
    // Modern sb_secret keys are API keys, not JWTs. Sending one as a bearer
    // token causes PostgREST to use the anonymous role instead of service_role.
    // Legacy service_role keys are JWTs and still need the Authorization header.
    if (supabaseSecretKey.startsWith('eyJ')) {
      restHeaders.Authorization = `Bearer ${supabaseSecretKey}`;
    }
    const restResponse = await fetch(restUrl, {
      headers: restHeaders,
      signal: AbortSignal.timeout(8_000)
    });
    if (!restResponse.ok) {
      const responseText = await restResponse.text();
      let restError = {};
      try { restError = JSON.parse(responseText); } catch { restError.message = responseText.slice(0, 120); }
      const message = String(restError.message || restError.error || 'no response message')
        .replace(/sb_(?:secret|publishable)_[A-Za-z0-9_-]+/gi, '[redacted]')
        .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]');
      console.error('[health] Direct Supabase REST probe failed', JSON.stringify({
        status: restResponse.status,
        code: restError.code || null,
        message
      }));
      return res.status(503).json({ status: 'error', service: 'global-market-hub-api', database: 'unavailable', databaseProject });
    }
    const { error } = await supabase.from('profiles').select('id', { head: true, count: 'exact' }).limit(1);
    if (error) {
      const causeMessage = error?.cause?.message || '';
      const nestedMessage = error?.message?.message;
      const message = [typeof error?.message === 'string' ? error.message : '',
        typeof nestedMessage === 'string' ? nestedMessage : '', causeMessage].filter(Boolean).join(' | ')
        .replace(/sb_(?:secret|publishable)_[A-Za-z0-9_-]+/gi, '[redacted]')
        .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]');
      console.error('[health] Supabase database probe failed', JSON.stringify({
        type: typeof error,
        name: error?.name || error?.constructor?.name || 'unknown',
        code: error?.code || null,
        keys: Object.getOwnPropertyNames(Object(error)).join(','),
        messageType: typeof error?.message,
        messageName: error?.message?.name || error?.message?.constructor?.name || 'unknown',
        messageKeys: error?.message && typeof error.message === 'object' ? Object.getOwnPropertyNames(error.message).join(',') : '',
        nestedMessageType: typeof nestedMessage,
        nestedMessageName: nestedMessage?.name || nestedMessage?.constructor?.name || 'unknown',
        nestedMessageKeys: nestedMessage && typeof nestedMessage === 'object' ? Object.getOwnPropertyNames(nestedMessage).join(',') : '',
        status: error?.status || error?.statusCode || error?.message?.status || null,
        message: message || 'no error message'
      }));
      return res.status(503).json({ status: 'error', service: 'global-market-hub-api', database: 'unavailable', databaseProject });
    }
    return res.json({ status: 'ok', service: 'global-market-hub-api', database: 'ok', databaseProject });
  } catch (error) {
    console.error('[health] Supabase database probe threw', error?.message || 'unknown error');
    return res.status(503).json({ status: 'error', service: 'global-market-hub-api', database: 'unavailable', databaseProject });
  }
});

const publicWriteLimiter = rateLimit({
  windowMs: 10 * 60_000,
  limit: 8,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait before trying again.' }
});
const analyticsLimiter = rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false
});

api.post('/analytics/visit', analyticsLimiter, async (req, res) => {
  const parsed = z.object({ page: z.enum(['/', '/catalogue', '/products', '/account', '/cart', '/enquiries', '/seller']) }).safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Invalid analytics page' });
  const { error } = await supabase.rpc('record_public_site_visit', { p_page: parsed.data.page });
  if (error) return fail(res, error);
  res.status(204).end();
});

api.get('/categories', async (_req, res) => {
  const { data, error } = await supabase.from('categories').select('*').eq('is_active', true).order('sort_order').order('name');
  if (error) return fail(res, error);
  res.json(data);
});

api.get('/products', async (req, res) => {
  let q = supabase.from('products').select('*, seller:profiles!inner(full_name,seller_status)').eq('status', 'active').eq('is_available', true).eq('seller.seller_status', 'active').order('created_at', { ascending: false });
  if (req.query.category) q = q.eq('category', String(req.query.category).slice(0, 80));
  if (req.query.search) q = q.ilike('name', `%${String(req.query.search).slice(0, 80)}%`);
  const { data, error } = await q.limit(100);
  if (error) return fail(res, error);
  res.json(data);
});

api.get('/products/:id', async (req, res) => {
  const { data, error } = await supabase.from('products').select('*, seller:profiles!inner(full_name, seller_status)').eq('id', req.params.id).eq('status', 'active').eq('is_available', true).eq('seller.seller_status', 'active').maybeSingle();
  if (error) return fail(res, error);
  if (!data) return res.status(404).json({ error: 'Product not found' });
  res.json(data);
});

api.post('/enquiries', publicWriteLimiter, async (req, res) => {
  const schema = z.object({
    product_id: z.string().uuid().optional().nullable(),
    buyer_name: z.string().trim().min(2).max(100),
    buyer_phone: z.string().trim().regex(/^\+[1-9]\d{6,14}$/, 'Choose a country code and enter a valid phone number.'),
    quantity: z.coerce.number().int().positive().max(2147483647).default(1),
    message: z.string().trim().min(5).max(2000)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: parsed.error.issues[0].message });
  const { data, error } = await supabase.from('enquiries').insert({ ...parsed.data, buyer_email: null }).select().single();
  if (error) return fail(res, error);
  await activity(null, 'enquiry_created', 'enquiry', data.id, { product_id: data.product_id });
  res.status(201).json(data);
});

api.post('/order-requests', publicWriteLimiter, optionalAuth, async (req, res) => {
  const schema = z.object({
    buyer_name: z.string().trim().min(2).max(100),
    buyer_phone: z.string().trim().regex(/^\+[1-9]\d{6,14}$/, 'Choose a country code and enter a valid phone number.'),
    message: z.string().trim().max(1800).optional().default(''),
    items: z.array(z.object({
      product_id: z.string().uuid(),
      quantity: z.coerce.number().int().positive().max(10000)
    })).min(1).max(20)
  }).superRefine((request, context) => {
    const productIds = request.items.map(item => item.product_id);
    if (new Set(productIds).size !== productIds.length) {
      context.addIssue({ code: 'custom', message: 'A product may only appear once in the cart.' });
    }
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: parsed.error.issues[0].message });

  const productIds = parsed.data.items.map(item => item.product_id);
  const { data: products, error: productError } = await supabase
    .from('products')
    .select('id,name,seller_id,status,is_available,quantity,seller:profiles!inner(seller_status)')
    .in('id', productIds)
    .eq('seller.seller_status', 'active');
  if (productError) return fail(res, productError);

  const productsById = new Map((products || []).map(product => [product.id, product]));
  for (const item of parsed.data.items) {
    const product = productsById.get(item.product_id);
    if (!product || product.status !== 'active' || !product.is_available || product.seller?.seller_status !== 'active') {
      return res.status(422).json({ error: 'One or more products are no longer available.' });
    }
    if (item.quantity > product.quantity) {
      return res.status(422).json({ error: `Insufficient available stock for ${product.name}.` });
    }
  }

  const orderReference = randomUUID();
  const note = parsed.data.message;
  const enquiries = parsed.data.items.map(item => {
    const product = productsById.get(item.product_id);
    return {
      product_id: item.product_id,
      buyer_name: parsed.data.buyer_name,
      buyer_email: req.user?.email || null,
      buyer_phone: parsed.data.buyer_phone,
      quantity: item.quantity,
      message: `Order ${orderReference}: ${product.name} (Product ID: ${product.id}) x${item.quantity}. ${note || 'Please confirm availability and delivery details for this product.'}`
    };
  });
  const { data, error } = await supabase.from('enquiries').insert(enquiries).select();
  if (error) return fail(res, error);

  const sellerNotifications = parsed.data.items.map(item => {
    const product = productsById.get(item.product_id);
    return {
      user_id: product.seller_id,
      title: `New order request: ${product.name}`,
      message: `Order ${orderReference} · ${item.quantity} requested. Open your order inbox for this product.`
    };
  });
  const { data: staff, error: staffError } = await supabase.from('profiles').select('id,role,permissions').in('role', ['admin', 'sub_admin']);
  if (staffError) console.error('Could not load staff for order notifications', staffError.message);
  const adminRecipients = (staff || []).filter(person => person.role === 'admin' || (person.permissions || []).includes('enquiries'));
  const adminProducts = parsed.data.items.map(item => `${productsById.get(item.product_id).name} x${item.quantity}`).join(', ');
  const adminNotifications = adminRecipients.map(person => ({
    user_id: person.id,
    title: 'New marketplace order request',
    message: `Order ${orderReference} · ${parsed.data.buyer_name} · ${parsed.data.buyer_phone} · ${adminProducts}`
  }));
  const notifications = [...sellerNotifications, ...adminNotifications];
  if (notifications.length) {
    const { error: notificationError } = await supabase.from('notifications').insert(notifications);
    if (notificationError) console.error('Could not create order notifications', notificationError.message);
  }

  for (const enquiry of data) {
    await activity(null, 'order_request_created', 'enquiry', enquiry.id, {
      order_reference: orderReference,
      product_id: enquiry.product_id
    });
  }

  res.status(201).json({ order_reference: orderReference, enquiries: data });
});

api.get('/buyer/dashboard', auth, roles('buyer'), async (req, res) => {
  const email = req.user.email;
  if (!email) return res.status(400).json({ error: 'Buyer email is unavailable' });

  const [enquiries, sales] = await Promise.all([
    supabase
      .from('enquiries')
      .select('*, product:products(name)')
      .eq('buyer_email', email)
      .order('created_at', { ascending: false }),
    supabase
      .from('sales')
      .select('*, items:sale_items(*)')
      .eq('buyer_email', email)
      .order('created_at', { ascending: false })
  ]);

  if (enquiries.error) return fail(res, enquiries.error);
  if (sales.error) return fail(res, sales.error);

  res.json({
    profile: req.profile,
    enquiries: enquiries.data || [],
    sales: sales.data || []
  });
});

api.get('/seller/products', auth, roles('seller'), async (req, res) => {
  const { data, error } = await supabase.from('products').select('*').eq('seller_id', req.user.id).order('created_at', { ascending: false });
  if (error) return fail(res, error);
  res.json(data);
});

api.post('/seller/products', auth, roles('seller'), async (req, res) => {
  if (req.profile.seller_status !== 'active') return res.status(403).json({ error: 'Seller approval is required before publishing products' });
  const schema = z.object({
    name: z.string().trim().min(2).max(140),
    category: z.string().trim().min(2).max(80),
    description: z.string().trim().max(3000).optional().default(''),
    price: z.coerce.number().finite().positive().max(999999999999.99),
    currency: z.string().regex(/^[A-Z]{3}$/).default('XAF'),
    quantity: z.coerce.number().int().nonnegative().max(2147483647).default(0),
    image_url: z.string().url().optional().nullable(),
    images: z.array(z.string().url()).max(10).default([])
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: parsed.error.issues[0].message });
  const { data, error } = await supabase.from('products').insert({ ...parsed.data, seller_id: req.user.id, status: 'pending' }).select().single();
  if (error) return fail(res, error);
  await activity(req.user.id, 'product_created', 'product', data.id, { status: 'pending' });
  res.status(201).json(data);
});

api.patch('/seller/products/:id', auth, roles('seller'), async (req, res) => {
  if (req.profile.seller_status !== 'active') return res.status(403).json({ error: 'Your seller account must be approved before you can change information.' });
  const schema = z.object({
    name: z.string().trim().min(2).max(140),
    category: z.string().trim().min(2).max(80),
    description: z.string().trim().max(3000),
    price: z.coerce.number().finite().positive().max(999999999999.99),
    currency: z.string().regex(/^[A-Z]{3}$/),
    quantity: z.coerce.number().int().nonnegative().max(2147483647),
    image_url: z.string().url().nullable(),
    images: z.array(z.string().url()).max(10),
    is_available: z.boolean()
  }).partial().strict();
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: parsed.error.issues[0].message });
  const body = parsed.data;
  if (!Object.keys(body).length) return res.status(422).json({ error: 'No editable fields supplied' });
  const { data, error } = await supabase.from('products').update(body).eq('id', req.params.id).eq('seller_id', req.user.id).select().single();
  if (error) return fail(res, error);
  await activity(req.user.id, 'product_updated', 'product', req.params.id);
  res.json(data);
});

api.delete('/seller/products/:id', auth, roles('seller'), async (req, res) => {
  if (req.profile.seller_status !== 'active') return res.status(403).json({ error: 'Your seller account must be approved before you can change information.' });
  const { error } = await supabase.from('products').update({ status: 'removed' }).eq('id', req.params.id).eq('seller_id', req.user.id);
  if (error) return fail(res, error);
  await activity(req.user.id, 'product_removed', 'product', req.params.id);
  res.status(204).end();
});

api.get('/seller/dashboard', auth, roles('seller'), async (req, res) => {
  const [products, sales, commissions, enquiries] = await Promise.all([
    supabase.from('products').select('id', { count: 'exact', head: true }).eq('seller_id', req.user.id),
    supabase.from('sales').select('sale_amount,currency', { count: 'exact' }).eq('seller_id', req.user.id).eq('status', 'confirmed'),
    supabase.from('commissions').select('amount,status', { count: 'exact' }).eq('seller_id', req.user.id),
    supabase.from('products').select('id').eq('seller_id', req.user.id)
  ]);
  for (const result of [products, sales, commissions, enquiries]) if (result.error) return fail(res, result.error);
  const productIds = (enquiries.data || []).map(product => product.id);
  const enquiryCount = productIds.length
    ? await supabase.from('enquiries').select('id', { count: 'exact', head: true }).in('product_id', productIds)
    : { count: 0 };
  if (enquiryCount.error) return fail(res, enquiryCount.error);
  res.json({
    productCount: products.count || 0,
    salesCount: sales.count || 0,
    salesTotal: (sales.data || []).reduce((sum, sale) => sum + Number(sale.sale_amount || 0), 0),
    commissions: commissions.data || [],
    enquiryCount: enquiryCount.count || 0
  });
});

api.patch('/seller/profile', auth, roles('seller'), async (req, res) => {
  if (req.profile.seller_status !== 'active') return res.status(403).json({ error: 'Your seller account must be approved before you can change information.' });
  const schema = z.object({
    full_name: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().max(40).optional(),
    business_name: z.string().trim().min(2).max(140).optional(),
    business_description: z.string().trim().max(3000).optional(),
    address: z.string().trim().max(300).optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: parsed.error.issues[0].message });
  const profileFields = Object.fromEntries(Object.entries(parsed.data).filter(([key]) => ['full_name','phone'].includes(key)));
  const sellerFields = Object.fromEntries(Object.entries(parsed.data).filter(([key]) => ['business_name','business_description','address','phone'].includes(key)));
  if (Object.keys(profileFields).length) {
    const { error } = await supabase.from('profiles').update(profileFields).eq('id', req.user.id);
    if (error) return fail(res, error);
  }
  let sellerData = { id: req.user.id };
  if (Object.keys(sellerFields).length) {
    const { data: existingSeller, error: existingError } = await supabase.from('sellers').select('id').eq('id', req.user.id).maybeSingle();
    if (existingError) return fail(res, existingError);
    const result = existingSeller
      ? await supabase.from('sellers').update(sellerFields).eq('id', req.user.id).select().single()
      : await supabase.from('sellers').insert({ id: req.user.id, ...sellerFields }).select().single();
    if (result.error) return fail(res, result.error);
    sellerData = result.data;
  }
  await activity(req.user.id, 'seller_profile_updated', 'seller', req.user.id);
  res.json(sellerData);
});

api.get('/seller/profile', auth, roles('seller'), async (req, res) => {
  const [profileResult, sellerResult] = await Promise.all([
    supabase.from('profiles').select('full_name,email,phone,seller_status').eq('id', req.user.id).single(),
    supabase.from('sellers').select('business_name,business_description,address').eq('id', req.user.id).maybeSingle()
  ]);
  if (profileResult.error) return fail(res, profileResult.error);
  if (sellerResult.error) return fail(res, sellerResult.error);
  res.json({ ...profileResult.data, ...(sellerResult.data || {}) });
});

api.get('/seller/sales', auth, roles('seller'), async (req, res) => {
  const { data, error } = await supabase.from('sales').select('*, items:sale_items(*), commission:commissions(*)').eq('seller_id', req.user.id).order('created_at', { ascending: false });
  if (error) return fail(res, error);
  res.json(data);
});

api.get('/seller/commissions', auth, roles('seller'), async (req, res) => {
  const { data, error } = await supabase.from('commissions').select('*, sale:sales(*), payments:commission_payments(*)').eq('seller_id', req.user.id).order('due_at');
  if (error) return fail(res, error);
  res.json(data);
});

api.get('/seller/enquiries', auth, roles('seller'), async (req, res) => {
  const { data: products, error: productError } = await supabase.from('products').select('id').eq('seller_id', req.user.id);
  if (productError) return fail(res, productError);
  const productIds = (products || []).map(product => product.id);
  if (!productIds.length) return res.json([]);
  const { data, error } = await supabase.from('enquiries').select('*, product:products(name)').in('product_id', productIds).order('created_at', { ascending: false });
  if (error) return fail(res, error);
  res.json((data || []).map(({ buyer_phone, buyer_email, ...enquiry }) => enquiry));
});

api.get('/admin/overview', auth, roles('admin', 'sub_admin'), permission('reports'), async (req, res) => {
  const isPrimaryAdmin = req.profile.role === 'admin';
  const [sellers, pendingSellers, products, commissions, enquiries, sales, visits, pages, recentOrders] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'seller'),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'seller').eq('seller_status', 'pending'),
    supabase.from('products').select('id', { count: 'exact', head: true }),
    supabase.from('commissions').select('id', { count: 'exact', head: true }).eq('status', 'unpaid'),
    supabase.from('enquiries').select('id', { count: 'exact', head: true }).eq('status', 'new'),
    supabase.from('sales').select('sale_amount', { count: 'exact' }).eq('status', 'confirmed'),
    supabase.from('site_visit_daily').select('visit_date,visit_count').order('visit_date', { ascending: false }),
    supabase.from('site_page_daily').select('page,visit_count').order('visit_date', { ascending: false }),
    // Buyer contact details belong only in the primary admin's order inbox.
    // The reports permission grants aggregate metrics, not access to PII.
    isPrimaryAdmin
      ? supabase.from('enquiries').select('id,buyer_name,buyer_phone,quantity,message,status,created_at,product:products(name)').order('created_at', { ascending: false }).limit(8)
      : Promise.resolve({ data: [], error: null })
  ]);
  for (const result of [sellers, pendingSellers, products, commissions, enquiries, sales, visits, pages, recentOrders]) {
    if (result.error) return fail(res, result.error);
  }
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = `${today.slice(0, 7)}-01`;
  const visitRows = visits.data || [];
  const totalVisits = visitRows.reduce((sum, row) => sum + Number(row.visit_count || 0), 0);
  const monthVisits = visitRows.filter(row => row.visit_date >= monthStart).reduce((sum, row) => sum + Number(row.visit_count || 0), 0);
  const visitCounts = new Map(visitRows.map(row => [row.visit_date, Number(row.visit_count || 0)]));
  const dailyVisits = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(`${today}T00:00:00.000Z`);
    day.setUTCDate(day.getUTCDate() - (6 - index));
    const date = day.toISOString().slice(0, 10);
    return { date, visits: visitCounts.get(date) || 0 };
  });
  const pageCounts = new Map();
  for (const row of pages.data || []) pageCounts.set(row.page, (pageCounts.get(row.page) || 0) + Number(row.visit_count || 0));
  const popularPages = [...pageCounts].map(([page, count]) => ({ page, visits: count })).sort((a, b) => b.visits - a.visits).slice(0, 5);
  res.json({
    sellerCount: sellers.count || 0,
    pendingSellerCount: pendingSellers.count || 0,
    productCount: products.count || 0,
    unpaidCommissionCount: commissions.count || 0,
    newEnquiryCount: enquiries.count || 0,
    salesCount: sales.count || 0,
    salesTotal: (sales.data || []).reduce((sum, sale) => sum + Number(sale.sale_amount || 0), 0),
    visits: { total: totalVisits, today: visitCounts.get(today) || 0, month: monthVisits, daily: dailyVisits, popularPages },
    recentOrders: recentOrders.data || []
  });
});

api.get('/admin/sellers', auth, roles('admin', 'sub_admin'), permission('sellers'), async (_req, res) => {
  const { data: profiles, error: profileError } = await supabase.from('profiles')
    .select('id,full_name,email,phone,role,seller_status,created_at')
    .eq('role', 'seller').order('created_at', { ascending: false });
  if (profileError) return fail(res, profileError);
  if (!profiles?.length) return res.json([]);

  const { data: sellerRows, error: sellerError } = await supabase.from('sellers')
    .select('id,business_name,business_description,address,phone,approval_status,created_at')
    .in('id', profiles.map(profile => profile.id));
  if (sellerError) return fail(res, sellerError);
  const sellerById = new Map((sellerRows || []).map(seller => [seller.id, seller]));
  res.json(profiles.map(profile => ({ ...profile, seller: sellerById.get(profile.id) || null })));
});

api.patch('/admin/sellers/:id/status', auth, roles('admin', 'sub_admin'), permission('sellers'), async (req, res) => {
  const schema = z.object({ status: z.enum(['pending', 'active', 'suspended', 'rejected']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Invalid seller status' });
  const { data, error } = await supabase.from('profiles').update({ seller_status: parsed.data.status }).eq('id', req.params.id).eq('role', 'seller').select().single();
  if (error) return fail(res, error);
  await supabase.from('sellers').update({
    approval_status: parsed.data.status === 'active' ? 'approved' : parsed.data.status === 'suspended' ? 'suspended' : parsed.data.status,
    approved_by: req.user.id,
    approved_at: new Date().toISOString()
  }).eq('id', req.params.id);
  if (['suspended','rejected'].includes(parsed.data.status)) {
    const { error: productError } = await supabase.from('products').update({ status: 'hidden' }).eq('seller_id', req.params.id).eq('status', 'active');
    if (productError) return fail(res, productError);
  }
  await activity(req.user.id, 'seller_status_changed', 'seller', req.params.id, parsed.data);
  res.json(data);
});

api.delete('/admin/sellers/:id', auth, roles('admin'), async (req, res) => {
  const { data: seller, error: sellerError } = await supabase.from('profiles').select('id,full_name,email,role').eq('id', req.params.id).eq('role', 'seller').maybeSingle();
  if (sellerError) return fail(res, sellerError);
  if (!seller) return res.status(404).json({ error: 'Seller account not found' });
  const { error: productError } = await supabase.from('products').update({ status: 'removed' }).eq('seller_id', seller.id);
  if (productError) return fail(res, productError);
  const { data, error } = await supabase.from('profiles').update({ role: 'buyer', seller_status: 'rejected', permissions: [] }).eq('id', seller.id).select().single();
  if (error) return fail(res, error);
  await supabase.from('sellers').update({ approval_status: 'rejected' }).eq('id', seller.id);
  await activity(req.user.id, 'seller_removed', 'seller', seller.id, { name: seller.full_name, email: seller.email });
  res.json({ removed: true, seller: data });
});

api.get('/admin/products', auth, roles('admin', 'sub_admin'), permission('products'), async (_req, res) => {
  const { data, error } = await supabase.from('products').select('*, seller:profiles(full_name,email)').order('created_at', { ascending: false });
  if (error) return fail(res, error);
  res.json(data);
});

api.patch('/admin/products/:id/status', auth, roles('admin', 'sub_admin'), permission('products'), async (req, res) => {
  if (!['draft', 'pending', 'active', 'hidden', 'removed'].includes(req.body.status)) return res.status(422).json({ error: 'Invalid product status' });
  if (req.body.status === 'active') {
    const { data: product, error: productError } = await supabase.from('products').select('seller_id').eq('id', req.params.id).maybeSingle();
    if (productError) return fail(res, productError);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    const { data: seller, error: sellerError } = await supabase.from('profiles').select('seller_status').eq('id', product.seller_id).maybeSingle();
    if (sellerError) return fail(res, sellerError);
    if (seller?.seller_status !== 'active') return res.status(422).json({ error: 'Approve the seller before publishing this product' });
    const currentTime = new Date().toISOString();
    const { data: agreements, error: agreementError } = await supabase.from('commission_agreements').select('id').eq('seller_id', product.seller_id)
      .lte('effective_from', currentTime).or(`effective_to.is.null,effective_to.gt.${currentTime}`).limit(1);
    if (agreementError) return fail(res, agreementError);
    if (!agreements?.length) return res.status(422).json({ error: 'Create a commission agreement before publishing this seller’s product' });
  }
  const { data, error } = await supabase.from('products').update({ status: req.body.status }).eq('id', req.params.id).select().single();
  if (error) return fail(res, error);
  await activity(req.user.id, 'product_status_changed', 'product', req.params.id, { status: req.body.status });
  res.json(data);
});

api.get('/admin/enquiries', auth, roles('admin', 'sub_admin'), permission('enquiries'), async (_req, res) => {
  const { data, error } = await supabase.from('enquiries').select('*, product:products(name)').order('created_at', { ascending: false });
  if (error) return fail(res, error);
  res.json(data);
});

api.patch('/admin/enquiries/:id/status', auth, roles('admin', 'sub_admin'), permission('enquiries'), async (req, res) => {
  if (!['new', 'contacted', 'confirmed', 'closed', 'rejected'].includes(req.body.status)) return res.status(422).json({ error: 'Invalid enquiry status' });
  const { data, error } = await supabase.from('enquiries').update({ status: req.body.status }).eq('id', req.params.id).select().single();
  if (error) return fail(res, error);
  await activity(req.user.id, 'enquiry_status_changed', 'enquiry', req.params.id, { status: req.body.status });
  res.json(data);
});

api.post('/admin/agreements', auth, roles('admin', 'sub_admin'), permission('commissions'), async (req, res) => {
  const schema = z.object({
    seller_id: z.string().uuid(),
    commission_type: z.enum(['fixed', 'percentage']),
    rate: z.coerce.number().finite().nonnegative().max(9999999999.9999)
  }).refine(value => value.commission_type !== 'percentage' || value.rate <= 100, { message: 'Percentage commission cannot exceed 100' });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: parsed.error.issues[0].message });
  const { data, error } = await supabase.from('commission_agreements').insert({ ...parsed.data, created_by: req.user.id }).select().single();
  if (error) return fail(res, error);
  await activity(req.user.id, 'commission_agreement_created', 'commission_agreement', data.id);
  res.status(201).json(data);
});

api.post('/admin/sales', auth, roles('admin', 'sub_admin'), permission('sales'), async (req, res) => {
  const itemSchema = z.object({ product_id: z.string().uuid(), quantity: z.coerce.number().int().positive().max(2147483647) });
  const schema = z.object({
    seller_id: z.string().uuid(),
    enquiry_id: z.string().uuid().optional().nullable(),
    buyer_name: z.string().trim().max(100).optional(),
    buyer_email: z.string().trim().email().optional(),
    currency: z.string().regex(/^[A-Z]{3}$/).default('XAF'),
    items: z.array(itemSchema).min(1)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: parsed.error.issues[0].message });
  const { data, error } = await supabase.rpc('record_marketplace_sale', {
    p_seller_id: parsed.data.seller_id,
    p_enquiry_id: parsed.data.enquiry_id || null,
    p_buyer_name: parsed.data.buyer_name || null,
    p_buyer_email: parsed.data.buyer_email || null,
    p_currency: parsed.data.currency,
    p_items: parsed.data.items,
    p_actor_id: req.user.id
  });
  if (error) return fail(res, error, 422);
  await activity(req.user.id, 'sale_confirmed', 'sale', data.sale_id, {
    sale_amount: data.sale_amount,
    commission_amount: data.commission_amount,
    due_at: data.due_at
  });
  res.status(201).json(data);
});

api.get('/admin/sales/options', auth, roles('admin', 'sub_admin'), permission('sales'), async (_req, res) => {
  const [sellers, products] = await Promise.all([
    supabase.from('profiles').select('id,full_name,email,seller_status').eq('role', 'seller').eq('seller_status', 'active'),
    supabase.from('products').select('id,seller_id,name,price,currency,quantity').eq('status', 'active').eq('is_available', true).gt('quantity', 0).order('name')
  ]);
  if (sellers.error) return fail(res, sellers.error);
  if (products.error) return fail(res, products.error);
  const sellerIds = (sellers.data || []).map(seller => seller.id);
  const { data: businessRows, error: businessError } = sellerIds.length
    ? await supabase.from('sellers').select('id,business_name').in('id', sellerIds)
    : { data: [], error: null };
  if (businessError) return fail(res, businessError);
  const businessById = new Map((businessRows || []).map(seller => [seller.id, seller]));
  res.json({
    sellers: (sellers.data || []).map(seller => ({ ...seller, seller: businessById.get(seller.id) || null })),
    products: products.data || []
  });
});

api.get('/admin/sales', auth, roles('admin', 'sub_admin'), permission('sales'), async (_req, res) => {
  const { data, error } = await supabase.from('sales').select('*, items:sale_items(*), commission:commissions(*)').order('created_at', { ascending: false });
  if (error) return fail(res, error);
  res.json(data);
});

api.get('/admin/commissions', auth, roles('admin', 'sub_admin'), permission('commissions'), async (_req, res) => {
  const { data: commissions, error: commissionError } = await supabase.from('commissions')
    .select('*').order('due_at');
  if (commissionError) return fail(res, commissionError);
  if (!commissions?.length) return res.json([]);

  const commissionIds = commissions.map(row => row.id);
  const sellerIds = [...new Set(commissions.map(row => row.seller_id).filter(Boolean))];
  const saleIds = [...new Set(commissions.map(row => row.sale_id).filter(Boolean))];
  const [sellers, sales, payments] = await Promise.all([
    sellerIds.length
      ? supabase.from('profiles').select('id,full_name,email').in('id', sellerIds)
      : Promise.resolve({ data: [], error: null }),
    saleIds.length
      ? supabase.from('sales').select('*').in('id', saleIds)
      : Promise.resolve({ data: [], error: null }),
    supabase.from('commission_payments').select('*').in('commission_id', commissionIds).order('confirmed_at', { ascending: false })
  ]);
  for (const result of [sellers, sales, payments]) if (result.error) return fail(res, result.error);
  const sellerById = new Map((sellers.data || []).map(row => [row.id, row]));
  const saleById = new Map((sales.data || []).map(row => [row.id, row]));
  const paymentsByCommission = new Map();
  for (const payment of payments.data || []) {
    const rows = paymentsByCommission.get(payment.commission_id) || [];
    rows.push(payment);
    paymentsByCommission.set(payment.commission_id, rows);
  }
  res.json(commissions.map(commission => ({
    ...commission,
    seller: sellerById.get(commission.seller_id) || null,
    sale: saleById.get(commission.sale_id) || null,
    payments: paymentsByCommission.get(commission.id) || []
  })));
});

api.patch('/admin/commissions/:id/paid', auth, roles('admin', 'sub_admin'), permission('commissions'), async (req, res) => {
  const schema = z.object({ amount: z.coerce.number().finite().positive().max(999999999999.99).optional(), method: z.string().max(80).optional(), reference: z.string().max(120).optional(), notes: z.string().max(1000).optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: parsed.error.issues[0].message });
  const { data: commission, error: getError } = await supabase.from('commissions').select('*').eq('id', req.params.id).eq('status', 'unpaid').single();
  if (getError) return fail(res, getError);
  const paidAmount = parsed.data.amount ?? Number(commission.amount);
  if (paidAmount !== Number(commission.amount)) return res.status(422).json({ error: 'Payment amount must equal the commission obligation' });
  const { data, error } = await supabase.rpc('confirm_commission_payment', {
    p_commission_id: commission.id,
    p_amount: paidAmount,
    p_method: parsed.data.method || null,
    p_reference: parsed.data.reference || null,
    p_notes: parsed.data.notes || null,
    p_actor_id: req.user.id
  });
  if (error) return fail(res, error, 422);
  await activity(req.user.id, 'commission_paid', 'commission', commission.id, { payment_id: data.payment_id, amount: paidAmount });
  res.json(data);
});

api.get('/admin/categories', auth, roles('admin', 'sub_admin'), permission('products'), async (_req, res) => {
  const { data, error } = await supabase.from('categories').select('*').order('sort_order').order('name');
  if (error) return fail(res, error);
  const counted = await Promise.all((data || []).map(async category => {
    const { count, error: countError } = await supabase.from('products').select('id', { count: 'exact', head: true }).eq('category', category.name);
    return { category, count, error: countError };
  }));
  const countError = counted.find(result => result.error)?.error;
  if (countError) return fail(res, countError);
  res.json(counted.map(({ category, count }) => ({ ...category, product_count: count || 0 })));
});

api.post('/admin/categories', auth, roles('admin', 'sub_admin'), permission('products'), async (req, res) => {
  const schema = z.object({ name: z.string().trim().min(2).max(80), slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/), is_active: z.boolean().default(true), sort_order: z.coerce.number().int().min(0).max(2147483647).default(0) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: parsed.error.issues[0].message });
  const { data, error } = await supabase.from('categories').insert(parsed.data).select().single();
  if (error?.code === '23505') return res.status(409).json({ error: 'A category with that name or slug already exists.' });
  if (error) return fail(res, error);
  await activity(req.user.id, 'category_created', 'category', data.id);
  res.status(201).json(data);
});

api.patch('/admin/categories/:id', auth, roles('admin', 'sub_admin'), permission('products'), async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/).optional(),
    is_active: z.boolean().optional(),
    sort_order: z.coerce.number().int().min(0).max(2147483647).optional()
  }).strict();
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: parsed.error.issues[0].message });
  const allowed = parsed.data;
  if (!Object.keys(allowed).length) return res.status(422).json({ error: 'No editable fields supplied.' });
  const { data: current, error: currentError } = await supabase.from('categories').select('id,name,slug').eq('id', req.params.id).maybeSingle();
  if (currentError) return fail(res, currentError);
  if (!current) return res.status(404).json({ error: 'Category not found.' });
  if (allowed.is_active === false) {
    const { count, error: activeError } = await supabase.from('categories').select('id', { count: 'exact', head: true }).eq('is_active', true).neq('id', req.params.id);
    if (activeError) return fail(res, activeError);
    if ((count || 0) === 0) return res.status(409).json({ error: 'Keep at least one active category. Activate another category before hiding this one.' });
  }
  let remaining = allowed;
  if (Object.hasOwn(allowed, 'name') || Object.hasOwn(allowed, 'slug')) {
    const { error: renameError } = await supabase.rpc('rename_marketplace_category', {
      p_category_id: req.params.id,
      p_name: allowed.name ?? current.name,
      p_slug: allowed.slug ?? current.slug
    });
    if (renameError?.code === '23505') return res.status(409).json({ error: 'A category with that name or slug already exists.' });
    if (renameError) return fail(res, renameError);
    remaining = Object.fromEntries(Object.entries(allowed).filter(([key]) => key !== 'name' && key !== 'slug'));
  }
  const { data, error } = Object.keys(remaining).length
    ? await supabase.from('categories').update(remaining).eq('id', req.params.id).select().single()
    : await supabase.from('categories').select('*').eq('id', req.params.id).single();
  if (error?.code === '23505') return res.status(409).json({ error: 'A category with that name or slug already exists.' });
  if (error) return fail(res, error);
  await activity(req.user.id, 'category_updated', 'category', req.params.id);
  res.json(data);
});

api.delete('/admin/categories/:id', auth, roles('admin', 'sub_admin'), permission('products'), async (req, res) => {
  const { data: category, error: categoryError } = await supabase.from('categories').select('id,name,is_active').eq('id', req.params.id).maybeSingle();
  if (categoryError) return fail(res, categoryError);
  if (!category) return res.status(404).json({ error: 'Category not found.' });
  const { count: productCount, error: productError } = await supabase.from('products').select('id', { count: 'exact', head: true }).eq('category', category.name);
  if (productError) return fail(res, productError);
  if ((productCount || 0) > 0) return res.status(409).json({ error: `This category is used by ${productCount} product${productCount === 1 ? '' : 's'}. Reassign those products before deleting it.` });
  if (category.is_active) {
    const { count: remainingActiveCount, error: activeError } = await supabase.from('categories').select('id', { count: 'exact', head: true }).eq('is_active', true).neq('id', req.params.id);
    if (activeError) return fail(res, activeError);
    if ((remainingActiveCount || 0) === 0) return res.status(409).json({ error: 'Keep at least one active category. Activate another category before deleting this one.' });
  }
  const { error } = await supabase.from('categories').delete().eq('id', req.params.id);
  if (error) return fail(res, error);
  await activity(req.user.id, 'category_deleted', 'category', req.params.id, { name: category.name });
  res.json({ deleted: true, id: req.params.id });
});

api.get('/admin/settings', auth, roles('admin'), async (_req, res) => {
  const { data, error } = await supabase.from('platform_settings').select('*').order('key');
  if (error) return fail(res, error);
  res.json(data);
});

api.put('/admin/settings/:key', auth, roles('admin'), async (req, res) => {
  const key = String(req.params.key).slice(0, 100);
  const { data, error } = await supabase.from('platform_settings').upsert({ key, value: req.body, updated_at: new Date().toISOString() }).select().single();
  if (error) return fail(res, error);
  await activity(req.user.id, 'settings_updated', 'platform_setting', key, req.body);
  res.json(data);
});

api.get('/admin/agreements', auth, roles('admin', 'sub_admin'), permission('commissions'), async (_req, res) => {
  const { data: agreements, error: agreementError } = await supabase.from('commission_agreements')
    .select('*').order('created_at', { ascending: false });
  if (agreementError) return fail(res, agreementError);
  if (!agreements?.length) return res.json([]);
  const sellerIds = [...new Set(agreements.map(row => row.seller_id).filter(Boolean))];
  const { data: sellers, error: sellerError } = sellerIds.length
    ? await supabase.from('profiles').select('id,full_name,email').in('id', sellerIds)
    : { data: [], error: null };
  if (sellerError) return fail(res, sellerError);
  const sellerById = new Map((sellers || []).map(row => [row.id, row]));
  res.json(agreements.map(row => ({ ...row, seller: sellerById.get(row.seller_id) || null })));
});

api.get('/admin/sub-admins', auth, roles('admin'), async (_req, res) => {
  const { data, error } = await supabase.from('profiles').select('id,full_name,email,phone,permissions,created_at,sub_admin_label').eq('role', 'sub_admin').order('created_at', { ascending: false });
  if (error) return fail(res, error);
  res.json(data);
});

api.delete('/admin/sub-admins/:id', auth, roles('admin'), async (req, res) => {
  const { data, error } = await supabase.from('profiles').update({ role: 'buyer', permissions: [] }).eq('id', req.params.id).eq('role', 'sub_admin').select().single();
  if (error) return fail(res, error);
  await supabase.from('admin_permissions').delete().eq('user_id', req.params.id);
  await activity(req.user.id, 'sub_admin_revoked', 'profile', req.params.id);
  res.json(data);
});

api.post('/admin/sub-admins', auth, roles('admin'), async (req, res) => {
  const permissions = z.array(z.enum(['sellers', 'products', 'enquiries', 'sales', 'commissions', 'reports'])).optional();
  const schema = z.object({ user_id: z.string().uuid().optional(), email: z.string().email().optional(), permissions, sub_admin_label: z.string().trim().max(80).optional().nullable() })
    .refine(value => value.user_id || value.email, { message: 'Provide a user ID or account email' });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(422).json({ error: 'Provide a valid existing account email and permission list' });
  let accountQuery=supabase.from('profiles').select('id,role');
  accountQuery=parsed.data.user_id?accountQuery.eq('id',parsed.data.user_id):accountQuery.eq('email',parsed.data.email.trim().toLowerCase());
  const {data:account,error:lookupError}=await accountQuery.maybeSingle();
  if(lookupError)return fail(res,lookupError);
  if(!account)return res.status(404).json({error:'No registered account was found. Ask them to create an account first.'});
  if(account.role==='admin')return res.status(409).json({error:'The primary administrator account cannot be changed into a sub-administrator.'});
  if(account.role==='seller')return res.status(409).json({error:'Seller accounts cannot be changed into sub-administrators. Use a separate buyer account so seller access and listings remain intact.'});
  const userId=account.id;
  const { data, error } = await supabase.from('profiles').update({ role: 'sub_admin', permissions: parsed.data.permissions || [], sub_admin_label: parsed.data.sub_admin_label || null }).eq('id', userId).select('id,full_name,email,phone,permissions,created_at,sub_admin_label').single();
  if (error) return fail(res, error);
  await supabase.from('admin_permissions').delete().eq('user_id', userId);
  if (parsed.data.permissions?.length) {
    await supabase.from('admin_permissions').insert(parsed.data.permissions.map(permission => ({ user_id: userId, permission, granted_by: req.user.id })));
  }
  await activity(req.user.id, 'sub_admin_updated', 'profile', userId, { permissions: parsed.data.permissions, sub_admin_label: parsed.data.sub_admin_label || null });
  res.status(201).json(data);
});

api.get('/admin/activity', auth, roles('admin'), async (_req, res) => {
  const { data, error } = await supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(200);
  if (error) return fail(res, error);
  res.json(data);
});

api.get('/admin/reports', auth, roles('admin', 'sub_admin'), permission('reports'), async (_req, res) => {
  const [sales, commissions, enquiries] = await Promise.all([
    supabase.from('sales').select('sale_amount,currency,status,created_at').eq('status', 'confirmed'),
    supabase.from('commissions').select('amount,currency,status,due_at,paid_at'),
    supabase.from('enquiries').select('status,created_at')
  ]);
  for (const result of [sales, commissions, enquiries]) if (result.error) return fail(res, result.error);
  res.json({
    sales: sales.data || [],
    commissions: commissions.data || [],
    enquiries: enquiries.data || []
  });
});

api.get('/notifications', auth, async (req, res) => {
  const { data, error } = await supabase.from('notifications').select('*').eq('user_id', req.user.id).order('created_at', { ascending: false }).limit(100);
  if (error) return fail(res, error);
  res.json(data);
});

api.patch('/notifications/:id/read', auth, async (req, res) => {
  const { data, error } = await supabase.from('notifications').update({ is_read: true }).eq('id', req.params.id).eq('user_id', req.user.id).select().single();
  if (error) return fail(res, error);
  res.json(data);
});

app.use('/api', api);
app.use((error, _req, res, _next) => {
  if (error?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON request body' });
  if (error?.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large' });
  console.error(error);
  fail(res, { message: 'Unexpected server error' }, 500);
});

export function startServer(port = process.env.PORT || 4000) {
  return app.listen(port, () => console.log(`Global Market Hub API running on http://localhost:${port}`));
}

if (process.argv[1]?.endsWith('server.js')) startServer();

export default app;
