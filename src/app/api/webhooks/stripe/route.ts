import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { getStripeCredentials } from '@/lib/stripeConfig';

export const runtime = 'nodejs';

// Stripe webhook — confirms payments server-side. Configure the endpoint in Stripe as:
//   {SITE_URL}/api/webhooks/stripe  (events: checkout.session.completed, checkout.session.expired, charge.refunded)
// Persist the result to your database here once one is connected.
export async function POST(req: Request) {
  const { secretKey: secret, webhookSecret: whSecret } = await getStripeCredentials();
  if (!secret || !whSecret || secret.startsWith('your-') || whSecret.startsWith('your-')) {
    return NextResponse.json({ error: 'STRIPE_NOT_CONFIGURED' }, { status: 503 });
  }

  const signature = req.headers.get('stripe-signature');
  if (!signature) return NextResponse.json({ error: 'MISSING_SIGNATURE' }, { status: 400 });

  const payload = await req.text();
  const stripe = new Stripe(secret);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, whSecret);
  } catch {
    return NextResponse.json({ error: 'INVALID_SIGNATURE' }, { status: 400 });
  }

  const adminDb = getAdminDb();

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId || session.client_reference_id;
      console.log('[stripe] paid', orderId, session.metadata?.locationId, session.payment_status);
      if (adminDb && orderId) {
        await adminDb.collection('orders').doc(orderId).set(
          {
            paymentStatus: 'paid',
            stripeSessionId: session.id,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      }
      break;
    }
    case 'checkout.session.expired': {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId || session.client_reference_id;
      console.log('[stripe] expired', orderId);
      if (adminDb && orderId) {
        await adminDb.collection('orders').doc(orderId).set(
          {
            paymentStatus: 'failed',
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      }
      break;
    }
    case 'charge.refunded': {
      const charge = event.data.object as Stripe.Charge;
      console.log('[stripe] refunded', charge.id, charge.amount_refunded);
      break;
    }
    default:
      break;
  }

  return NextResponse.json({ received: true });
}
