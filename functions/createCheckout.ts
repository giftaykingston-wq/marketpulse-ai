import Stripe from "npm:stripe@14.21.0";

Deno.serve(async (req) => {
  try {
    const body = await req.json().catch(() => ({}));
    const { successUrl, cancelUrl } = body;

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2023-10-16",
    });

    // Find existing product or create one
    const productsList = await stripe.products.list({ limit: 20 });
    let product = productsList.data.find((p: any) => p.name.includes("MarketPulse"));

    if (!product) {
      product = await stripe.products.create({
        name: "MarketPulse AI — Monthly Subscription",
        description: "AI-powered financial market analysis and predictions",
      });
    }

    // Find existing recurring price or create one
    const pricesList = await stripe.prices.list({ product: product.id, limit: 20 });
    let price = pricesList.data.find((p: any) => p.recurring?.interval === "month" && p.unit_amount === 1999 && p.active);

    if (!price) {
      price = await stripe.prices.create({
        product: product.id,
        unit_amount: 1999,
        currency: "usd",
        recurring: { interval: "month" },
      });
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: price.id, quantity: 1 }],
      success_url: successUrl || "https://brave-app-50c64f23.base44.app/?subscribed=true",
      cancel_url: cancelUrl || "https://brave-app-50c64f23.base44.app/subscribe",
      billing_address_collection: "auto",
      allow_promotion_codes: true,
    });

    return Response.json({ url: session.url });
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 500 });
  }
});
