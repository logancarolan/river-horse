/**
 * Stripe Subscription Routes
 */

const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');

module.exports = (userModel, stripe) => {
  // Get subscription plans
  router.get('/plans', (req, res) => {
    res.json({
      plans: [
        {
          id: 'free',
          name: 'Free',
          price: 0,
          interval: 'month',
          features: [
            '5 calculations per month',
            'Basic loan calculator',
            'Amortization schedules',
            'Save calculations (limited)'
          ]
        },
        {
          id: 'pro',
          name: 'Pro',
          price: 15,
          interval: 'month',
          stripePriceId: process.env.STRIPE_PRO_PRICE_ID,
          features: [
            'Unlimited calculations',
            'All calculator types',
            'PDF exports',
            'Save unlimited calculations',
            'Share calculations',
            'Priority support'
          ]
        },
        {
          id: 'business',
          name: 'Business',
          price: 35,
          interval: 'month',
          stripePriceId: process.env.STRIPE_BUSINESS_PRICE_ID,
          features: [
            'Everything in Pro',
            'White-label option',
            'Custom branding',
            'API access',
            'Team collaboration',
            'Dedicated support'
          ]
        }
      ]
    });
  });

  // Create Stripe checkout session
  router.post('/create-checkout', authenticateToken, async (req, res) => {
    try {
      const { priceId, plan } = req.body;

      if (!priceId || !plan) {
        return res.status(400).json({ error: 'Price ID and plan required' });
      }

      const user = await userModel.findById(req.user.userId);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Create or retrieve Stripe customer
      let customerId = user.stripe_customer_id;

      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email,
          metadata: {
            userId: user.id.toString()
          }
        });
        customerId = customer.id;
      }

      // Create checkout session
      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [
          {
            price: priceId,
            quantity: 1
          }
        ],
        success_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/subscription/cancel`,
        metadata: {
          userId: user.id.toString(),
          plan
        }
      });

      res.json({ sessionId: session.id, url: session.url });
    } catch (error) {
      console.error('Checkout session error:', error);
      res.status(500).json({ error: 'Failed to create checkout session' });
    }
  });

  // Stripe webhook handler
  router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    try {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    try {
      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object;
          const userId = parseInt(session.metadata.userId);
          const plan = session.metadata.plan;

          await userModel.updateSubscription(
            userId,
            plan,
            session.customer,
            session.subscription
          );

          console.log(`Subscription created for user ${userId}: ${plan}`);
          break;
        }

        case 'customer.subscription.updated': {
          const subscription = event.data.object;
          const customerId = subscription.customer;

          // Find user by Stripe customer ID
          const result = await userModel.pool.query(
            'SELECT id FROM users WHERE stripe_customer_id = $1',
            [customerId]
          );

          if (result.rows[0]) {
            const userId = result.rows[0].id;
            const status = subscription.status;

            if (status === 'active') {
              console.log(`Subscription updated for user ${userId}`);
            } else if (status === 'canceled' || status === 'unpaid') {
              await userModel.updateSubscription(userId, 'free', customerId, null);
              console.log(`Subscription canceled for user ${userId}`);
            }
          }
          break;
        }

        case 'customer.subscription.deleted': {
          const subscription = event.data.object;
          const customerId = subscription.customer;

          const result = await userModel.pool.query(
            'SELECT id FROM users WHERE stripe_customer_id = $1',
            [customerId]
          );

          if (result.rows[0]) {
            const userId = result.rows[0].id;
            await userModel.updateSubscription(userId, 'free', customerId, null);
            console.log(`Subscription deleted for user ${userId}`);
          }
          break;
        }

        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      res.json({ received: true });
    } catch (error) {
      console.error('Webhook handler error:', error);
      res.status(500).json({ error: 'Webhook handler failed' });
    }
  });

  // Get current subscription status
  router.get('/status', authenticateToken, async (req, res) => {
    try {
      const user = await userModel.findById(req.user.userId);

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      let subscriptionData = {
        tier: user.subscription_tier,
        active: user.subscription_tier !== 'free'
      };

      if (user.stripe_subscription_id) {
        const subscription = await stripe.subscriptions.retrieve(user.stripe_subscription_id);
        subscriptionData = {
          ...subscriptionData,
          status: subscription.status,
          currentPeriodEnd: new Date(subscription.current_period_end * 1000),
          cancelAtPeriodEnd: subscription.cancel_at_period_end
        };
      }

      res.json({ subscription: subscriptionData });
    } catch (error) {
      console.error('Get subscription status error:', error);
      res.status(500).json({ error: 'Failed to get subscription status' });
    }
  });

  // Cancel subscription
  router.post('/cancel', authenticateToken, async (req, res) => {
    try {
      const user = await userModel.findById(req.user.userId);

      if (!user || !user.stripe_subscription_id) {
        return res.status(404).json({ error: 'No active subscription found' });
      }

      await stripe.subscriptions.update(user.stripe_subscription_id, {
        cancel_at_period_end: true
      });

      res.json({ message: 'Subscription will be canceled at period end' });
    } catch (error) {
      console.error('Cancel subscription error:', error);
      res.status(500).json({ error: 'Failed to cancel subscription' });
    }
  });

  return router;
};
